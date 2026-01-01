'use client';

import React, { useCallback, useRef, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import styled from '@emotion/styled';
import getStroke from 'perfect-freehand';
import { X, Undo2, Redo2, Trash2 } from 'lucide-react';

// Types
interface Stroke {
  points: number[][];
  color: string;
  size: number;
}

interface SketchData {
  strokes: Stroke[];
  thumbnail: string;
}

// Styled Components
const Overlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(253, 251, 247, 0.85);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 10000;
  backdrop-filter: blur(4px);
`;

const EditorContainer = styled.div`
  width: 90vw;
  height: 90vh;
  max-width: 1200px;
  background: white;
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
  padding: 12px 20px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.08);
  background: #fafafa;
`;

const ToolGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const ToolButton = styled.button<{ $active?: boolean }>`
  width: 36px;
  height: 36px;
  border-radius: 0;
  background: ${props => props.$active ? 'rgba(99, 102, 241, 0.2)' : 'transparent'};
  border: 1px solid rgba(0, 0, 0, 0.1);
  color: ${props => props.$active ? '#6366f1' : '#333'};
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.15s ease;
  
  &:hover {
    background: rgba(0, 0, 0, 0.05);
  }
  
  &:disabled {
    opacity: 0.3;
    cursor: not-allowed;
  }
  
  svg {
    width: 18px;
    height: 18px;
  }
`;

const ColorPicker = styled.input`
  width: 36px;
  height: 36px;
  border: 1px solid rgba(0, 0, 0, 0.1);
  border-radius: 0;
  cursor: pointer;
  padding: 2px;
  
  &::-webkit-color-swatch-wrapper {
    padding: 0;
  }
  &::-webkit-color-swatch {
    border: none;
  }
`;

const SizeSlider = styled.input`
  width: 80px;
  height: 8px;
  cursor: pointer;
`;

const SizeLabel = styled.span`
  font-size: 12px;
  color: #666;
  min-width: 30px;
`;

const CloseButton = styled.button`
  width: 36px;
  height: 36px;
  border-radius: 0;
  background: transparent;
  border: none;
  color: #333;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  
  &:hover {
    background: rgba(0, 0, 0, 0.05);
  }
  
  svg {
    width: 20px;
    height: 20px;
  }
`;

const CanvasContainer = styled.div`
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
  touch-action: none;
`;

const Footer = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 12px 20px;
  border-top: 1px solid rgba(0, 0, 0, 0.08);
  background: #fafafa;
`;

const ActionButton = styled.button<{ $primary?: boolean }>`
  padding: 8px 20px;
  border-radius: 0;
  border: none;
  background: ${props => props.$primary ? '#6366f1' : 'rgba(0, 0, 0, 0.1)'};
  color: ${props => props.$primary ? 'white' : '#333'};
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s ease;
  
  &:hover {
    background: ${props => props.$primary ? '#4f46e5' : 'rgba(0, 0, 0, 0.15)'};
  }
`;

// Helper: Convert stroke points to SVG path
function getSvgPathFromStroke(stroke: number[][]): string {
  if (!stroke.length) return '';

  const d = stroke.reduce(
    (acc, [x0, y0], i, arr) => {
      const [x1, y1] = arr[(i + 1) % arr.length];
      acc.push(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
      return acc;
    },
    ['M', ...stroke[0], 'Q']
  );

  d.push('Z');
  return d.join(' ');
}

// Props
interface SketchEditorProps {
  initialData?: string;
  onSave: (dataUrl: string) => void;
  onClose: () => void;
}

export function SketchEditor({ initialData, onSave, onClose }: SketchEditorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  
  // Drawing state
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [currentStroke, setCurrentStroke] = useState<number[][] | null>(null);
  const [undoStack, setUndoStack] = useState<Stroke[][]>([]);
  const [redoStack, setRedoStack] = useState<Stroke[][]>([]);
  
  // Tool settings
  const [strokeColor, setStrokeColor] = useState('#333333');
  const [strokeSize, setStrokeSize] = useState(8);

  // Mount effect
  useEffect(() => {
    setMounted(true);
  }, []);

  // Load initial data
  useEffect(() => {
    if (initialData) {
      try {
        const data: SketchData = JSON.parse(initialData);
        if (data.strokes && Array.isArray(data.strokes)) {
          setStrokes(data.strokes);
        }
      } catch {
        // Legacy Tldraw format or invalid - start fresh
        console.warn('Could not load sketch data, starting fresh');
      }
    }
  }, [initialData]);

  // Resize canvas to match container
  useEffect(() => {
    const resizeCanvas = () => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      const rect = container.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.scale(dpr, dpr);
      }
      
      // Redraw after resize
      redrawCanvas();
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    return () => window.removeEventListener('resize', resizeCanvas);
  }, [strokes]);

  // Redraw all strokes
  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);

    // Draw all completed strokes
    strokes.forEach(stroke => {
      const outlinePoints = getStroke(stroke.points, {
        size: stroke.size,
        thinning: 0.5,
        smoothing: 0.5,
        streamline: 0.5,
      });
      
      const pathData = getSvgPathFromStroke(outlinePoints);
      const path = new Path2D(pathData);
      
      ctx.fillStyle = stroke.color;
      ctx.fill(path);
    });

    // Draw current stroke if any
    if (currentStroke && currentStroke.length > 0) {
      const outlinePoints = getStroke(currentStroke, {
        size: strokeSize,
        thinning: 0.5,
        smoothing: 0.5,
        streamline: 0.5,
      });
      
      const pathData = getSvgPathFromStroke(outlinePoints);
      const path = new Path2D(pathData);
      
      ctx.fillStyle = strokeColor;
      ctx.fill(path);
    }
  }, [strokes, currentStroke, strokeColor, strokeSize]);

  // Redraw when strokes change
  useEffect(() => {
    redrawCanvas();
  }, [redrawCanvas]);

  // Get pointer position relative to canvas
  const getPointerPos = useCallback((e: React.PointerEvent): [number, number, number] => {
    const canvas = canvasRef.current;
    if (!canvas) return [0, 0, 0.5];
    
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const pressure = e.pressure || 0.5;
    
    return [x, y, pressure];
  }, []);

  // Pointer handlers
  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    e.preventDefault();
    (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
    
    const point = getPointerPos(e);
    setCurrentStroke([point]);
  }, [getPointerPos]);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!currentStroke) return;
    
    const point = getPointerPos(e);
    setCurrentStroke(prev => prev ? [...prev, point] : [point]);
  }, [currentStroke, getPointerPos]);

  const handlePointerUp = useCallback(() => {
    if (currentStroke && currentStroke.length > 0) {
      const newStroke: Stroke = {
        points: currentStroke,
        color: strokeColor,
        size: strokeSize,
      };
      
      setUndoStack(prev => [...prev, strokes]);
      setRedoStack([]);
      setStrokes(prev => [...prev, newStroke]);
    }
    setCurrentStroke(null);
  }, [currentStroke, strokeColor, strokeSize, strokes]);

  // Undo/Redo
  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    
    const previousStrokes = undoStack[undoStack.length - 1];
    setRedoStack(prev => [...prev, strokes]);
    setStrokes(previousStrokes);
    setUndoStack(prev => prev.slice(0, -1));
  }, [undoStack, strokes]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    
    const nextStrokes = redoStack[redoStack.length - 1];
    setUndoStack(prev => [...prev, strokes]);
    setStrokes(nextStrokes);
    setRedoStack(prev => prev.slice(0, -1));
  }, [redoStack, strokes]);

  // Clear canvas
  const handleClear = useCallback(() => {
    if (strokes.length === 0) return;
    
    setUndoStack(prev => [...prev, strokes]);
    setRedoStack([]);
    setStrokes([]);
  }, [strokes]);

  // Save
  const handleSave = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      onClose();
      return;
    }

    // Generate thumbnail
    const thumbnail = canvas.toDataURL('image/png');
    
    const data: SketchData = {
      strokes,
      thumbnail,
    };
    
    onSave(JSON.stringify(data));
    onClose();
  }, [strokes, onSave, onClose]);

  if (!mounted) return null;

  return createPortal(
    <Overlay onClick={handleSave} onKeyDown={(e) => { if (e.key === 'Escape') handleSave(); }}>
      <EditorContainer onClick={(e) => e.stopPropagation()}>
        <Header>
          <ToolGroup>
            <ToolButton onClick={handleUndo} disabled={undoStack.length === 0} title="Undo">
              <Undo2 />
            </ToolButton>
            <ToolButton onClick={handleRedo} disabled={redoStack.length === 0} title="Redo">
              <Redo2 />
            </ToolButton>
            <ToolButton onClick={handleClear} disabled={strokes.length === 0} title="Clear">
              <Trash2 />
            </ToolButton>
          </ToolGroup>
          
          <ToolGroup>
            <ColorPicker
              type="color"
              value={strokeColor}
              onChange={(e) => setStrokeColor(e.target.value)}
              title="Stroke Color"
            />
            <SizeLabel>{strokeSize}px</SizeLabel>
            <SizeSlider
              type="range"
              min="2"
              max="24"
              value={strokeSize}
              onChange={(e) => setStrokeSize(Number(e.target.value))}
              title="Brush Size"
            />
          </ToolGroup>
          
          <CloseButton onClick={handleSave} title="Save & Close">
            <X />
          </CloseButton>
        </Header>
        
        <CanvasContainer ref={containerRef}>
          <DrawingCanvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
          />
        </CanvasContainer>
        
        <Footer>
          <ActionButton $primary onClick={handleSave}>Done</ActionButton>
        </Footer>
      </EditorContainer>
    </Overlay>,
    document.body
  );
}
