'use client';

import React from 'react';
import styled from '@emotion/styled';
import { Home, ChevronRight } from 'lucide-react';
import { useCanvasStore } from '@/stores/canvasStore';

interface BreadcrumbsProps {
  onNavigate: (index: number) => void;
}

const BreadcrumbContainer = styled.nav`
  position: fixed;
  top: 20px;
  left: 20px;
  z-index: 1000;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(20px);
  border-radius: 0;
  border: none;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  font-family: 'Inter', system-ui, sans-serif;
`;

const BreadcrumbItem = styled.button<{ $isActive?: boolean }>`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  background: ${(props) => 
    props.$isActive 
      ? 'rgba(99, 102, 241, 0.15)' 
      : 'transparent'
  };
  border: none;
  border-radius: 0;
  color: ${(props) => 
    props.$isActive 
      ? '#6366f1' 
      : '#333333'
  };
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  
  &:hover {
    background: rgba(99, 102, 241, 0.1);
    color: #6366f1;
  }
  
  svg {
    opacity: 0.8;
  }
`;

const Separator = styled.span`
  color: #333333;
  display: flex;
  align-items: center;
`;

export function Breadcrumbs({ onNavigate }: BreadcrumbsProps) {
  const { boardPath } = useCanvasStore();

  return (
    <BreadcrumbContainer>
      <BreadcrumbItem
        $isActive={boardPath.length === 0}
        onClick={() => onNavigate(-1)}
      >
        <Home size={16} />
        <span>Root</span>
      </BreadcrumbItem>
      
      {boardPath.map((board, index) => (
        <React.Fragment key={board.id}>
          <Separator>
            <ChevronRight size={14} />
          </Separator>
          <BreadcrumbItem
            $isActive={index === boardPath.length - 1}
            onClick={() => onNavigate(index)}
          >
            {board.name}
          </BreadcrumbItem>
        </React.Fragment>
      ))}
    </BreadcrumbContainer>
  );
}
