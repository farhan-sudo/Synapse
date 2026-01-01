'use client';

import React from 'react';
import styled from '@emotion/styled';
import { useGSAPDrag } from '@/hooks/useGSAPDrag';
import { useCanvasStore } from '@/stores/canvasStore';
import { useViewportStore } from '@/stores/viewportStore';
import { useCanvasCoords } from '@/hooks/useCanvasCoords';
import { CanvasNode } from '@/types/canvas';

interface BaseNodeProps {
  node: CanvasNode;
  children: React.ReactNode;
  onDoubleClick?: () => void;
}

const Handle = styled.div<{ $position: 'top' | 'right' | 'bottom' | 'left' }>`
  position: absolute;
  width: 12px;
  height: 12px;
  background: #ECEFF6;
  border: 4px solid #2196f3;
  border-radius: 50%;
  cursor: crosshair;
  opacity: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: width 0.15s ease, height 0.15s ease, background 0.15s ease;

  /* Plus icon using pseudo-elements */
  &::before,
  &::after {
    content: '';
    position: absolute;
    background: transparent;
    transition: background 0.15s ease;
  }
  &::before {
    width: 8px;
    height: 2px;
  }
  &::after {
    width: 2px;
    height: 8px;
  }

  &:hover {
    width: 18px;
    height: 18px;
    background: #2196f3;
    &::before,
    &::after {
      background: white;
    }
  }

  /* Positioning with gap (~12px from node edge), centered using margin */
  ${(props) => {
    switch (props.$position) {
      case 'top':
        return `
          top: -6px;
          left: 50%;
          margin-left: -6px;
          &:hover { margin-left: -9px; margin-top: -3px; }
        `;
      case 'right':
        return `
          right: -6px;
          top: 50%;
          margin-top: -6px;
          &:hover { margin-top: -9px; margin-right: -3px; }
        `;
      case 'bottom':
        return `
          bottom: -6px;
          left: 50%;
          margin-left: -6px;
          &:hover { margin-left: -9px; margin-bottom: -3px; }
        `;
      case 'left':
        return `
          left: -6px;
          top: 50%;
          margin-top: -6px;
          &:hover { margin-top: -9px; margin-left: -3px; }
        `;
    }
  }}
`;

const NodeWrapper = styled.div<{ $isSelected: boolean; $zIndex: number; $nodeType: string }>`
  position: absolute;
  cursor: grab;
  touch-action: none;
  user-select: none;
  z-index: ${(props) => props.$zIndex};
  
  /* Default card styling */
  ${(props) => props.$nodeType !== 'media' && props.$nodeType !== 'table' && props.$nodeType !== 'section' && props.$nodeType !== 'sketch' && props.$nodeType !== 'board' && props.$nodeType !== 'document' && `
    border-radius: 0;
    background: rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(20px);
    border: none;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
    color: #333333;
  `}

  /* Media/Table/Section/Sketch/Board/Document styling (Frameless) */
  ${(props) => (props.$nodeType === 'media' || props.$nodeType === 'table' || props.$nodeType === 'section' || props.$nodeType === 'sketch' || props.$nodeType === 'board' || props.$nodeType === 'document') && `
    background: transparent;
    border-radius: 0;
  `}
  


  &:hover {
    /* No shadow on hover - keep flat */
  }

  /* Only show resize handle on hover if NOT selected (optional, but standard) */
  /* User wants connection handles ONLY on select. */
  
  /* Hide handles by default */
  & .connection-handle {
    opacity: 0;
    pointer-events: none; /* Prevent accidental clicks when hidden */
    transition: opacity 0.2s ease;
  }

  /* Show handles when selected */
  ${(props) => props.$isSelected && `
    & .connection-handle {
      opacity: 1;
      pointer-events: auto;
    }
    
    & .resize-handle {
      opacity: 1 !important;
    }
  `}
  /* Always show handle if directly hovering the handle itself, even if selected */
  & .connection-handle:hover {
    opacity: 1;
    transform: scale(1.2); /* visual feedback that it's interactive */
  }

  &:active {
    cursor: grabbing;
  }
`;



const ResizeHandle = styled.div`
  position: absolute;
  bottom: -6px;
  right: -6px;
  width: 24px;
  height: 24px;
  cursor: nwse-resize;
  z-index: 50;
  opacity: 0;
  transition: opacity 0.2s ease;
  pointer-events: auto; /* Ensure it captures events */

  /* Visual indicator (corner triangle) */
  &::after {
    content: '';
    position: absolute;
    bottom: 10px;
    right: 10px;
    width: 8px;
    height: 8px;
    border-bottom: 2px solid rgba(0, 0, 0, 0.3);
    border-right: 2px solid rgba(0, 0, 0, 0.3);
    border-bottom-right-radius: 2px;
  }

  &:hover::after {
    border-color: rgba(0, 0, 0, 0.6);
  }
`;
const NodeContent = styled.div<{ $nodeType: string }>`
  width: 100%;
  height: 100%;
  padding: ${(props) => (props.$nodeType === 'media' || props.$nodeType === 'table' || props.$nodeType === 'section' || props.$nodeType === 'sketch' || props.$nodeType === 'board' || props.$nodeType === 'document' || props.$nodeType === 'link' || props.$nodeType === 'map' || props.$nodeType === 'audio' || props.$nodeType === 'video' || props.$nodeType === 'color' ? '0' : '16px')};
  overflow: ${(props) => (props.$nodeType === 'board' || props.$nodeType === 'section' || props.$nodeType === 'sketch' ? 'visible' : 'hidden')};
`;

export function BaseNode({ node, children, onDoubleClick }: BaseNodeProps) {
  const { selectedNodeIds, startConnecting, endConnecting, connectionDraft, resizeNode } = useCanvasStore();
  const viewportScale = useViewportStore((state) => state.scale);
  const { screenToCanvas } = useCanvasCoords();
  const isSelected = selectedNodeIds.includes(node.id);

  const dragRef = useGSAPDrag<HTMLDivElement>({
    nodeId: node.id,
  });

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDoubleClick?.();
  };

  const handleConnectStart = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    
    // Check if we clicked a handle
    const target = e.target as HTMLElement;
    if (!target.classList.contains('connection-handle')) return;

    const { x, y } = screenToCanvas(e.clientX, e.clientY);
    startConnecting(node.id, x, y);
  };
  
  const handleMouseUp = (e: React.MouseEvent) => {
    // If we drop a connection draft onto this node
    if (connectionDraft && connectionDraft.sourceId !== node.id) {
      e.stopPropagation();
      endConnecting(node.id); // Complete connection to this node
    }
  };

  const handleResizeStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.preventDefault();
    
    const handle = e.currentTarget;
    handle.setPointerCapture(e.pointerId);

    const startX = e.clientX;
    const startY = e.clientY;
    const startWidth = node.width;
    const startHeight = node.height;

    const handlePointerMove = (moveEvent: PointerEvent) => {
      moveEvent.stopPropagation();
      const deltaX = (moveEvent.clientX - startX) / viewportScale;
      const deltaY = (moveEvent.clientY - startY) / viewportScale;
      
      // Define minimum sizes based on node type for readability
      let minWidth = 100;
      let minHeight = 100;

      if (node.type === 'note') {
          minWidth = 200;
          minHeight = 100;
      } else if (node.type === 'link') {
          minWidth = 280;
          minHeight = 120;
      } else if (node.type === 'media') {
          minWidth = 50;
          minHeight = 50;
      } else if (node.type === 'table') {
          minWidth = 200;
          minHeight = 150;
      }

      let newWidth: number;
      let newHeight: number;

      // For media, link, and video nodes, maintain aspect ratio
      if (node.type === 'media' || node.type === 'link' || node.type === 'video') {
        const aspectRatio = startWidth / startHeight;
        const scaleFactor = Math.max(
          (startWidth + deltaX) / startWidth,
          (startHeight + deltaY) / startHeight
        );
        newWidth = Math.max(minWidth, startWidth * scaleFactor);
        newHeight = Math.max(minHeight, newWidth / aspectRatio);
      } else {
        newWidth = Math.max(minWidth, startWidth + deltaX);
        newHeight = Math.max(minHeight, startHeight + deltaY);
      }
      
      resizeNode(node.id, newWidth, newHeight);
    };

    const handlePointerUp = (upEvent: PointerEvent) => {
      upEvent.stopPropagation();
      handle.releasePointerCapture(upEvent.pointerId);
      handle.removeEventListener('pointermove', handlePointerMove);
      handle.removeEventListener('pointerup', handlePointerUp);
    };

    handle.addEventListener('pointermove', handlePointerMove);
    handle.addEventListener('pointerup', handlePointerUp);
  };

  return (
    <NodeWrapper
      ref={dragRef}
      draggable={false}
      onDragStart={(e) => e.preventDefault()}
      data-node-id={node.id}
      $isSelected={isSelected}
      $zIndex={node.zIndex}
      $nodeType={node.type}
      style={{
        left: node.x,
        top: node.y,
        width: node.width,
        height: node.height,
      }}
      onDoubleClick={handleDoubleClick}
      onMouseUp={handleMouseUp}
    >
      <NodeContent $nodeType={node.type}>{children}</NodeContent>
      
      {/* 4 Connection Handles */}
      <Handle $position="top" className="connection-handle" onMouseDown={handleConnectStart} />
      <Handle $position="right" className="connection-handle" onMouseDown={handleConnectStart} />
      <Handle $position="bottom" className="connection-handle" onMouseDown={handleConnectStart} />
      <Handle $position="left" className="connection-handle" onMouseDown={handleConnectStart} />
      
      {/* Resize Handle (except for boards, tables, tasks, documents, and audio) */}
      {!['table', 'section', 'document', 'sketch', 'board', 'audio'].includes(node.type) && (
        <ResizeHandle
          className="resize-handle nodrag p-1"
          onPointerDown={handleResizeStart}
        />
      )}
    </NodeWrapper>
  );
}
