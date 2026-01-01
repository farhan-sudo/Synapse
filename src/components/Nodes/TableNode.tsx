'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import styled from '@emotion/styled';
import { BaseNode } from './BaseNode';
import { CanvasNode } from '@/types/canvas';
import { useCanvasStore } from '@/stores/canvasStore';
import { Plus, Minus } from 'lucide-react';

interface TableNodeProps {
  node: CanvasNode;
}

const DEFAULT_CELL_WIDTH = 100;
const DEFAULT_CELL_HEIGHT = 34;
const HEADER_HEIGHT = 30;
const ROW_HEADER_WIDTH = 34;
const DEFAULT_ROWS = 4;
const DEFAULT_COLS = 4;

const TableContainer = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  background: #ffffff;
  overflow: hidden;
  font-family: 'Inter', sans-serif;
  font-size: 13px;
  color: #000000;
  border: 1px solid #e4e4e7;
  border-radius: 6px;
  box-sizing: border-box;
  
  * {
    box-sizing: border-box;
  }
`;

const HeaderRow = styled.div`
  display: flex;
  background: #f4f4f5;
  border-bottom: 1px solid #e4e4e7;
  height: ${HEADER_HEIGHT}px;
`;

const Row = styled.div`
  display: flex;
  border-bottom: 1px solid #e4e4e7;
  &:last-child {
    border-bottom: none;
  }
`;

const Cell = styled.div`
  display: flex;
  align-items: center;
  position: relative;
  border-right: 1px solid #e4e4e7;
  
  &:last-child {
    border-right: none;
  }
`;

const HeaderCell = styled(Cell)`
  justify-content: center;
  background: #f4f4f5;
  color: #000000;
  font-weight: 500;
  font-size: 11px;
  user-select: none;
  position: relative;
`;

const RowHeaderCell = styled(Cell)`
  width: ${ROW_HEADER_WIDTH}px;
  flex: none;
  justify-content: center;
  background: #f4f4f5;
  color: #000000;
  font-size: 11px;
  border-right: 1px solid #e4e4e7;
  user-select: none;
  position: relative;
`;

const ContentCell = styled(Cell)<{ isEditing: boolean }>`
  padding: 0 8px;
  background: transparent;
  color: #000000;
  outline: none;
  cursor: text;

  ${props => props.isEditing && `
    background: #18181b;
    box-shadow: inset 0 0 0 2px #6366f1;
  `}
`;

const Resizer = styled.div<{ $vertical?: boolean }>`
  position: absolute;
  right: ${props => props.$vertical ? 'auto' : '0'};
  bottom: ${props => props.$vertical ? '0' : 'auto'};
  top: ${props => props.$vertical ? 'auto' : '0'};
  left: ${props => props.$vertical ? '0' : 'auto'};
  
  width: ${props => props.$vertical ? '100%' : '6px'};
  height: ${props => props.$vertical ? '6px' : '100%'};
  
  cursor: ${props => props.$vertical ? 'row-resize' : 'col-resize'};
  z-index: 10;
  transform: ${props => props.$vertical ? 'translateY(50%)' : 'translateX(50%)'};
  opacity: 0;
  transition: opacity 0.2s;

  &:hover {
    background: rgba(99, 102, 241, 0.5); /* Indigo-500 see-through */
    opacity: 1;
  }
  
  &.resizing {
    background: #6366f1;
    opacity: 1;
  }
`;

const ControlButton = styled.button`
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f4f4f5;
  border: 1px solid #e4e4e7;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
  color: #333333;
  cursor: pointer;
  padding: 0;
  transition: all 0.2s;
  
  appearance: none;
  font-family: inherit;

  &:hover {
    background: #e4e4e7;
    color: black;
  }
`;

const ControlsContainer = styled.div<{ $position: 'bottom' | 'right' }>`
  position: absolute;
  display: flex;
  gap: 4px;
  z-index: 50;

  ${props => props.$position === 'bottom' && `
    bottom: -40px;
    left: 0;
    width: 100%;
    height: 32px;
    flex-direction: row;
    ${ControlButton} { height: 100%; }
  `}

  ${props => props.$position === 'right' && `
    right: -40px;
    top: 0;
    height: 100%;
    width: 32px;
    flex-direction: column;
    ${ControlButton} { width: 100%; }
  `}
`;

export function TableNode({ node }: TableNodeProps) {
  const { updateNode, resizeNode, selectedNodeIds } = useCanvasStore();
  const [data, setData] = useState<Record<string, string>>(node.data.tableData || {});
  
  const rows = node.data.rows || DEFAULT_ROWS;
  const cols = node.data.cols || DEFAULT_COLS;
  
  const [colWidths, setColWidths] = useState<Record<number, number>>(node.data.colWidths || {});
  const [rowHeights, setRowHeights] = useState<Record<number, number>>(node.data.rowHeights || {});

  const isSelected = selectedNodeIds.includes(node.id);
  const [showRowControls, setShowRowControls] = useState(false);
  const [showColControls, setShowColControls] = useState(false);

  // Resize State
  const [resizing, setResizing] = useState<{
    type: 'col' | 'row';
    index: number;
    startPos: number;
    startSize: number;
  } | null>(null);

  const rowTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const colTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  // Refs for event handlers to access latest state without triggering re-effects
  const colWidthsRef = useRef(colWidths);
  const rowHeightsRef = useRef(rowHeights);

  useEffect(() => {
    colWidthsRef.current = colWidths;
    rowHeightsRef.current = rowHeights;
  }, [colWidths, rowHeights]);

  const getColWidth = useCallback((index: number) => colWidths[index] || DEFAULT_CELL_WIDTH, [colWidths]);
  const getRowHeight = useCallback((index: number) => rowHeights[index] || DEFAULT_CELL_HEIGHT, [rowHeights]);

  // Sync state with node.data updates (e.g. undo/redo)
  useEffect(() => {
    if (node.data.colWidths) setColWidths(node.data.colWidths);
    if (node.data.rowHeights) setRowHeights(node.data.rowHeights);
    if (node.data.tableData) setData(node.data.tableData);
  }, [node.data]);

  // Handle Resize Logic
  const handleMouseDown = (e: React.MouseEvent, type: 'col' | 'row', index: number) => {
    e.preventDefault();
    e.stopPropagation();
    
    // We need to capture the initial size
    const startSize = type === 'col' ? getColWidth(index) : getRowHeight(index);
    const startPos = type === 'col' ? e.clientX : e.clientY;

    setResizing({ type, index, startPos, startSize });
  };

  useEffect(() => {
    if (!resizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      e.preventDefault();
      const delta = (resizing.type === 'col' ? e.clientX : e.clientY) - resizing.startPos;
      const newSize = Math.max(resizing.type === 'col' ? 40 : 25, resizing.startSize + delta);

      if (resizing.type === 'col') {
        setColWidths(prev => ({ ...prev, [resizing.index]: newSize }));
      } else {
        setRowHeights(prev => ({ ...prev, [resizing.index]: newSize }));
      }
    };

    const handleMouseUp = () => {
      // Commit changes to store using REFS to get latest values
      const currentColWidths = colWidthsRef.current;
      const currentRowHeights = rowHeightsRef.current;

      const newData = {
          ...node.data,
          colWidths: currentColWidths,
          rowHeights: currentRowHeights
      };
      
      // Calculate total dimensions
      let totalWidth = ROW_HEADER_WIDTH;
      for (let i = 0; i < cols; i++) {
        totalWidth += (currentColWidths[i] || DEFAULT_CELL_WIDTH);
      }

      let totalHeight = HEADER_HEIGHT;
      for (let i = 0; i < rows; i++) {
        totalHeight += (currentRowHeights[i] || DEFAULT_CELL_HEIGHT);
      }
    
      updateNode(node.id, { data: newData });
      resizeNode(node.id, totalWidth, totalHeight);
      
      setResizing(null);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [resizing, cols, rows, node.data, node.id, updateNode, resizeNode]);

  // Recalculate node size when rows/cols change (add/remove)
  useEffect(() => {
    const requiredWidth = ROW_HEADER_WIDTH + Array.from({ length: cols }).reduce((acc: number, _, i) => acc + (colWidths[i] || DEFAULT_CELL_WIDTH), 0);
    const requiredHeight = HEADER_HEIGHT + Array.from({ length: rows }).reduce((acc: number, _, i) => acc + (rowHeights[i] || DEFAULT_CELL_HEIGHT), 0);
    
    if (Math.abs(node.width - requiredWidth) > 1 || Math.abs(node.height - requiredHeight) > 1) {
       resizeNode(node.id, requiredWidth, requiredHeight);
    }
  }, [rows, cols, colWidths, rowHeights, node.id, node.width, node.height, resizeNode]);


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
       } 
    });
  };

  const updateDimensions = (newRows: number, newCols: number) => {
      const finalRows = Math.max(1, newRows);
      const finalCols = Math.max(1, newCols);
      updateNode(node.id, {
          data: { ...node.data, rows: finalRows, cols: finalCols }
      });
  };
  
  const handleKeyDown = (e: React.KeyboardEvent, row: number, col: number) => {
    e.stopPropagation(); 
    const target = e.target as HTMLInputElement;
    const { selectionStart, selectionEnd, value } = target;

    let nextRow = row;
    let nextCol = col;

    switch (e.key) {
      case 'Enter':
        e.preventDefault(); 
        nextRow = Math.min(row + 1, rows - 1);
        break;
      case 'ArrowUp':
         e.preventDefault();
         nextRow = Math.max(row - 1, 0);
         break;
      case 'ArrowDown':
         e.preventDefault();
         nextRow = Math.min(row + 1, rows - 1);
         break;
      case 'ArrowLeft':
         if (selectionStart === 0 && selectionEnd === 0) {
            e.preventDefault();
            nextCol = Math.max(col - 1, 0);
         }
         break;
      case 'ArrowRight':
         if (selectionStart === value.length && selectionEnd === value.length) {
            e.preventDefault();
            nextCol = Math.min(col + 1, cols - 1);
         }
         break;
      default:
        return;
    }

    if (nextRow !== row || nextCol !== col) {
       const nextId = `cell-${node.id}-${nextRow}-${nextCol}`;
       document.getElementById(nextId)?.focus();
    }
  };

  const handleRowMouseEnter = useCallback(() => {
    if (rowTimeoutRef.current) clearTimeout(rowTimeoutRef.current);
    setShowRowControls(true);
  }, []);

  const handleRowMouseLeave = useCallback(() => {
    rowTimeoutRef.current = setTimeout(() => setShowRowControls(false), 150);
  }, []);

  const handleColMouseEnter = useCallback(() => {
    if (colTimeoutRef.current) clearTimeout(colTimeoutRef.current);
    setShowColControls(true);
  }, []);

  const handleColMouseLeave = useCallback(() => {
    colTimeoutRef.current = setTimeout(() => setShowColControls(false), 150);
  }, []);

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
          <RowHeaderCell />
          {Array.from({ length: cols }).map((_, colIndex) => (
            <HeaderCell key={`header-${colIndex}`} style={{ width: getColWidth(colIndex) }}>
              {getColumnLabel(colIndex)}
              <Resizer 
                 className="nodrag" 
                 onMouseDown={(e) => handleMouseDown(e, 'col', colIndex)}
                 onClick={(e) => e.stopPropagation()}
              />
            </HeaderCell>
          ))}
        </HeaderRow>

        {/* Data Rows */}
        <div style={{ overflow: 'hidden', flex: 1 }}>
            {Array.from({ length: rows }).map((_, rowIndex) => {
                const isLastRow = rowIndex === rows - 1;
                const height = getRowHeight(rowIndex);
                
                return (
                    <Row 
                        key={`row-${rowIndex}`}
                        style={{ height }}
                        onMouseEnter={isLastRow ? handleRowMouseEnter : undefined}
                        onMouseLeave={isLastRow ? handleRowMouseLeave : undefined}
                    >
                        <RowHeaderCell style={{ height }}>
                            {rowIndex + 1}
                            <Resizer 
                                $vertical 
                                className="nodrag" 
                                onMouseDown={(e) => handleMouseDown(e, 'row', rowIndex)}
                                onClick={(e) => e.stopPropagation()}
                            />
                        </RowHeaderCell>
                        {Array.from({ length: cols }).map((_, colIndex) => {
                            const isLastCol = colIndex === cols - 1;
                            return (
                                <ContentCell
                                    key={`cell-${rowIndex}-${colIndex}`}
                                    isEditing={false}
                                    style={{ width: getColWidth(colIndex) }}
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
                                    id={`cell-${node.id}-${rowIndex}-${colIndex}`}
                                    value={data[`${rowIndex}-${colIndex}`] || ''}
                                    onChange={(e) => handleCellChange(rowIndex, colIndex, e.target.value)}
                                    onKeyDown={(e) => handleKeyDown(e, rowIndex, colIndex)}
                                />
                                </ContentCell>
                            );
                        })}
                    </Row>
                );
            })}
        </div>
      </TableContainer>

      {isSelected && (
        <>
            <ControlsContainer 
                $position="bottom" 
                className="nodrag"
                style={{ opacity: showRowControls ? 1 : 0, pointerEvents: showRowControls ? 'auto' : 'none', transition: 'opacity 0.2s ease' }}
                onMouseEnter={handleRowMouseEnter}
                onMouseLeave={handleRowMouseLeave}
            >
                <ControlButton onClick={() => updateDimensions(rows + 1, cols)} title="Add Row"><Plus size={16} /></ControlButton>
                <ControlButton onClick={() => updateDimensions(rows - 1, cols)} title="Remove Row"><Minus size={16} /></ControlButton>
            </ControlsContainer>

            <ControlsContainer 
                $position="right" 
                className="nodrag"
                style={{ opacity: showColControls ? 1 : 0, pointerEvents: showColControls ? 'auto' : 'none', transition: 'opacity 0.2s ease' }}
                onMouseEnter={handleColMouseEnter}
                onMouseLeave={handleColMouseLeave}
            >
                <ControlButton onClick={() => updateDimensions(rows, cols + 1)} title="Add Column"><Plus size={16} /></ControlButton>
                <ControlButton onClick={() => updateDimensions(rows, cols - 1)} title="Remove Column"><Minus size={16} /></ControlButton>
            </ControlsContainer>
        </>
      )}
    </BaseNode>
  );
}
