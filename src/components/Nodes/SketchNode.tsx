'use client';

import React, { useState, useCallback, useMemo } from 'react';
import styled from '@emotion/styled';
import { CanvasNode } from '@/types/canvas';
import { useCanvasStore } from '@/stores/canvasStore';
import { Pencil } from 'lucide-react';
import { BaseNode } from './BaseNode';
import { SketchEditor } from '../UI/SketchEditor';

interface Stroke {
  points: number[][];
  color: string;
  size: number;
}

interface SketchData {
  strokes?: Stroke[];
  thumbnail: string;
  // Legacy Tldraw format
  snapshot?: object;
}

const SketchCard = styled.div<{ $hasContent: boolean }>`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: ${props => props.$hasContent ? '8px' : '20px'};
  gap: 12px;
  min-height: ${props => props.$hasContent ? 'auto' : '120px'};
  height: 100%;
  width: 100%;
  background: #ffffff; /* White whiteboard background */
  border-radius: 0;
  cursor: pointer;
  user-select: none;
  border: 1px solid rgba(0, 0, 0, 0.1);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
`;

const PlaceholderIcon = styled.div`
  svg {
    width: 40px;
    height: 40px;
    color: #333333;
  }
`;

const PlaceholderText = styled.div`
  font-size: 12px;
  color: #333333;
  text-align: center;
`;

const SketchPreview = styled.img`
  width: 100%;
  height: 100%;
  object-fit: contain;
  border-radius: 0;
  pointer-events: none; /* Allow clicks to pass through for node dragging */
`;

interface SketchNodeProps {
  node: CanvasNode;
}

export function SketchNode({ node }: SketchNodeProps) {
  const { updateNode } = useCanvasStore();
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  
  const sketchDataRaw = (node.data.sketch as string) || '';
  
  // Parse the sketch data to get thumbnail
  const { hasContent, thumbnailUrl } = useMemo(() => {
    if (!sketchDataRaw) {
      return { hasContent: false, thumbnailUrl: '' };
    }
    
    // Check if it's old raw image data format
    if (sketchDataRaw.startsWith('data:')) {
      return { hasContent: true, thumbnailUrl: sketchDataRaw };
    }
    
    // Try to parse as JSON format
    try {
      const data: SketchData = JSON.parse(sketchDataRaw);
      if (data.thumbnail) {
        return { hasContent: true, thumbnailUrl: data.thumbnail };
      }
      // Check for new strokes format or legacy snapshot format
      const hasStrokes = data.strokes && data.strokes.length > 0;
      const hasSnapshot = !!data.snapshot;
      return { hasContent: hasStrokes || hasSnapshot, thumbnailUrl: '' };
    } catch {
      return { hasContent: false, thumbnailUrl: '' };
    }
  }, [sketchDataRaw]);

  const handleDoubleClick = useCallback(() => {
    setIsEditorOpen(true);
  }, []);

  const handleSave = useCallback((dataUrl: string) => {
    updateNode(node.id, {
      data: {
        ...node.data,
        sketch: dataUrl
      }
    });
  }, [node.id, node.data, updateNode]);

  const handleClose = useCallback(() => {
    setIsEditorOpen(false);
  }, []);

  return (
    <>
      <BaseNode node={node} onDoubleClick={handleDoubleClick}>
        <SketchCard 
          $hasContent={hasContent}
        >
          {hasContent ? (
            thumbnailUrl ? (
              <SketchPreview src={thumbnailUrl} alt="Sketch" />
            ) : (
              <>
                <PlaceholderIcon>
                  <Pencil />
                </PlaceholderIcon>
                <PlaceholderText>Sketch saved • Double click to edit</PlaceholderText>
              </>
            )
          ) : (
            <>
              <PlaceholderIcon>
                <Pencil />
              </PlaceholderIcon>
              <PlaceholderText>Double click to start drawing</PlaceholderText>
            </>
          )}
        </SketchCard>
      </BaseNode>
      
      {isEditorOpen && (
        <SketchEditor
          initialData={sketchDataRaw}
          onSave={handleSave}
          onClose={handleClose}
        />
      )}
    </>
  );
}
