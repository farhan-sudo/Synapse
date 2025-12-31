'use client';

import { useCallback, useRef } from 'react';
import gsap from 'gsap';
import { useCanvasStore } from '@/stores/canvasStore';
import { useViewportStore } from '@/stores/viewportStore';

interface BoardTransitionOptions {
  duration?: number;
  ease?: string;
}

const DEFAULT_OPTIONS: BoardTransitionOptions = {
  duration: 0.8,
  ease: 'power3.inOut',
};

// ... (imports)

// ... (options interface - kept for compatibility but ignored)

export function useBoardTransition(canvasRef: React.RefObject<HTMLElement | null>) {
  const { enterBoard, exitBoard, navigateToBreadcrumb } = useCanvasStore();
  const { reset } = useViewportStore();

  const enterBoardWithAnimation = useCallback(
    (boardId: string, boardName: string, boardElement: HTMLElement, options: BoardTransitionOptions = {}) => {
      // Instant transition
      enterBoard(boardId, boardName);
      reset();
    },
    [enterBoard, reset]
  );

  const exitBoardWithAnimation = useCallback(
    (options: BoardTransitionOptions = {}) => {
      // Instant transition
      exitBoard();
      reset();
    },
    [exitBoard, reset]
  );

  const navigateToBreadcrumbWithAnimation = useCallback(
    (index: number, options: BoardTransitionOptions = {}) => {
      // Instant transition
      navigateToBreadcrumb(index);
      reset();
    },
    [navigateToBreadcrumb, reset]
  );

  return {
    enterBoardWithAnimation,
    exitBoardWithAnimation,
    navigateToBreadcrumbWithAnimation,
  };
}
