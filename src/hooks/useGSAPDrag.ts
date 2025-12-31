'use client';

import { useRef, useEffect, useCallback } from 'react';
import { useCanvasStore } from '@/stores/canvasStore';
import { useViewportStore } from '@/stores/viewportStore';

interface UseGSAPDragOptions {
  nodeId: string;
  onDragStart?: () => void;
  onDragEnd?: () => void;
}

export function useGSAPDrag<T extends HTMLElement>(options: UseGSAPDragOptions) {
  const { nodeId, onDragStart, onDragEnd } = options;
  const ref = useRef<T>(null);
  const isDragging = useRef(false);
  const startPos = useRef<Record<string, { x: number; y: number }>>({});
  const startMouse = useRef({ x: 0, y: 0 });

  const { moveNode, selectNode, selectedNodeIds, nodes } = useCanvasStore();

  const handlePointerDown = useCallback((e: PointerEvent) => {
    if (!ref.current) return;
    
    // Ignore if clicking on a nodrag element or connection handle
    const target = e.target as HTMLElement;
    if (target.closest('.nodrag') || target.closest('.connection-handle')) return;
    
    isDragging.current = true;
    startMouse.current = { x: e.clientX, y: e.clientY };

    // Selection Logic:
    // If shift key is pressed, toggle selection (add/remove)
    // If node is already selected, don't change selection (allows moving groups)
    // If node is NOT selected (and no shift), select only this node
    const isShift = e.shiftKey;
    const isAlreadySelected = selectedNodeIds.includes(nodeId);

    if (isShift) {
        selectNode(nodeId, true); // Toggle
    } else if (!isAlreadySelected) {
        selectNode(nodeId, false); // Select only this
    }
    // If already selected and no shift, keep as is to allow dragging the group

    ref.current.setPointerCapture(e.pointerId);
    // If dragged node is a section, we also move contained nodes
    // but only if they are not already selected (otherwise they move via multi-select logic)
    // Actually, simply adding them to `startPos` is enough.
    
    // Snapshot ALL selected nodes positions
    const currentSelectedIds = useCanvasStore.getState().selectedNodeIds;
    const currentNodes = useCanvasStore.getState().nodes;
    
    const positions: Record<string, { x: number; y: number }> = {};
    const idsToMove = new Set(currentSelectedIds);
    
    // Logic for Section Dragging:
    // If the dragged node (nodeId) is a section, find all nodes strictly inside it
    // and add them to positions, even if not selected.
    
    // Helper to check containment
    const isInside = (inner: any, outer: any) => {
        return inner.x >= outer.x && 
               inner.y >= outer.y &&
               (inner.x + inner.width) <= (outer.x + outer.width) &&
               (inner.y + inner.height) <= (outer.y + outer.height);
    };

    if (currentNodes[nodeId]?.type === 'section') {
        const sectionNode = currentNodes[nodeId];
        Object.values(currentNodes).forEach(n => {
            if (n.id !== nodeId && isInside(n, sectionNode)) {
                idsToMove.add(n.id);
            }
        });
    }

    // Capture start positions for all affected nodes
    idsToMove.forEach(id => {
        const n = currentNodes[id];
        if (n) positions[id] = { x: n.x, y: n.y };
    });
    
    // Ensure the dragged node is definitely included (it might not be selected if we just clicked it without shift)
    // Wait, if we click without shift, we typically select it in the lines above.
    // Yes: selectNode(nodeId, false) runs before this.
    // So it should be in selectedNodeIds.
    // But let's be safe.
    if (currentNodes[nodeId]) {
         positions[nodeId] = { x: currentNodes[nodeId].x, y: currentNodes[nodeId].y };
    }

    startPos.current = positions;

  }, [nodeId, nodes, selectNode, selectedNodeIds, onDragStart]);

  const handlePointerMove = useCallback((e: PointerEvent) => {
    if (!isDragging.current) return;

    // Get current scale from viewport store
    const scale = useViewportStore.getState().scale;

    const deltaX = (e.clientX - startMouse.current.x) / scale;
    const deltaY = (e.clientY - startMouse.current.y) / scale;

    // Move ALL selected nodes
    Object.entries(startPos.current).forEach(([id, initialPos]) => {
        const newX = initialPos.x + deltaX;
        const newY = initialPos.y + deltaY;
        moveNode(id, newX, newY);
    });

  }, [moveNode]);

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
