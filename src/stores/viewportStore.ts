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

  setScale: (scale, centerX, centerY) => {
    const clampedScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, scale));
    
    if (centerX !== undefined && centerY !== undefined) {
      const { x, y, scale: currentScale } = get();
      const scaleRatio = clampedScale / currentScale;
      
      // Adjust position to zoom towards center point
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
    const zoomFactor = delta > 0 ? 0.9 : 1.1;
    const newScale = scale * zoomFactor;
    get().setScale(newScale, centerX, centerY);
  },

  reset: () => set({ x: 0, y: 0, scale: 1 }),

  startPanning: () => set({ isPanning: true }),
  stopPanning: () => set({ isPanning: false }),
  setSpacePressed: (pressed) => set({ isSpacePressed: pressed }),
  setTransitioning: (transitioning) => set({ isTransitioning: transitioning }),
}));
