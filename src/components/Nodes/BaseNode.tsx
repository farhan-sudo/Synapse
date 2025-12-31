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
  background: #6f6f7d;
  border: 2px solid #1e1e28;
  border-radius: 50%;
  cursor: crosshair;
  opacity: 0;
  z-index: 20;

  ${(props) => {
    switch (props.$position) {
      case 'top':
        return `
          top: -6px;
          left: 50%;
          transform: translateX(-50%);
          &:hover { transform: translateX(-50%) scale(1.2); }
        `;
      case 'right':
        return `
          right: -6px;
          top: 50%;
          transform: translateY(-50%);
          &:hover { transform: translateY(-50%) scale(1.2); }
        `;
      case 'bottom':
        return `
          bottom: -6px;
          left: 50%;
          transform: translateX(-50%);
          &:hover { transform: translateX(-50%) scale(1.2); }
        `;
      case 'left':
        return `
          left: -6px;
          top: 50%;
          transform: translateY(-50%);
          &:hover { transform: translateY(-50%) scale(1.2); }
        `;
    }
  }}

  &:hover {
    background: #6366f1;
  }
`;

const NodeWrapper = styled.div<{ $isSelected: boolean; $zIndex: number; $nodeType: string }>`
  position: absolute;
  cursor: grab;
  touch-action: none;
  user-select: none;
  z-index: ${(props) => props.$zIndex};
  
  /* Default card styling */
  ${(props) => props.$nodeType !== 'media' && props.$nodeType !== 'table' && props.$nodeType !== 'section' && props.$nodeType !== 'sketch' && `
    border-radius: 16px;
    background: rgba(30, 30, 40, 0.8);
    backdrop-filter: blur(20px);
    border: 1px solid rgba(255, 255, 255, 0.1);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
  `}

  /* Media/Table/Section/Sketch styling (Frameless) */
  ${(props) => (props.$nodeType === 'media' || props.$nodeType === 'table' || props.$nodeType === 'section' || props.$nodeType === 'sketch') && `
    background: transparent;
    border-radius: 0;
  `}
  
  ${(props) =>
    props.$isSelected &&
    `
    /* Selection halo */
    box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.6);
  `}

  &:hover {
    ${(props) => props.$nodeType !== 'media' && props.$nodeType !== 'table' && props.$nodeType !== 'section' && props.$nodeType !== 'sketch' && `border-color: rgba(255, 255, 255, 0.2);`}
  }

  &:hover .connection-handle,
  &:hover .resize-handle {
    opacity: ${(props) => (props.$isSelected ? 0 : 1)};
  }
  
  /* Show resize handle when selected */
  ${(props) => props.$isSelected && `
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
    border-bottom: 2px solid rgba(255, 255, 255, 0.6);
    border-right: 2px solid rgba(255, 255, 255, 0.6);
    border-bottom-right-radius: 2px;
  }

  &:hover::after {
    border-color: rgba(255, 255, 255, 1);
  }
`;
const NodeContent = styled.div<{ $nodeType: string }>`
  width: 100%;
  height: 100%;
  padding: ${(props) => (props.$nodeType === 'media' || props.$nodeType === 'table' || props.$nodeType === 'section' || props.$nodeType === 'sketch' ? '0' : '16px')};
  overflow: hidden;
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

      // For media nodes, maintain aspect ratio
      if (node.type === 'media') {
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
      
      {/* Resize Handle (except for boards, tables, tasks, and documents) */}
      {!['table', 'section', 'document', 'sketch', 'board'].includes(node.type) && (
        <ResizeHandle
          className="resize-handle nodrag p-1"
          onPointerDown={handleResizeStart}
        />
      )}
    </NodeWrapper>
  );
}
