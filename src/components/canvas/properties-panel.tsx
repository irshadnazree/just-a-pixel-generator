import { useEffect, useState } from "react";
import { useCanvasStore, useSelectedShape } from "@/lib/canvas/store";

// Regex for validating integer input (defined at module level)
const DIGITS_ONLY_REGEX = /^\d+$/;

export function PropertiesPanel() {
  const selectedShape = useSelectedShape();
  const updateRectBlocks = useCanvasStore((s) => s.updateRectBlocks);

  // Local input state for live typing
  const [widthText, setWidthText] = useState("");
  const [heightText, setHeightText] = useState("");

  // Sync local state when selection changes
  useEffect(() => {
    if (selectedShape) {
      setWidthText(String(selectedShape.widthBlocks));
      setHeightText(String(selectedShape.heightBlocks));
    } else {
      setWidthText("");
      setHeightText("");
    }
  }, [selectedShape]);

  // Handle width change
  const handleWidthChange = (value: string) => {
    setWidthText(value);

    // Only dispatch if valid integer >= 1
    if (DIGITS_ONLY_REGEX.test(value)) {
      const n = Number.parseInt(value, 10);
      if (n >= 1 && selectedShape) {
        updateRectBlocks(selectedShape.id, n, undefined);
      }
    }
  };

  // Handle height change
  const handleHeightChange = (value: string) => {
    setHeightText(value);

    // Only dispatch if valid integer >= 1
    if (DIGITS_ONLY_REGEX.test(value)) {
      const n = Number.parseInt(value, 10);
      if (n >= 1 && selectedShape) {
        updateRectBlocks(selectedShape.id, undefined, n);
      }
    }
  };

  // Handle blur: reset to model value if invalid
  const handleWidthBlur = () => {
    if (selectedShape) {
      setWidthText(String(selectedShape.widthBlocks));
    }
  };

  const handleHeightBlur = () => {
    if (selectedShape) {
      setHeightText(String(selectedShape.heightBlocks));
    }
  };

  if (!selectedShape) {
    return (
      <div className="fixed top-12 right-0 bottom-0 flex w-60 flex-col border-foreground border-l bg-background p-4">
        <h2 className="mb-4 font-semibold text-sm">Properties</h2>
        <p className="text-sm text-text/60">No selection</p>
      </div>
    );
  }

  return (
    <div className="fixed top-12 right-0 bottom-0 flex w-60 flex-col border-foreground border-l bg-background p-4">
      <h2 className="mb-4 font-semibold text-sm">Properties</h2>

      <div className="space-y-4">
        <div className="flex flex-col gap-1">
          <label className="text-text/60 text-xs" htmlFor="width-input">
            Width (blocks)
          </label>
          <input
            className="w-full border border-foreground bg-foreground px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-text/80"
            id="width-input"
            inputMode="numeric"
            onBlur={handleWidthBlur}
            onChange={(e) => handleWidthChange(e.target.value)}
            pattern="[0-9]*"
            type="text"
            value={widthText}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-text/60 text-xs" htmlFor="height-input">
            Height (blocks)
          </label>
          <input
            className="w-full border border-foreground bg-foreground px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-text/80"
            id="height-input"
            inputMode="numeric"
            onBlur={handleHeightBlur}
            onChange={(e) => handleHeightChange(e.target.value)}
            pattern="[0-9]*"
            type="text"
            value={heightText}
          />
        </div>

        <div className="border-foreground border-t pt-4">
          <p className="text-text/60 text-xs">
            Position: ({selectedShape.gridX}, {selectedShape.gridY})
          </p>
        </div>
      </div>
    </div>
  );
}
