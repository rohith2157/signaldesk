"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  FileUp,
  Loader2,
  Sparkles,
  Upload,
} from "lucide-react";
import { ProfilePreparingCube } from "@/components/profiler/ProfilePreparingCube";
import {
  WhatMappedReadRail,
  type ExtractedFactsDisplay,
} from "@/components/profiler/WhatMappedReadRail";

const ROLE_OPTIONS = [
  "Founding Engineer",
  "Full-Stack AI Intern",
  "Backend / Systems Intern",
  "AI / Agent Engineer",
  "Product Engineer",
];

const SECTOR_OPTIONS = ["AI/Infra", "DevTools", "FinTech", "SaaS", "DeepTech", "Consumer"];

export default function ProfilerPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [sampleId, setSampleId] = useState<"fullstack_ai" | "backend_systems" | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const [hometown, setHometown] = useState("");
  const [highSchool, setHighSchool] = useState("");
  const [outsideWorkBio, setOutsideWorkBio] = useState("");
  const [targetRoles, setTargetRoles] = useState<string[]>(["Founding Engineer", "Full-Stack AI Intern"]);
  const [targetSectors, setTargetSectors] = useState<string[]>(["AI/Infra", "DevTools", "FinTech"]);

  const [facts, setFacts] = useState<ExtractedFactsDisplay>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [showCube, setShowCube] = useState(false);
  const [progressPct, setProgressPct] = useState(10);
  const [cubeStatus, setCubeStatus] = useState("");
  const [logs, setLogs] = useState<string[]>([]);

  useEffect(() => {
    fetch("/api/profile")
      .then((r) => r.json())
      .then(
        (d: {
          ok?: boolean;
          profile?: {
            collegeRaw?: string;
            graduationYear?: number;
            degreeMajor?: string;
            homeCity?: string;
            highSchool?: string;
            outsideWorkBio?: string;
            targetRoles?: string[];
            targetSectors?: string[];
            skills?: string[];
            projectsJson?: Array<{ name: string; oneLineFact: string }>;
            clubsAndLeadership?: string[];
            hobbiesAndActivities?: string[];
            resumeFileName?: string;
            extractedFactsJson?: ExtractedFactsDisplay;
          } | null;
        }) => {
          if (d.ok && d.profile) {
            const p = d.profile;
            if (p.homeCity) setHometown(p.homeCity);
            if (p.highSchool) setHighSchool(p.highSchool);
            if (p.outsideWorkBio) setOutsideWorkBio(p.outsideWorkBio);
            if (p.targetRoles?.length) setTargetRoles(p.targetRoles);
            if (p.targetSectors?.length) setTargetSectors(p.targetSectors);
            setFacts({
              school: p.extractedFactsJson?.school || p.collegeRaw,
              graduationYear: p.extractedFactsJson?.graduationYear || p.graduationYear,
              degreeMajor: p.extractedFactsJson?.degreeMajor || p.degreeMajor,
              hometown: p.homeCity,
              highSchool: p.highSchool,
              nicheTech: p.extractedFactsJson?.nicheTech || p.skills,
              projects: p.extractedFactsJson?.projects || p.projectsJson,
              clubsAndLeadership: p.clubsAndLeadership,
              hobbiesAndActivities: p.hobbiesAndActivities,
              targetSectors: p.targetSectors,
              generationMode: p.extractedFactsJson?.generationMode,
            });
          }
        }
      )
      .catch(() => {});
  }, []);

  const toggleItem = (list: string[], setList: (v: string[]) => void, item: string) => {
    setList(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  const handleFilePick = (file: File | null) => {
    setError(null);
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setError("Please select a valid PDF file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Resume PDF must be smaller than 5 MB.");
      return;
    }
    setSelectedFile(file);
    setSampleId(null);
  };

  const runExtractionAndMatch = async (overrideSample?: "fullstack_ai" | "backend_systems") => {
    const activeSample = overrideSample ?? sampleId;
    if (!selectedFile && !activeSample) {
      setError("Upload a PDF resume or pick one of the 1-click Sample Resumes first.");
      return;
    }

    setError(null);
    setSubmitting(true);
    setShowCube(true);
    setProgressPct(14);
    setCubeStatus("Extracting PDF text via unpdf & scrubbing PII...");
    setLogs([
      activeSample
        ? `Loaded sample resume: ${activeSample === "fullstack_ai" ? "FullStack_AI_Sample.pdf" : "Backend_Systems_Sample.pdf"}`
        : `Uploaded ${selectedFile?.name} (${Math.round((selectedFile?.size || 0) / 1024)} KB)`,
      "OWASP LLM02 PII Scrubber initialized (PAN / Aadhaar / Phone redaction)",
    ]);

    try {
      const formData = new FormData();
      if (selectedFile && !overrideSample) {
        formData.append("file", selectedFile);
      } else if (activeSample) {
        formData.append("sampleResumeId", activeSample);
      }
      formData.append("hometown", hometown);
      formData.append("highSchool", highSchool);
      formData.append("outsideWorkBio", outsideWorkBio);
      formData.append("targetRoles", targetRoles.join(","));
      formData.append("targetSectors", targetSectors.join(","));

      setTimeout(() => {
        setProgressPct((p) => (p < 42 ? 42 : p));
        setCubeStatus("Normalizing Indian universities, startups & niche engineering stack...");
      }, 350);

      setTimeout(() => {
        setProgressPct((p) => (p < 74 ? 74 : p));
        setCubeStatus("Generating 3-facet 384-d Xenova/bge-small-en-v1.5 vectors & RRF rank...");
      }, 900);

      const res = await fetch("/api/profile/resume", {
        method: "POST",
        body: formData,
      });

      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        facts?: ExtractedFactsDisplay & {
          hometown?: string | null;
          highSchool?: string | null;
        };
        matchSummary?: {
          count: number;
          durationMs: number;
          top5?: Array<{ founderName: string; startupName: string; primaryTie: string | null }>;
        };
      };

      if (!res.ok || !data.ok) {
        setShowCube(false);
        setError(data.error || "Failed to process resume.");
        return;
      }

      if (data.facts) {
        setFacts(data.facts);
        if (data.facts.hometown && !hometown) setHometown(data.facts.hometown);
        if (data.facts.highSchool && !highSchool) setHighSchool(data.facts.highSchool);
      }

      const topMatch = data.matchSummary?.top5?.[0];
      setLogs((prev) => [
        ...prev,
        `Extraction engine: ${data.facts?.generationMode || "DETERMINISTIC"}`,
        `Matched ${data.facts?.nicheTech?.length || 0} high-signal stack tags & ${data.facts?.projects?.length || 0} projects`,
        `Ranked ${data.matchSummary?.count || 0} Indian founders in ${data.matchSummary?.durationMs || 0} ms`,
        ...(topMatch
          ? [`#1 Match: ${topMatch.founderName} (${topMatch.startupName}) · Tie: ${topMatch.primaryTie || "Domain fit"}`]
          : []),
      ]);
      setProgressPct(100);
      setCubeStatus("Founders ranked — opening directory...");

      setTimeout(() => {
        router.push("/app/people");
        router.refresh();
      }, 850);
    } catch {
      setShowCube(false);
      setError("Network error while extracting resume.");
    } finally {
      setSubmitting(false);
    }
  };

  const loadSample = (id: "fullstack_ai" | "backend_systems") => {
    setSampleId(id);
    setSelectedFile(null);
    if (id === "fullstack_ai") {
      setHometown("Bengaluru, Karnataka");
      setHighSchool("National Public School, Bengaluru");
      setOutsideWorkBio(
        "Open-source LLM contributor, Smart India Hackathon (SIH) finalist, competitive programmer, distance running."
      );
    } else {
      setHometown("Pune, Maharashtra");
      setHighSchool("Delhi Public School, Pune");
      setOutsideWorkBio(
        "Smart India Hackathon (SIH) finalist, Spring Boot microservices, behavioral biometrics & UPI security, RAG & MCP agents."
      );
    }
    void runExtractionAndMatch(id);
  };

  return (
    <div className="space-y-6">
      {showCube && (
        <ProfilePreparingCube
          progressPct={progressPct}
          statusText={cubeStatus}
          executionLogs={logs}
          onOpenDirectory={() => {
            router.push("/app/people");
            router.refresh();
          }}
        />
      )}

      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e9edff] px-3 py-1 text-[11.5px] font-semibold text-[#0032ff] dark:bg-[#172452] dark:text-[#9db1ff]">
            Step 1 of 3 · Background &amp; Resume Extraction
          </span>
          <h1 className="mt-2 font-serif text-[32px] font-semibold leading-tight text-[#14171c] dark:text-[#f5f5f5]">
            Tell us where you&apos;ve been. We&apos;ll map who to reach.
          </h1>
          <p className="mt-1 text-[14px] text-[#5f6672] dark:text-[#a8a8a8]">
            Upload your PDF resume (&lt; 5MB) or load a real sample candidate to compute 3-facet BGE-small vectors &amp; rarity-weighted matches.
          </p>
        </div>

        {/* 1-Click Sample Resume Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => loadSample("fullstack_ai")}
            disabled={submitting}
            data-testid="sample-fullstack-btn"
            className="inline-flex items-center gap-1.5 rounded-[9px] border border-[#0032ff]/30 bg-[#e9edff] px-3.5 py-2 text-[12.5px] font-semibold text-[#0032ff] hover:bg-[#dbe2ff] dark:border-[#9db1ff]/30 dark:bg-[#172452] dark:text-[#9db1ff] transition-colors cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Load Sample: Full-Stack AI Builder</span>
          </button>
          <button
            type="button"
            onClick={() => loadSample("backend_systems")}
            disabled={submitting}
            data-testid="sample-backend-btn"
            className="inline-flex items-center gap-1.5 rounded-[9px] border border-[#e6e9ee] bg-white px-3.5 py-2 text-[12.5px] font-semibold text-[#14171c] hover:border-[#0032ff]/40 dark:border-[#2a2a2a] dark:bg-[#111111] dark:text-[#f5f5f5] transition-colors cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#0032ff] dark:text-[#9db1ff]" />
            <span>Load Sample: Backend Systems Intern</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left: Upload + 3 Onboarding Inputs */}
        <div className="lg:col-span-7 space-y-5 rounded-[16px] border border-[#e6e9ee] bg-white p-6 shadow-xs dark:border-[#2a2a2a] dark:bg-[#111111]">
          {error && (
            <div className="rounded-[10px] border border-[#b34752]/30 bg-[#fbecef] px-4 py-3 text-[13px] font-medium text-[#b34752] dark:bg-[#391f22] dark:text-[#ff8b94]">
              {error}
            </div>
          )}

          {/* Drag-and-Drop PDF Zone */}
          <div>
            <label className="block text-[13px] font-semibold text-[#14171c] dark:text-[#f5f5f5] mb-2">
              1. Upload your resume PDF (&lt; 5MB)
            </label>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                const dropped = e.dataTransfer.files?.[0] ?? null;
                handleFilePick(dropped);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`rounded-[12px] border-2 border-dashed p-6 text-center transition-colors cursor-pointer ${
                dragActive
                  ? "border-[#0032ff] bg-[#e9edff]/70 dark:bg-[#172452]/50"
                  : selectedFile
                    ? "border-[#059669] bg-[#ecfdf5]/60 dark:bg-[#06281e]/40"
                    : "border-[#cfd5dd] bg-[#f3f5f8]/60 hover:border-[#0032ff]/60 dark:border-[#3e4352] dark:bg-[#1b1f2a]/60"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                className="sr-only"
                onChange={(e) => handleFilePick(e.target.files?.[0] ?? null)}
              />
              {selectedFile ? (
                <div className="flex flex-col items-center gap-1.5">
                  <CheckCircle2 className="h-7 w-7 text-[#059669]" />
                  <p className="text-[14px] font-semibold text-[#14171c] dark:text-white">
                    {selectedFile.name}
                  </p>
                  <p className="text-[12px] text-[#5f6672] dark:text-[#a8a8a8]">
                    {Math.round(selectedFile.size / 1024)} KB · Click to replace PDF
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-1.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e9edff] text-[#0032ff] dark:bg-[#172452] dark:text-[#9db1ff]">
                    {dragActive ? <FileUp className="h-5 w-5" /> : <Upload className="h-5 w-5" />}
                  </div>
                  <p className="text-[14px] font-semibold text-[#14171c] dark:text-white">
                    Drop your PDF resume here, or click to browse
                  </p>
                  <p className="text-[12px] text-[#5f6672] dark:text-[#a8a8a8]">
                    Parsed via unpdf + OWASP PII scrubber · Auto-redacted before AI &amp; storage
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* 3 Onboarding Inputs */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="hometown" className="block text-[12.5px] font-semibold text-[#14171c] dark:text-[#f5f5f5]">
                2. Hometown / City
              </label>
              <input
                id="hometown"
                type="text"
                value={hometown}
                onChange={(e) => setHometown(e.target.value)}
                placeholder="e.g., Bengaluru, Karnataka"
                className="mt-1.5 w-full rounded-[9px] border border-[#e6e9ee] bg-[#f3f5f8]/50 px-3.5 py-2 text-[13.5px] text-[#14171c] focus:border-[#0032ff] focus:bg-white focus:outline-none dark:border-[#2a2a2a] dark:bg-[#1b1f2a] dark:text-[#f5f5f5]"
              />
            </div>

            <div>
              <label htmlFor="highSchool" className="block text-[12.5px] font-semibold text-[#14171c] dark:text-[#f5f5f5]">
                High school / Junior college
              </label>
              <input
                id="highSchool"
                type="text"
                value={highSchool}
                onChange={(e) => setHighSchool(e.target.value)}
                placeholder="e.g., Delhi Public School, Koramangala"
                className="mt-1.5 w-full rounded-[9px] border border-[#e6e9ee] bg-[#f3f5f8]/50 px-3.5 py-2 text-[13.5px] text-[#14171c] focus:border-[#0032ff] focus:bg-white focus:outline-none dark:border-[#2a2a2a] dark:bg-[#1b1f2a] dark:text-[#f5f5f5]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="outsideBio" className="block text-[12.5px] font-semibold text-[#14171c] dark:text-[#f5f5f5]">
              3. What do you spend real time on outside school or work?
            </label>
            <textarea
              id="outsideBio"
              rows={3}
              value={outsideWorkBio}
              onChange={(e) => setOutsideWorkBio(e.target.value)}
              placeholder="e.g., Open-source contributor, hackathon finalist, robotics club, chess, distance running..."
              className="mt-1.5 w-full rounded-[9px] border border-[#e6e9ee] bg-[#f3f5f8]/50 px-3.5 py-2 text-[13.5px] text-[#14171c] focus:border-[#0032ff] focus:bg-white focus:outline-none dark:border-[#2a2a2a] dark:bg-[#1b1f2a] dark:text-[#f5f5f5]"
            />
          </div>

          {/* Target Roles & Sectors */}
          <div className="space-y-3 pt-1">
            <div>
              <span className="block text-[12px] font-semibold text-[#5f6672] dark:text-[#a8a8a8] mb-1.5">
                Target Roles
              </span>
              <div className="flex flex-wrap gap-1.5">
                {ROLE_OPTIONS.map((role) => {
                  const active = targetRoles.includes(role);
                  return (
                    <button
                      key={role}
                      type="button"
                      onClick={() => toggleItem(targetRoles, setTargetRoles, role)}
                      className={`rounded-full px-3 py-1 text-[12px] font-medium transition-colors cursor-pointer ${
                        active
                          ? "bg-[#0032ff] text-white"
                          : "border border-[#e6e9ee] bg-[#f3f5f8] text-[#5f6672] hover:text-[#14171c] dark:border-[#2a2a2a] dark:bg-[#1b1f2a] dark:text-[#a8a8a8]"
                      }`}
                    >
                      {role}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-[12px] font-semibold text-[#5f6672] dark:text-[#a8a8a8] mb-1.5">
                Target Sectors
              </span>
              <div className="flex flex-wrap gap-1.5">
                {SECTOR_OPTIONS.map((sec) => {
                  const active = targetSectors.includes(sec);
                  return (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => toggleItem(targetSectors, setTargetSectors, sec)}
                      className={`rounded-full px-3 py-1 text-[12px] font-medium transition-colors cursor-pointer ${
                        active
                          ? "bg-[#e9edff] text-[#0032ff] font-semibold border border-[#0032ff]/30 dark:bg-[#172452] dark:text-[#9db1ff]"
                          : "border border-[#e6e9ee] bg-[#f3f5f8] text-[#5f6672] hover:text-[#14171c] dark:border-[#2a2a2a] dark:bg-[#1b1f2a] dark:text-[#a8a8a8]"
                      }`}
                    >
                      {sec}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void runExtractionAndMatch()}
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-[10px] bg-[#0032ff] px-5 py-3 text-[14px] font-semibold text-white shadow-sm hover:bg-[#0028cc] disabled:opacity-65 transition-colors cursor-pointer"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <span>Extract Facts &amp; Rank Indian Founders</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>

        {/* Right: Live "What Mapped Read" Fact Card */}
        <div className="lg:col-span-5">
          <WhatMappedReadRail facts={facts} outsideWorkBio={outsideWorkBio} />
        </div>
      </div>
    </div>
  );
}
