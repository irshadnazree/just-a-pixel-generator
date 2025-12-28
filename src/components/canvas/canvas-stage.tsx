import { useCallback, useEffect, useRef, useState } from "react";
import {
  type BBox,
  BLOCK_SIZE_PX,
  blocksToPixels,
  EDGE_BAND_PX,
  getMousePx,
  hitTestBBox,
  isEdgeHit,
  PITCH_PX,
  shapeToBBoxPx,
} from "@/lib/canvas/geometry";
import { type RectShape, useCanvasStore } from "@/lib/canvas/store";

// Check if a block is on the perimeter of the shape
function isPerimeterBlock(
  row: number,
  col: number,
  widthBlocks: number,
  heightBlocks: number
): boolean {
  return (
    row === 0 ||
    row === heightBlocks - 1 ||
    col === 0 ||
    col === widthBlocks - 1
  );
}

// Render a single shape (filled blocks on perimeter only)
function renderShape(
  ctx: CanvasRenderingContext2D,
  shape: RectShape,
  isSelected: boolean
) {
  const xPx = shape.gridX * PITCH_PX;
  const yPx = shape.gridY * PITCH_PX;

  // Draw filled blocks only on the perimeter (outer outline)
  ctx.fillStyle = "var(--primary)";
  for (let row = 0; row < shape.heightBlocks; row++) {
    for (let col = 0; col < shape.widthBlocks; col++) {
      if (isPerimeterBlock(row, col, shape.widthBlocks, shape.heightBlocks)) {
        const cellX = xPx + col * PITCH_PX;
        const cellY = yPx + row * PITCH_PX;
        ctx.fillRect(cellX, cellY, BLOCK_SIZE_PX, BLOCK_SIZE_PX);
      }
    }
  }

  // Selection outline (dashed, around bounding box)
  if (isSelected) {
    const widthPx = blocksToPixels(shape.widthBlocks);
    const heightPx = blocksToPixels(shape.heightBlocks);
    ctx.strokeStyle = "var(--text)";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.strokeRect(xPx - 2, yPx - 2, widthPx + 4, heightPx + 4);
    ctx.setLineDash([]);
  }
}

// Render all shapes
function renderScene(
  ctx: CanvasRenderingContext2D,
  shapes: RectShape[],
  selectedId: string | null,
  width: number,
  height: number
) {
  ctx.clearRect(0, 0, width, height);

  for (const shape of shapes) {
    renderShape(ctx, shape, shape.id === selectedId);
  }
}

export function CanvasStage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });

  // Store state
  const mode = useCanvasStore((s) => s.mode);
  const shapes = useCanvasStore((s) => s.shapes);
  const selectedId = useCanvasStore((s) => s.selectedId);
  const interaction = useCanvasStore((s) => s.interaction);

  // Store actions
  const placeRect = useCanvasStore((s) => s.placeRect);
  const selectShape = useCanvasStore((s) => s.selectShape);
  const startDrag = useCanvasStore((s) => s.startDrag);
  const updateDrag = useCanvasStore((s) => s.updateDrag);
  const endDrag = useCanvasStore((s) => s.endDrag);

  // Responsive canvas sizing with DPR
  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) {
        return;
      }

      const { width, height } = entry.contentRect;
      setCanvasSize({ width, height });

      const canvas = canvasRef.current;
      if (!canvas) {
        return;
      }

      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    });

    resizeObserver.observe(container);
    return () => {
      resizeObserver.disconnect();
    };
  }, []);

  // Render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }

    renderScene(ctx, shapes, selectedId, canvasSize.width, canvasSize.height);
  }, [shapes, selectedId, canvasSize]);

  // Find topmost hit shape
  const findTopmostHit = useCallback(
    (mx: number, my: number): { shape: RectShape; bbox: BBox } | null => {
      for (let i = shapes.length - 1; i >= 0; i--) {
        const shape = shapes[i];
        const bbox = shapeToBBoxPx(
          shape.gridX,
          shape.gridY,
          shape.widthBlocks,
          shape.heightBlocks
        );
        if (hitTestBBox(mx, my, bbox)) {
          return { shape, bbox };
        }
      }
      return null;
    },
    [shapes]
  );

  // Compute cursor
  const computeCursor = useCallback(
    (mx: number, my: number): string => {
      if (mode === "placingRect") {
        return "crosshair";
      }
      if (interaction?.type === "dragging") {
        return "move";
      }

      const hit = findTopmostHit(mx, my);
      if (!hit) {
        return "default";
      }

      const edgeHit = isEdgeHit(mx, my, hit.bbox, EDGE_BAND_PX);

      if (hit.shape.id === selectedId) {
        return "move";
      }
      if (edgeHit) {
        return "move";
      }
      return "pointer";
    },
    [mode, interaction, selectedId, findTopmostHit]
  );

  // Pointer down
  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        return;
      }

      const { mx, my } = getMousePx(canvas, e);

      // Placing mode: always place
      if (mode === "placingRect") {
        placeRect(mx, my);
        return;
      }

      // Idle mode: selection / drag
      const hit = findTopmostHit(mx, my);
      if (!hit) {
        selectShape(null);
        return;
      }

      const edgeHit = isEdgeHit(mx, my, hit.bbox, EDGE_BAND_PX);
      const isSelected = hit.shape.id === selectedId;

      if (!isSelected) {
        selectShape(hit.shape.id);

        // Edge activation: start drag immediately
        if (edgeHit) {
          canvas.setPointerCapture(e.pointerId);
          startDrag(hit.shape.id, e.pointerId, mx, my);
        }
        return;
      }

      // Selected shape: drag can start anywhere
      canvas.setPointerCapture(e.pointerId);
      startDrag(hit.shape.id, e.pointerId, mx, my);
    },
    [mode, selectedId, placeRect, selectShape, startDrag, findTopmostHit]
  );

  // Pointer move
  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        return;
      }

      const { mx, my } = getMousePx(canvas, e);

      // Update cursor
      const nextCursor = computeCursor(mx, my);
      if (canvas.style.cursor !== nextCursor) {
        canvas.style.cursor = nextCursor;
      }

      // Update drag
      if (interaction?.type === "dragging") {
        if (e.pointerId !== interaction.pointerId) {
          return;
        }

        const dxPx = mx - interaction.startMx;
        const dyPx = my - interaction.startMy;

        const dxGrid = Math.round(dxPx / PITCH_PX);
        const dyGrid = Math.round(dyPx / PITCH_PX);

        updateDrag(dxGrid, dyGrid);
      }
    },
    [interaction, computeCursor, updateDrag]
  );

  // Pointer up
  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        return;
      }

      if (interaction?.type !== "dragging") {
        return;
      }
      if (e.pointerId !== interaction.pointerId) {
        return;
      }

      endDrag();

      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    },
    [interaction, endDrag]
  );

  // Pointer leave
  const handlePointerLeave = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    if (interaction?.type === "dragging") {
      return;
    }
    canvas.style.cursor = "default";
  }, [interaction]);

  return (
    <div
      className="h-full w-full overflow-hidden bg-foreground"
      ref={containerRef}
    >
      <canvas
        onPointerCancel={handlePointerUp}
        onPointerDown={handlePointerDown}
        onPointerLeave={handlePointerLeave}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        ref={canvasRef}
      />
    </div>
  );
}
