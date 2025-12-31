'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import styled from '@emotion/styled';
import { X, Pencil, PenTool, Highlighter, Eraser, Undo2, Redo2, Palette } from 'lucide-react';

const Overlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.85);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 10000;
  backdrop-filter: blur(4px);
`;

const EditorContainer = styled.div`
  width: 90vw;
  height: 90vh; /* Large but not full */
  max-width: 1200px;
  background: white;
  border-radius: 12px;
  box-shadow: 0 24px 72px rgba(0, 0, 0, 0.5);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.1);
`;

const CanvasArea = styled.div`
  flex: 1;
  position: relative;
  background: white;
  cursor: crosshair;
`;

const DrawingCanvas = styled.canvas`
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
`;

const Toolbar = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 20px;
  background: rgba(40, 40, 50, 0.95);
  border-bottom-left-radius: 12px;
  border-bottom-right-radius: 12px;
`;

const ToolGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
`;

const Divider = styled.div`
  width: 1px;
  height: 24px;
  background: rgba(255, 255, 255, 0.2);
  margin: 0 8px;
`;

const ToolButton = styled.button<{ $active?: boolean; $color?: string }>`
  width: 36px;
  height: 36px;
  border-radius: 8px;
  border: none;
  background: ${props => props.$active ? 'rgba(99, 102, 241, 0.3)' : 'transparent'};
  color: ${props => props.$active ? '#818cf8' : 'rgba(200, 200, 210, 0.8)'};
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.15s ease;
  
  &:hover {
    background: rgba(255, 255, 255, 0.15);
    color: white;
  }
  
  svg {
    width: 18px;
    height: 18px;
  }
`;

const ColorButton = styled.button<{ $color: string; $active?: boolean }>`
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 2px solid ${props => props.$active ? 'white' : 'transparent'};
  background: ${props => props.$color};
  cursor: pointer;
  transition: all 0.15s ease;
  
  &:hover {
    transform: scale(1.1);
  }
`;

const ColorPicker = styled.input`
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 50%;
  cursor: pointer;
  background: transparent;
  
  &::-webkit-color-swatch-wrapper {
    padding: 0;
  }
  
  &::-webkit-color-swatch {
    border: 2px solid rgba(255, 255, 255, 0.3);
    border-radius: 50%;
  }
`;

const ActionButton = styled.button<{ $primary?: boolean }>`
  padding: 8px 20px;
  border-radius: 6px;
  border: none;
  background: ${props => props.$primary ? '#f97316' : 'rgba(255, 255, 255, 0.1)'};
  color: ${props => props.$primary ? 'white' : 'rgba(200, 200, 210, 0.8)'};
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s ease;
  
  &:hover {
    background: ${props => props.$primary ? '#ea580c' : 'rgba(255, 255, 255, 0.2)'};
  }
`;

type Tool = 'pen' | 'pencil' | 'marker' | 'highlighter' | 'eraser';

const TOOL_CONFIG: Record<Tool, { lineWidth: number; opacity: number; lineCap: CanvasLineCap }> = {
  pen: { lineWidth: 2, opacity: 1, lineCap: 'round' },
  pencil: { lineWidth: 1, opacity: 0.8, lineCap: 'round' },
  marker: { lineWidth: 8, opacity: 1, lineCap: 'round' },
  highlighter: { lineWidth: 20, opacity: 0.3, lineCap: 'square' },
  eraser: { lineWidth: 20, opacity: 1, lineCap: 'round' },
};

const PRESET_COLORS = ['#1a1a1a', '#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#8b5cf6'];

interface SketchEditorProps {
  initialData?: string;
  onSave: (dataUrl: string) => void;
  onClose: () => void;
}

export function SketchEditor({ initialData, onSave, onClose }: SketchEditorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [tool, setTool] = useState<Tool>('pen');
  const [color, setColor] = useState('#1a1a1a');
  const [isDrawing, setIsDrawing] = useState(false);
  const [history, setHistory] = useState<ImageData[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const lastPos = useRef({ x: 0, y: 0 });

  // Initialize canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Fill white background
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Load initial data if exists
    if (initialData) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0);
        saveHistory();
      };
      img.src = initialData;
    } else {
      saveHistory();
    }
  }, []);

  const saveHistory = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    setHistory(prev => [...prev.slice(0, historyIndex + 1), imageData]);
    setHistoryIndex(prev => prev + 1);
  }, [historyIndex]);

  const undo = useCallback(() => {
    if (historyIndex <= 0) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const newIndex = historyIndex - 1;
    ctx.putImageData(history[newIndex], 0, 0);
    setHistoryIndex(newIndex);
  }, [history, historyIndex]);

  const redo = useCallback(() => {
    if (historyIndex >= history.length - 1) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const newIndex = historyIndex + 1;
    ctx.putImageData(history[newIndex], 0, 0);
    setHistoryIndex(newIndex);
  }, [history, historyIndex]);

  const getCanvasPos = useCallback((e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  }, []);

  const startDrawing = useCallback((e: React.MouseEvent) => {
    setIsDrawing(true);
    lastPos.current = getCanvasPos(e);
  }, [getCanvasPos]);

  const draw = useCallback((e: React.MouseEvent) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const pos = getCanvasPos(e);
    const config = TOOL_CONFIG[tool];

    ctx.beginPath();
    ctx.moveTo(lastPos.current.x, lastPos.current.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.lineWidth = config.lineWidth;
    ctx.lineCap = config.lineCap;
    ctx.globalAlpha = config.opacity;
    
    if (tool === 'eraser') {
      ctx.strokeStyle = 'white';
    } else {
      ctx.strokeStyle = color;
    }
    
    ctx.stroke();
    ctx.globalAlpha = 1;
    lastPos.current = pos;
  }, [isDrawing, tool, color, getCanvasPos]);

  const stopDrawing = useCallback(() => {
    if (isDrawing) {
      setIsDrawing(false);
      saveHistory();
    }
  }, [isDrawing, saveHistory]);

  const handleSave = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    onSave(dataUrl);
    onClose();
  }, [onSave, onClose]);

  return createPortal(
    <Overlay onClick={onClose}>
      <EditorContainer onClick={(e) => e.stopPropagation()}>
        <CanvasArea ref={containerRef}>
          <DrawingCanvas
            ref={canvasRef}
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={stopDrawing}
            onMouseLeave={stopDrawing}
          />
        </CanvasArea>
        
        <Toolbar>
          <ToolGroup>
            <ToolButton $active={tool === 'pen'} onClick={() => setTool('pen')} title="Pen">
              <PenTool />
            </ToolButton>
            <ToolButton $active={tool === 'pencil'} onClick={() => setTool('pencil')} title="Pencil">
              <Pencil />
            </ToolButton>
            <ToolButton $active={tool === 'marker'} onClick={() => setTool('marker')} title="Marker">
              <PenTool style={{ transform: 'rotate(45deg)' }} />
            </ToolButton>
            <ToolButton $active={tool === 'highlighter'} onClick={() => setTool('highlighter')} title="Highlighter">
              <Highlighter />
            </ToolButton>
            <ToolButton $active={tool === 'eraser'} onClick={() => setTool('eraser')} title="Eraser">
              <Eraser />
            </ToolButton>
          </ToolGroup>
          
          <Divider />
          
          <ToolGroup>
            {PRESET_COLORS.map(c => (
              <ColorButton 
                key={c}
                $color={c} 
                $active={color === c}
                onClick={() => setColor(c)}
              />
            ))}
            <ColorPicker 
              type="color" 
              value={color}
              onChange={(e) => setColor(e.target.value)}
              title="Custom color"
            />
          </ToolGroup>
          
          <Divider />
          
          <ToolGroup>
            <ToolButton onClick={undo} title="Undo" disabled={historyIndex <= 0}>
              <Undo2 />
            </ToolButton>
            <ToolButton onClick={redo} title="Redo" disabled={historyIndex >= history.length - 1}>
              <Redo2 />
            </ToolButton>
          </ToolGroup>
          
          <Divider />
          
          <ToolGroup>
            <ActionButton onClick={onClose}>Cancel</ActionButton>
            <ActionButton $primary onClick={handleSave}>Save</ActionButton>
          </ToolGroup>
        </Toolbar>
      </EditorContainer>
    </Overlay>,
    document.body
  );
}
