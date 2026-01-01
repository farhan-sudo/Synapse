'use client';

import React from 'react';

interface ConnectionLineProps {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  type?: 'straight' | 'curve';
  controlPoint?: { x: number; y: number };
  isDraft?: boolean;
  isSelected?: boolean;
  onSelect?: () => void;
  onDoubleClick?: () => void;
  color?: string;
  thickness?: number;
  strokeStyle?: 'solid' | 'dashed' | 'dotted';
  label?: string;
}

export function ConnectionLine({ 
  x1, 
  y1, 
  x2, 
  y2, 
  type = 'straight', 
  controlPoint, 
  isDraft, 
  isSelected, 
  onSelect,
  onDoubleClick,
  color = '#6f6f7d',
  thickness = 2,
  strokeStyle = 'solid',
  label
}: ConnectionLineProps) {
  const arrowSize = thickness * 4;
  
  // Calculate angle at endpoint for arrowhead
  let angle = 0;
  let midX = (x1 + x2) / 2;
  let midY = (y1 + y2) / 2;
  
  if (type === 'curve') {
    const cx = midX + (controlPoint?.x || 0);
    const cy = midY + (controlPoint?.y || 0);
    angle = Math.atan2(y2 - cy, x2 - cx);
    // Update midpoint for curve label position
    midX = 0.25 * x1 + 0.5 * cx + 0.25 * x2;
    midY = 0.25 * y1 + 0.5 * cy + 0.25 * y2;
  } else {
    angle = Math.atan2(y2 - y1, x2 - x1);
  }
  
  // Calculate arrowhead points
  const arrowBackX = x2 - Math.cos(angle) * arrowSize;
  const arrowBackY = y2 - Math.sin(angle) * arrowSize;
  const arrowLeftX = arrowBackX - Math.cos(angle + Math.PI/2) * (arrowSize / 2);
  const arrowLeftY = arrowBackY - Math.sin(angle + Math.PI/2) * (arrowSize / 2);
  const arrowRightX = arrowBackX + Math.cos(angle + Math.PI/2) * (arrowSize / 2);
  const arrowRightY = arrowBackY + Math.sin(angle + Math.PI/2) * (arrowSize / 2);
  
  // LINE path (separate from arrowhead to show dash pattern)
  let linePath = '';
  if (type === 'curve') {
    const cx = (x1 + x2) / 2 + (controlPoint?.x || 0);
    const cy = (y1 + y2) / 2 + (controlPoint?.y || 0);
    linePath = `M ${x1} ${y1} Q ${cx} ${cy} ${arrowBackX} ${arrowBackY}`;
  } else {
    linePath = `M ${x1} ${y1} L ${arrowBackX} ${arrowBackY}`;
  }
  
  // ARROWHEAD path (always solid, filled)
  const arrowheadPath = `M ${arrowBackX} ${arrowBackY} L ${arrowLeftX} ${arrowLeftY} L ${x2} ${y2} L ${arrowRightX} ${arrowRightY} Z`;
  
  const fillColor = isDraft ? 'rgba(33, 150, 243, 0.5)' : color;
  
  // Scale dash pattern based on thickness for consistent appearance
  const getDashArray = () => {
    if (isDraft) return '5,5';
    if (strokeStyle === 'dashed') {
      // Dash length and gap scale with thickness
      const dashLen = thickness * 4;
      const gapLen = thickness * 2;
      return `${dashLen},${gapLen}`;
    }
    if (strokeStyle === 'dotted') {
      // Dot (very short dash) and gap scale with thickness
      const dotLen = thickness * 0.5;
      const gapLen = thickness * 2;
      return `${dotLen},${gapLen}`;
    }
    return 'none';
  };
  const dashArray = getDashArray();
  
  // Generate unique mask ID for this connection
  const maskId = `label-mask-${x1}-${y1}-${x2}-${y2}`.replace(/\./g, '_');
  const labelWidth = label ? (label.length * 8) + 16 : 0;

  return (
    <g 
      onClick={(e) => {
        if (!isDraft && onSelect) {
          e.stopPropagation();
          onSelect();
        }
      }}
      onDoubleClick={(e) => {
        if (!isDraft && onDoubleClick) {
          e.stopPropagation();
          onDoubleClick();
        }
      }}
      style={{ pointerEvents: 'auto' }}
    >
      {/* Define mask for label gap */}
      {label && (
        <defs>
          <mask id={maskId}>
            {/* White = visible, Black = hidden */}
            <rect x="-10000" y="-10000" width="20000" height="20000" fill="white" />
            <rect 
              x={midX - labelWidth/2} 
              y={midY - 12} 
              width={labelWidth} 
              height={24} 
              fill="black"
              rx="4"
            />
          </mask>
        </defs>
      )}
      
      {/* Invisible wider stroke for easier clicking */}
      {!isDraft && (
        <path 
          d={linePath} 
          fill="none"
          stroke="transparent"
          strokeWidth={20}
          style={{ cursor: 'pointer', pointerEvents: 'stroke' }} 
        />
      )}
      
      {/* LINE - with dash pattern applied */}
      <path 
        d={linePath} 
        fill="none"
        stroke={fillColor}
        strokeWidth={isSelected ? thickness + 1 : thickness}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={dashArray}
        mask={label ? `url(#${maskId})` : undefined}
        style={{ cursor: isDraft ? 'default' : 'pointer', pointerEvents: 'auto' }}
      />
      
      {/* ARROWHEAD - always solid fill */}
      <path 
        d={arrowheadPath} 
        fill={fillColor}
        stroke="none"
        style={{ pointerEvents: 'auto' }}
      />
      
      {label && (
        <g transform={`translate(${midX}, ${midY})`}>
           <text
            textAnchor="middle"
            dominantBaseline="middle"
            fill={fillColor}
            style={{ 
              fontSize: '12px', 
              fontWeight: 600, 
              pointerEvents: 'none'
            }}
          >
            {label}
          </text>
        </g>
      )}
    </g>
  );
}
