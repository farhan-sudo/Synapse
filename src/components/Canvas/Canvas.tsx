'use client';

import React, { useRef, useEffect, useCallback } from 'react';
import styled from '@emotion/styled';
import gsap from 'gsap';
import { useCanvasStore } from '@/stores/canvasStore';
import { useViewportStore } from '@/stores/viewportStore';
import { useBoardTransition } from '@/hooks/useBoardTransition';
import { useCanvasCoords } from '@/hooks/useCanvasCoords';
import { BoardNode, NoteNode } from '@/components/Nodes';
import { Breadcrumbs } from '@/components/Navigation/Breadcrumbs';
import { ConnectionLayer } from '@/components/Connections/ConnectionLayer';
import { CanvasNode } from '@/types/canvas';

const CanvasContainer = styled.div`
  position: fixed;
  inset: 0;
  overflow: hidden;
  background: linear-gradient(135deg, #0a0a0f 0%, #151520 50%, #0d0d15 100%);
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
  will-change: transform;
`;

const GridPattern = styled.div`
  position: absolute;
  inset: -100%;
  width: 300%;
  height: 300%;
  background-image: 
    radial-gradient(circle, rgba(255, 255, 255, 0.03) 1px, transparent 1px);
  background-size: 40px 40px;
  pointer-events: none;
`;

const CanvasHint = styled.div`
  position: fixed;
  bottom: 20px;
  right: 20px;
  z-index: 1000;
  padding: 12px 16px;
  background: rgba(20, 20, 30, 0.9);
  backdrop-filter: blur(20px);
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.5);
  
  kbd {
    background: rgba(255, 255, 255, 0.1);
    padding: 2px 6px;
    border-radius: 4px;
    margin: 0 4px;
  }
`;

// Render node based on type
function renderNode(
  node: CanvasNode,
  onEnterBoard: (boardId: string, boardName: string, element: HTMLElement) => void
) {
  switch (node.type) {
    case 'board':
      return <BoardNode key={node.id} node={node} onEnterBoard={onEnterBoard} />;
    case 'note':
      return <NoteNode key={node.id} node={node} />;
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
    connectionDraft
  } = useCanvasStore();
  
  const { screenToCanvas } = useCanvasCoords();
  
  const { 
    enterBoardWithAnimation, 
    navigateToBreadcrumbWithAnimation 
  } = useBoardTransition(viewportRef);

  // Get nodes for current board
  const currentNodes = getNodesInCurrentBoard();

  // Update viewport transform
  useEffect(() => {
    if (!viewportRef.current || isTransitioning) return;
    
    gsap.set(viewportRef.current, {
      x,
      y,
      scale,
    });
  }, [x, y, scale, isTransitioning]);

  // Handle keyboard events for space panning
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        setSpacePressed(true);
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

  // Handle mouse events for panning AND connecting
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    // Middle mouse or Space+Left for panning
    if (e.button === 1 || (isSpacePressed && e.button === 0)) {
      isPanningRef.current = true;
      lastPanPos.current = { x: e.clientX, y: e.clientY };
      startPanning();
    }
  }, [isSpacePressed, startPanning]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    // Panning
    if (isPanningRef.current) {
      const deltaX = e.clientX - lastPanPos.current.x;
      const deltaY = e.clientY - lastPanPos.current.y;
      lastPanPos.current = { x: e.clientX, y: e.clientY };
      pan(deltaX, deltaY);
    }

    // Connecting
    if (connectionDraft) {
      const { x: canvasX, y: canvasY } = screenToCanvas(e.clientX, e.clientY);
      updateConnecting(canvasX, canvasY);
    }
  }, [pan, connectionDraft, screenToCanvas, updateConnecting]);

  const handleMouseUp = useCallback(() => {
    isPanningRef.current = false;
    stopPanning();
    
    // End connection draft if dropped on canvas (cancel)
    // If dropped on a node, the node's handleMouseUp will fire first/propagation handled
    if (connectionDraft) {
      endConnecting(); // No targetId = cancel
    }
  }, [stopPanning, connectionDraft, endConnecting]);

  // Handle wheel zoom
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    zoom(e.deltaY, e.clientX, e.clientY);
  }, [zoom]);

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
      onWheel={handleWheel}
    >
      <CanvasViewport ref={viewportRef}>
        <GridPattern />
        <ConnectionLayer />
        {currentNodes.map((node) => renderNode(node, handleEnterBoard))}
      </CanvasViewport>

      <Breadcrumbs onNavigate={handleBreadcrumbNavigate} />
      
      <CanvasHint>
        <kbd>Space</kbd> + Drag to pan • Scroll to zoom
      </CanvasHint>
    </CanvasContainer>
  );
}
