'use client';

import React, { useState, useEffect, useCallback } from 'react';
import styled from '@emotion/styled';
import { BaseNode } from './BaseNode';
import { CanvasNode } from '@/types/canvas';
import { useCanvasStore } from '@/stores/canvasStore';

const CELL_WIDTH = 100;
const CELL_HEIGHT = 34; // Slightly taller for better touch target
const HEADER_HEIGHT = 30;
const ROW_HEADER_WIDTH = 34;

const TableContainer = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  background: #1e1e24;
  overflow: hidden;
  font-family: 'Inter', sans-serif;
  font-size: 13px;
  color: #ccc;
  /* Ensure border box sizing for accurate calculations */
  box-sizing: border-box;
  
  * {
    box-sizing: border-box;
  }
`;

const HeaderRow = styled.div`
  display: flex;
  background: #2b2b33;
  border-bottom: 1px solid #3f3f46;
  height: ${HEADER_HEIGHT}px;
`;

const Row = styled.div`
  display: flex;
  border-bottom: 1px solid #2a2a30;
  height: ${CELL_HEIGHT}px;
  &:last-child {
    border-bottom: none;
  }
`;

const Cell = styled.div`
  border-right: 1px solid #2a2a30;
  display: flex;
  align-items: center;
  position: relative;
  
  &:last-child {
    border-right: none;
  }
`;

const HeaderCell = styled(Cell)`
  width: ${CELL_WIDTH}px;
  justify-content: center;
  background: #2b2b33;
  color: #888;
  font-weight: 500;
  font-size: 11px;
  user-select: none;
`;

const RowHeaderCell = styled(Cell)`
  width: ${ROW_HEADER_WIDTH}px;
  flex: none;
  justify-content: center;
  background: #2b2b33;
  color: #888;
  font-size: 11px;
  border-right: 1px solid #3f3f46;
  user-select: none;
`;

const ContentCell = styled(Cell)<{ isEditing: boolean }>`
  width: ${CELL_WIDTH}px;
  padding: 0 8px;
  background: transparent;
  color: #e4e4e7;
  outline: none;
  cursor: text;

  ${props => props.isEditing && `
    background: #18181b;
    box-shadow: inset 0 0 0 2px #6366f1;
  `}
`;

import { Plus, Minus } from 'lucide-react';

const ControlButton = styled.button`
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #27272a;
  border: 1px solid #3f3f46;
  color: #a1a1aa;
  cursor: pointer;
  padding: 0;
  transition: all 0.2s;
  
  /* Reset default button styles */
  appearance: none;
  font-family: inherit;

  &:hover {
    background: #3f3f46;
    color: white;
  }
`;

const ControlsContainer = styled.div<{ $position: 'bottom' | 'right' }>`
  position: absolute;
  display: flex;
  gap: 4px;
  z-index: 50;

  ${props => props.$position === 'bottom' && `
    bottom: -40px; /* Reduced gap slightly to keep it associated */
    left: 0;
    width: 100%;
    height: 32px;
    flex-direction: row;
    
    ${ControlButton} {
      height: 100%;
    }
  `}

  ${props => props.$position === 'right' && `
    right: -40px;
    top: 0;
    height: 100%;
    width: 32px;
    flex-direction: column;

    ${ControlButton} {
      width: 100%;
    }
  `}
`;

export function TableNode({ node }: TableNodeProps) {
  const { updateNode, resizeNode, selectedNodeIds } = useCanvasStore();
  const [data, setData] = useState<Record<string, string>>(node.data.tableData || {});
  const rows = node.data.rows || DEFAULT_ROWS;
  const cols = node.data.cols || DEFAULT_COLS;
  const isSelected = selectedNodeIds.includes(node.id);

  const [showRowControls, setShowRowControls] = useState(false);
  const [showColControls, setShowColControls] = useState(false);
  
  const rowTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);
  const colTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);

  // Auto-resize effect
  useEffect(() => {
    const requiredWidth = ROW_HEADER_WIDTH + (cols * CELL_WIDTH);
    const requiredHeight = HEADER_HEIGHT + (rows * CELL_HEIGHT);
    
    // Only update if difference is significant to avoid loops
    if (Math.abs(node.width - requiredWidth) > 1 || Math.abs(node.height - requiredHeight) > 1) {
       resizeNode(node.id, requiredWidth, requiredHeight);
    }
  }, [node.id, node.width, node.height, rows, cols, resizeNode]);

  // Generate headers A, B, C...
  const getColumnLabel = (index: number) => {
    let label = '';
    let i = index;
    while (i >= 0) {
      label = String.fromCharCode(65 + (i % 26)) + label;
      i = Math.floor(i / 26) - 1;
    }
    return label;
  };

  const handleCellChange = (row: number, col: number, value: string) => {
    const newData = { ...data, [`${row}-${col}`]: value };
    setData(newData);
    updateNode(node.id, { 
       data: { 
         ...node.data, 
         tableData: newData, 
         rows, 
         cols 
       } 
    });
  };

  const updateDimensions = (newRows: number, newCols: number) => {
      // Allow minimum 1x1
      const finalRows = Math.max(1, newRows);
      const finalCols = Math.max(1, newCols);

      updateNode(node.id, {
          data: {
              ...node.data,
              rows: finalRows,
              cols: finalCols
          }
      });
  };

  // Hover Handlers with Timeout Delay
  const handleRowMouseEnter = useCallback(() => {
    if (rowTimeoutRef.current) clearTimeout(rowTimeoutRef.current);
    setShowRowControls(true);
  }, []);

  const handleRowMouseLeave = useCallback(() => {
    rowTimeoutRef.current = setTimeout(() => {
        setShowRowControls(false);
    }, 150); // 150ms buffer to cross the gap
  }, []);

  const handleColMouseEnter = useCallback(() => {
    if (colTimeoutRef.current) clearTimeout(colTimeoutRef.current);
    setShowColControls(true);
  }, []);

  const handleColMouseLeave = useCallback(() => {
    colTimeoutRef.current = setTimeout(() => {
        setShowColControls(false);
    }, 150);
  }, []);

  // Cleanup timeouts on unmount
  useEffect(() => {
    return () => {
      if (rowTimeoutRef.current) clearTimeout(rowTimeoutRef.current);
      if (colTimeoutRef.current) clearTimeout(colTimeoutRef.current);
    };
  }, []);

  return (
    <BaseNode node={node}>
      <TableContainer>
        {/* Header Row */}
        <HeaderRow>
           {/* Empty corner cell */}
          <RowHeaderCell />
          {Array.from({ length: cols }).map((_, colIndex) => (
            <HeaderCell key={`header-${colIndex}`}>
              {getColumnLabel(colIndex)}
            </HeaderCell>
          ))}
        </HeaderRow>

        {/* Data Rows */}
        <div style={{ overflow: 'hidden', flex: 1 }}> {/* Changed to hidden as we size exact */}
            {Array.from({ length: rows }).map((_, rowIndex) => {
                const isLastRow = rowIndex === rows - 1;
                
                return (
                    <Row 
                        key={`row-${rowIndex}`}
                        onMouseEnter={isLastRow ? handleRowMouseEnter : undefined}
                        onMouseLeave={isLastRow ? handleRowMouseLeave : undefined}
                    >
                        <RowHeaderCell>{rowIndex + 1}</RowHeaderCell>
                        {Array.from({ length: cols }).map((_, colIndex) => {
                            const isLastCol = colIndex === cols - 1;
                            return (
                                <ContentCell
                                    key={`cell-${rowIndex}-${colIndex}`}
                                    isEditing={false}
                                    suppressContentEditableWarning
                                    onMouseEnter={isLastCol ? handleColMouseEnter : undefined}
                                    onMouseLeave={isLastCol ? handleColMouseLeave : undefined}
                                >
                                <input 
                                    className="nodrag"
                                    style={{ 
                                        width: '100%', 
                                        height: '100%', 
                                        background: 'transparent', 
                                        border: 'none', 
                                        color: 'inherit',
                                        outline: 'none',
                                        fontSize: 'inherit',
                                        fontFamily: 'inherit',
                                        padding: 0,
                                        margin: 0
                                    }}
                                    value={data[`${rowIndex}-${colIndex}`] || ''}
                                    onChange={(e) => handleCellChange(rowIndex, colIndex, e.target.value)}
                                />
                                </ContentCell>
                            );
                        })}
                    </Row>
                );
            })}
        </div>
      </TableContainer>

      {/* Row/Col Controls (only visible when selected AND hovering last row/col) */}
      {isSelected && (
        <>
            {/* Bottom Controls (Rows) */}
            <ControlsContainer 
                $position="bottom" 
                className="nodrag"
                style={{ 
                    opacity: showRowControls ? 1 : 0, 
                    pointerEvents: showRowControls ? 'auto' : 'none',
                    transition: 'opacity 0.2s ease'
                }}
                onMouseEnter={handleRowMouseEnter}
                onMouseLeave={handleRowMouseLeave}
            >
                <ControlButton onClick={() => updateDimensions(rows + 1, cols)} title="Add Row">
                    <Plus size={16} />
                </ControlButton>
                <ControlButton onClick={() => updateDimensions(rows - 1, cols)} title="Remove Row">
                    <Minus size={16} />
                </ControlButton>
            </ControlsContainer>

            {/* Right Controls (Cols) */}
            <ControlsContainer 
                $position="right" 
                className="nodrag"
                style={{ 
                    opacity: showColControls ? 1 : 0, 
                    pointerEvents: showColControls ? 'auto' : 'none',
                    transition: 'opacity 0.2s ease'
                }}
                onMouseEnter={handleColMouseEnter}
                onMouseLeave={handleColMouseLeave}
            >
                <ControlButton onClick={() => updateDimensions(rows, cols + 1)} title="Add Column">
                    <Plus size={16} />
                </ControlButton>
                <ControlButton onClick={() => updateDimensions(rows, cols - 1)} title="Remove Column">
                    <Minus size={16} />
                </ControlButton>
            </ControlsContainer>
        </>
      )}
    </BaseNode>
  );
}
