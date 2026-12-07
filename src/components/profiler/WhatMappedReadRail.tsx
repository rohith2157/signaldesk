"use client";

import { CheckCircle2, Cpu, GraduationCap, MapPin, Sparkles, Tag } from "lucide-react";

export interface ExtractedFactsDisplay {
  school?: string | null;
  graduationYear?: number | null;
  degreeMajor?: string | null;
  hometown?: string | null;
  highSchool?: string | null;
  nicheTech?: string[];
  projects?: Array<{ name: string; oneLineFact: string }>;
  clubsAndLeadership?: string[];
  hobbiesAndActivities?: string[];
  targetSectors?: string[];
  canonicalEntities?: string[];
  generationMode?: string;
}

export function WhatMappedReadRail({
  facts,
  outsideWorkBio,
}: {
  facts: ExtractedFactsDisplay;
  outsideWorkBio?: string;
}) {
  const hasAny =
    Boolean(facts.school) ||
    Boolean(facts.hometown) ||
    Boolean(facts.highSchool) ||
    (facts.nicheTech && facts.nicheTech.length > 0) ||
    (facts.projects && facts.projects.length > 0) ||
    (facts.clubsAndLeadership && facts.clubsAndLeadership.length > 0);

  return (
    <aside className="rounded-[14px] border border-[#e6e9ee] bg-white p-5 shadow-xs dark:border-[#2a2a2a] dark:bg-[#111111]">
      <div className="flex items-center justify-between border-b border-[#e6e9ee] pb-3 dark:border-[#2a2a2a]">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#0032ff] dark:text-[#9db1ff]" />
          <h3 className="text-[15px] font-semibold text-[#14171c] dark:text-[#f5f5f5]">
            What SignalDesk Read
          </h3>
        </div>
        {facts.generationMode && (
          <span className="rounded-full bg-[#e9edff] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#0032ff] dark:bg-[#172452] dark:text-[#9db1ff]">
            {facts.generationMode === "OLLAMA" ? "Ollama LLM" : "Instant Parser"}
          </span>
        )}
      </div>

      {!hasAny ? (
        <div className="py-8 text-center text-[13px] text-[#5f6672] dark:text-[#a8a8a8]">
          Upload a PDF resume or pick a sample candidate on the left to watch canonical facts appear live.
        </div>
      ) : (
        <div className="mt-4 space-y-4 text-[13px]">
          {/* From Resume: Education */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5f6672] dark:text-[#a8a8a8]">
              <GraduationCap className="h-3.5 w-3.5" />
              From your resume
            </div>
            <div className="rounded-[10px] bg-[#f3f5f8] p-3 space-y-1 dark:bg-[#1b1f2a]">
              <div>
                <span className="text-[#5f6672] dark:text-[#a8a8a8]">School: </span>
                <span className="font-semibold text-[#14171c] dark:text-white">
                  {facts.school || "Not specified"}
                  {facts.graduationYear ? ` (${facts.graduationYear})` : ""}
                </span>
              </div>
              {facts.degreeMajor && (
                <div>
                  <span className="text-[#5f6672] dark:text-[#a8a8a8]">Major: </span>
                  <span className="font-medium text-[#14171c] dark:text-[#f5f5f5]">{facts.degreeMajor}</span>
                </div>
              )}
            </div>
          </div>

          {/* From Answers: Geography */}
          {(facts.hometown || facts.highSchool) && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5f6672] dark:text-[#a8a8a8]">
                <MapPin className="h-3.5 w-3.5" />
                From your answers
              </div>
              <div className="rounded-[10px] bg-[#f3f5f8] p-3 space-y-1 dark:bg-[#1b1f2a]">
                {facts.hometown && (
                  <div>
                    <span className="text-[#5f6672] dark:text-[#a8a8a8]">Hometown: </span>
                    <span className="font-semibold text-[#14171c] dark:text-white">{facts.hometown}</span>
                  </div>
                )}
                {facts.highSchool && (
                  <div>
                    <span className="text-[#5f6672] dark:text-[#a8a8a8]">High school: </span>
                    <span className="font-medium text-[#14171c] dark:text-[#f5f5f5]">{facts.highSchool}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Niche Engineering Stack */}
          {facts.nicheTech && facts.nicheTech.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5f6672] dark:text-[#a8a8a8]">
                <Cpu className="h-3.5 w-3.5" />
                High-signal stack (routine filtered)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {facts.nicheTech.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-md bg-[#e9edff] px-2.5 py-1 text-[11.5px] font-semibold text-[#0032ff] dark:bg-[#172452] dark:text-[#9db1ff]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Extracted Projects */}
          {facts.projects && facts.projects.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5f6672] dark:text-[#a8a8a8]">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" />
                Proof-of-Work Projects
              </div>
              <ul className="space-y-2">
                {facts.projects.slice(0, 3).map((proj) => (
                  <li
                    key={proj.name}
                    className="rounded-[10px] border border-[#e6e9ee] p-2.5 text-[12px] dark:border-[#2a2a2a]"
                  >
                    <div className="font-semibold text-[#14171c] dark:text-white">{proj.name}</div>
                    <div className="mt-0.5 text-[#5f6672] dark:text-[#a8a8a8]">{proj.oneLineFact}</div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Clubs & Communities */}
          {(facts.clubsAndLeadership?.length || facts.hobbiesAndActivities?.length || outsideWorkBio) && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5f6672] dark:text-[#a8a8a8]">
                <Tag className="h-3.5 w-3.5" />
                Clubs, Cohorts &amp; Interests
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[...(facts.clubsAndLeadership || []), ...(facts.hobbiesAndActivities || [])].map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-[#e6e9ee] bg-[#eef1f5] px-2.5 py-0.5 text-[11.5px] font-medium text-[#14171c] dark:border-[#2a2a2a] dark:bg-[#1b1f2a] dark:text-[#f5f5f5]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
