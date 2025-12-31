'use client';

import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import styled from '@emotion/styled';
import { X, Bold, Italic, Strikethrough, Underline, List, ListOrdered, AlignLeft, Type } from 'lucide-react';

const Overlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.85);
  z-index: 10000;
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(4px);
`;

const EditorContainer = styled.div`
  width: 90vw;
  height: 85vh;
  max-width: 900px;
  background: #1e1e26;
  border-radius: 12px;
  box-shadow: 0 24px 72px rgba(0, 0, 0, 0.5);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.1);
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
`;

const TitleInput = styled.input`
  flex: 1;
  font-size: 18px;
  font-weight: 600;
  color: rgba(240, 240, 250, 0.95);
  background: transparent;
  border: none;
  outline: none;
  
  &::placeholder {
    color: rgba(140, 140, 160, 0.5);
  }
`;

const CloseButton = styled.button`
  width: 32px;
  height: 32px;
  border-radius: 6px;
  background: transparent;
  border: none;
  color: rgba(180, 180, 200, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.15s ease;
  
  &:hover {
    background: rgba(255, 255, 255, 0.1);
    color: rgba(240, 240, 250, 0.95);
  }
  
  svg {
    width: 18px;
    height: 18px;
  }
`;

const ToolbarAndContent = styled.div`
  display: flex;
  flex: 1;
  overflow: hidden;
`;

const Toolbar = styled.div`
  width: 48px;
  border-right: 1px solid rgba(255, 255, 255, 0.08);
  padding: 12px 8px;
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

const ToolButton = styled.button<{ $active?: boolean }>`
  width: 32px;
  height: 32px;
  border-radius: 6px;
  background: ${props => props.$active ? 'rgba(99, 102, 241, 0.2)' : 'transparent'};
  border: none;
  color: ${props => props.$active ? '#818cf8' : 'rgba(160, 160, 180, 0.7)'};
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.15s ease;
  
  &:hover {
    background: rgba(255, 255, 255, 0.1);
    color: rgba(220, 220, 240, 0.95);
  }
  
  &:disabled {
    opacity: 0.3;
    cursor: not-allowed;
  }
  
  svg {
    width: 16px;
    height: 16px;
  }
`;

const Divider = styled.div`
  height: 1px;
  background: rgba(255, 255, 255, 0.08);
  margin: 8px 0;
`;

const ContentArea = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
`;

const TextArea = styled.textarea`
  flex: 1;
  padding: 20px;
  font-size: 14px;
  line-height: 1.7;
  color: rgba(220, 220, 230, 0.95);
  background: transparent;
  border: none;
  outline: none;
  resize: none;
  font-family: inherit;
  
  &::placeholder {
    color: rgba(140, 140, 160, 0.4);
  }
`;

const Footer = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
`;

const WordCountDisplay = styled.div`
  font-size: 12px;
  color: rgba(140, 140, 160, 0.6);
`;

const SaveButton = styled.button`
  padding: 8px 20px;
  border-radius: 6px;
  background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
  border: none;
  color: white;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s ease;
  
  &:hover {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(99, 102, 241, 0.3);
  }
`;

interface DocumentEditorProps {
  title: string;
  content: string;
  onSave: (title: string, content: string) => void;
  onClose: () => void;
}

export function DocumentEditor({ title, content, onSave, onClose }: DocumentEditorProps) {
  const [editTitle, setEditTitle] = useState(title);
  const [editContent, setEditContent] = useState(content);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  
  const wordCount = useMemo(() => {
    const text = editContent.trim();
    if (!text) return 0;
    return text.split(/\s+/).filter(Boolean).length;
  }, [editContent]);

  const handleSave = useCallback(() => {
    onSave(editTitle.trim() || 'New Document', editContent);
    onClose();
  }, [editTitle, editContent, onSave, onClose]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 's' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleSave();
    }
  }, [onClose, handleSave]);

  const handleOverlayClick = useCallback((e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      handleSave();
    }
  }, [handleSave]);

  const applyFormat = useCallback((format: string) => {
    const textarea = textAreaRef.current;
    if (!textarea) return;
    
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = editContent.substring(start, end);
    
    let wrapper = '';
    switch (format) {
      case 'bold': wrapper = '**'; break;
      case 'italic': wrapper = '*'; break;
      case 'strikethrough': wrapper = '~~'; break;
      case 'underline': wrapper = '__'; break;
      default: return;
    }
    
    const newContent = 
      editContent.substring(0, start) + 
      wrapper + selectedText + wrapper + 
      editContent.substring(end);
    
    setEditContent(newContent);
    
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + wrapper.length, end + wrapper.length);
    }, 0);
  }, [editContent]);

  const insertList = useCallback((ordered: boolean) => {
    const textarea = textAreaRef.current;
    if (!textarea) return;
    
    const start = textarea.selectionStart;
    const prefix = ordered ? '1. ' : '• ';
    
    const newContent = 
      editContent.substring(0, start) + 
      '\n' + prefix + 
      editContent.substring(start);
    
    setEditContent(newContent);
    
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length + 1, start + prefix.length + 1);
    }, 0);
  }, [editContent]);

  useEffect(() => {
    textAreaRef.current?.focus();
  }, []);

  return createPortal(
    <Overlay onClick={handleOverlayClick} onKeyDown={handleKeyDown}>
      <EditorContainer onClick={(e) => e.stopPropagation()}>
        <Header>
          <TitleInput
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            placeholder="Document title..."
            autoFocus
          />
          <CloseButton onClick={onClose}>
            <X />
          </CloseButton>
        </Header>
        
        <ToolbarAndContent>
          <Toolbar>
            <ToolButton title="Text style">
              <Type />
            </ToolButton>
            <Divider />
            <ToolButton onClick={() => applyFormat('bold')} title="Bold (Ctrl+B)">
              <Bold />
            </ToolButton>
            <ToolButton onClick={() => applyFormat('italic')} title="Italic (Ctrl+I)">
              <Italic />
            </ToolButton>
            <ToolButton onClick={() => applyFormat('strikethrough')} title="Strikethrough">
              <Strikethrough />
            </ToolButton>
            <ToolButton onClick={() => applyFormat('underline')} title="Underline (Ctrl+U)">
              <Underline />
            </ToolButton>
            <Divider />
            <ToolButton onClick={() => insertList(false)} title="Bullet list">
              <List />
            </ToolButton>
            <ToolButton onClick={() => insertList(true)} title="Numbered list">
              <ListOrdered />
            </ToolButton>
            <Divider />
            <ToolButton title="Align">
              <AlignLeft />
            </ToolButton>
          </Toolbar>
          
          <ContentArea>
            <TextArea
              ref={textAreaRef}
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              placeholder="Start typing..."
              onKeyDown={handleKeyDown}
            />
          </ContentArea>
        </ToolbarAndContent>
        
        <Footer>
          <WordCountDisplay>{wordCount} words</WordCountDisplay>
          <SaveButton onClick={handleSave}>Save</SaveButton>
        </Footer>
      </EditorContainer>
    </Overlay>,
    document.body
  );
}
