import { create } from "zustand";
import { blocksToPixels, resizeKeepCenter, snapPxToGrid } from "./geometry";

// Zoom bounds
export const MIN_ZOOM = 0.1;
export const MAX_ZOOM = 8;

// Camera type
export type Camera = {
  zoom: number;
  panX: number;
  panY: number;
};

// Shape type
export type RectShape = {
  id: string;
  type: "rect";
  gridX: number;
  gridY: number;
  widthBlocks: number;
  heightBlocks: number;
};

// Mode
export type Mode = "idle" | "placingRect";

// Drag interaction (shape drag) - now stores world coords
export type DragInteraction = {
  type: "dragging";
  id: string;
  pointerId: number;
  startWx: number;
  startWy: number;
  startGridX: number;
  startGridY: number;
};

// Pan interaction (canvas pan)
export type PanInteraction = {
  type: "panning";
  pointerId: number;
  startMx: number;
  startMy: number;
  startPanX: number;
  startPanY: number;
};

export type Interaction = DragInteraction | PanInteraction | null;

// App state
export type CanvasState = {
  mode: Mode;
  shapes: RectShape[];
  selectedId: string | null;
  interaction: Interaction;
  camera: Camera;
  spaceDown: boolean;
};

// Actions
export type CanvasActions = {
  // Mode
  enterPlaceRect: () => void;
  cancelPlaceRect: () => void;
  // Shape
  placeRect: (worldX: number, worldY: number) => void;
  selectShape: (id: string | null) => void;
  // Shape drag
  startDrag: (
    id: string,
    pointerId: number,
    startWx: number,
    startWy: number
  ) => void;
  updateDrag: (dxGrid: number, dyGrid: number) => void;
  endDrag: () => void;
  // Shape resize
  updateRectBlocks: (
    id: string,
    widthBlocks?: number,
    heightBlocks?: number
  ) => void;
  deleteSelected: () => void;
  // Camera pan
  setSpaceDown: (isDown: boolean) => void;
  startPan: (pointerId: number, mx: number, my: number) => void;
  updatePan: (mx: number, my: number) => void;
  endPan: () => void;
  panBy: (dx: number, dy: number) => void;
  // Camera zoom
  zoomAt: (mx: number, my: number, factor: number) => void;
};

// Generate unique ID
function generateId(): string {
  return `shape-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

// Clamp helper
function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

// Store
export const useCanvasStore = create<CanvasState & CanvasActions>(
  (set, get) => ({
    // Initial state
    mode: "idle",
    shapes: [],
    selectedId: null,
    interaction: null,
    camera: { zoom: 1, panX: 0, panY: 0 },
    spaceDown: false,

    // Mode actions
    enterPlaceRect: () => {
      set({ mode: "placingRect" });
    },

    cancelPlaceRect: () => {
      set({ mode: "idle" });
    },

    // Shape actions
    placeRect: (worldX, worldY) => {
      const widthBlocks = 10;
      const heightBlocks = 10;
      const widthPx = blocksToPixels(widthBlocks);
      const heightPx = blocksToPixels(heightBlocks);

      // Center anchored placement (world coords)
      const xRaw = worldX - widthPx / 2;
      const yRaw = worldY - heightPx / 2;

      // Snap to grid
      const gridX = snapPxToGrid(xRaw);
      const gridY = snapPxToGrid(yRaw);

      const newShape: RectShape = {
        id: generateId(),
        type: "rect",
        gridX,
        gridY,
        widthBlocks,
        heightBlocks,
      };

      set((state) => ({
        shapes: [...state.shapes, newShape],
        selectedId: newShape.id,
        mode: "idle",
      }));
    },

    selectShape: (id) => {
      set({ selectedId: id });
    },

    // Shape drag actions (now uses world coords)
    startDrag: (id, pointerId, startWx, startWy) => {
      const shape = get().shapes.find((s) => s.id === id);
      if (!shape) {
        return;
      }

      set({
        interaction: {
          type: "dragging",
          id,
          pointerId,
          startWx,
          startWy,
          startGridX: shape.gridX,
          startGridY: shape.gridY,
        },
      });
    },

    updateDrag: (dxGrid, dyGrid) => {
      const interaction = get().interaction;
      if (interaction?.type !== "dragging") {
        return;
      }

      set((state) => ({
        shapes: state.shapes.map((shape) => {
          if (shape.id !== interaction.id) {
            return shape;
          }
          return {
            ...shape,
            gridX: interaction.startGridX + dxGrid,
            gridY: interaction.startGridY + dyGrid,
          };
        }),
      }));
    },

    endDrag: () => {
      set({ interaction: null });
    },

    updateRectBlocks: (id, widthBlocks, heightBlocks) => {
      set((state) => ({
        shapes: state.shapes.map((shape) => {
          if (shape.id !== id) {
            return shape;
          }

          const nextWidthBlocks = widthBlocks ?? shape.widthBlocks;
          const nextHeightBlocks = heightBlocks ?? shape.heightBlocks;

          // Clamp to minimum 1
          const wB = Math.max(1, nextWidthBlocks);
          const hB = Math.max(1, nextHeightBlocks);

          // Keep center fixed
          const { gridX, gridY } = resizeKeepCenter(
            shape.gridX,
            shape.gridY,
            shape.widthBlocks,
            shape.heightBlocks,
            wB,
            hB
          );

          return {
            ...shape,
            gridX,
            gridY,
            widthBlocks: wB,
            heightBlocks: hB,
          };
        }),
      }));
    },

    deleteSelected: () => {
      const selectedId = get().selectedId;
      if (!selectedId) {
        return;
      }

      set((state) => ({
        shapes: state.shapes.filter((s) => s.id !== selectedId),
        selectedId: null,
      }));
    },

    // Camera pan actions
    setSpaceDown: (isDown) => {
      set({ spaceDown: isDown });
    },

    startPan: (pointerId, mx, my) => {
      const { camera } = get();
      set({
        interaction: {
          type: "panning",
          pointerId,
          startMx: mx,
          startMy: my,
          startPanX: camera.panX,
          startPanY: camera.panY,
        },
      });
    },

    updatePan: (mx, my) => {
      const interaction = get().interaction;
      if (interaction?.type !== "panning") {
        return;
      }

      const dx = mx - interaction.startMx;
      const dy = my - interaction.startMy;

      set({
        camera: {
          ...get().camera,
          panX: interaction.startPanX + dx,
          panY: interaction.startPanY + dy,
        },
      });
    },

    endPan: () => {
      set({ interaction: null });
    },

    panBy: (dx, dy) => {
      set((state) => ({
        camera: {
          ...state.camera,
          panX: state.camera.panX - dx,
          panY: state.camera.panY - dy,
        },
      }));
    },

    // Camera zoom action (anchor at cursor)
    zoomAt: (mx, my, factor) => {
      const { camera } = get();
      const { zoom, panX, panY } = camera;

      // World point under cursor before zoom
      const wx = (mx - panX) / zoom;
      const wy = (my - panY) / zoom;

      // Compute new zoom
      const nextZoom = clamp(zoom * factor, MIN_ZOOM, MAX_ZOOM);

      // Recompute pan so world point stays under cursor
      const nextPanX = mx - wx * nextZoom;
      const nextPanY = my - wy * nextZoom;

      set({
        camera: {
          zoom: nextZoom,
          panX: nextPanX,
          panY: nextPanY,
        },
      });
    },
  })
);

// Selector for selected shape
export function useSelectedShape(): RectShape | null {
  return useCanvasStore((state) => {
    if (!state.selectedId) {
      return null;
    }
    return state.shapes.find((s) => s.id === state.selectedId) ?? null;
  });
}
