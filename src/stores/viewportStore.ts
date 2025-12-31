'use client';

import { create } from 'zustand';

interface ViewportState {
  // Transform values
  x: number;
  y: number;
  scale: number;
  
  // Panning state
  isPanning: boolean;
  isSpacePressed: boolean;
  
  // Transition state (for board animations)
  isTransitioning: boolean;
  
  // Actions
  setPosition: (x: number, y: number) => void;
  setScale: (scale: number, centerX?: number, centerY?: number) => void;
  pan: (deltaX: number, deltaY: number) => void;
  zoom: (delta: number, centerX: number, centerY: number) => void;
  reset: () => void;
  
  // Panning controls
  startPanning: () => void;
  stopPanning: () => void;
  setSpacePressed: (pressed: boolean) => void;
  
  // Transitions
  setTransitioning: (transitioning: boolean) => void;
}

const MIN_SCALE = 0.1;
const MAX_SCALE = 5;

export const useViewportStore = create<ViewportState>((set, get) => ({
  x: 0,
  y: 0,
  scale: 1,
  isPanning: false,
  isSpacePressed: false,
  isTransitioning: false,

  setPosition: (x, y) => set({ x, y }),

  setScale: (newScale, centerX, centerY) => {
    const { x, y, scale: currentScale } = get();
    const clampedScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, newScale));
    
    // If scale didn't actually change (hit min/max), don't update position
    if (clampedScale === currentScale) {
      return;
    }
    
    if (centerX !== undefined && centerY !== undefined) {
      const scaleRatio = clampedScale / currentScale;
      
      // Zoom towards cursor: the point under the cursor should stay fixed
      // Formula: newOffset = cursorPos - (cursorPos - oldOffset) * scaleRatio
      const newX = centerX - (centerX - x) * scaleRatio;
      const newY = centerY - (centerY - y) * scaleRatio;
      
      set({ scale: clampedScale, x: newX, y: newY });
    } else {
      set({ scale: clampedScale });
    }
  },

  pan: (deltaX, deltaY) => {
    set((state) => ({
      x: state.x + deltaX,
      y: state.y + deltaY,
    }));
  },

  zoom: (delta, centerX, centerY) => {
    const { scale } = get();
    // Use fixed step zoom (simpler, easier to debug)
    // Scroll down = zoom out, scroll up = zoom in
    const zoomFactor = delta > 0 ? 0.85 : 1.15; // 15% per step
    const newScale = scale * zoomFactor;
    
    get().setScale(newScale, centerX, centerY);
  },

  reset: () => set({ x: 0, y: 0, scale: 1 }),

  startPanning: () => set({ isPanning: true }),
  stopPanning: () => set({ isPanning: false }),
  setSpacePressed: (pressed) => set({ isSpacePressed: pressed }),
  setTransitioning: (transitioning) => set({ isTransitioning: transitioning }),
}));
