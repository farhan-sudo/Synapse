'use client';

import React, { useCallback, useState, useRef, useEffect } from 'react';
import styled from '@emotion/styled';
import { CanvasNode } from '@/types/canvas';
import { useCanvasStore } from '@/stores/canvasStore';
import { Folder } from 'lucide-react';
import { BaseNode } from './BaseNode';

const FolderContainer = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 4px;
  gap: 4px;
  cursor: pointer;
  user-select: none;
`;

const FolderIcon = styled.div<{ $color: string }>`
  svg {
    width: 48px;
    height: 48px;
    color: ${props => props.$color};
    filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.15));
    transition: transform 0.15s ease;
  }
  
  &:hover svg {
    transform: scale(1.05);
  }
`;

const LabelContainer = styled.div`
  height: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const FolderLabel = styled.div`
  font-size: 11px;
  font-weight: 500;
  color: #333333;
  text-align: center;
  max-width: 80px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: text;
  padding: 2px 4px;
  border-radius: 2px;
  line-height: 14px;
  
  &:hover {
    background: rgba(0, 0, 0, 0.05);
  }
`;

const LabelInput = styled.input`
  font-size: 11px;
  font-weight: 500;
  color: #333333;
  text-align: center;
  max-width: 80px;
  width: 80px;
  padding: 1px 4px;
  border: 1px solid #6366f1;
  border-radius: 2px;
  background: white;
  outline: none;
  line-height: 14px;
  height: 18px;
  box-sizing: border-box;
`;

interface BoardNodeProps {
  node: CanvasNode;
}



export function BoardNode({ node }: BoardNodeProps) {
  const { enterBoard, updateNode } = useCanvasStore();
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  
  const title = (node.data.name as string) || (node.data.title as string) || 'Board';
  const color = (node.data.color as string) || '#6366f1';

  const handleDoubleClick = useCallback(() => {
    if (!isEditing) {
      enterBoard(node.id, title);
    }
  }, [node.id, title, enterBoard, isEditing]);

  const handleLabelClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setEditValue(title);
    setIsEditing(true);
  }, [title]);

  const handleSave = useCallback(() => {
    const newName = editValue.trim() || 'Board';
    updateNode(node.id, {
      data: {
        ...node.data,
        name: newName
      }
    });
    setIsEditing(false);
  }, [editValue, node.id, node.data, updateNode]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === 'Enter') {
      handleSave();
    } else if (e.key === 'Escape') {
      setIsEditing(false);
    }
  }, [handleSave]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  return (
    <BaseNode node={node} onDoubleClick={handleDoubleClick}>
      <FolderContainer>
        <FolderIcon $color={color}>
          <Folder fill={color} strokeWidth={1.5} />
        </FolderIcon>
        <LabelContainer>
          {isEditing ? (
            <LabelInput
              ref={inputRef}
              className="nodrag"
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              onBlur={handleSave}
              onKeyDown={handleKeyDown}
              onMouseDown={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <FolderLabel 
              className="nodrag"
              onClick={handleLabelClick}
              onMouseDown={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
            >
              {title}
            </FolderLabel>
          )}
        </LabelContainer>
      </FolderContainer>
    </BaseNode>
  );
}
