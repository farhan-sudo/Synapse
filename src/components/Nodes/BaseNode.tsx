'use client';

import React from 'react';
import styled from '@emotion/styled';
import { useGSAPDrag } from '@/hooks/useGSAPDrag';
import { useCanvasStore } from '@/stores/canvasStore';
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

const NodeWrapper = styled.div<{ $isSelected: boolean; $zIndex: number }>`
  position: absolute;
  cursor: grab;
  touch-action: none;
  user-select: none;
  border-radius: 16px;
  background: rgba(30, 30, 40, 0.8);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
  z-index: ${(props) => props.$zIndex};
  
  ${(props) =>
    props.$isSelected &&
    `
    border-color: rgba(99, 102, 241, 0.6);
    box-shadow: 0 8px 32px rgba(99, 102, 241, 0.2);
  `}

  &:hover {
    border-color: rgba(255, 255, 255, 0.2);
  }

  &:hover .connection-handle {
    opacity: 1;
  }

  &:active {
    cursor: grabbing;
  }
`;

const NodeContent = styled.div`
  width: 100%;
  height: 100%;
  padding: 16px;
  overflow: hidden;
`;

export function BaseNode({ node, children, onDoubleClick }: BaseNodeProps) {
  const { selectedNodeId, startConnecting, endConnecting, connectionDraft } = useCanvasStore();
  const { screenToCanvas } = useCanvasCoords();
  const isSelected = selectedNodeId === node.id;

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

  return (
    <NodeWrapper
      ref={dragRef}
      $isSelected={isSelected}
      $zIndex={node.zIndex}
      style={{
        left: node.x,
        top: node.y,
        width: node.width,
        height: node.height,
      }}
      onDoubleClick={handleDoubleClick}
      onMouseUp={handleMouseUp}
    >
      <NodeContent>{children}</NodeContent>
      
      {/* 4 Connection Handles */}
      <Handle $position="top" className="connection-handle" onMouseDown={handleConnectStart} />
      <Handle $position="right" className="connection-handle" onMouseDown={handleConnectStart} />
      <Handle $position="bottom" className="connection-handle" onMouseDown={handleConnectStart} />
      <Handle $position="left" className="connection-handle" onMouseDown={handleConnectStart} />
    </NodeWrapper>
  );
}
