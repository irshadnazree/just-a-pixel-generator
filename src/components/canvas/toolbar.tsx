import { useCanvasStore } from "@/lib/canvas/store";

function SquareIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="currentColor"
      height="16"
      viewBox="0 0 256 256"
      width="16"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M208,28H48A20,20,0,0,0,28,48V208a20,20,0,0,0,20,20H208a20,20,0,0,0,20-20V48A20,20,0,0,0,208,28Zm-4,176H52V52H204Z" />
    </svg>
  );
}

export function Toolbar() {
  const mode = useCanvasStore((s) => s.mode);
  const enterPlaceRect = useCanvasStore((s) => s.enterPlaceRect);
  const cancelPlaceRect = useCanvasStore((s) => s.cancelPlaceRect);

  const isPlacing = mode === "placingRect";

  const handleAddRectClick = () => {
    if (isPlacing) {
      cancelPlaceRect();
    } else {
      enterPlaceRect();
    }
  };

  return (
    <div className="flex items-center gap-2 border-foreground border-b bg-background px-4 py-2">
      <button
        className={`flex cursor-pointer items-center gap-2 rounded px-3 py-1.5 text-sm transition-colors ${
          isPlacing
            ? "bg-primary text-foreground"
            : "bg-foreground text-text hover:bg-foreground/80"
        }`}
        onClick={handleAddRectClick}
        type="button"
      >
        <SquareIcon />
        {isPlacing ? "Cancel" : "Add Rectangle"}
      </button>

      {isPlacing && (
        <span className="text-sm text-text/60">Click on canvas to place</span>
      )}
    </div>
  );
}
