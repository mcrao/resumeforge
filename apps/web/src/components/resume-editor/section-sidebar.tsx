"use client";

import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, FileText, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { SectionConfig, SectionId } from "./types";
import { estimatePageCount, pageCountLabel } from "./page-counter";
import { ResumeSchema } from "@resumeforge/shared";

interface SectionSidebarProps {
  sections: SectionConfig[];
  resume: ResumeSchema;
  template: "classic" | "compact";
  onSectionsChange: (sections: SectionConfig[]) => void;
}

function SortableSection({
  section,
  onToggle,
}: {
  section: SectionConfig;
  onToggle: (id: SectionId) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: section.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-center gap-2 py-2 px-2 rounded-md group select-none",
        isDragging ? "opacity-50 bg-slate-100" : "hover:bg-slate-50"
      )}
    >
      {/* Drag handle */}
      <button
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing text-slate-300 hover:text-slate-500 flex-shrink-0"
      >
        <GripVertical className="w-4 h-4" />
      </button>

      {/* Checkbox or lock */}
      {section.required ? (
        <Lock className="w-3.5 h-3.5 text-slate-300 flex-shrink-0" />
      ) : (
        <input
          type="checkbox"
          checked={section.enabled}
          onChange={() => onToggle(section.id)}
          className="w-3.5 h-3.5 rounded accent-blue-600 cursor-pointer flex-shrink-0"
        />
      )}

      <span
        className={cn(
          "text-sm flex-1",
          section.enabled ? "text-slate-800 font-medium" : "text-slate-400"
        )}
      >
        {section.label}
      </span>
    </div>
  );
}

export function SectionSidebar({
  sections,
  resume,
  template,
  onSectionsChange,
}: SectionSidebarProps) {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIdx = sections.findIndex((s) => s.id === active.id);
      const newIdx = sections.findIndex((s) => s.id === over.id);
      onSectionsChange(arrayMove(sections, oldIdx, newIdx));
    }
  };

  const toggleSection = (id: SectionId) => {
    onSectionsChange(
      sections.map((s) => (s.id === id && !s.required ? { ...s, enabled: !s.enabled } : s))
    );
  };

  const pageCount = estimatePageCount(resume, sections, template);
  const { label, ok } = pageCountLabel(pageCount);

  return (
    <div className="w-52 flex-shrink-0 flex flex-col gap-1">
      {/* Header */}
      <div className="flex items-center gap-1.5 mb-2">
        <FileText className="w-4 h-4 text-slate-500" />
        <span className="text-sm font-semibold text-slate-700">Sections</span>
      </div>

      {/* Sortable section list */}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
          {sections.map((section) => (
            <SortableSection key={section.id} section={section} onToggle={toggleSection} />
          ))}
        </SortableContext>
      </DndContext>

      {/* Help text */}
      <p className="text-xs text-slate-400 mt-2 px-2">
        <Lock className="w-3 h-3 inline mr-1" />
        Locked sections are required for ATS.
      </p>

      {/* Page count indicator */}
      <div
        className={cn(
          "mt-4 mx-2 px-3 py-2.5 rounded-lg border text-sm font-medium",
          ok
            ? "bg-green-50 border-green-200 text-green-800"
            : "bg-amber-50 border-amber-200 text-amber-800"
        )}
      >
        <div className="flex items-center justify-between">
          <span>Estimated</span>
          <span className="font-bold">{label}</span>
        </div>
        {!ok && (
          <p className="text-xs font-normal mt-1 text-amber-700">
            Disable sections or use Compact template to fit 1 page.
          </p>
        )}
      </div>
    </div>
  );
}
