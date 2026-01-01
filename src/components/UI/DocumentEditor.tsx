'use client';

import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import styled from '@emotion/styled';
import { X, Bold, Italic, Strikethrough, Underline, List, ListOrdered, AlignLeft, Type, AlignCenter, AlignRight, Heading1, Heading2 } from 'lucide-react';

const Overlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(253, 251, 247, 0.85);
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
  background: #ffffff;
  border-radius: 0;
  box-shadow: 0 24px 72px rgba(0, 0, 0, 0.5);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 3px solid rgba(0, 0, 0, 0.1);
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.08);
`;

const TitleInput = styled.input`
  flex: 1;
  font-size: 18px;
  font-weight: 600;
  color: #333333;
  background: transparent;
  border: none;
  outline: none;
  
  &::placeholder {
    color: #333333;
  }
`;

const CloseButton = styled.button`
  width: 32px;
  height: 32px;
  border-radius: 0;
  background: transparent;
  border: none;
  color: #333333;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.15s ease;
  
  &:hover {
    background: rgba(0, 0, 0, 0.05);
    color: #333333;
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
  border-right: 1px solid rgba(0, 0, 0, 0.08);
  padding: 12px 8px;
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

const ToolButton = styled.button<{ $active?: boolean }>`
  width: 32px;
  height: 32px;
  border-radius: 0;
  background: ${props => props.$active ? 'rgba(99, 102, 241, 0.2)' : 'transparent'};
  border: none;
  color: ${props => props.$active ? '#6366f1' : '#71717a'};
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.15s ease;
  
  &:hover {
    background: rgba(0, 0, 0, 0.05);
    color: #333333;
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
  background: rgba(0, 0, 0, 0.08);
  margin: 8px 0;
`;

const ContentArea = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
`;

const EditableContent = styled.div`
  flex: 1;
  padding: 40px;
  font-size: 16px;
  line-height: 1.7;
  color: #333333;
  background: transparent;
  outline: none;
  font-family: 'Georgia', 'Times New Roman', serif; /* More document-like font */
  overflow-y: auto;
  
  h1 { font-size: 2em; margin-bottom: 0.5em; font-weight: 700; }
  h2 { font-size: 1.5em; margin-bottom: 0.5em; font-weight: 600; }
  p { margin-bottom: 1em; }
  ul { list-style-type: disc; padding-left: 1.5em; margin-bottom: 1em; }
  ol { list-style-type: decimal; padding-left: 1.5em; margin-bottom: 1em; }
  
  &[data-placeholder]:empty:before {
    content: attr(data-placeholder);
    color: #999;
    font-style: italic;
  }
`;

const Footer = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 20px;
  border-top: 1px solid rgba(0, 0, 0, 0.08);
`;

const WordCountDisplay = styled.div`
  font-size: 12px;
  color: #333333;
`;

const SaveButton = styled.button`
  padding: 8px 20px;
  border-radius: 0;
  background: #6366f1;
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

// Custom Font Dropdown Components
const DropdownContainer = styled.div`
  position: relative;
  margin-right: 16px;
  width: 140px;
`;

const DropdownTrigger = styled.div`
  height: 32px;
  padding: 0 12px;
  border: 1px solid rgba(0, 0, 0, 0.1);
  background: transparent;
  color: #333333;
  font-size: 13px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  user-select: none;
  
  &:hover {
    background: rgba(0, 0, 0, 0.05);
  }
  
  &::after {
    content: '';
    width: 0; 
    height: 0; 
    border-left: 4px solid transparent;
    border-right: 4px solid transparent;
    border-top: 4px solid #333;
  }
`;

const DropdownMenu = styled.div`
  position: absolute;
  top: 100%;
  left: 0;
  width: 100%;
  max-height: 160px; /* Approx 5 items (32px each) */
  overflow-y: auto;
  background: white;
  border: 1px solid rgba(0, 0, 0, 0.1);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  z-index: 10;
  
  /* Scrollbar styling */
  &::-webkit-scrollbar {
    width: 6px;
  }
  &::-webkit-scrollbar-track {
    background: #f1f1f1;
  }
  &::-webkit-scrollbar-thumb {
    background: #ccc;
  }
`;

const DropdownItem = styled.div<{ $isSelected?: boolean }>`
  padding: 8px 12px;
  font-size: 13px;
  color: #333;
  cursor: pointer;
  background: ${props => props.$isSelected ? 'rgba(99, 102, 241, 0.1)' : 'transparent'};
  color: ${props => props.$isSelected ? '#6366f1' : '#333'};
  
  &:hover {
    background: rgba(0, 0, 0, 0.05);
  }
`;

// Top ~40 Popular Google Fonts to cover "All" common needs without killing performance
const AVAILABLE_FONTS = [
  // Sans Serif
  "Inter", "Roboto", "Open Sans", "Lato", "Montserrat", "Poppins", 
  "Roboto Condensed", "Oswald", "Raleway", "Nunito", "Ubuntu", 
  "Rubik", "Work Sans", "Quicksand", "Fira Sans", "Barlow",
  
  // Serif
  "Merriweather", "Playfair Display", "Lora", "PT Serif", "Libre Baskerville", 
  "Bitter", "Crimson Text", "Cormorant Garamond", "EB Garamond",
  
  // Monospace
  "Roboto Mono", "Inconsolata", "Source Code Pro", "Space Mono", "Courier Prime",
  
  // Handwriting / Display
  "Dancing Script", "Pacifico", "Shadows Into Light", "Caveat", "Satisfy", 
  "Permanent Marker", "Amatic SC", "Comfortaa", "Comic Neue", "Lobster"
].sort();

const generateGoogleFontsUrl = () => {
  const families = AVAILABLE_FONTS.map(font => 
    `${font.replace(/ /g, '+')}:ital,wght@0,400;0,700;1,400;1,700`
  ).join('&family=');
  return `https://fonts.googleapis.com/css2?family=${families}&display=swap`;
};

interface DocumentEditorProps {
  title: string;
  content: string;
  onSave: (title: string, content: string) => void;
  onClose: () => void;
}

export function DocumentEditor({ title, content, onSave, onClose }: DocumentEditorProps) {
  const [editTitle, setEditTitle] = useState(title);
  const editorRef = useRef<HTMLDivElement>(null);
  const [wordCount, setWordCount] = useState(0);
  
  // Font Dropdown State
  const [isFontDropdownOpen, setIsFontDropdownOpen] = useState(false);
  const [selectedFont, setSelectedFont] = useState('Georgia');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Initialize content and fonts
  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.innerHTML = content;
      updateWordCount();
    }
    
    // Inject Google Fonts Dynamically
    const fontUrl = generateGoogleFontsUrl();
    if (!document.querySelector(`link[href^="https://fonts.googleapis.com"]`)) {
      const link = document.createElement('link');
      link.href = fontUrl;
      link.rel = 'stylesheet';
      document.head.appendChild(link);
    }
    
    // Close dropdown when clicking outside
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsFontDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);

  }, []);

  const updateWordCount = useCallback(() => {
    if (editorRef.current) {
      const text = editorRef.current.innerText.trim();
      setWordCount(text ? text.split(/\s+/).filter(Boolean).length : 0);
    }
  }, []);

  const handleSave = useCallback(() => {
    if (editorRef.current) {
      onSave(editTitle.trim() || 'New Document', editorRef.current.innerHTML);
    }
    onClose();
  }, [editTitle, onSave, onClose]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      if (isFontDropdownOpen) {
        setIsFontDropdownOpen(false);
        e.stopPropagation();
        return;
      }
      handleSave();
    } else if (e.key === 's' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleSave();
    }
  }, [handleSave, isFontDropdownOpen]);

  const handleOverlayClick = useCallback((e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      handleSave();
    }
  }, [handleSave]);

  const execCmd = (command: string, value: string | undefined = undefined) => {
    document.execCommand(command, false, value);
    editorRef.current?.focus();
    updateWordCount();
    if (command === 'fontName' && value) {
      setSelectedFont(value);
      setIsFontDropdownOpen(false);
    }
  };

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
          
          <DropdownContainer ref={dropdownRef} className="nodrag">
            <DropdownTrigger onClick={() => setIsFontDropdownOpen(!isFontDropdownOpen)}>
              {selectedFont}
            </DropdownTrigger>
            {isFontDropdownOpen && (
              <DropdownMenu>
                <DropdownItem 
                  onClick={() => execCmd('fontName', 'Georgia')}
                  $isSelected={selectedFont === 'Georgia'}
                  style={{ fontFamily: 'Georgia' }}
                >
                  Georgia (Default)
                </DropdownItem>
                {AVAILABLE_FONTS.map(font => (
                  <DropdownItem 
                    key={font} 
                    onClick={() => execCmd('fontName', font)}
                    $isSelected={selectedFont === font}
                    style={{ fontFamily: font }}
                  >
                    {font}
                  </DropdownItem>
                ))}
              </DropdownMenu>
            )}
          </DropdownContainer>

          <CloseButton onClick={handleSave}>
            <X />
          </CloseButton>
        </Header>
        
        <ToolbarAndContent>
          <Toolbar>
            <ToolButton onClick={() => execCmd('formatBlock', 'P')} title="Normal Text">
               <Type />
            </ToolButton>
            <ToolButton onClick={() => execCmd('formatBlock', 'H1')} title="Heading 1">
               <Heading1 />
            </ToolButton>
            <ToolButton onClick={() => execCmd('formatBlock', 'H2')} title="Heading 2">
               <Heading2 />
            </ToolButton>
            <Divider />
            <ToolButton onClick={() => execCmd('bold')} title="Bold (Ctrl+B)">
              <Bold />
            </ToolButton>
            <ToolButton onClick={() => execCmd('italic')} title="Italic (Ctrl+I)">
              <Italic />
            </ToolButton>
            <ToolButton onClick={() => execCmd('strikethrough')} title="Strikethrough">
              <Strikethrough />
            </ToolButton>
            <ToolButton onClick={() => execCmd('underline')} title="Underline (Ctrl+U)">
              <Underline />
            </ToolButton>
            <Divider />
            <ToolButton onClick={() => execCmd('insertUnorderedList')} title="Bullet list">
              <List />
            </ToolButton>
            <ToolButton onClick={() => execCmd('insertOrderedList')} title="Numbered list">
              <ListOrdered />
            </ToolButton>
            <Divider />
            <ToolButton onClick={() => execCmd('justifyLeft')} title="Align Left">
              <AlignLeft />
            </ToolButton>
            <ToolButton onClick={() => execCmd('justifyCenter')} title="Align Center">
              <AlignCenter />
            </ToolButton>
             <ToolButton onClick={() => execCmd('justifyRight')} title="Align Right">
              <AlignRight />
            </ToolButton>

          </Toolbar>
          
          <ContentArea>
            <EditableContent
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              onInput={updateWordCount}
              onKeyDown={(e) => {
                  e.stopPropagation(); // Prevent canvas hotkeys
                  if (e.key === 'Tab') {
                      e.preventDefault();
                      document.execCommand('insertText', false, '\t');
                  }
              }}
              data-placeholder="Start typing..."
            />
          </ContentArea>
        </ToolbarAndContent>
        
        <Footer>
          <WordCountDisplay>{wordCount} words</WordCountDisplay>
          <SaveButton onClick={handleSave}>Done</SaveButton>
        </Footer>
      </EditorContainer>
    </Overlay>,
    document.body
  );
}

