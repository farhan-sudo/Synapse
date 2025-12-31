'use client';

import React from 'react';
import styled from '@emotion/styled';
import { BaseNode } from './BaseNode';
import { CanvasNode } from '@/types/canvas';

interface NoteNodeProps {
  node: CanvasNode;
}

const NoteContent = styled.div`
  width: 100%;
  height: 100%;
  font-family: 'Inter', system-ui, sans-serif;
  font-size: 14px;
  line-height: 1.6;
  color: rgba(255, 255, 255, 0.9);
  white-space: pre-wrap;
  overflow: auto;
  
  &::-webkit-scrollbar {
    width: 4px;
  }
  
  &::-webkit-scrollbar-track {
    background: transparent;
  }
  
  &::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.2);
    border-radius: 2px;
  }
`;

export function NoteNode({ node }: NoteNodeProps) {
  const content = (node.data.content as string) || '';

  return (
    <BaseNode node={node}>
      <NoteContent>{content}</NoteContent>
    </BaseNode>
  );
}
