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
  padding: 0;
  gap: 4px;
  user-select: none;
`;

const IconWrapper = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: transform 0.15s ease;
  
  &:hover {
    transform: scale(1.05);
  }
  
  svg {
    width: 81px;
    height: 81px;
    color: #6366f1;
    filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.15));
  }
`;

const DocumentTitle = styled.div`
  font-size: 13px;
  font-weight: 500;
  color: #333333;
  text-align: center;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: text;
  padding: 0 2px;
  border-radius: 0;
  
  &:hover {
    background: rgba(255, 255, 255, 0.05);
  }
`;

const TitleInput = styled.input`
  font-size: 13px;
  font-weight: 500;
  color: #333333;
  text-align: center;
  max-width: 100%;
  background: rgba(255, 255, 255, 0.1);
  border: none;
  border-radius: 0;
  padding: 2px 4px;
  outline: none;
  
  &:focus {
    border-color: rgba(99, 102, 241, 0.8);
  }
`;

const WordCount = styled.div`
  font-size: 11px;
  color: #333333;
`;

interface DocumentNodeProps {
  node: CanvasNode;
}

export function DocumentNode({ node }: DocumentNodeProps) {
  const { updateNode, resizeNode } = useCanvasStore();
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  
  const title = (node.data.title as string) || 'New Document';
  const content = (node.data.content as string) || '';
  
  // Auto-resize legacy nodes to match new compact size
  useEffect(() => {
    if (node.width === 160 && node.height === 180) {
      resizeNode(node.id, 120, 140);
    }
  }, [node.width, node.height, node.id, resizeNode]);
  
  const wordCount = useMemo(() => {
    // Strip HTML tags before counting
    const text = content.replace(/<[^>]*>/g, ' ').trim();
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
