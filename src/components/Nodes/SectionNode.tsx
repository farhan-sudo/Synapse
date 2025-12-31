'use client';

import React, { useState } from 'react';
import styled from '@emotion/styled';
import { CanvasNode } from '@/types/canvas';
import { useCanvasStore } from '@/stores/canvasStore';
import { useViewportStore } from '@/stores/viewportStore';
import { useCanvasCoords } from '@/hooks/useCanvasCoords';
import { useRef, useCallback } from 'react';

// Outer wrapper - absolutely positioned on canvas, but pointer-events: none
// This allows clicks to pass through the section to nodes underneath
const SectionWrapper = styled.div<{ $isSelected: boolean; $zIndex: number }>`
  position: absolute;
  pointer-events: none; /* Pass-through for contained nodes */
  z-index: ${(props) => props.$zIndex};
`;

// The visible section background - solid color
const SectionBackground = styled.div<{ $isSelected: boolean }>`
  position: absolute;
  inset: 0;
  border: 2px solid ${(props) => props.$isSelected ? 'rgba(99, 102, 241, 0.8)' : 'rgba(99, 102, 241, 0.4)'};
  border-radius: 12px;
  background: rgba(30, 30, 45, 0.95); /* Solid dark background */
  pointer-events: none; /* Background is not interactive */
  transition: border-color 0.2s ease, background 0.2s ease;
  
  /* Selection halo */
  ${(props) => props.$isSelected && `
    box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.3);
  `}
`;

// Invisible hitbox covering the entire section - THIS captures drag events
// Nodes placed inside the section will have higher z-index and take priority
const DragHandle = styled.div`
  position: absolute;
  inset: 0;
  border-radius: 12px;
  pointer-events: auto; /* Capture mouse events */
  cursor: grab;
  z-index: 1; /* Low z-index so nodes inside take priority */
  
  &:active {
    cursor: grabbing;
  }
`;

// Section label - positioned above the section
const SectionLabel = styled.div<{ $isSelected: boolean }>`
  position: absolute;
  top: -32px;
  left: 0;
  font-size: 13px;
  font-weight: 600;
  color: ${(props) => props.$isSelected ? '#fff' : 'rgba(255, 255, 255, 0.8)'};
  text-transform: uppercase;
  letter-spacing: 1px;
  padding: 6px 12px;
  background: ${(props) => props.$isSelected ? '#6366f1' : 'rgba(99, 102, 241, 0.6)'};
  border-radius: 6px;
  pointer-events: auto; /* Label is also draggable */
  cursor: grab;
  user-select: none;
  min-width: 80px;
  
  &:active {
    cursor: grabbing;
  }
`;

// Input for inline rename
const LabelInput = styled.input`
  font-size: 13px;
  font-weight: 600;
  color: #fff;
  text-transform: uppercase;
  letter-spacing: 1px;
  padding: 0;
  background: transparent;
  border: none;
  outline: none;
  width: 100%;
  min-width: 60px;
  
  &::placeholder {
    color: rgba(255, 255, 255, 0.5);
  }
`;

// Resize handle - bottom right corner
const ResizeHandle = styled.div<{ $isVisible: boolean }>`
  position: absolute;
  bottom: -4px;
  right: -4px;
  width: 20px;
  height: 20px;
  cursor: nwse-resize;
  pointer-events: auto;
  opacity: ${(props) => props.$isVisible ? 1 : 0};
  transition: opacity 0.2s ease;
  z-index: 10;
  
  /* Visual indicator (corner grip) */
  &::after {
    content: '';
    position: absolute;
    bottom: 6px;
    right: 6px;
    width: 8px;
    height: 8px;
    border-bottom: 2px solid rgba(99, 102, 241, 0.8);
    border-right: 2px solid rgba(99, 102, 241, 0.8);
  }
  
  &:hover::after {
    border-color: #6366f1;
  }
`;

// Connection handles for connecting sections to other nodes
const ConnectionHandle = styled.div<{ $position: 'top' | 'right' | 'bottom' | 'left'; $isVisible: boolean }>`
  position: absolute;
  width: 12px;
  height: 12px;
  background: #6f6f7d;
  border: 2px solid #1e1e28;
  border-radius: 50%;
  cursor: crosshair;
  pointer-events: auto;
  opacity: ${(props) => props.$isVisible ? 1 : 0};
  transition: opacity 0.2s ease, background 0.2s ease, transform 0.15s ease;
  z-index: 20;
  
  ${(props) => {
    switch (props.$position) {
      case 'top':
        return `
          top: -6px;
          left: 50%;
          transform: translateX(-50%);
        `;
      case 'right':
        return `
          right: -6px;
          top: 50%;
          transform: translateY(-50%);
        `;
      case 'bottom':
        return `
          bottom: -6px;
          left: 50%;
          transform: translateX(-50%);
        `;
      case 'left':
        return `
          left: -6px;
          top: 50%;
          transform: translateY(-50%);
        `;
    }
  }}
  
  &:hover {
    background: #6366f1;
    transform: ${(props) => {
      switch (props.$position) {
        case 'top':
        case 'bottom':
          return 'translateX(-50%) scale(1.2)';
        case 'left':
        case 'right':
          return 'translateY(-50%) scale(1.2)';
      }
    }};
  }
`;

interface SectionNodeProps {
  node: CanvasNode;
}

export function SectionNode({ node }: SectionNodeProps) {
  const { selectedNodeIds, selectNode, moveNode, resizeNode, updateNode, startConnecting, endConnecting, connectionDraft } = useCanvasStore();
  const { screenToCanvas } = useCanvasCoords();
  const isSelected = selectedNodeIds.includes(node.id);
  
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(node.data.name || 'Section');
  const [showHandles, setShowHandles] = useState(false);
  
  const isDragging = useRef(false);
  const isResizing = useRef(false);
  const startMouse = useRef({ x: 0, y: 0 });
  const startSize = useRef({ width: 0, height: 0 });
  const startPos = useRef<Record<string, { x: number; y: number }>>({});
  const handleRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Check if node is fully inside section
  const isInside = useCallback((inner: CanvasNode, outer: CanvasNode) => {
    return inner.x >= outer.x && 
           inner.y >= outer.y &&
           (inner.x + inner.width) <= (outer.x + outer.width) &&
           (inner.y + inner.height) <= (outer.y + outer.height);
  }, []);

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    e.stopPropagation();
    
    const target = e.currentTarget as HTMLElement;
    isDragging.current = true;
    startMouse.current = { x: e.clientX, y: e.clientY };
    
    // Select or toggle selection
    if (e.shiftKey) {
      selectNode(node.id, true);
    } else if (!isSelected) {
      selectNode(node.id, false);
    }
    
    target.setPointerCapture(e.pointerId);
    
    // Capture positions of this section and all contained nodes
    const currentNodes = useCanvasStore.getState().nodes;
    const positions: Record<string, { x: number; y: number }> = {};
    
    // Always include the section itself
    positions[node.id] = { x: node.x, y: node.y };
    
    // Find and include all fully contained nodes
    Object.values(currentNodes).forEach(n => {
      if (n.id !== node.id && n.type !== 'section' && isInside(n, node)) {
        positions[n.id] = { x: n.x, y: n.y };
      }
    });
    
    startPos.current = positions;
  }, [node, isSelected, selectNode, isInside]);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!isDragging.current) return;
    
    const scale = useViewportStore.getState().scale;
    const deltaX = (e.clientX - startMouse.current.x) / scale;
    const deltaY = (e.clientY - startMouse.current.y) / scale;
    
    // Move all captured nodes
    Object.entries(startPos.current).forEach(([id, initialPos]) => {
      moveNode(id, initialPos.x + deltaX, initialPos.y + deltaY);
    });
  }, [moveNode]);

  const handlePointerUp = useCallback((e: React.PointerEvent) => {
    if (!isDragging.current) return;
    isDragging.current = false;
    (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
  }, []);

  // Resize handlers
  const handleResizeStart = useCallback((e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    
    isResizing.current = true;
    startMouse.current = { x: e.clientX, y: e.clientY };
    startSize.current = { width: node.width, height: node.height };
    
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }, [node.width, node.height]);

  const handleResizeMove = useCallback((e: React.PointerEvent) => {
    if (!isResizing.current) return;
    
    const scale = useViewportStore.getState().scale;
    const deltaX = (e.clientX - startMouse.current.x) / scale;
    const deltaY = (e.clientY - startMouse.current.y) / scale;
    
    const newWidth = Math.max(100, startSize.current.width + deltaX);
    const newHeight = Math.max(80, startSize.current.height + deltaY);
    
    resizeNode(node.id, newWidth, newHeight);
  }, [node.id, resizeNode]);

  const handleResizeEnd = useCallback((e: React.PointerEvent) => {
    if (!isResizing.current) return;
    isResizing.current = false;
    (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
  }, []);

  // Rename handlers
  const handleLabelDoubleClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setIsEditing(true);
    setEditName(node.data.name || 'Section');
    setTimeout(() => inputRef.current?.focus(), 0);
  }, [node.data.name]);

  const handleNameChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setEditName(e.target.value);
  }, []);

  const handleNameBlur = useCallback(() => {
    setIsEditing(false);
    const trimmedName = editName.trim() || 'Section';
    // Update node data with name nested inside data property
    updateNode(node.id, { data: { ...node.data, name: trimmedName } });
  }, [editName, node.id, node.data, updateNode]);

  const handleNameKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleNameBlur();
    } else if (e.key === 'Escape') {
      setIsEditing(false);
      setEditName(node.data.name || 'Section');
    }
  }, [handleNameBlur, node.data.name]);

  // Connection handlers
  const handleConnectStart = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const { x, y } = screenToCanvas(e.clientX, e.clientY);
    startConnecting(node.id, x, y);
  }, [node.id, screenToCanvas, startConnecting]);

  const handleMouseUp = useCallback((e: React.MouseEvent) => {
    // If we drop a connection draft onto this section
    if (connectionDraft && connectionDraft.sourceId !== node.id) {
      e.stopPropagation();
      endConnecting(node.id);
    }
  }, [connectionDraft, node.id, endConnecting]);

  // Show handles on hover
  const handleWrapperEnter = useCallback(() => {
    setShowHandles(true);
  }, []);

  const handleWrapperLeave = useCallback(() => {
    setShowHandles(false);
  }, []);

  return (
    <SectionWrapper
      data-node-id={node.id}
      $isSelected={isSelected}
      $zIndex={node.zIndex}
      style={{
        left: node.x,
        top: node.y,
        width: node.width,
        height: node.height,
      }}
      onMouseEnter={handleWrapperEnter}
      onMouseLeave={handleWrapperLeave}
      onMouseUp={handleMouseUp}
    >
      <SectionBackground $isSelected={isSelected} />
      
      {/* Drag handle (border frame) */}
      <DragHandle
        ref={handleRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      />
      
      {/* Label - draggable and double-click to rename */}
      <SectionLabel
        ref={labelRef}
        $isSelected={isSelected}
        onPointerDown={isEditing ? undefined : handlePointerDown}
        onPointerMove={isEditing ? undefined : handlePointerMove}
        onPointerUp={isEditing ? undefined : handlePointerUp}
        onPointerCancel={isEditing ? undefined : handlePointerUp}
        onDoubleClick={handleLabelDoubleClick}
      >
        {isEditing ? (
          <LabelInput
            ref={inputRef}
            value={editName}
            onChange={handleNameChange}
            onBlur={handleNameBlur}
            onKeyDown={handleNameKeyDown}
            onClick={(e) => e.stopPropagation()}
            className="nodrag"
          />
        ) : (
          node.data.name || 'Section'
        )}
      </SectionLabel>
      
      {/* Connection handles - visible on hover or when selected */}
      <ConnectionHandle 
        $position="top" 
        $isVisible={showHandles || isSelected}
        onMouseDown={handleConnectStart}
      />
      <ConnectionHandle 
        $position="right" 
        $isVisible={showHandles || isSelected}
        onMouseDown={handleConnectStart}
      />
      <ConnectionHandle 
        $position="bottom" 
        $isVisible={showHandles || isSelected}
        onMouseDown={handleConnectStart}
      />
      <ConnectionHandle 
        $position="left" 
        $isVisible={showHandles || isSelected}
        onMouseDown={handleConnectStart}
      />
      
      {/* Resize handle - visible when selected */}
      <ResizeHandle
        $isVisible={isSelected}
        onPointerDown={handleResizeStart}
        onPointerMove={handleResizeMove}
        onPointerUp={handleResizeEnd}
        onPointerCancel={handleResizeEnd}
      />
    </SectionWrapper>
  );
}
