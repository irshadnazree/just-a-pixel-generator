// Grid constants
export const BLOCK_SIZE_PX = 10;
export const BLOCK_GAP_PX = 2;
export const PITCH_PX = BLOCK_SIZE_PX + BLOCK_GAP_PX; // 12
export const EDGE_BAND_PX = PITCH_PX; // 12

// Camera type (duplicated here to avoid circular imports)
export type Camera = {
  zoom: number;
  panX: number;
  panY: number;
};

// Bounding box type
export type BBox = {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
};

// Convert block count to pixel span
export function blocksToPixels(blocks: number): number {
  return blocks * BLOCK_SIZE_PX + (blocks - 1) * BLOCK_GAP_PX;
}

// Convert grid coordinate to pixel coordinate
export function gridToPx(grid: number): number {
  return grid * PITCH_PX;
}

// Snap a pixel coordinate to grid units (returns integer grid coordinate)
export function snapPxToGrid(px: number): number {
  return Math.round(px / PITCH_PX);
}

// Compute bounding box in pixels from shape grid position and block size
export function shapeToBBoxPx(
  gridX: number,
  gridY: number,
  widthBlocks: number,
  heightBlocks: number
): BBox {
  const left = gridX * PITCH_PX;
  const top = gridY * PITCH_PX;
  const width = blocksToPixels(widthBlocks);
  const height = blocksToPixels(heightBlocks);
  return {
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
  };
}

// Hit test: is point (mx, my) inside bounding box?
export function hitTestBBox(mx: number, my: number, bbox: BBox): boolean {
  return (
    mx >= bbox.left && mx <= bbox.right && my >= bbox.top && my <= bbox.bottom
  );
}

// Is the point within the edge band (for drag activation)?
export function isEdgeHit(
  mx: number,
  my: number,
  bbox: BBox,
  edgeBandPx: number = EDGE_BAND_PX
): boolean {
  const dLeft = mx - bbox.left;
  const dRight = bbox.right - mx;
  const dTop = my - bbox.top;
  const dBottom = bbox.bottom - my;
  const d = Math.min(dLeft, dRight, dTop, dBottom);
  return d <= edgeBandPx;
}

// Get mouse position in canvas CSS px from pointer event
export function getMousePx(
  canvas: HTMLCanvasElement,
  e: PointerEvent | React.PointerEvent
): { mx: number; my: number } {
  const rect = canvas.getBoundingClientRect();
  return {
    mx: e.clientX - rect.left,
    my: e.clientY - rect.top,
  };
}

// Convert screen coordinates to world coordinates
export function screenToWorld(
  mx: number,
  my: number,
  camera: Camera
): { wx: number; wy: number } {
  return {
    wx: (mx - camera.panX) / camera.zoom,
    wy: (my - camera.panY) / camera.zoom,
  };
}

// Convert world coordinates to screen coordinates
export function worldToScreen(
  wx: number,
  wy: number,
  camera: Camera
): { mx: number; my: number } {
  return {
    mx: wx * camera.zoom + camera.panX,
    my: wy * camera.zoom + camera.panY,
  };
}

// Compute new grid position to keep center fixed after resize
export function resizeKeepCenter(
  currentGridX: number,
  currentGridY: number,
  currentWidthBlocks: number,
  currentHeightBlocks: number,
  nextWidthBlocks: number,
  nextHeightBlocks: number
): { gridX: number; gridY: number } {
  const oldWidthPx = blocksToPixels(currentWidthBlocks);
  const oldHeightPx = blocksToPixels(currentHeightBlocks);
  const oldXpx = currentGridX * PITCH_PX;
  const oldYpx = currentGridY * PITCH_PX;

  // Current center
  const cx = oldXpx + oldWidthPx / 2;
  const cy = oldYpx + oldHeightPx / 2;

  // New size in pixels
  const newWidthPx = blocksToPixels(nextWidthBlocks);
  const newHeightPx = blocksToPixels(nextHeightBlocks);

  // New top-left to keep center fixed
  const xRaw = cx - newWidthPx / 2;
  const yRaw = cy - newHeightPx / 2;

  // Snap to grid
  return {
    gridX: Math.round(xRaw / PITCH_PX),
    gridY: Math.round(yRaw / PITCH_PX),
  };
}
