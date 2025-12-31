import React from 'react';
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
  z-index: 0; /* Behind nodes */
`;

export function ConnectionLayer() {
  const { connections, nodes, connectionDraft, currentBoardId } = useCanvasStore();

  const visibleConnections = connections.filter(conn => {
    const source = nodes[conn.sourceId];
    const target = nodes[conn.targetId];
    return source && target && 
           source.parentBoardId === currentBoardId && 
           target.parentBoardId === currentBoardId;
  });

  return (
    <SvgLayer>
      {visibleConnections.map((conn) => {
        const source = nodes[conn.sourceId];
        const target = nodes[conn.targetId];
        
        const { x1, y1, x2, y2 } = getContinuousConnectionPoints(source, target);
        
        return (
          <ConnectionLine
            key={conn.id}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
          />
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
  );
}
