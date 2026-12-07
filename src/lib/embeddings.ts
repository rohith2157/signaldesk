import path from "path";

const VECTOR_DIM = 384;
const MODEL_ID = "Xenova/bge-small-en-v1.5";

type ExtractorFn = (
  input: string | string[],
  options?: { pooling?: string; normalize?: boolean }
) => Promise<{ data: Float32Array | number[] }>;

let extractorPromise: Promise<ExtractorFn | null> | null = null;
let activeBackend: "onnx-bge-small" | "deterministic-hash-fallback" = "deterministic-hash-fallback";

function l2Normalize(vec: number[]): number[] {
  let norm = 0;
  for (let i = 0; i < vec.length; i++) {
    norm += vec[i] * vec[i];
  }
  const denom = Math.sqrt(norm);
  if (denom === 0) return vec;
  const out = new Array<number>(vec.length);
  for (let i = 0; i < vec.length; i++) {
    out[i] = vec[i] / denom;
  }
  return out;
}

/**
 * Deterministic 384-d feature-hashing fallback when HuggingFace ONNX weights
 * are unavailable (e.g., first-time offline cold boot without cached weights).
 */
export function deterministicEmbed384(text: string): number[] {
  const vec = new Array<number>(VECTOR_DIM).fill(0);
  const tokens = (text || "")
    .toLowerCase()
    .replace(/[^a-z0-9+.#/\s-]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 2);

  if (tokens.length === 0) {
    vec[0] = 1;
    return vec;
  }

  const addFeature = (feat: string, weight: number) => {
    let h1 = 2166136261;
    let h2 = 0x811c9dc5;
    for (let i = 0; i < feat.length; i++) {
      const ch = feat.charCodeAt(i);
      h1 ^= ch;
      h1 = Math.imul(h1, 16777619);
      h2 ^= ch + i;
      h2 = Math.imul(h2, 2246822519);
    }
    const idx1 = (h1 >>> 0) % VECTOR_DIM;
    const idx2 = (h2 >>> 0) % VECTOR_DIM;
    const sign1 = (h1 & 1) === 0 ? 1 : -1;
    const sign2 = (h2 & 1) === 0 ? 1 : -1;
    vec[idx1] += sign1 * weight;
    vec[idx2] += sign2 * weight * 0.65;
  };

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    addFeature(t, 1.0);
    if (i + 1 < tokens.length) {
      addFeature(`${t}_${tokens[i + 1]}`, 0.75);
    }
    if (t.length >= 4) {
      for (let j = 0; j <= t.length - 3; j++) {
        addFeature(`tri:${t.slice(j, j + 3)}`, 0.25);
      }
    }
  }

  return l2Normalize(vec);
}

async function getExtractor(): Promise<ExtractorFn | null> {
  if (process.env.VERCEL === "1" || process.env.DISABLE_LOCAL_ONNX === "true") {
    activeBackend = "deterministic-hash-fallback";
    return null;
  }
  if (extractorPromise) return extractorPromise;

  extractorPromise = (async () => {
    try {
      const transformers = await import("@huggingface/transformers");
      if (transformers.env) {
        transformers.env.cacheDir = path.resolve(process.cwd(), ".cache", "hf-models");
        transformers.env.allowLocalModels = true;
      }
      const pipe = await transformers.pipeline("feature-extraction", MODEL_ID, {
        dtype: "q8",
      });
      activeBackend = "onnx-bge-small";
      return pipe as unknown as ExtractorFn;
    } catch (err) {
      console.warn(
        `[embeddings] Falling back to deterministic 384-d hash embeddings (${err instanceof Error ? err.message : String(err)})`
      );
      activeBackend = "deterministic-hash-fallback";
      return null;
    }
  })();

  return extractorPromise;
}

export function getEmbeddingBackend(): "onnx-bge-small" | "deterministic-hash-fallback" {
  return activeBackend;
}

export async function warmUpEmbeddings(): Promise<"onnx-bge-small" | "deterministic-hash-fallback"> {
  await getExtractor();
  return activeBackend;
}

export async function embedText(text: string): Promise<number[]> {
  const cleaned = (text || "").trim();
  if (!cleaned) {
    return deterministicEmbed384("empty");
  }

  const extractor = await getExtractor();
  if (!extractor) {
    return deterministicEmbed384(cleaned);
  }

  try {
    const truncated = cleaned.slice(0, 2000);
    const result = await extractor(truncated, { pooling: "mean", normalize: true });
    const raw = Array.from(result.data).slice(0, VECTOR_DIM);
    if (raw.length === VECTOR_DIM) {
      return l2Normalize(raw);
    }
  } catch (err) {
    console.warn(
      `[embeddings] ONNX inference failed, using deterministic fallback: ${err instanceof Error ? err.message : String(err)}`
    );
  }

  return deterministicEmbed384(cleaned);
}

export async function embedThreeFacets(facets: {
  technical: string;
  domain: string;
  personal: string;
  combined?: string;
}): Promise<{
  vecCombined: number[];
  vecTechnical: number[];
  vecDomain: number[];
  vecPersonal: number[];
}> {
  const combinedText =
    facets.combined?.trim() ||
    [facets.technical, facets.domain, facets.personal].filter(Boolean).join("\n");

  const [vecCombined, vecTechnical, vecDomain, vecPersonal] = await Promise.all([
    embedText(combinedText),
    embedText(facets.technical || combinedText),
    embedText(facets.domain || combinedText),
    embedText(facets.personal || combinedText),
  ]);

  return { vecCombined, vecTechnical, vecDomain, vecPersonal };
}

/**
 * Computes cosine similarity (dot product of L2-normalized 384-d vectors),
 * clamped to [0, 1].
 */
export function dotCosine(a: number[], b: number[]): number {
  if (!a || !b || a.length === 0 || b.length === 0) return 0;
  const len = Math.min(a.length, b.length);
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (denom === 0) return 0;
  const sim = dot / denom;
  return Math.max(0, Math.min(1, sim));
}
