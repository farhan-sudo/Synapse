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
const SectionBackground = styled.div<{ $isSelected: boolean; $color: string; $borderStyle: string }>`
  position: absolute;
  inset: 0;
  border: 3px ${(props) => props.$borderStyle || 'solid'} ${(props) => props.$color};
  border-radius: 4px;
  background: ${(props) => {
    // Hex to rgba helper or just use simple opacity trick if color is hex
    // Simplest approach: use CSS variable or just assume hex and use opacity for now?
    // Let's rely on the color being a valid CSS string. 
    // If it's hex, we can't easily add alpha without conversion. 
    // Let's wrap it in a container with opacity? No, that affects content.
    // Let's use generic logic: if it starts with #, likely hex.
    
    // Quick hex to rgba for 0.1 opacity
    const c = props.$color;
    if (c.startsWith('#') && c.length === 7) {
        const r = parseInt(c.slice(1, 3), 16);
        const g = parseInt(c.slice(3, 5), 16);
        const b = parseInt(c.slice(5, 7), 16);
        return `rgba(${r}, ${g}, ${b}, 0.1)`;
    }
    return c; // Fallback or if already rgba
  }};
  box-shadow: none;
  pointer-events: none;
  transition: box-shadow 0.2s ease, background 0.2s ease, border 0.2s ease;
  
  /* Selection style - thicker border instead of halo */
  ${(props) => props.$isSelected && `
    border-width: 4px;
  `}
`;

// Invisible hitbox covering the entire section - THIS captures drag events
// Nodes placed inside the section will have higher z-index and take priority
const DragHandle = styled.div`
  position: absolute;
  inset: 0;
  border-radius: 0;
  pointer-events: auto; /* Capture mouse events */
  cursor: grab;
  z-index: 1; /* Low z-index so nodes inside take priority */
  
  &:active {
    cursor: grabbing;
  }
`;

// Helper to get contrast color (black or white)
function getContrastColor(hexColor: string) {
  // Default to white if invalid
  if (!hexColor || !hexColor.startsWith('#')) return '#fff';
  
  const r = parseInt(hexColor.substr(1, 2), 16);
  const g = parseInt(hexColor.substr(3, 2), 16);
  const b = parseInt(hexColor.substr(5, 2), 16);
  
  // YIQ equation
  const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
  return (yiq >= 128) ? '#1e1e24' : '#ffffff';
}

// Section label - positioned above the section
const SectionLabel = styled.div<{ $isSelected: boolean; $color: string }>`
  position: absolute;
  top: -8px;
  left: 0;
  transform: translateY(-100%);
  font-size: 13px;
  font-weight: 600;
  color: ${(props) => getContrastColor(props.$color)};
  text-transform: uppercase;
  letter-spacing: 1px;
  padding: 6px 12px;
  background: ${(props) => props.$color};
  border-radius: 0;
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
  color: inherit;
  text-transform: uppercase;
  letter-spacing: 1px;
  padding: 0;
  background: transparent;
  border: none;
  outline: none;
  width: 100%;
  min-width: 60px;
  
  &::placeholder {
    color: inherit;
    opacity: 0.7;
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
  background: #ECEFF6;
  border: 4px solid #6366f1;
  border-radius: 50%;
  cursor: crosshair;
  pointer-events: auto;
  opacity: ${(props) => props.$isVisible ? 1 : 0};
  transition: width 0.15s ease, height 0.15s ease, background 0.15s ease, opacity 0.2s ease;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: center;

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
    background: #6366f1;
    &::before,
    &::after {
      background: white;
    }
  }

  /* Positioning - attached to border edge */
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
      if (n.id !== node.id && isInside(n, node)) {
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
      <SectionBackground 
        $isSelected={isSelected} 
        $color={(node.data.color as string) || '#6366f1'} 
        $borderStyle={(node.data.borderStyle as string) || 'solid'}
      />
      
      {/* Drag handle (border frame) */}
      <DragHandle
        ref={handleRef}
        draggable={false}
        onDragStart={(e) => e.preventDefault()}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      />
      
      {/* Label - draggable and double-click to rename */}
      <SectionLabel
        ref={labelRef}
        $isSelected={isSelected}
        $color={(node.data.color as string) || '#6366f1'}
        draggable={false}
        onDragStart={(e) => e.preventDefault()}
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
