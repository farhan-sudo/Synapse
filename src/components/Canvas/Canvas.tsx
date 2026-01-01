'use client';

import React, { useRef, useEffect, useCallback } from 'react';
import styled from '@emotion/styled';
import gsap from 'gsap';
import { useCanvasStore } from '@/stores/canvasStore';
import { useViewportStore } from '@/stores/viewportStore';
import { useBoardTransition } from '@/hooks/useBoardTransition';
import { useCanvasCoords } from '@/hooks/useCanvasCoords';
import { BoardNode, NoteNode, MediaNode, LinkNode, TableNode, SectionNode, TaskNode, DocumentNode, SketchNode, MapNode, AudioNode, VideoNode, ColorNode } from '@/components/Nodes';
import { Breadcrumbs } from '@/components/Navigation/Breadcrumbs';
import { ConnectionLayer } from '@/components/Connections/ConnectionLayer';
import { NodeToolbarLayer } from '@/components/Canvas/NodeToolbarLayer';
import { Toolbar } from '@/components/UI/Toolbar';
import { CanvasNode } from '@/types/canvas';

const CanvasContainer = styled.div`
  position: fixed;
  inset: 0;
  overflow: hidden;
  background: #ECEFF6;
  cursor: default;
  
  &.panning {
    cursor: grab;
  }
  
  &.panning:active {
    cursor: grabbing;
  }
`;

const CanvasViewport = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  transform-origin: 0 0;
  /* Removed will-change and other hints to force re-rasterization on zoom */
`;

const GridPattern = styled.div`
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  background-image: 
    radial-gradient(circle, #d4d4d8 1px, transparent 1px);
  background-size: 40px 40px;
  pointer-events: none;
  z-index: 0;
`;

const CanvasHint = styled.div`
  position: fixed;
  bottom: 20px;
  right: 20px;
  z-index: 1000;
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(20px);
  border-radius: 0;
  border: none;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  color: #333333;
  
  kbd {
    background: rgba(0, 0, 0, 0.08);
    padding: 2px 6px;
    border-radius: 0;
    margin: 0 4px;
  }
`;

const SelectionRect = styled.div`
  position: absolute;
  border: 1px solid rgba(33, 150, 243, 0.8);
  background: rgba(33, 150, 243, 0.1);
  pointer-events: none;
  z-index: 9999;
`;

// Render node based on type
function renderNode(
  node: CanvasNode,
  onEnterBoard: (boardId: string, boardName: string, element: HTMLElement) => void
) {
  switch (node.type) {
    case 'board':
      return <BoardNode key={node.id} node={node} />;
    case 'note':
      return <NoteNode key={node.id} node={node} />;
    case 'media':
      return <MediaNode key={node.id} node={node} />;
    case 'link':
      return <LinkNode key={node.id} node={node} />;
    case 'table':
      return <TableNode key={node.id} node={node} />;
    case 'section':
      return <SectionNode key={node.id} node={node} />;
    case 'task':
      return <TaskNode key={node.id} node={node} />;
    case 'document':
      return <DocumentNode key={node.id} node={node} />;
    case 'sketch':
      return <SketchNode key={node.id} node={node} />;
    case 'map':
      return <MapNode key={node.id} node={node} />;
    case 'audio':
      return <AudioNode key={node.id} node={node} />;
    case 'video':
      return <VideoNode key={node.id} node={node} />;
    case 'color':
      return <ColorNode key={node.id} node={node} />;
    default:
      return <NoteNode key={node.id} node={node} />;
  }
}

export function Canvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const isPanningRef = useRef(false);
  const lastPanPos = useRef({ x: 0, y: 0 });

  const { 
    x, y, scale, 
    pan, zoom, 
    isSpacePressed, setSpacePressed,
    isPanning, startPanning, stopPanning,
    isTransitioning 
  } = useViewportStore();
  
  const { 
    getNodesInCurrentBoard, 
    boardPath,
    updateConnecting,
    endConnecting,
    connectionDraft,
    selectNode,
    selectConnection
  } = useCanvasStore();
  
  const { screenToCanvas } = useCanvasCoords();
  
  const { 
    enterBoardWithAnimation, 
    navigateToBreadcrumbWithAnimation 
  } = useBoardTransition(viewportRef);

  // Selection state
  const [selectionBox, setSelectionBox] = React.useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const selectionStartRef = useRef<{ x: number; y: number } | null>(null);

  // Get nodes for current board
  const currentNodes = getNodesInCurrentBoard();

  // Update viewport transform
  // Apply initial viewport transform
  useEffect(() => {
    if (!viewportRef.current || isTransitioning) return;
    
    gsap.set(viewportRef.current, {
      x,
      y,
      scale,
      transformOrigin: '0 0',
    });
  }, [isTransitioning]); // Only run on mount and transition changes, not on x/y/scale

  // Handle keyboard events for space panning
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Panning with Space
      if (e.code === 'Space' && !e.repeat) {
        if ((document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA' || document.activeElement?.getAttribute('contenteditable') === 'true')) {
           return;
        }
        e.preventDefault();
        setSpacePressed(true);
      }

      // Deletion      // Delete / Backspace for deletion
      if (e.key === 'Delete' || e.key === 'Backspace') {
        // Don't delete if typing in an input
        if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement || (e.target as HTMLElement).isContentEditable) {
          return;
        }

        const { selectedNodeIds, selectedConnectionId, deleteSelectedNodes, deleteConnection } = useCanvasStore.getState();

        if (selectedConnectionId) {
          deleteConnection(selectedConnectionId);
        }
        
        if (selectedNodeIds.length > 0) {
          deleteSelectedNodes();
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        setSpacePressed(false);
        stopPanning();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [setSpacePressed, stopPanning]);

  // Handle mouse events for panning, connecting, AND selecting
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    // Middle mouse or Space+Left for panning
    if (e.button === 1 || (isSpacePressed && e.button === 0)) {
      isPanningRef.current = true;
      lastPanPos.current = { x: e.clientX, y: e.clientY };
      startPanning();
      return;
    }

    // Left click on background -> Start Selection/Section Creation
    if (e.button === 0 && !isSpacePressed) {
      const target = e.target as HTMLElement;
      const isOnNode = target.closest('[data-node-id]') || 
                       target.classList.contains('nodrag') ||
                       target.closest('.connection-handle');
      
      if (!isOnNode) {
        if (useCanvasStore.getState().activeTool !== 'section') {
            selectNode(null);
            selectConnection(null);
        }
        selectionStartRef.current = { x: e.clientX, y: e.clientY };
        return;
      }
    }
  }, [isSpacePressed, startPanning, selectNode, selectConnection]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    // 1. Panning
    if (isPanningRef.current && viewportRef.current) {
      const deltaX = e.clientX - lastPanPos.current.x;
      const deltaY = e.clientY - lastPanPos.current.y;
      
      const state = useViewportStore.getState();
      const newX = state.x + deltaX;
      const newY = state.y + deltaY;
      
      // Apply transform directly for zero-latency
      gsap.set(viewportRef.current, {
        x: newX,
        y: newY,
        scale: state.scale,
        transformOrigin: '0 0',
      });
      
      state.setPosition(newX, newY); // Update store
      lastPanPos.current = { x: e.clientX, y: e.clientY };
      return;
    }

    // 2. Drag Selection OR Section Creation
    if (selectionStartRef.current && containerRef.current) {
      const startX = selectionStartRef.current.x;
      const startY = selectionStartRef.current.y;
      const currentX = e.clientX;
      const currentY = e.clientY;

      // Calculate screen rect
      const left = Math.min(startX, currentX);
      const top = Math.min(startY, currentY);
      const width = Math.abs(currentX - startX);
      const height = Math.abs(currentY - startY);

      setSelectionBox({ x: left, y: top, w: width, h: height });

      // If creating section, we don't select nodes dynamically
      if (useCanvasStore.getState().activeTool === 'section') {
         return; 
      }

      // Calculate collisions with nodes (Selection Mode)
      const state = useViewportStore.getState();
      const rect = containerRef.current.getBoundingClientRect();
      
      const viewportX = state.x;
      const viewportY = state.y;
      const scale = state.scale;
      const containerLeft = rect.left;
      const containerTop = rect.top;

      const nodes = useCanvasStore.getState().getNodesInCurrentBoard();
      const selectedIds: string[] = [];

      nodes.forEach(node => {
        // Node rect in screen space
        const nodeScreenLeft = containerLeft + viewportX + (node.x * scale);
        const nodeScreenTop = containerTop + viewportY + (node.y * scale);
        const nodeScreenWidth = node.width * scale;
        const nodeScreenHeight = node.height * scale;
        const nodeScreenRight = nodeScreenLeft + nodeScreenWidth;
        const nodeScreenBottom = nodeScreenTop + nodeScreenHeight;

        const selRight = left + width;
        const selBottom = top + height;

        // Intersection check
        if (nodeScreenLeft < selRight && 
            nodeScreenRight > left && 
            nodeScreenTop < selBottom && 
            nodeScreenBottom > top) {
          selectedIds.push(node.id);
        }
      });
      
      if (selectedIds.length > 0 || useCanvasStore.getState().selectedNodeIds.length > 0) {
         useCanvasStore.getState().selectNodes(selectedIds);
      }
    }

    // 3. Connection Drafting
    if (connectionDraft) {
      const { x, y } = screenToCanvas(e.clientX, e.clientY);
      updateConnecting(x, y);
    }
  }, [connectionDraft, screenToCanvas, updateConnecting]);

  const handleMouseUp = useCallback((e: React.MouseEvent) => {
    if (isPanningRef.current) {
      isPanningRef.current = false;
      stopPanning();
    }
    
    if (selectionStartRef.current) {
      // If we were creating a section
      if (useCanvasStore.getState().activeTool === 'section' && selectionBox) {
          if (selectionBox.w > 20 && selectionBox.h > 20) {
              const { x, y } = screenToCanvas(selectionBox.x, selectionBox.y);
              const scale = useViewportStore.getState().scale;
              
              const canvasW = selectionBox.w / scale;
              const canvasH = selectionBox.h / scale;

              useCanvasStore.getState().addNode(
                  'section',
                  x,
                  y,
                  { name: 'Section ' + (Math.floor(Math.random() * 100)) },
                  canvasW,
                  canvasH
              );
              
              useCanvasStore.getState().setActiveTool('select');
          }
      } else if (selectionBox && selectionBox.w > 2 && selectionBox.h > 2) {
          // Standard Drag Selection - save the bounds!
          const { x, y } = screenToCanvas(selectionBox.x, selectionBox.y);
          const scale = useViewportStore.getState().scale;
          const canvasW = selectionBox.w / scale;
          const canvasH = selectionBox.h / scale;

          // Only set bounds if we actually selected something or just want to show the box?
          // User said "the trace of drag to select exists".
          if (useCanvasStore.getState().selectedNodeIds.length > 0) {
             useCanvasStore.getState().setSelectionBounds({
                 x,
                 y,
                 width: canvasW,
                 height: canvasH
             });
          }
      } else {
         // Clicked without dragging (or tiny drag)
         if (!useCanvasStore.getState().activeTool || useCanvasStore.getState().activeTool === 'select') {
             // If we clicked empty space, we normally deselect.
             // We cleared selectionBounds in handleMouseDown? No we didn't.
             // But selectNode(null) clears it.
             // If we clicked a node, selectNode was handled by the node itself?
             // Actually handleMouseDown handles background clicks.
         }
      }

      selectionStartRef.current = null;
      setSelectionBox(null);
    }

    if (connectionDraft) {
      endConnecting(); 
    }
  }, [stopPanning, connectionDraft, endConnecting, selectionBox, screenToCanvas]);

  // Handle wheel zoom with native listener for non-passive optimization
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (!viewportRef.current) return;

      const state = useViewportStore.getState();
      const currentScale = state.scale;
      const currentX = state.x;
      const currentY = state.y;

      // Normalize delta (handle different input devices)
      // Standard mouse wheel is ~100. Trackpads can be small floats.
      const delta = e.deltaY;
      
      // Use exponential zoom for natural feel on both devices
      // For trackpad (small delta): exp(-2 * 0.001) ~= 0.998 (smooth)
      // For mouse (100 delta): exp(-100 * 0.001) ~= 0.90 (step)
      const sensitivity = 0.002; 
      let newScale = currentScale * Math.exp(-delta * sensitivity);

      // Clamp scale
      const MIN_SCALE = 0.1;
      const MAX_SCALE = 10; // Increased max zoom for detail work
      newScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, newScale));

      if (newScale === currentScale) return;

      // Calculate new position (zoom towards cursor)
      const scaleRatio = newScale / currentScale;
      // Use clientX/Y directly as they match the screen coordinates used in the store
      const newX = e.clientX - (e.clientX - currentX) * scaleRatio;
      const newY = e.clientY - (e.clientY - currentY) * scaleRatio;

      // Apply transform IMMEDIATELY
      gsap.set(viewportRef.current, {
        x: newX,
        y: newY,
        scale: newScale,
        transformOrigin: '0 0',
        overwrite: 'auto' // Ensure we overwrite any ongoing animations
      });

      // Sync store (silent update if possible, or just set)
      state.setPosition(newX, newY);
      useViewportStore.setState({ scale: newScale });
    };

    // Add non-passive listener to block browser pinch-zoom/scroll
    container.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      container.removeEventListener('wheel', onWheel);
    };
  }, []);

  // Handle board navigation
  const handleEnterBoard = useCallback((boardId: string, boardName: string, element: HTMLElement) => {
    enterBoardWithAnimation(boardId, boardName, element);
  }, [enterBoardWithAnimation]);

  const handleBreadcrumbNavigate = useCallback((index: number) => {
    const targetIndex = index;
    const currentBoardIndex = boardPath.length - 1;
    
    if (targetIndex < currentBoardIndex) {
      navigateToBreadcrumbWithAnimation(index);
    }
  }, [boardPath.length, navigateToBreadcrumbWithAnimation]);

  return (
    <CanvasContainer
      ref={containerRef}
      className={isSpacePressed ? 'panning' : ''}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      // onWheel removed in favor of native listener
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
      }}
      onDrop={(e) => {
        e.preventDefault();
        
        // Handle Toolbar Drop (New Node)
        const nodeType = e.dataTransfer.getData('application/nebula-node');
        if (nodeType) {
          const { x, y } = screenToCanvas(e.clientX, e.clientY);
          
          let data = {};
          if (nodeType === 'note') {
            data = { content: '' };
          } else if (nodeType === 'board') {
            data = { name: 'New Board' };
          } else if (nodeType === 'media') {
             // Placeholder for media if dropped from toolbar without file
             data = { url: '', mediaType: 'image' };
          } else if (nodeType === 'link') {
             data = { url: '', metadata: null };
          } else if (nodeType === 'table') {
             data = { rows: 6, cols: 4, tableData: {} };
          } else if (nodeType === 'task') {
             data = { items: [{ id: `task_${Date.now()}`, text: 'New task', completed: false }] };
          } else if (nodeType === 'document') {
             data = { title: 'New Document', content: '' };
          } else if (nodeType === 'sketch') {
             data = { sketch: '' };
          } else if (nodeType === 'map') {
             data = { url: '', mapData: null };
          } else if (nodeType === 'audio') {
             data = { url: '', audioData: null };
          } else if (nodeType === 'video') {
             data = { url: '', videoData: null };
          } else if (nodeType === 'color') {
             data = { colorData: { hex: '#EC1414', name: 'Crimson Red' } };
          }

          const defaultWidth = nodeType === 'table' ? (34 + (4 * 100)) : nodeType === 'task' ? 280 : nodeType === 'document' ? 120 : nodeType === 'sketch' ? 240 : nodeType === 'map' ? 300 : nodeType === 'audio' ? 450 : nodeType === 'video' ? 300 : nodeType === 'color' ? 200 : undefined;
          const defaultHeight = nodeType === 'table' ? (30 + (6 * 34)) : nodeType === 'task' ? 100 : nodeType === 'document' ? 140 : nodeType === 'sketch' ? 180 : nodeType === 'map' ? 100 : nodeType === 'audio' ? 80 : nodeType === 'video' ? 100 : nodeType === 'color' ? 200 : undefined;

          useCanvasStore.getState().addNode(
            nodeType as any,
            x - (defaultWidth ? defaultWidth/2 : 100), // Center approx
            y - (defaultHeight ? defaultHeight/2 : 50),
            data,
            defaultWidth,
            defaultHeight
          );
          return;
        }

        // Handle file drops (Images from OS)
        if (e.dataTransfer.files?.length > 0) {
          const file = e.dataTransfer.files[0];
          if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (event) => {
              const src = event.target?.result as string;
              if (src) {
                // Load image to get natural dimensions
                const img = new Image();
                img.onload = () => {
                   const { x: canvasX, y: canvasY } = screenToCanvas(e.clientX, e.clientY);
                   
                   // Use natural dimensions without clamping
                   const width = img.naturalWidth;
                   const height = img.naturalHeight;

                   // Center the node
                   const x = canvasX - (width / 2);
                   const y = canvasY - (height / 2);

                   useCanvasStore.getState().addNode(
                     'media', 
                     x, 
                     y, 
                     { url: src, mediaType: 'image' },
                     width,
                     height
                   );
                };
                img.src = src;
              }
            };
            reader.readAsDataURL(file);
          }
          return;
        }
      }}
    >
      <GridPattern style={{ backgroundPosition: `${x % 40}px ${y % 40}px` }} />
      <CanvasViewport ref={viewportRef}>
        {/* Render sections first (background) - Sorted by Area (Largest first -> Bottom) */}
        {currentNodes
          .filter(n => n.type === 'section')
          .sort((a, b) => (b.width * b.height) - (a.width * a.height))
          .map((node) => renderNode(node, handleEnterBoard))}
          
        <ConnectionLayer />
        
        {/* Render other nodes on top */}
        {currentNodes.filter(n => n.type !== 'section').map((node) => renderNode(node, handleEnterBoard))}
        
        {/* Floating Toolbars Overlay */}
        <NodeToolbarLayer />
      </CanvasViewport>

      <Breadcrumbs onNavigate={handleBreadcrumbNavigate} />
      <Toolbar />
      {selectionBox && (
        <SelectionRect
            style={{
                left: selectionBox.x,
                top: selectionBox.y,
                width: selectionBox.w,
                height: selectionBox.h,
            }}
        />
      )}
      <CanvasHint>
        <span>{Math.round(scale * 100)}%</span>
        <span style={{ opacity: 0.3, margin: '0 8px' }}>|</span>
        <kbd>Space</kbd> + Drag to pan • Scroll to zoom
      </CanvasHint>
    </CanvasContainer>
  );
}
