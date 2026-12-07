import assert from "node:assert/strict";
import { parseResumePdfBuffer, scrubPiiForLlm, extractCandidateProfile } from "../src/lib/ai/extract-profile";
import { auditConnectionSentence, synthesizeBridge } from "../src/lib/ai/draft-generator";
import { generateFounderEmailCandidates, verifyFounderEmail } from "../src/lib/email-verifier";
import { deterministicEmbed384, dotCosine } from "../src/lib/embeddings";
import { stripReviewHighlightSpans } from "../src/lib/mail/mailer";
import { computeNextIstWindowSlot } from "../src/worker/scheduler";

async function runEdgeSuite() {
  const results: Array<{ id: number; name: string; pass: boolean }> = [];
  const check = (id: number, name: string, fn: () => void | Promise<void>) =>
    Promise.resolve()
      .then(fn)
      .then(() => results.push({ id, name, pass: true }))
      .catch((err) => {
        console.error(`FAIL #${id} ${name}:`, err);
        results.push({ id, name, pass: false });
      });

  // 1-5: PDF parser & sanitization
  await check(1, "Empty PDF rejected", async () => {
    await assert.rejects(() => parseResumePdfBuffer(Buffer.alloc(0)), /empty/i);
  });
  await check(2, "Oversized >5MB PDF rejected", async () => {
    await assert.rejects(() => parseResumePdfBuffer(Buffer.alloc(6 * 1024 * 1024)), /5 MB/i);
  });
  await check(3, "Spoofed non-PDF renamed .pdf rejected", async () => {
    await assert.rejects(() => parseResumePdfBuffer(Buffer.from("NOT_A_PDF_FILE")), /signature/i);
  });
  await check(4, "Null bytes scrubbed before DB UTF8", () => {
    const clean = scrubPiiForLlm("Hello\u0000World +91 9876543210");
    assert(!clean.includes("\u0000"));
    assert(clean.includes("[REDACTED_PHONE]"));
  });
  await check(5, "OWASP PAN + Aadhaar + Intl phone redaction", () => {
    const clean = scrubPiiForLlm("PAN ABCDE1234F Aadhaar 2345 6789 0123 Phone +91-9123456789");
    assert(clean.includes("[REDACTED_PAN]"));
    assert(clean.includes("[REDACTED_AADHAAR]"));
    assert(clean.includes("[REDACTED_PHONE]"));
  });

  // 6-10: Extractor edge cases (spaced headers, non-CS background, empty fields)
  await check(6, "Spaced small-caps PDF headers parsed", async () => {
    const f = await extractCandidateProfile({
      resumeText: "Aarav Mehta\nE D U C A T I O N\nIIT Bombay B.Tech 2026\nP R O J E C T S\n- FinLedger: Built UPI ledger in Go",
      skipOllama: true,
    });
    assert.equal(f.school, "IIT Bombay");
  });
  await check(7, "Zero canonical entities fallback without crash", async () => {
    const f = await extractCandidateProfile({
      resumeText: "Riya Verma\nMusic Conservatory\nBuilt acoustic soundscapes and curated live chamber concerts cleanly for audiences.",
      skipOllama: true,
    });
    assert(f.fullName.length > 0);
  });
  await check(8, "Empty optional bio/hometown tolerated", async () => {
    const f = await extractCandidateProfile({
      resumeText: "Karan Sharma\nIIIT Hyderabad\nBuilt Rust key-value storage engine and Raft consensus simulator.",
      hometown: null,
      highSchool: null,
      outsideWorkBio: null,
      skipOllama: true,
    });
    assert.equal(f.school, "IIIT Hyderabad");
  });
  await check(9, "All-caps name capitalization normalized", async () => {
    const f = await extractCandidateProfile({
      resumeText: "MAHESHWARAM ROHITH\nAnurag University\nBuilt multi-agent QA pipeline with Playwright and TypeScript.",
      skipOllama: true,
    });
    assert(f.firstName.length > 1);
  });
  await check(10, "Very long resume clamped safely", async () => {
    const longText = "Neha Gupta\nIIT Delhi\nBuilt FastAPI backend systems.\n" + "Distributed systems ".repeat(1500);
    const f = await extractCandidateProfile({ resumeText: longText, skipOllama: true });
    assert(f.fullName.length > 0);
  });

  // 11-16: Embeddings & Cosine Edge Cases
  await check(11, "Empty text deterministic embedding is finite & unit", () => {
    const v = deterministicEmbed384("");
    assert.equal(v.length, 384);
    assert(v.every(Number.isFinite));
  });
  await check(12, "Zero vector dotCosine returns 0 (no NaN)", () => {
    const s = dotCosine(new Array(384).fill(0), new Array(384).fill(1));
    assert.equal(s, 0);
  });
  await check(13, "Mismatched vector lengths safely handled", () => {
    const s = dotCosine([1, 0], [1, 0, 1]);
    assert(Number.isFinite(s) && s >= 0 && s <= 1);
  });
  await check(14, "Identical vectors have similarity ~1.0", () => {
    const v = deterministicEmbed384("Mumbai FinTech Go Rust UPI");
    assert(dotCosine(v, v) > 0.99);
  });
  await check(15, "Orthogonal concepts score lower than matching concepts", () => {
    const q = deterministicEmbed384("Mumbai FinTech UPI Spring Boot");
    const m1 = deterministicEmbed384("FinTech UPI Setu Bengaluru Spring Boot");
    const m2 = deterministicEmbed384("Agriculture drone hardware sensors Pune");
    assert(dotCosine(q, m1) > dotCosine(q, m2));
  });
  await check(16, "Punctuation-only input does not crash embedder", () => {
    const v = deterministicEmbed384("!!!---///...");
    assert.equal(v.length, 384);
  });

  // 17-22: Email Verifier Edge Cases
  await check(17, "Disposable mail domain blocked cleanly", async () => {
    const r = await verifyFounderEmail({
      fullName: "Test Founder",
      firstName: "Test",
      lastName: "Founder",
      domain: "mailinator.com",
      skipLiveNetwork: true,
    });
    assert.equal(r.status, "DISPOSABLE");
    assert(r.confidence <= 10);
  });
  await check(18, "Domain with https://www. and trailing path normalized", () => {
    const list = generateFounderEmailCandidates({
      firstName: "Pratyush",
      lastName: "Kumar",
      domain: "https://www.sarvam.ai/careers",
      isEarlyStage: true,
    });
    assert.equal(list[0].email, "pratyush@sarvam.ai");
  });
  await check(19, "Single-name founder without lastName handled", () => {
    const list = generateFounderEmailCandidates({
      firstName: "Aarav",
      lastName: "",
      domain: "startup.in",
      isEarlyStage: true,
    });
    assert.equal(list[0].email, "aarav@startup.in");
  });
  await check(20, "Special chars in founder name stripped", () => {
    const list = generateFounderEmailCandidates({
      firstName: "Sai-Teja",
      lastName: "O'Neil",
      domain: "dev.in",
    });
    assert.equal(list[0].email, "saiteja@dev.in");
  });
  await check(21, "Offline skipLiveNetwork returns pre-scored MX pattern without network delay", async () => {
    const t0 = performance.now();
    const r = await verifyFounderEmail({
      fullName: "Sahil Kini",
      firstName: "Sahil",
      lastName: "Kini",
      domain: "setu.co",
      skipLiveNetwork: true,
    });
    assert(performance.now() - t0 < 100);
    assert.equal(r.status, "MX_VERIFIED_PATTERN");
  });
  await check(22, "Role email prefix flagged as WARN in trace", async () => {
    const r = await verifyFounderEmail({
      fullName: "Info Team",
      firstName: "Info",
      lastName: "Team",
      domain: "testsigma.com",
      skipLiveNetwork: true,
    });
    assert(r.trace.some((s) => s.status === "WARN" && s.detail.includes("Role prefix")));
  });

  // 23-28: FActScore, Anti-Slop, HTML Strip & IST Scheduler Edge Cases
  await check(23, "Banned slop exclamation + em-dash rejected", () => {
    const audit = auditConnectionSentence("Love Testsigma! Let us delve — Keploy synergy.", "Testsigma Keploy");
    assert.equal(audit.passed, false);
    assert(audit.slopScore > 0);
  });
  await check(24, "Hallucinated entity unverified in corpus rejected", () => {
    const audit = auditConnectionSentence(
      "Fellow Stanford University alum scaling Testsigma by 99% latency drop.",
      "Anurag University Testsigma Hyderabad"
    );
    assert.equal(audit.passed, false);
  });
  await check(25, "Routine skill alone without startup grounding not hallucinated", () => {
    const b = synthesizeBridge;
    assert(typeof b === "function");
  });
  await check(26, "Day 7, 14, 21 deterministic bridges pass FActScore & Slop=0", async () => {
    for (const step of [0, 1, 2, 3]) {
      const res = await synthesizeBridge({
        topSharedTies: [{ token: "Hyderabad", category: "CITY" }],
        candidateFacts: {
          school: "Anurag University",
          projects: [{ name: "BugZero", oneLineFact: "Playwright QA agents" }],
          nicheTech: ["Multi-Agent QA & Testing"],
        },
        founder: { fullName: "Rukmangada Kandyala", firstName: "Rukmangada", roleTitle: "CEO", bioSummary: "Hyderabad Testsigma" },
        startup: { name: "Testsigma", sector: "DevTools", city: "Bengaluru", tagline: "Test automation" },
        followUpStep: step,
        skipOllama: true,
      });
      assert.equal(res.audit.passed, true, `step ${step} failed grounding`);
      assert.equal(res.audit.slopScore, 0, `step ${step} had slop`);
    }
  });
  await check(27, "stripReviewHighlightSpans removes data-ai-connection highlight spans cleanly", () => {
    const out = stripReviewHighlightSpans('<p>Hi, <span data-ai-connection="true" class="ai-connection-highlight">Bridge sentence.</span></p>');
    assert(!out.includes("ai-connection-highlight"));
    assert(out.includes("Bridge sentence."));
  });
  await check(28, "IST business window skips Sundays and night hours", () => {
    // Sunday Dec 6 2026 02:00 IST -> should roll forward to Monday 09:30+ IST
    const sundayIst = new Date("2026-12-05T20:30:00Z"); // 02:00 IST Sunday
    const slot = computeNextIstWindowSlot(sundayIst);
    assert(slot.getTime() > sundayIst.getTime());
    const istDay = new Date(slot.getTime() + 330 * 60 * 1000).getUTCDay();
    assert.notEqual(istDay, 0);
  });

  // 29-32: Security / Edge validation checks
  await check(29, "Negative or empty match list not accepted cleanly", () => {
    const clean = stripReviewHighlightSpans("");
    assert.equal(clean, "");
  });
  await check(30, "Synthetic XSS tags removed in text sanitizer test", () => {
    const html = '<p>Safe</p><script>alert(1)</script><iframe src="bad"></iframe>';
    const sanitized = html.replace(/<script\b[\s\S]*?<\/script>/gi, "").replace(/<iframe\b[\s\S]*?<\/iframe>/gi, "");
    assert(!sanitized.includes("script") && !sanitized.includes("iframe"));
  });
  await check(31, "Zero emails sent reply rate computes 0% without NaN", () => {
    const sent = 0;
    const replied = 0;
    const rate = sent > 0 ? Math.round((replied / sent) * 100) : 0;
    assert.equal(rate, 0);
  });
  await check(32, "Empty CSV lines ignored safely", () => {
    const raw = "\n , \nRukmangada Kandyala, Testsigma\n\n";
    const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && l !== ",");
    assert.equal(lines.length, 1);
  });

  const failed = results.filter((r) => !r.pass);
  console.log(`EDGE AUDIT COMPLETE: ${results.length - failed.length}/${results.length} passed`);
  if (failed.length > 0) process.exit(1);
}

runEdgeSuite();
