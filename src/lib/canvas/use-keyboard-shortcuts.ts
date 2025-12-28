import { useEffect } from "react";
import { useCanvasStore } from "@/lib/canvas/store";

function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) {
    return false;
  }
  if (el.isContentEditable) {
    return true;
  }
  const tag = el.tagName?.toLowerCase();
  return tag === "input" || tag === "textarea" || tag === "select";
}

function handleEscapeKey(
  mode: string,
  interactionType: string | undefined,
  cancelPlaceRect: () => void,
  endDrag: () => void
) {
  if (mode === "placingRect") {
    cancelPlaceRect();
  }
  if (interactionType === "dragging") {
    endDrag();
  }
}

function handleDeleteKey(
  selectedId: string | null,
  deleteSelected: () => void,
  e: KeyboardEvent
) {
  if (selectedId) {
    e.preventDefault();
    deleteSelected();
  }
}

export function useKeyboardShortcuts() {
  const mode = useCanvasStore((s) => s.mode);
  const interaction = useCanvasStore((s) => s.interaction);
  const selectedId = useCanvasStore((s) => s.selectedId);
  const cancelPlaceRect = useCanvasStore((s) => s.cancelPlaceRect);
  const endDrag = useCanvasStore((s) => s.endDrag);
  const deleteSelected = useCanvasStore((s) => s.deleteSelected);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) {
        return;
      }

      if (e.key === "Escape") {
        handleEscapeKey(mode, interaction?.type, cancelPlaceRect, endDrag);
        return;
      }

      if (e.key === "Delete" || e.key === "Backspace") {
        handleDeleteKey(selectedId, deleteSelected, e);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mode, interaction, selectedId, cancelPlaceRect, endDrag, deleteSelected]);
}
