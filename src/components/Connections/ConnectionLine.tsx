'use client';

import React from 'react';
import styled from '@emotion/styled';

interface ConnectionLineProps {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  isDraft?: boolean;
}

const Path = styled.path<{ $isDraft?: boolean }>`
  fill: none;
  stroke: ${(props) => (props.$isDraft ? 'rgba(99, 102, 241, 0.5)' : '#6f6f7d')};
  stroke-width: 2;
  stroke-dasharray: ${(props) => (props.$isDraft ? '5,5' : 'none')};
  pointer-events: stroke;

  &:hover {
    stroke: #6366f1;
    stroke-width: 3;
    cursor: pointer;
  }
`;

export function ConnectionLine({ x1, y1, x2, y2, isDraft }: ConnectionLineProps) {
  // Simple straight line
  const path = `M ${x1} ${y1} L ${x2} ${y2}`;

  return (
    <Path 
      d={path} 
      $isDraft={isDraft}
    />
  );
}
