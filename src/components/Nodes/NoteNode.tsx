'use client';

import React from 'react';
import styled from '@emotion/styled';
import { BaseNode } from './BaseNode';
import { CanvasNode } from '@/types/canvas';
import { useCanvasStore } from '@/stores/canvasStore';

interface NoteNodeProps {
  node: CanvasNode;
}

const NoteContent = styled.div`
  width: 100%;
  height: 100%;
  font-family: 'Inter', system-ui, sans-serif;
  font-size: 14px;
  line-height: 1.6;
  color: #333333;
  white-space: pre-wrap;
  outline: none;
  overflow: auto;
  
  &::-webkit-scrollbar {
    width: 4px;
  }
  
  &::-webkit-scrollbar-track {
    background: transparent;
  }
  
  &::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.2);
    border-radius: 0;
  }

  &:empty:before {
    content: attr(data-placeholder);
    color: rgba(51, 51, 51, 0.35);
    font-style: italic;
    pointer-events: none;
  }
`;

export function NoteNode({ node }: NoteNodeProps) {
  const { updateNode } = useCanvasStore();
  const [isEditing, setIsEditing] = React.useState(false);
  const contentRef = React.useRef<HTMLDivElement>(null);
  
  const content = (node.data.content as string) || '';
  
  const handleDoubleClick = () => {
    setIsEditing(true);
    // Small timeout to ensure efficient focus after render
    setTimeout(() => {
      contentRef.current?.focus();
    }, 0);
  };

  const handleBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    setIsEditing(false);
    const newContent = e.target.innerText;
    if (newContent !== node.data.content) {
      updateNode(node.id, {
        data: { ...node.data, content: newContent }
      });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    e.stopPropagation(); // Prevent canvas hotkeys while typing
  };

  return (
    <BaseNode node={node} onDoubleClick={handleDoubleClick}>
      <NoteContent
        ref={contentRef}
        contentEditable={isEditing}
        suppressContentEditableWarning
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        data-placeholder="New note..."
        className={isEditing ? "nodrag" : ""} // Only prevent dragging when editing
        style={{ 
          cursor: isEditing ? 'text' : 'inherit',
          userSelect: isEditing ? 'text' : 'none'
        }}
      >
        {content}
      </NoteContent>
    </BaseNode>
  );
}
