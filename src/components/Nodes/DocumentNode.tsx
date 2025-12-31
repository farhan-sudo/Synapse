'use client';

import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import styled from '@emotion/styled';
import { CanvasNode } from '@/types/canvas';
import { useCanvasStore } from '@/stores/canvasStore';
import { FileText } from 'lucide-react';
import { BaseNode } from './BaseNode';
import { DocumentEditor } from '../UI/DocumentEditor';

const DocumentCard = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 16px;
  gap: 12px;
  user-select: none;
`;

const IconWrapper = styled.div`
  width: 80px;
  height: 100px;
  background: linear-gradient(135deg, rgba(60, 60, 75, 0.9) 0%, rgba(45, 45, 60, 0.9) 100%);
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  cursor: pointer;
  transition: all 0.15s ease;
  
  &:hover {
    background: linear-gradient(135deg, rgba(70, 70, 90, 0.95) 0%, rgba(55, 55, 75, 0.95) 100%);
    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.4);
  }
  
  /* Folded corner effect */
  &::before {
    content: '';
    position: absolute;
    top: 0;
    right: 0;
    width: 16px;
    height: 16px;
    background: linear-gradient(135deg, transparent 50%, rgba(80, 80, 100, 0.9) 50%);
    border-radius: 0 4px 0 0;
  }
  
  svg {
    width: 32px;
    height: 32px;
    color: rgba(160, 160, 180, 0.8);
  }
`;

const DocumentTitle = styled.div`
  font-size: 13px;
  font-weight: 500;
  color: rgba(220, 220, 230, 0.95);
  text-align: center;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: text;
  padding: 2px 4px;
  border-radius: 4px;
  
  &:hover {
    background: rgba(255, 255, 255, 0.05);
  }
`;

const TitleInput = styled.input`
  font-size: 13px;
  font-weight: 500;
  color: rgba(220, 220, 230, 0.95);
  text-align: center;
  max-width: 100%;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(99, 102, 241, 0.5);
  border-radius: 4px;
  padding: 2px 4px;
  outline: none;
  
  &:focus {
    border-color: rgba(99, 102, 241, 0.8);
  }
`;

const WordCount = styled.div`
  font-size: 11px;
  color: rgba(140, 140, 160, 0.6);
`;

interface DocumentNodeProps {
  node: CanvasNode;
}

export function DocumentNode({ node }: DocumentNodeProps) {
  const { updateNode } = useCanvasStore();
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  
  const title = (node.data.title as string) || 'New Document';
  const content = (node.data.content as string) || '';
  
  const wordCount = useMemo(() => {
    const text = content.trim();
    if (!text) return 0;
    return text.split(/\s+/).filter(Boolean).length;
  }, [content]);

  // Double-click on ICON opens editor
  const handleIconDoubleClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setIsEditorOpen(true);
  }, []);

  // Double-click on TITLE starts inline editing
  const handleTitleDoubleClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setIsEditingTitle(true);
    setEditTitle(title);
  }, [title]);

  const handleTitleSave = useCallback(() => {
    const newTitle = editTitle.trim() || 'New Document';
    updateNode(node.id, {
      data: {
        ...node.data,
        title: newTitle
      }
    });
    setIsEditingTitle(false);
  }, [editTitle, node.id, node.data, updateNode]);

  const handleTitleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleTitleSave();
    } else if (e.key === 'Escape') {
      setIsEditingTitle(false);
    }
  }, [handleTitleSave]);

  const handleSave = useCallback((newTitle: string, newContent: string) => {
    updateNode(node.id, {
      data: {
        ...node.data,
        title: newTitle,
        content: newContent
      }
    });
  }, [node.id, node.data, updateNode]);

  const handleClose = useCallback(() => {
    setIsEditorOpen(false);
  }, []);

  // Focus input when editing
  useEffect(() => {
    if (isEditingTitle && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditingTitle]);

  return (
    <>
      <BaseNode node={node}>
        <DocumentCard>
          <IconWrapper onDoubleClick={handleIconDoubleClick} className="nodrag">
            <FileText />
          </IconWrapper>
          
          {isEditingTitle ? (
            <TitleInput
              ref={inputRef}
              className="nodrag"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              onBlur={handleTitleSave}
              onKeyDown={handleTitleKeyDown}
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <DocumentTitle onDoubleClick={handleTitleDoubleClick}>
              {title}
            </DocumentTitle>
          )}
          
          <WordCount>{wordCount} words</WordCount>
        </DocumentCard>
      </BaseNode>
      
      {isEditorOpen && (
        <DocumentEditor
          title={title}
          content={content}
          onSave={handleSave}
          onClose={handleClose}
        />
      )}
    </>
  );
}
