'use client';

import React from 'react';
import styled from '@emotion/styled';
import { Folder, ChevronRight } from 'lucide-react';
import { BaseNode } from './BaseNode';
import { CanvasNode } from '@/types/canvas';

interface BoardNodeProps {
  node: CanvasNode;
  onEnterBoard: (boardId: string, boardName: string, element: HTMLElement) => void;
}

const BoardContainer = styled.div<{ $color: string }>`
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const BoardHeader = styled.div<{ $color: string }>`
  display: flex;
  align-items: center;
  gap: 10px;
  
  svg {
    color: ${(props) => props.$color};
    filter: drop-shadow(0 0 8px ${(props) => props.$color}40);
  }
`;

const BoardTitle = styled.h3`
  font-family: 'Inter', system-ui, sans-serif;
  font-size: 14px;
  font-weight: 600;
  color: #fff;
  margin: 0;
  letter-spacing: -0.01em;
`;

const BoardPreview = styled.div<{ $color: string }>`
  flex: 1;
  background: linear-gradient(
    135deg,
    ${(props) => props.$color}15 0%,
    ${(props) => props.$color}05 100%
  );
  border-radius: 12px;
  border: 1px dashed ${(props) => props.$color}30;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
  
  &::after {
    content: '';
    position: absolute;
    inset: 0;
    background: radial-gradient(
      circle at center,
      transparent 0%,
      rgba(0, 0, 0, 0.2) 100%
    );
  }
`;

const EnterHint = styled.div<{ $color: string }>`
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: ${(props) => props.$color};
  opacity: 0.8;
  z-index: 1;
  
  svg {
    animation: pulse 2s ease-in-out infinite;
  }
  
  @keyframes pulse {
    0%, 100% { transform: translateX(0); opacity: 0.8; }
    50% { transform: translateX(4px); opacity: 1; }
  }
`;

const BoardNodeRef = React.forwardRef<HTMLDivElement, BoardNodeProps>(
  function BoardNodeComponent({ node, onEnterBoard }, ref) {
    const color = (node.data.color as string) || '#6366f1';
    const name = (node.data.name as string) || 'Untitled Board';

    const handleDoubleClick = () => {
      const element = document.querySelector(`[data-node-id="${node.id}"]`);
      if (element instanceof HTMLElement) {
        onEnterBoard(node.id, name, element);
      }
    };

    return (
      <div ref={ref} data-node-id={node.id}>
        <BaseNode node={node} onDoubleClick={handleDoubleClick}>
          <BoardContainer $color={color}>
            <BoardHeader $color={color}>
              <Folder size={20} />
              <BoardTitle>{name}</BoardTitle>
            </BoardHeader>
            <BoardPreview $color={color}>
              <EnterHint $color={color}>
                <span>Double-click to enter</span>
                <ChevronRight size={16} />
              </EnterHint>
            </BoardPreview>
          </BoardContainer>
        </BaseNode>
      </div>
    );
  }
);

export { BoardNodeRef as BoardNode };
