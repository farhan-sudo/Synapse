'use client';

import React, { useRef, useCallback } from 'react';
import styled from '@emotion/styled';
import { BaseNode } from './BaseNode';
import { CanvasNode } from '@/types/canvas';
import { useCanvasStore } from '@/stores/canvasStore';
import { Image as ImageIcon } from 'lucide-react';

interface MediaNodeProps {
  node: CanvasNode;
}

const MediaContainer = styled.div`
  width: 100%;
  height: 100%;
  border-radius: 0;
  overflow: visible;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  
  img {
    width: 100%;
    height: 100%;
    display: block;
    pointer-events: none; /* Let drag events pass through to node */
  }
`;

const Placeholder = styled.div`
  color: #666;
  font-size: 12px;
  font-family: 'Inter', sans-serif;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  height: 100%;
  background: #ffffff;
  border: 1px solid rgba(0, 0, 0, 0.1);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  cursor: pointer;
  
  svg {
    width: 32px;
    height: 32px;
    color: #999;
  }
  
  &:hover {
    background: #f9f9f9;
    
    svg {
      color: #666;
    }
  }
`;

export function MediaNode({ node }: MediaNodeProps) {
  const { updateNode, resizeNode } = useCanvasStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const src = node.data.url as string;
  const isImage = !node.data.mediaType || node.data.mediaType === 'image';

  const handleDoubleClick = useCallback(() => {
    if (!src) {
      fileInputRef.current?.click();
    }
  }, [src]);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        if (dataUrl) {
          // Create image to get natural dimensions
          const img = new Image();
          img.onload = () => {
            // Update node with image data
            updateNode(node.id, {
              data: {
                ...node.data,
                url: dataUrl,
                mediaType: 'image'
              }
            });
            // Resize node to match image aspect ratio (max 400px width)
            const maxWidth = 400;
            const scale = Math.min(1, maxWidth / img.naturalWidth);
            const newWidth = img.naturalWidth * scale;
            const newHeight = img.naturalHeight * scale;
            resizeNode(node.id, newWidth, newHeight);
          };
          img.src = dataUrl;
        }
      };
      reader.readAsDataURL(file);
    }
    // Reset input so same file can be selected again
    e.target.value = '';
  }, [node.id, node.data, updateNode, resizeNode]);

  return (
    <BaseNode node={node} onDoubleClick={handleDoubleClick}>
      <MediaContainer>
        {src && isImage ? (
          <img src={src} alt="Media node" draggable={false} />
        ) : (
          <Placeholder>
            <ImageIcon />
            <span>Double click to upload</span>
          </Placeholder>
        )}
      </MediaContainer>
      {/* Hidden file input for image upload */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="image/*,.png,.jpg,.jpeg,.gif,.webp,.svg,.bmp,.ico"
        style={{ display: 'none' }}
      />
    </BaseNode>
  );
}

