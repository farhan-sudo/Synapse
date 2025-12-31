'use client';

import React from 'react';
import styled from '@emotion/styled';
import { BaseNode } from './BaseNode';
import { CanvasNode } from '@/types/canvas';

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
  color: rgba(255, 255, 255, 0.3);
  font-size: 14px;
  font-family: 'Inter', sans-serif;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
`;

export function MediaNode({ node }: MediaNodeProps) {
  const src = node.data.url as string;
  const isImage = !node.data.mediaType || node.data.mediaType === 'image';

  return (
    <BaseNode node={node}>
      <MediaContainer>
        {src && isImage ? (
          <img src={src} alt="Media node" draggable={false} />
        ) : (
          <Placeholder>
            <span>🖼️ No Image</span>
          </Placeholder>
        )}
      </MediaContainer>
    </BaseNode>
  );
}
