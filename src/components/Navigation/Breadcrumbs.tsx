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
  background: rgba(20, 20, 30, 0.9);
  backdrop-filter: blur(20px);
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
  font-family: 'Inter', system-ui, sans-serif;
`;

const BreadcrumbItem = styled.button<{ $isActive?: boolean }>`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  background: ${(props) => 
    props.$isActive 
      ? 'rgba(99, 102, 241, 0.2)' 
      : 'transparent'
  };
  border: none;
  border-radius: 8px;
  color: ${(props) => 
    props.$isActive 
      ? '#a5b4fc' 
      : 'rgba(255, 255, 255, 0.7)'
  };
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  
  &:hover {
    background: rgba(255, 255, 255, 0.1);
    color: #fff;
  }
  
  svg {
    opacity: 0.8;
  }
`;

const Separator = styled.span`
  color: rgba(255, 255, 255, 0.3);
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
