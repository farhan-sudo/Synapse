'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import styled from '@emotion/styled';
import { CanvasNode } from '@/types/canvas';
import { useCanvasStore } from '@/stores/canvasStore';
import { Pencil } from 'lucide-react';
import { BaseNode } from './BaseNode';
import { SketchEditor } from '../UI/SketchEditor';

const SketchCard = styled.div<{ $hasContent: boolean }>`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: ${props => props.$hasContent ? '0' : '20px'};
  gap: 12px;
  min-height: ${props => props.$hasContent ? 'auto' : '120px'};
  height: 100%;
  width: 100%;
  background: ${props => props.$hasContent ? 'transparent' : 'rgba(250, 250, 252, 0.95)'};
  border-radius: 8px;
  cursor: pointer;
  user-select: none;
`;

const PlaceholderIcon = styled.div`
  svg {
    width: 40px;
    height: 40px;
    color: rgba(160, 160, 170, 0.6);
  }
`;

const PlaceholderText = styled.div`
  font-size: 12px;
  color: rgba(140, 140, 150, 0.7);
  text-align: center;
`;

const SketchPreview = styled.img`
  width: 100%;
  height: 100%;
  object-fit: contain;
  border-radius: 8px;
`;

interface SketchNodeProps {
  node: CanvasNode;
}

export function SketchNode({ node }: SketchNodeProps) {
  const { updateNode } = useCanvasStore();
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  
  const sketchData = (node.data.sketch as string) || '';
  const hasContent = !!sketchData;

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
            <SketchPreview src={sketchData} alt="Sketch" />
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
          initialData={sketchData}
          onSave={handleSave}
          onClose={handleClose}
        />
      )}
    </>
  );
}
