"use client";

import { useState } from "react";
import {
  DndContext,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { Calendar, CheckCircle2, Clock, Loader2, Mail, Reply, Sparkles } from "lucide-react";

export interface PipelineCardItem {
  id: string;
  rank: number;
  totalScore: number;
  primaryTie: string | null;
  pipelineStage: string;
  followUpStep: number;
  lastContactedAt: string | null;
  founder: {
    id: string;
    fullName: string;
    roleTitle: string;
    email: string | null;
  };
  startup: {
    name: string;
    sector: string;
    stage: string;
    city: string;
  };
}

interface KanbanColumnDef {
  id: string;
  label: string;
  targetStage: string;
  matchesStages: string[];
  accent: string;
}

const COLUMNS: KanbanColumnDef[] = [
  {
    id: "col-draft",
    label: "Draft",
    targetStage: "DRAFTED",
    matchesStages: ["DISCOVERED", "READY_TO_PITCH", "DRAFTED"],
    accent: "border-t-[#5f6672]",
  },
  {
    id: "col-scheduled",
    label: "Scheduled",
    targetStage: "SCHEDULED",
    matchesStages: ["SCHEDULED"],
    accent: "border-t-[#a8720d]",
  },
  {
    id: "col-sent",
    label: "Sent",
    targetStage: "SENT",
    matchesStages: ["SENT", "TEST_SENT"],
    accent: "border-t-[#0032ff]",
  },
  {
    id: "col-followup",
    label: "Follow-up D7/14/21",
    targetStage: "FOLLOWUP_D7",
    matchesStages: ["FOLLOWUP_D7", "FOLLOWUP_D14", "FOLLOWUP_D21"],
    accent: "border-t-[#2748ff]",
  },
  {
    id: "col-replied",
    label: "Replied",
    targetStage: "REPLIED",
    matchesStages: ["REPLIED"],
    accent: "border-t-[#059669]",
  },
  {
    id: "col-meeting",
    label: "Meeting",
    targetStage: "MEETING_BOOKED",
    matchesStages: ["MEETING_BOOKED"],
    accent: "border-t-[#059669]",
  },
  {
    id: "col-completed",
    label: "Completed",
    targetStage: "COMPLETED",
    matchesStages: ["COMPLETED", "ARCHIVED", "BOUNCED", "OPTED_OUT"],
    accent: "border-t-[#99a0ab]",
  },
];

function DraggableCard({
  item,
  onMoveStage,
}: {
  item: PipelineCardItem;
  onMoveStage: (matchId: string, nextStage: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: item.id,
  });

  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={`rounded-[11px] border border-[#e6e9ee] bg-white p-3 shadow-xs transition-shadow cursor-grab active:cursor-grabbing dark:border-[#2a2a2a] dark:bg-[#111111] ${
        isDragging ? "opacity-80 ring-2 ring-[#0032ff] z-50" : "hover:border-[#cfd5dd]"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="font-semibold text-[13px] text-[#14171c] dark:text-white truncate">
            {item.founder.fullName}
          </div>
          <div className="text-[11.5px] text-[#5f6672] dark:text-[#a8a8a8] truncate">
            {item.startup.name} · {item.startup.stage}
          </div>
        </div>
        <span className="font-mono text-[10.5px] font-semibold text-[#5f6672] dark:text-[#a8a8a8] tnum">
          #{item.rank || "-"}
        </span>
      </div>

      {item.primaryTie && (
        <div className="mt-2 inline-block rounded-full bg-[#e9edff] px-2 py-0.5 text-[10.5px] font-semibold text-[#0032ff] dark:bg-[#172452] dark:text-[#9db1ff]">
          • {item.primaryTie}
        </div>
      )}

      <div
        className="mt-2.5 flex items-center justify-between gap-1 border-t border-[#e6e9ee] pt-2 text-[11px] dark:border-[#2a2a2a]"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <span className="font-mono text-[#5f6672] dark:text-[#a8a8a8] truncate">
          {item.pipelineStage}
        </span>
        <div className="flex items-center gap-1">
          {item.pipelineStage !== "REPLIED" && (
            <button
              type="button"
              onClick={() => onMoveStage(item.id, "REPLIED")}
              className="rounded bg-[#ecfdf5] px-1.5 py-0.5 font-semibold text-[#059669] hover:bg-[#d1fae5] dark:bg-[#06281e] dark:text-[#34d399] cursor-pointer"
              title="Mark as Replied (halts follow-ups)"
            >
              Replied
            </button>
          )}
          {item.pipelineStage !== "MEETING_BOOKED" && (
            <button
              type="button"
              onClick={() => onMoveStage(item.id, "MEETING_BOOKED")}
              className="rounded bg-[#e9edff] px-1.5 py-0.5 font-semibold text-[#0032ff] hover:bg-[#dbe2ff] dark:bg-[#172452] dark:text-[#9db1ff] cursor-pointer"
              title="Move to Meeting"
            >
              Call
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function DroppableColumn({
  col,
  items,
  onMoveStage,
}: {
  col: KanbanColumnDef;
  items: PipelineCardItem[];
  onMoveStage: (matchId: string, nextStage: string) => void;
}) {
  const { isOver, setNodeRef } = useDroppable({ id: col.id });

  return (
    <div
      ref={setNodeRef}
      className={`flex min-h-[460px] w-[260px] shrink-0 flex-col rounded-[14px] border border-[#e6e9ee] border-t-[3px] ${col.accent} bg-[#f3f5f8]/70 p-3 transition-colors dark:border-[#2a2a2a] dark:bg-[#1b1f2a]/50 ${
        isOver ? "ring-2 ring-[#0032ff] bg-[#e9edff]/40 dark:bg-[#172452]/40" : ""
      }`}
    >
      <div className="mb-3 flex items-center justify-between">
        <span className="text-[13px] font-semibold text-[#14171c] dark:text-white">{col.label}</span>
        <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-[#5f6672] tnum dark:bg-[#111111] dark:text-[#a8a8a8]">
          {items.length}
        </span>
      </div>

      <div className="space-y-2.5">
        {items.map((item) => (
          <DraggableCard key={item.id} item={item} onMoveStage={onMoveStage} />
        ))}
      </div>
    </div>
  );
}

export function KanbanBoardClient({ initialItems }: { initialItems: PipelineCardItem[] }) {
  const [items, setItems] = useState<PipelineCardItem[]>(initialItems);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [simulating, setSimulating] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  );

  const moveStage = async (matchId: string, nextStage: string) => {
    setItems((prev) =>
      prev.map((it) => (it.id === matchId ? { ...it, pipelineStage: nextStage } : it))
    );

    const res = await fetch("/api/pipeline", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ matchId, nextStage }),
    });
    if (!res.ok) {
      const fresh = await fetch("/api/pipeline");
      const data = (await fresh.json()) as { items?: PipelineCardItem[] };
      if (data.items) setItems(data.items);
      setBanner("Could not update stage — reverted to saved pipeline state.");
    } else {
      setBanner(`Updated stage to ${nextStage} and logged OutreachEvent.`);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const targetCol = COLUMNS.find((c) => c.id === String(over.id));
    if (!targetCol) return;
    const dragged = items.find((i) => i.id === String(active.id));
    if (!dragged || targetCol.matchesStages.includes(dragged.pipelineStage)) return;
    void moveStage(dragged.id, targetCol.targetStage);
  };

  const handleSimulateDay7 = async () => {
    setSimulating(true);
    setBanner(null);
    try {
      const res = await fetch("/api/drafts/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draftId: "sim", action: "simulate_followups" }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        simulation?: { processedCount: number; dispatchedCount: number };
      };
      if (data.ok && data.simulation) {
        const fresh = await fetch("/api/pipeline");
        const pData = (await fresh.json()) as { items?: PipelineCardItem[] };
        if (pData.items) setItems(pData.items);
        setBanner(
          `Time-travel (+7 days) executed: ${data.simulation.processedCount} due follow-ups processed, ${data.simulation.dispatchedCount} threaded emails sent via Safe-Send.`
        );
      }
    } finally {
      setSimulating(false);
    }
  };

  const visibleItems =
    statusFilter === "ALL"
      ? items
      : items.filter((i) => i.pipelineStage === statusFilter);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="rounded-full bg-[#e9edff] px-2.5 py-0.5 text-[11px] font-semibold text-[#0032ff] dark:bg-[#172452] dark:text-[#9db1ff]">
            @dnd-kit CRM &amp; Day 7/14/21 Cadence
          </span>
          <h1 className="mt-1 font-serif text-[30px] font-semibold text-[#14171c] dark:text-[#f5f5f5]">
            Pipeline
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-[9px] border border-[#e6e9ee] bg-white px-3 py-2 text-[12.5px] font-medium text-[#14171c] dark:border-[#2a2a2a] dark:bg-[#111111] dark:text-white"
          >
            <option value="ALL">All Stages ({items.length})</option>
            {["DRAFTED", "SCHEDULED", "SENT", "FOLLOWUP_D7", "FOLLOWUP_D14", "FOLLOWUP_D21", "REPLIED", "MEETING_BOOKED", "COMPLETED", "BOUNCED"].map(
              (st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              )
            )}
          </select>

          <button
            type="button"
            onClick={() => void handleSimulateDay7()}
            disabled={simulating}
            className="inline-flex items-center gap-1.5 rounded-[9px] bg-[#0032ff] px-3.5 py-2 text-[12.5px] font-semibold text-white hover:bg-[#0028cc] disabled:opacity-60 cursor-pointer"
          >
            {simulating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Clock className="h-3.5 w-3.5" />}
            <span>Simulate +7d Follow-ups</span>
          </button>
        </div>
      </div>

      {banner && (
        <div className="rounded-[10px] border border-[#059669]/30 bg-[#ecfdf5] px-4 py-2.5 text-[13px] font-medium text-[#059669] dark:bg-[#06281e] dark:text-[#34d399]">
          {banner}
        </div>
      )}

      <div className="flex items-center gap-4 text-[12px] text-[#5f6672] dark:text-[#a8a8a8]">
        <span className="inline-flex items-center gap-1">
          <Mail className="h-3.5 w-3.5" /> Drag any card across columns to update stage
        </span>
        <span className="inline-flex items-center gap-1">
          <Reply className="h-3.5 w-3.5" /> Moving out of Sent/Follow-up automatically halts pending Day 7/14/21 nudges
        </span>
      </div>

      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        <div className="flex gap-3.5 overflow-x-auto pb-4">
          {COLUMNS.map((col) => (
            <DroppableColumn
              key={col.id}
              col={col}
              items={visibleItems.filter((i) => col.matchesStages.includes(i.pipelineStage))}
              onMoveStage={(id, st) => void moveStage(id, st)}
            />
          ))}
        </div>
      </DndContext>
    </div>
  );
}
