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
  screenToWorld,
  shapeToBBoxPx,
} from "@/lib/canvas/geometry";
import {
  type Interaction,
  type RectShape,
  useCanvasStore,
} from "@/lib/canvas/store";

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

// Render a single shape (filled blocks on perimeter only) - in world coords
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

// Render all shapes (in world coords - camera transform applied before calling)
function renderSceneWorld(
  ctx: CanvasRenderingContext2D,
  shapes: RectShape[],
  selectedId: string | null
) {
  for (const shape of shapes) {
    renderShape(ctx, shape, shape.id === selectedId);
  }
}

// Compute cursor for pan/space modes
function computePanCursor(
  spaceDown: boolean,
  interaction: Interaction
): string | null {
  if (spaceDown) {
    return interaction?.type === "panning" ? "grabbing" : "grab";
  }
  if (interaction?.type === "panning") {
    return "grabbing";
  }
  return null;
}

// Compute cursor for shape interactions
function computeShapeCursor(
  mode: string,
  interaction: Interaction,
  hit: { shape: RectShape; bbox: BBox } | null,
  selectedId: string | null,
  wx: number,
  wy: number
): string {
  if (mode === "placingRect") {
    return "crosshair";
  }
  if (interaction?.type === "dragging") {
    return "move";
  }
  if (!hit) {
    return "default";
  }

  const edgeHit = isEdgeHit(wx, wy, hit.bbox, EDGE_BAND_PX);
  if (hit.shape.id === selectedId || edgeHit) {
    return "move";
  }
  return "pointer";
}

// Handle pointerdown for panning (Space or middle mouse)
function handlePanPointerDown(
  canvas: HTMLCanvasElement,
  e: React.PointerEvent<HTMLCanvasElement>,
  mx: number,
  my: number,
  spaceDown: boolean,
  startPan: (pointerId: number, mx: number, my: number) => void
): boolean {
  if (spaceDown || e.button === 1) {
    canvas.setPointerCapture(e.pointerId);
    startPan(e.pointerId, mx, my);
    return true;
  }
  return false;
}

// Handle pointerdown for shape selection/drag
function handleShapePointerDown(
  canvas: HTMLCanvasElement,
  e: React.PointerEvent<HTMLCanvasElement>,
  wx: number,
  wy: number,
  hit: { shape: RectShape; bbox: BBox } | null,
  selectedId: string | null,
  selectShape: (id: string | null) => void,
  startDrag: (id: string, pointerId: number, wx: number, wy: number) => void
) {
  if (!hit) {
    selectShape(null);
    return;
  }

  const edgeHit = isEdgeHit(wx, wy, hit.bbox, EDGE_BAND_PX);
  const isSelected = hit.shape.id === selectedId;

  if (!isSelected) {
    selectShape(hit.shape.id);
    if (edgeHit) {
      canvas.setPointerCapture(e.pointerId);
      startDrag(hit.shape.id, e.pointerId, wx, wy);
    }
    return;
  }

  canvas.setPointerCapture(e.pointerId);
  startDrag(hit.shape.id, e.pointerId, wx, wy);
}

export function CanvasStage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });

  // Track last mouse position for immediate cursor updates
  const lastMousePos = useRef({ mx: 0, my: 0 });

  // Store state
  const mode = useCanvasStore((s) => s.mode);
  const shapes = useCanvasStore((s) => s.shapes);
  const selectedId = useCanvasStore((s) => s.selectedId);
  const interaction = useCanvasStore((s) => s.interaction);
  const camera = useCanvasStore((s) => s.camera);
  const spaceDown = useCanvasStore((s) => s.spaceDown);

  // Store actions
  const placeRect = useCanvasStore((s) => s.placeRect);
  const selectShape = useCanvasStore((s) => s.selectShape);
  const startDrag = useCanvasStore((s) => s.startDrag);
  const updateDrag = useCanvasStore((s) => s.updateDrag);
  const endDrag = useCanvasStore((s) => s.endDrag);
  const startPan = useCanvasStore((s) => s.startPan);
  const updatePan = useCanvasStore((s) => s.updatePan);
  const endPan = useCanvasStore((s) => s.endPan);
  const panBy = useCanvasStore((s) => s.panBy);
  const zoomAt = useCanvasStore((s) => s.zoomAt);

  // Responsive canvas sizing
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
    });

    resizeObserver.observe(container);
    return () => {
      resizeObserver.disconnect();
    };
  }, []);

  // Render loop with camera transform
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }

    const dpr = window.devicePixelRatio || 1;
    const { width, height } = canvasSize;

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    // Clear in screen space
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    // Apply camera transform
    ctx.setTransform(
      dpr * camera.zoom,
      0,
      0,
      dpr * camera.zoom,
      dpr * camera.panX,
      dpr * camera.panY
    );

    renderSceneWorld(ctx, shapes, selectedId);
  }, [shapes, selectedId, canvasSize, camera]);

  // Find topmost hit shape (using world coords)
  const findTopmostHit = useCallback(
    (wx: number, wy: number): { shape: RectShape; bbox: BBox } | null => {
      for (let i = shapes.length - 1; i >= 0; i--) {
        const shape = shapes[i];
        const bbox = shapeToBBoxPx(
          shape.gridX,
          shape.gridY,
          shape.widthBlocks,
          shape.heightBlocks
        );
        if (hitTestBBox(wx, wy, bbox)) {
          return { shape, bbox };
        }
      }
      return null;
    },
    [shapes]
  );

  // Compute cursor
  const computeCursor = useCallback(
    (wx: number, wy: number): string => {
      const panCursor = computePanCursor(spaceDown, interaction);
      if (panCursor) {
        return panCursor;
      }

      const hit = findTopmostHit(wx, wy);
      return computeShapeCursor(mode, interaction, hit, selectedId, wx, wy);
    },
    [mode, interaction, selectedId, spaceDown, findTopmostHit]
  );

  // Pointer down
  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        return;
      }

      const { mx, my } = getMousePx(canvas, e);
      const { wx, wy } = screenToWorld(mx, my, camera);

      // Handle pan (Space or middle mouse)
      if (handlePanPointerDown(canvas, e, mx, my, spaceDown, startPan)) {
        return;
      }

      // Placing mode
      if (mode === "placingRect") {
        placeRect(wx, wy);
        return;
      }

      // Selection / drag
      const hit = findTopmostHit(wx, wy);
      handleShapePointerDown(
        canvas,
        e,
        wx,
        wy,
        hit,
        selectedId,
        selectShape,
        startDrag
      );
    },
    [
      mode,
      selectedId,
      camera,
      spaceDown,
      placeRect,
      selectShape,
      startDrag,
      startPan,
      findTopmostHit,
    ]
  );

  // Pointer move
  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        return;
      }

      const { mx, my } = getMousePx(canvas, e);
      const { wx, wy } = screenToWorld(mx, my, camera);

      // Track last mouse position for immediate cursor updates on space key
      lastMousePos.current = { mx, my };

      // Update cursor
      const nextCursor = computeCursor(wx, wy);
      if (canvas.style.cursor !== nextCursor) {
        canvas.style.cursor = nextCursor;
      }

      // Panning
      if (interaction?.type === "panning") {
        if (e.pointerId === interaction.pointerId) {
          updatePan(mx, my);
        }
        return;
      }

      // Shape drag
      if (
        interaction?.type === "dragging" &&
        e.pointerId === interaction.pointerId
      ) {
        const dxGrid = Math.round((wx - interaction.startWx) / PITCH_PX);
        const dyGrid = Math.round((wy - interaction.startWy) / PITCH_PX);
        updateDrag(dxGrid, dyGrid);
      }
    },
    [interaction, camera, computeCursor, updateDrag, updatePan]
  );

  // Immediate cursor update when spaceDown changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    // Use spaceDown to determine cursor directly for immediate feedback
    if (spaceDown) {
      canvas.style.cursor =
        interaction?.type === "panning" ? "grabbing" : "grab";
      return;
    }

    // Otherwise compute cursor from last known position
    const { mx, my } = lastMousePos.current;
    const { wx, wy } = screenToWorld(mx, my, camera);
    const nextCursor = computeCursor(wx, wy);
    canvas.style.cursor = nextCursor;
  }, [spaceDown, interaction, camera, computeCursor]);

  // Pointer up
  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        return;
      }

      const releaseCapture = () => {
        try {
          canvas.releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      };

      if (
        interaction?.type === "panning" &&
        e.pointerId === interaction.pointerId
      ) {
        endPan();
        releaseCapture();
        return;
      }

      if (
        interaction?.type === "dragging" &&
        e.pointerId === interaction.pointerId
      ) {
        endDrag();
        releaseCapture();
      }
    },
    [interaction, endDrag, endPan]
  );

  // Pointer leave
  const handlePointerLeave = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    if (interaction?.type === "dragging" || interaction?.type === "panning") {
      return;
    }
    canvas.style.cursor = "default";
  }, [interaction]);

  // Wheel handler for pan + pinch zoom
  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const handleWheel = (e: WheelEvent) => {
      if (interaction !== null) {
        return;
      }

      e.preventDefault();

      const canvas = canvasRef.current;
      if (!canvas) {
        return;
      }

      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      if (e.ctrlKey || e.metaKey) {
        const factor = Math.exp(-e.deltaY * 0.01);
        zoomAt(mx, my, factor);
        return;
      }

      panBy(e.deltaX, e.deltaY);
    };

    container.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      container.removeEventListener("wheel", handleWheel);
    };
  }, [interaction, panBy, zoomAt]);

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
