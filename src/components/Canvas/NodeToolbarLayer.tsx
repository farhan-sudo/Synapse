import React, { useState } from 'react';
import styled from '@emotion/styled';
import { useCanvasStore } from '@/stores/canvasStore';
import { CanvasNode } from '@/types/canvas';

const LayerContainer = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 2100; /* Higher than connection layer (2000) */
`;

const ToolbarContainer = styled.div`
  position: absolute;
  transform: translate(-50%, -100%);
  display: flex;
  align-items: center;
  background-color: #1e1e24;
  border-radius: 8px;
  padding: 4px;
  gap: 4px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.2);
  pointer-events: auto;
  min-width: max-content;
  margin-top: -12px;
`;

const ToolbarButton = styled.button<{ $active?: boolean }>`
  background: ${(props) => (props.$active ? '#333' : 'transparent')};
  border: none;
  border-radius: 4px;
  padding: 6px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  color: #e4e4e7;
  transition: all 0.2s;

  &:hover {
    background-color: #2d2d30;
  }
`;

const DropdownMenu = styled.div`
  position: absolute;
  bottom: 100%;
  left: 50%;
  transform: translateX(-50%);
  margin-bottom: 8px;
  background-color: #1e1e24;
  border: 1px solid #333;
  border-radius: 6px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.3);
  padding: 4px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  z-index: 2200;
  min-width: 120px;
`;

const DropdownItem = styled.div<{ $selected?: boolean }>`
  padding: 8px 12px;
  border-radius: 4px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: ${(props) => (props.$selected ? '#2196f3' : '#e4e4e7')};
  background-color: ${(props) => (props.$selected ? 'rgba(33, 150, 243, 0.1)' : 'transparent')};

  &:hover {
    background-color: #2d2d30;
  }
`;

const ColorSwatch = styled.div<{ $color: string }>`
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background-color: ${(props) => props.$color};
  border: 1px solid rgba(255,255,255,0.2);
`;

const ChevronDown = () => (
  <svg width="10" height="6" viewBox="0 0 10 6" fill="none">
    <path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

function BoardToolbar({ node }: { node: CanvasNode }) {
  const { updateNode } = useCanvasStore();
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  
  const color = (node.data.color as string) || '#6366f1';

  const toggleDropdown = (name: string) => {
    setActiveDropdown(activeDropdown === name ? null : name);
  };

  const handleUpdate = (newColor: string) => {
    updateNode(node.id, {
      data: { ...node.data, color: newColor }
    });
    setActiveDropdown(null);
  };

  // Close dropdown on outside click logic could be added here similar to ConnectionToolbar

  return (
    <ToolbarContainer
      style={{ left: node.x + node.width / 2, top: node.y }}
      onClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <ToolbarButton onClick={() => toggleDropdown('color')} $active={activeDropdown === 'color'}>
        <ColorSwatch $color={color} />
        <ChevronDown />
      </ToolbarButton>
      {activeDropdown === 'color' && (
        <DropdownMenu style={{ width: 280, padding: 8 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(11, 1fr)', gap: 4 }}>
            {[
              '#18181b', '#3f3f46', '#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#3b82f6', '#8b5cf6', '#d946ef', '#ffffff',
              '#52525b', '#71717a', '#fca5a5', '#fdba74', '#fde047', '#86efac', '#5eead4', '#93c5fd', '#c4b5fd', '#f0abfc'
            ].map(c => (
              <DropdownItem
                key={c}
                onClick={() => handleUpdate(c)}
                $selected={color === c}
                style={{ padding: 0, justifyContent: 'center', borderRadius: '50%', width: 20, height: 20 }}
                title={c}
              >
                <ColorSwatch $color={c} style={{ width: '100%', height: '100%', border: color === c ? '2px solid #2196f3' : '1px solid rgba(255,255,255,0.1)' }} />
              </DropdownItem>
            ))}
            
            <label 
               style={{ 
                 width: 20, 
                 height: 20, 
                 borderRadius: '50%', 
                 background: 'conic-gradient(from 180deg at 50% 50%, #FF0000 0deg, #FFFF00 60deg, #00FF00 120deg, #00FFFF 180deg, #0000FF 240deg, #FF00FF 300deg, #FF0000 360deg)',
                 cursor: 'pointer',
                 border: '1px solid rgba(255,255,255,0.2)',
                 display: 'block'
               }}
               title="Custom Color"
            >
              <input 
                type="color" 
                style={{ opacity: 0, width: 0, height: 0, padding: 0, border: 0 }}
                onChange={(e) => handleUpdate(e.target.value)}
              />
            </label>
          </div>
        </DropdownMenu>
      )}
    </ToolbarContainer>
  );
}

const SelectionBounds = styled.div`
  position: absolute;
  border: 1px solid #2196f3;
  border-radius: 4px;
  pointer-events: none;
  background: transparent;
  z-index: 2050; /* Below floating toolbar (2100-2200) but above nodes */
`;

function SectionToolbar({ node }: { node: CanvasNode }) {
  const { updateNode } = useCanvasStore();
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  
  const color = (node.data.color as string) || '#6366f1';
  const borderStyle = (node.data.borderStyle as string) || 'solid';

  const toggleDropdown = (name: string) => {
    setActiveDropdown(activeDropdown === name ? null : name);
  };

  const handleUpdate = (updates: Partial<any>) => {
    updateNode(node.id, {
      data: { ...node.data, ...updates }
    });
    setActiveDropdown(null);
  };

  return (
    <ToolbarContainer
      style={{ left: node.x + node.width / 2, top: node.y }}
      onClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Color Picker */}
      <ToolbarButton onClick={() => toggleDropdown('color')} $active={activeDropdown === 'color'} title="Section Color">
        <ColorSwatch $color={color} />
        <ChevronDown />
      </ToolbarButton>
      
      {/* Border Style Picker */}
      <ToolbarButton onClick={() => toggleDropdown('style')} $active={activeDropdown === 'style'} title="Border Style">
        <div style={{ width: 16, height: 16, border: `2px ${borderStyle} currentcolor`, borderRadius: 2 }} />
        <ChevronDown />
      </ToolbarButton>

      {/* Color Dropdown */}
      {activeDropdown === 'color' && (
        <DropdownMenu style={{ width: 280, padding: 8 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(11, 1fr)', gap: 4 }}>
            {[
              '#18181b', '#3f3f46', '#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#3b82f6', '#8b5cf6', '#d946ef', '#ffffff',
              '#52525b', '#71717a', '#fca5a5', '#fdba74', '#fde047', '#86efac', '#5eead4', '#93c5fd', '#c4b5fd', '#f0abfc'
            ].map(c => (
              <DropdownItem
                key={c}
                onClick={() => handleUpdate({ color: c })}
                $selected={color === c}
                style={{ padding: 0, justifyContent: 'center', borderRadius: '50%', width: 20, height: 20 }}
                title={c}
              >
                <ColorSwatch $color={c} style={{ width: '100%', height: '100%', border: color === c ? '2px solid #2196f3' : '1px solid rgba(255,255,255,0.1)' }} />
              </DropdownItem>
            ))}
            
            <label 
               style={{ 
                 width: 20, 
                 height: 20, 
                 borderRadius: '50%', 
                 background: 'conic-gradient(from 180deg at 50% 50%, #FF0000 0deg, #FFFF00 60deg, #00FF00 120deg, #00FFFF 180deg, #0000FF 240deg, #FF00FF 300deg, #FF0000 360deg)',
                 cursor: 'pointer',
                 border: '1px solid rgba(255,255,255,0.2)',
                 display: 'block'
               }}
               title="Custom Color"
            >
              <input 
                type="color" 
                style={{ opacity: 0, width: 0, height: 0, padding: 0, border: 0 }}
                onChange={(e) => handleUpdate({ color: e.target.value })}
              />
            </label>
          </div>
        </DropdownMenu>
      )}

      {/* Style Dropdown */}
      {activeDropdown === 'style' && (
        <DropdownMenu style={{ width: 120 }}>
          {['solid', 'dashed', 'dotted'].map(s => (
            <DropdownItem
              key={s}
              onClick={() => handleUpdate({ borderStyle: s })}
              $selected={borderStyle === s}
            >
              <div style={{ width: 24, height: 0, borderTop: `2px ${s} currentcolor` }} />
              <span style={{ textTransform: 'capitalize' }}>{s}</span>
            </DropdownItem>
          ))}
        </DropdownMenu>
      )}
    </ToolbarContainer>
  );
}

function SelectionToolbar({ nodes }: { nodes: CanvasNode[] }) {
  const { addNode, selectNodes, selectionBounds } = useCanvasStore();

  // Calculate bounding box of selection
  // Prefer the explicit drag bounds if available (and matches context), otherwise calculate from nodes
  let minX, minY, width, height;

  if (selectionBounds) {
      minX = selectionBounds.x;
      minY = selectionBounds.y;
      width = selectionBounds.width;
      height = selectionBounds.height;
  } else {
      // Fallback: Tight bounds around nodes
      minX = Math.min(...nodes.map(n => n.x));
      minY = Math.min(...nodes.map(n => n.y));
      const maxX = Math.max(...nodes.map(n => n.x + n.width));
      const maxY = Math.max(...nodes.map(n => n.y + n.height));
      width = maxX - minX;
      height = maxY - minY;
  }
  
  // Padding for the visual selection box - if we use drag bounds, we might not need extra padding?
  // User wanted "trace of drag to select". Usually that means NO extra padding on the box itself.
  // But previously I added 8px padding.
  // If we have explicit bounds, let's respect them exactly for the box.
  
  const displayX = minX;
  const displayY = minY;
  const displayW = width;
  const displayH = height;

  const centerX = minX + width / 2;
  const topY = minY - 8; // Toolbar slightly above

  const handleCreateSection = () => {
    // Section padding
    // If using drag bounds, maybe user wants section to be EXACTLY that size?
    // "itu jadi acuan untuk membuat section" (that becomes the reference for making section)
    // Let's add a small padding for the section itself so nodes aren't cramped, 
    // unless the drag box was huge.
    
    // Let's assume the drag box DEFINES the section area.
    const sectionX = minX;
    const sectionY = minY; 
    const sectionW = width;
    const sectionH = height;

    addNode(
      'section',
      sectionX,
      sectionY,
      { name: 'New Section' },
      sectionW,
      sectionH
    );
    
    selectNodes([]);
  };

  return (
    <>
      <SelectionBounds 
        style={{ 
          left: displayX, 
          top: displayY, 
          width: displayW, 
          height: displayH 
        }} 
      />
      <ToolbarContainer
        style={{ left: centerX, top: topY }}
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <ToolbarButton onClick={handleCreateSection} title="Create Section from Selection" style={{ padding: '6px 12px', fontSize: '13px', fontWeight: 500 }}>
          Create Section
        </ToolbarButton>
      </ToolbarContainer>
    </>
  );
}

export function NodeToolbarLayer() {
  const { selectedNodeIds, nodes } = useCanvasStore();

  // Show selection actions when multiple nodes are selected
  if (selectedNodeIds.length > 1) {
    const selectedNodes = selectedNodeIds.map(id => nodes[id]).filter(Boolean);
    if (selectedNodes.length > 0) {
      return (
        <LayerContainer>
          <SelectionToolbar nodes={selectedNodes} />
        </LayerContainer>
      );
    }
  }

  // We only show single-node toolbars if exactly ONE node is selected
  if (selectedNodeIds.length !== 1) return null;

  const selectedId = selectedNodeIds[0];
  const node = nodes[selectedId];

  if (!node) return null;

  if (node.type === 'board') {
    return (
      <LayerContainer>
        <BoardToolbar node={node} />
      </LayerContainer>
    );
  }

  if (node.type === 'section') {
    return (
      <LayerContainer>
        <SectionToolbar node={node} />
      </LayerContainer>
    );
  }

  return null;
}
