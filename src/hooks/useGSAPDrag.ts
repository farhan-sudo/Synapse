'use client';

import { useRef, useEffect, useCallback } from 'react';
import { useCanvasStore } from '@/stores/canvasStore';

interface UseGSAPDragOptions {
  nodeId: string;
  onDragStart?: () => void;
  onDragEnd?: () => void;
}

export function useGSAPDrag<T extends HTMLElement>(options: UseGSAPDragOptions) {
  const { nodeId, onDragStart, onDragEnd } = options;
  const ref = useRef<T>(null);
  const isDragging = useRef(false);
  const startPos = useRef({ x: 0, y: 0 });
  const startMouse = useRef({ x: 0, y: 0 });

  const { moveNode, selectNode, nodes } = useCanvasStore();

  const handlePointerDown = useCallback((e: PointerEvent) => {
    if (!ref.current) return;
    
    // Ignore if clicking on a nodrag element or connection handle
    const target = e.target as HTMLElement;
    if (target.closest('.nodrag') || target.closest('.connection-handle')) return;
    
    isDragging.current = true;
    
    const node = nodes[nodeId];
    startPos.current = { x: node?.x || 0, y: node?.y || 0 };
    startMouse.current = { x: e.clientX, y: e.clientY };

    ref.current.setPointerCapture(e.pointerId);
    selectNode(nodeId);
    onDragStart?.();
  }, [nodeId, nodes, selectNode, onDragStart]);

  const handlePointerMove = useCallback((e: PointerEvent) => {
    if (!isDragging.current) return;

    const deltaX = e.clientX - startMouse.current.x;
    const deltaY = e.clientY - startMouse.current.y;

    const newX = startPos.current.x + deltaX;
    const newY = startPos.current.y + deltaY;
    moveNode(nodeId, newX, newY);
  }, [nodeId, moveNode]);

  const handlePointerUp = useCallback((e: PointerEvent) => {
    if (!isDragging.current || !ref.current) return;
    
    isDragging.current = false;
    ref.current.releasePointerCapture(e.pointerId);
    onDragEnd?.();
  }, [onDragEnd]);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    element.addEventListener('pointerdown', handlePointerDown);
    element.addEventListener('pointermove', handlePointerMove);
    element.addEventListener('pointerup', handlePointerUp);
    element.addEventListener('pointercancel', handlePointerUp);

    return () => {
      element.removeEventListener('pointerdown', handlePointerDown);
      element.removeEventListener('pointermove', handlePointerMove);
      element.removeEventListener('pointerup', handlePointerUp);
      element.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [handlePointerDown, handlePointerMove, handlePointerUp]);

  return ref;
}
