import React, { useCallback } from 'react';
import styled from '@emotion/styled';
import { useCanvasStore } from '@/stores/canvasStore';
import { ConnectionLine } from './ConnectionLine';
import { getContinuousConnectionPoints, getConstraintConnectionPoint } from '@/utils/connectionUtils';

const SvgLayer = styled.svg`
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  overflow: visible;
  z-index: 1;
`;

const HtmlLayer = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 2000;
`;

const ToolbarContainer = styled.div`
  position: absolute;
  transform: translate(-50%, -50%);
  display: flex;
  align-items: center;
  background-color: #1e1e24; /* Dark background per image */
  border-radius: 8px;
  padding: 4px;
  gap: 4px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.2);
  pointer-events: auto;
  min-width: max-content;
  z-index: 1000;
`;

const ToolbarItem = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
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
  z-index: 1000;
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

function ConnectionToolbar({ 
  x, 
  y, 
  type,
  label,
  thickness,
  strokeStyle,
  color,
  onUpdate,
  onDelete 
}: { 
  x: number; 
  y: number; 
  type?: 'straight' | 'curve';
  label?: string;
  thickness?: number;
  strokeStyle?: 'solid' | 'dashed' | 'dotted';
  color?: string;
  onUpdate: (updates: any) => void;
  onDelete: () => void;
}) {
  const [activeDropdown, setActiveDropdown] = React.useState<string | null>(null);
  const [showLabelInput, setShowLabelInput] = React.useState(false);

  const toggleDropdown = (name: string) => {
    setActiveDropdown(activeDropdown === name ? null : name);
  };

  // Close dropdowns when clicking outside (simple check)
  React.useEffect(() => {
    const handleClick = () => setActiveDropdown(null);
    window.addEventListener('click', handleClick);
    return () => window.removeEventListener('click', handleClick);
  }, []);

  const handleUpdate = (updates: any) => {
    onUpdate(updates);
    setActiveDropdown(null); // Close dropdown after selection
  };

  return (
    <ToolbarContainer 
       style={{ left: x, top: y }}
       onClick={(e) => e.stopPropagation()} 
       onMouseDown={(e) => e.stopPropagation()}
    >
      
      {/* Color Dropdown */}
      <ToolbarItem>
        <ToolbarButton onClick={() => toggleDropdown('color')} $active={activeDropdown === 'color'}>
          <ColorSwatch $color={color || '#6f6f7d'} />
          <ChevronDown />
        </ToolbarButton>
        {activeDropdown === 'color' && (
          <DropdownMenu style={{ width: 280, padding: 8 }}>
             <div style={{ display: 'grid', gridTemplateColumns: 'repeat(11, 1fr)', gap: 4 }}>
                {[
                  // Row 1
                  '#18181b', '#3f3f46', '#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#3b82f6', '#8b5cf6', '#d946ef', '#ffffff',
                  // Row 2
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
                
                {/* Custom Color Picker */}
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
      </ToolbarItem>

      {/* Stoke Style & Thickness Dropdown */}
      <ToolbarItem>
        <ToolbarButton onClick={() => toggleDropdown('stroke')} $active={activeDropdown === 'stroke'}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 12h16" />
          </svg>
          <ChevronDown />
        </ToolbarButton>
        {activeDropdown === 'stroke' && (
          <DropdownMenu style={{ width: 140 }}>
            <div style={{ padding: '8px 12px', fontSize: 11, color: '#888', fontWeight: 600 }}>STYLE</div>
            <DropdownItem onClick={() => handleUpdate({ strokeStyle: 'solid' })} $selected={strokeStyle === 'solid'}>Solid</DropdownItem>
            <DropdownItem onClick={() => handleUpdate({ strokeStyle: 'dashed' })} $selected={strokeStyle === 'dashed'}>Dashed</DropdownItem>
            <DropdownItem onClick={() => handleUpdate({ strokeStyle: 'dotted' })} $selected={strokeStyle === 'dotted'}>Dotted</DropdownItem>
            
            <div style={{ padding: '8px 12px 4px', fontSize: 11, color: '#888', fontWeight: 600, borderTop: '1px solid #333', marginTop: 4 }}>THICKNESS</div>
            <DropdownItem onClick={() => handleUpdate({ thickness: 2 })} $selected={thickness === 2}>Thin</DropdownItem>
            <DropdownItem onClick={() => handleUpdate({ thickness: 4 })} $selected={thickness === 4}>Medium</DropdownItem>
            <DropdownItem onClick={() => handleUpdate({ thickness: 6 })} $selected={thickness === 6}>Thick</DropdownItem>
          </DropdownMenu>
        )}
      </ToolbarItem>

      <div style={{ width: 1, height: 20, background: '#333', margin: '0 2px' }} />

      {/* Text Label Toggle */}
      <ToolbarItem>
         {showLabelInput ? (
           <input 
             autoFocus
             style={{ 
               width: 100, 
               background: '#2d2d30', 
               color: 'white', 
               border: '1px solid #444', 
               borderRadius: 4,
               padding: '4px 8px',
               fontSize: 13,
               outline: 'none'
             }}
             defaultValue={label || ''}
             placeholder="Label..."
             onKeyDown={(e) => {
               if (e.key === 'Enter') {
                  onUpdate({ label: e.currentTarget.value });
                  setShowLabelInput(false);
               }
             }}
             onBlur={(e) => {
               onUpdate({ label: e.target.value });
               setShowLabelInput(false);
             }}
           />
         ) : (
          <ToolbarButton onClick={() => setShowLabelInput(true)} title="Add Label">
             <span style={{ fontSize: 16, fontFamily: 'serif' }}>T</span>
          </ToolbarButton>
         )}
      </ToolbarItem>

      <div style={{ width: 1, height: 20, background: '#333', margin: '0 2px' }} />

      {/* Type / Curve Dropdown */}
      <ToolbarItem>
        <ToolbarButton onClick={() => toggleDropdown('type')} $active={activeDropdown === 'type'}>
           {type === 'curve' ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 12c4 0 4 8 8 8s4-8 8-8" /></svg>
           ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 12h16" /></svg>
           )}
          <ChevronDown />
        </ToolbarButton>
        {activeDropdown === 'type' && (
          <DropdownMenu>
             <DropdownItem onClick={() => handleUpdate({ type: 'straight' })} $selected={type === 'straight'}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 12h16" /></svg>
                Straight
             </DropdownItem>
             <DropdownItem onClick={() => handleUpdate({ type: 'curve' })} $selected={type === 'curve'}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 12c4 0 4 8 8 8s4-8 8-8" /></svg>
                Curved
             </DropdownItem>
          </DropdownMenu>
        )}
      </ToolbarItem>

       <div style={{ width: 1, height: 20, background: '#333', margin: '0 2px' }} />

       {/* Delete Action */}
       <ToolbarItem>
         <ToolbarButton onClick={onDelete} style={{ color: '#ef4444' }} title="Delete">
           <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
             <path d="M18 6L6 18M6 6l12 12" />
           </svg>
         </ToolbarButton>
       </ToolbarItem>

    </ToolbarContainer>
  );
}

export function ConnectionLayer() {
  const { 
    connections, 
    nodes, 
    connectionDraft, 
    currentBoardId,
    selectedConnectionId,
    selectConnection,
    updateConnection,
    deleteConnection
  } = useCanvasStore();

  const [dragInfo, setDragInfo] = React.useState<{
    connectionId: string;
    midX: number;
    midY: number;
  } | null>(null);
  
  // State for inline label editing
  const [editingConnectionId, setEditingConnectionId] = React.useState<string | null>(null);

  const handlePointerUp = useCallback(() => {
    if (dragInfo) {
      setDragInfo(null);
    }
  }, [dragInfo]);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (dragInfo) {
      e.preventDefault();
      e.stopPropagation();
      
      const { midX, midY, connectionId } = dragInfo;
      
      // Calculate how far mouse is from the chord midpoint
      const deltaX = e.clientX - midX;
      const deltaY = e.clientY - midY;
      
      // For a Quadratic/Quadratic-like feel where we drag the peak:
      // Peak = Mid + 0.5 * ControlPointOffset
      // So ControlPointOffset = 2 * (Peak - Mid)
      // Here (Peak - Mid) is (deltaX, deltaY) assuming mouse is at Peak
      
      updateConnection(connectionId, {
        controlPoint: {
          x: deltaX * 2,
          y: deltaY * 2
        }
      });
    }
  }, [dragInfo, updateConnection]);

  React.useEffect(() => {
    if (dragInfo) {
      window.addEventListener('pointerup', handlePointerUp);
      // @ts-ignore
      window.addEventListener('pointermove', handlePointerMove); 
      return () => {
        window.removeEventListener('pointerup', handlePointerUp);
        // @ts-ignore
        window.removeEventListener('pointermove', handlePointerMove);
      };
    }
  }, [dragInfo, handlePointerUp, handlePointerMove]);

  const visibleConnections = connections.filter(conn => {
    const source = nodes[conn.sourceId];
    const target = nodes[conn.targetId];
    return source && target && 
           source.parentBoardId === currentBoardId && 
           target.parentBoardId === currentBoardId;
  });

  return (
    <>
    <SvgLayer onClick={() => selectConnection(null)}>
      {/* Arrowhead marker definition */}
      <defs>
        <marker
          id="arrowhead"
          markerWidth="4"
          markerHeight="3"
          refX="3.5"
          refY="1.5"
          orient="auto"
          markerUnits="strokeWidth"
        >
          <polygon points="0 0, 4 1.5, 0 3" fill="#6f6f7d" />
        </marker>
        <marker
          id="arrowhead-hover"
          markerWidth="4"
          markerHeight="3"
          refX="3.5"
          refY="1.5"
          orient="auto"
          markerUnits="strokeWidth"
        >
          <polygon points="0 0, 4 1.5, 0 3" fill="#2196f3" />
        </marker>
        <marker
          id="arrowhead-selected"
          markerWidth="4"
          markerHeight="3"
          refX="3.5"
          refY="1.5"
          orient="auto"
          markerUnits="strokeWidth"
        >
          <polygon points="0 0, 4 1.5, 0 3" fill="#2196f3" />
        </marker>
        <marker
          id="arrowhead-draft"
          markerWidth="4"
          markerHeight="3"
          refX="3.5"
          refY="1.5"
          orient="auto"
          markerUnits="strokeWidth"
        >
          <polygon points="0 0, 4 1.5, 0 3" fill="rgba(33, 150, 243, 0.5)" />
        </marker>
      </defs>
      {visibleConnections.map((conn) => {
        const source = nodes[conn.sourceId];
        const target = nodes[conn.targetId];
        
        const { x1, y1, x2, y2 } = getContinuousConnectionPoints(source, target);
        
        // Calculate chord midpoint
        const midX = (x1 + x2) / 2;
        const midY = (y1 + y2) / 2;
        
        // VISUAL handle position (Peak of the curve at t=0.5)
        // Peak = Mid + 0.5 * Offset
        const offsetX = conn.controlPoint?.x || 0;
        const offsetY = conn.controlPoint?.y || 0;
        
        const handleX = midX + offsetX * 0.5;
        const handleY = midY + offsetY * 0.5;
        
        return (
          <React.Fragment key={conn.id}>
            <ConnectionLine
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              type={conn.type}
              controlPoint={conn.controlPoint}
              color={conn.color}
              thickness={conn.thickness}
              strokeStyle={conn.strokeStyle}
              label={editingConnectionId === conn.id ? '' : conn.label}
              isSelected={selectedConnectionId === conn.id}
              onSelect={() => selectConnection(conn.id)}
              onDoubleClick={() => setEditingConnectionId(conn.id)}
            />
            
            {selectedConnectionId === conn.id && (
              <>
                  {conn.type === 'curve' && (
                    <circle 
                      cx={handleX} 
                      cy={handleY} 
                      r={6} 
                      fill="#fff" 
                      stroke="#2196f3" 
                      strokeWidth={2}
                      style={{ cursor: 'move', pointerEvents: 'auto' }}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        setDragInfo({
                          connectionId: conn.id,
                          midX: midX,
                          midY: midY,
                        });
                      }}
                    />
                  )}
              </>
            )}
          </React.Fragment>
        );
      })}

      {connectionDraft && nodes[connectionDraft.sourceId] && (
        (() => {
          const source = nodes[connectionDraft.sourceId];
          // Determine edge point closest to mouse
          const startPoint = getConstraintConnectionPoint(source, { 
            x: connectionDraft.currentX, 
            y: connectionDraft.currentY 
          });

          return (
            <ConnectionLine
              x1={startPoint.x}
              y1={startPoint.y}
              x2={connectionDraft.currentX}
              y2={connectionDraft.currentY}
              isDraft
            />
          );
        })()
      )}
    </SvgLayer>

    <HtmlLayer>
        {visibleConnections.map((conn) => {
          if (selectedConnectionId !== conn.id && editingConnectionId !== conn.id) return null;

          const source = nodes[conn.sourceId];
          const target = nodes[conn.targetId];
          if (!source || !target) return null;
          
          const { x1, y1, x2, y2 } = getContinuousConnectionPoints(source, target);
          
          const midX = (x1 + x2) / 2;
          const midY = (y1 + y2) / 2;
          
          const offsetX = conn.controlPoint?.x || 0;
          const offsetY = conn.controlPoint?.y || 0;
          
          const handleX = midX + offsetX * 0.5;
          const handleY = midY + offsetY * 0.5;

          return (
            <React.Fragment key={conn.id}>
               {/* Inline Label Editor */}
               {editingConnectionId === conn.id && (
                  <div style={{
                      position: 'absolute',
                      left: midX - 75,
                      top: midY - 15,
                      width: 150,
                      height: 30,
                      pointerEvents: 'auto'
                  }}>
                    <input
                      autoFocus
                      defaultValue={conn.label || ''}
                      placeholder="Label..."
                      style={{
                        width: '100%',
                        padding: '4px 8px',
                        background: '#1e1e24',
                        border: '2px solid #2196f3',
                        borderRadius: 6,
                        color: 'white',
                        fontSize: 13,
                        textAlign: 'center',
                        outline: 'none'
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          updateConnection(conn.id, { label: e.currentTarget.value });
                          setEditingConnectionId(null);
                        }
                        if (e.key === 'Escape') {
                          setEditingConnectionId(null);
                        }
                      }}
                      onBlur={(e) => {
                        updateConnection(conn.id, { label: e.target.value });
                        setEditingConnectionId(null);
                      }}
                      onClick={(e) => e.stopPropagation()}
                      onMouseDown={(e) => e.stopPropagation()}
                    />
                  </div>
                )}

                 {/* Toolbar */}
                 {selectedConnectionId === conn.id && !dragInfo && !editingConnectionId && (
                   <ConnectionToolbar 
                      x={conn.type === 'curve' ? handleX : midX} 
                      y={(conn.type === 'curve' ? handleY : midY) - 50}
                      type={conn.type}
                      color={conn.color}
                      thickness={conn.thickness}
                      strokeStyle={conn.strokeStyle}
                      label={conn.label}
                      onUpdate={(updates) => updateConnection(conn.id, updates)}
                      onDelete={() => deleteConnection(conn.id)}
                    />
                 )}
            </React.Fragment>
          );
        })}
    </HtmlLayer>
    </>
  );
}
