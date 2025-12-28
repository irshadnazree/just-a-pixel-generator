import { create } from "zustand";
import { blocksToPixels, resizeKeepCenter, snapPxToGrid } from "./geometry";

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

// Drag interaction
export type DragInteraction = {
  type: "dragging";
  id: string;
  pointerId: number;
  startMx: number;
  startMy: number;
  startGridX: number;
  startGridY: number;
};

export type Interaction = DragInteraction | null;

// App state
export type CanvasState = {
  mode: Mode;
  shapes: RectShape[];
  selectedId: string | null;
  interaction: Interaction;
};

// Actions
export type CanvasActions = {
  enterPlaceRect: () => void;
  cancelPlaceRect: () => void;
  placeRect: (xCenterPx: number, yCenterPx: number) => void;
  selectShape: (id: string | null) => void;
  startDrag: (
    id: string,
    pointerId: number,
    startMx: number,
    startMy: number
  ) => void;
  updateDrag: (dxGrid: number, dyGrid: number) => void;
  endDrag: () => void;
  updateRectBlocks: (
    id: string,
    widthBlocks?: number,
    heightBlocks?: number
  ) => void;
  deleteSelected: () => void;
};

// Generate unique ID
function generateId(): string {
  return `shape-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

// Store
export const useCanvasStore = create<CanvasState & CanvasActions>(
  (set, get) => ({
    // Initial state
    mode: "idle",
    shapes: [],
    selectedId: null,
    interaction: null,

    // Actions
    enterPlaceRect: () => {
      set({ mode: "placingRect" });
    },

    cancelPlaceRect: () => {
      set({ mode: "idle" });
    },

    placeRect: (xCenterPx, yCenterPx) => {
      const widthBlocks = 10;
      const heightBlocks = 10;
      const widthPx = blocksToPixels(widthBlocks);
      const heightPx = blocksToPixels(heightBlocks);

      // Center anchored placement
      const xRaw = xCenterPx - widthPx / 2;
      const yRaw = yCenterPx - heightPx / 2;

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

    startDrag: (id, pointerId, startMx, startMy) => {
      const shape = get().shapes.find((s) => s.id === id);
      if (!shape) {
        return;
      }

      set({
        interaction: {
          type: "dragging",
          id,
          pointerId,
          startMx,
          startMy,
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
