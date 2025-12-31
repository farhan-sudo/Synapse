'use client';

import { useCallback } from 'react';
import { useViewportStore } from '@/stores/viewportStore';

export function useCanvasCoords() {
  const { x, y, scale } = useViewportStore();

  const screenToCanvas = useCallback(
    (screenX: number, screenY: number) => {
      // Adjusted for transform: translate(x, y) scale(scale)
      return {
        x: (screenX - x) / scale,
        y: (screenY - y) / scale,
      };
    },
    [x, y, scale]
  );

  return { screenToCanvas };
}
