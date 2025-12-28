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
  endDrag: () => void,
  endPan: () => void
) {
  if (mode === "placingRect") {
    cancelPlaceRect();
  }
  if (interactionType === "dragging") {
    endDrag();
  }
  if (interactionType === "panning") {
    endPan();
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
  const endPan = useCanvasStore((s) => s.endPan);
  const deleteSelected = useCanvasStore((s) => s.deleteSelected);
  const setSpaceDown = useCanvasStore((s) => s.setSpaceDown);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) {
        return;
      }

      // Space key for pan tool
      if (e.code === "Space") {
        e.preventDefault();
        setSpaceDown(true);
        return;
      }

      if (e.key === "Escape") {
        handleEscapeKey(
          mode,
          interaction?.type,
          cancelPlaceRect,
          endDrag,
          endPan
        );
        return;
      }

      if (e.key === "Delete" || e.key === "Backspace") {
        handleDeleteKey(selectedId, deleteSelected, e);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) {
        return;
      }

      // Release space key
      if (e.code === "Space") {
        setSpaceDown(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [
    mode,
    interaction,
    selectedId,
    cancelPlaceRect,
    endDrag,
    endPan,
    deleteSelected,
    setSpaceDown,
  ]);
}
