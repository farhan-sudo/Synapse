'use client';

import React, { useState, useRef } from 'react';
import styled from '@emotion/styled';
import { BaseNode } from './BaseNode';
import { CanvasNode } from '@/types/canvas';
import { useCanvasStore } from '@/stores/canvasStore';
import { Palette } from 'lucide-react';

interface ColorNodeProps {
  node: CanvasNode;
}

const ColorContainer = styled.div`
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #ffffff;
  border: 1px solid rgba(0, 0, 0, 0.1);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  overflow: hidden;
`;

const ColorSwatch = styled.div<{ $color: string }>`
  flex: 1;
  min-height: 120px;
  background-color: ${props => props.$color};
  display: flex;
  align-items: flex-start;
  justify-content: flex-start;
  padding: 12px;
  position: relative;
  cursor: pointer;
  
  &:hover {
    opacity: 0.95;
  }
`;

const HexCode = styled.div<{ $isLight: boolean }>`
  font-size: 16px;
  font-weight: 700;
  color: ${props => props.$isLight ? '#000000' : '#ffffff'};
  font-family: 'JetBrains Mono', 'Fira Code', monospace;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  cursor: pointer;
  transition: opacity 0.2s;
  position: relative;
  z-index: 10;

  &:hover {
    opacity: 0.8;
  }
`;

const ColorInfo = styled.div`
  padding: 12px 16px;
  background: #f5f5f5;
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex-shrink: 0;
  border-top: 1px solid rgba(0, 0, 0, 0.08);
`;

const ColorName = styled.div`
  font-size: 14px;
  font-weight: 500;
  color: #333;
`;

const HiddenColorInput = styled.input`
  position: absolute;
  opacity: 0;
  width: 100%;
  height: 100%;
  top: 0;
  left: 0;
  cursor: pointer;
`;

// Color names database - common web colors
const colorNames: Record<string, string> = {
  '#000000': 'Black',
  '#ffffff': 'White',
  '#ff0000': 'Red',
  '#00ff00': 'Lime',
  '#0000ff': 'Blue',
  '#ffff00': 'Yellow',
  '#00ffff': 'Cyan',
  '#ff00ff': 'Magenta',
  '#c0c0c0': 'Silver',
  '#808080': 'Gray',
  '#800000': 'Maroon',
  '#808000': 'Olive',
  '#008000': 'Green',
  '#800080': 'Purple',
  '#008080': 'Teal',
  '#000080': 'Navy',
  '#ffa500': 'Orange',
  '#ffc0cb': 'Pink',
  '#a52a2a': 'Brown',
  '#f5f5dc': 'Beige',
  '#4b0082': 'Indigo',
  '#ee82ee': 'Violet',
  '#ffd700': 'Gold',
  '#dc143c': 'Crimson',
  '#ff6347': 'Tomato',
  '#ff4500': 'OrangeRed',
  '#ff7f50': 'Coral',
  '#ff69b4': 'HotPink',
  '#db7093': 'PaleVioletRed',
  '#b22222': 'FireBrick',
  '#cd5c5c': 'IndianRed',
  '#f08080': 'LightCoral',
  '#fa8072': 'Salmon',
  '#e9967a': 'DarkSalmon',
  '#ffa07a': 'LightSalmon',
  '#8b0000': 'DarkRed',
  '#9400d3': 'DarkViolet',
  '#9932cc': 'DarkOrchid',
  '#ba55d3': 'MediumOrchid',
  '#da70d6': 'Orchid',
  '#d8bfd8': 'Thistle',
  '#dda0dd': 'Plum',
  '#e6e6fa': 'Lavender',
  '#4169e1': 'RoyalBlue',
  '#6495ed': 'CornflowerBlue',
  '#00bfff': 'DeepSkyBlue',
  '#87ceeb': 'SkyBlue',
  '#add8e6': 'LightBlue',
  '#b0e0e6': 'PowderBlue',
  '#afeeee': 'PaleTurquoise',
  '#40e0d0': 'Turquoise',
  '#48d1cc': 'MediumTurquoise',
  '#00ced1': 'DarkTurquoise',
  '#20b2aa': 'LightSeaGreen',
  '#5f9ea0': 'CadetBlue',
  '#4682b4': 'SteelBlue',
  '#1e90ff': 'DodgerBlue',
  '#191970': 'MidnightBlue',
  '#2f4f4f': 'DarkSlateGray',
  '#708090': 'SlateGray',
  '#778899': 'LightSlateGray',
  '#696969': 'DimGray',
  '#a9a9a9': 'DarkGray',
  '#d3d3d3': 'LightGray',
  '#f5f5f5': 'WhiteSmoke',
  '#fffafa': 'Snow',
  '#2e8b57': 'SeaGreen',
  '#3cb371': 'MediumSeaGreen',
  '#00fa9a': 'MediumSpringGreen',
  '#00ff7f': 'SpringGreen',
  '#90ee90': 'LightGreen',
  '#98fb98': 'PaleGreen',
  '#8fbc8f': 'DarkSeaGreen',
  '#228b22': 'ForestGreen',
  '#006400': 'DarkGreen',
  '#32cd32': 'LimeGreen',
  '#9acd32': 'YellowGreen',
  '#6b8e23': 'OliveDrab',
  '#556b2f': 'DarkOliveGreen',
  '#adff2f': 'GreenYellow',
  '#7fff00': 'Chartreuse',
  '#7cfc00': 'LawnGreen',
  '#f0e68c': 'Khaki',
  '#bdb76b': 'DarkKhaki',
  '#eee8aa': 'PaleGoldenrod',
  '#fafad2': 'LightGoldenrodYellow',
  '#fff8dc': 'Cornsilk',
  '#ffe4b5': 'Moccasin',
  '#ffdead': 'NavajoWhite',
  '#ffe4c4': 'Bisque',
  '#ffebcd': 'BlanchedAlmond',
  '#ffefd5': 'PapayaWhip',
  '#f5deb3': 'Wheat',
  '#deb887': 'BurlyWood',
  '#d2b48c': 'Tan',
  '#bc8f8f': 'RosyBrown',
  '#f4a460': 'SandyBrown',
  '#daa520': 'Goldenrod',
  '#b8860b': 'DarkGoldenrod',
  '#cd853f': 'Peru',
  '#d2691e': 'Chocolate',
  '#8b4513': 'SaddleBrown',
  '#a0522d': 'Sienna',
  // Additional reds
  '#ec1414': 'Crimson Red',
  '#e31b1b': 'Fire Engine Red',
};

// Function to get color name from hex
function getColorName(hex: string): string {
  const normalizedHex = hex.toLowerCase();
  
  // Exact match
  if (colorNames[normalizedHex]) {
    return colorNames[normalizedHex];
  }
  
  // Find closest color
  let closestColor = 'Custom Color';
  let minDistance = Infinity;
  
  const r1 = parseInt(normalizedHex.slice(1, 3), 16);
  const g1 = parseInt(normalizedHex.slice(3, 5), 16);
  const b1 = parseInt(normalizedHex.slice(5, 7), 16);
  
  for (const [colorHex, name] of Object.entries(colorNames)) {
    const r2 = parseInt(colorHex.slice(1, 3), 16);
    const g2 = parseInt(colorHex.slice(3, 5), 16);
    const b2 = parseInt(colorHex.slice(5, 7), 16);
    
    // Calculate color distance (Euclidean)
    const distance = Math.sqrt(
      Math.pow(r1 - r2, 2) + 
      Math.pow(g1 - g2, 2) + 
      Math.pow(b1 - b2, 2)
    );
    
    if (distance < minDistance && distance < 50) {
      minDistance = distance;
      closestColor = name;
    }
  }
  
  return closestColor;
}

// Function to determine if color is light or dark
function isLightColor(hex: string): boolean {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  
  // Calculate perceived brightness
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  return brightness > 128;
}

export function ColorNode({ node }: ColorNodeProps) {
  const { updateNode } = useCanvasStore();
  const colorInputRef = useRef<HTMLInputElement>(null);
  
  const colorData = node.data.colorData as { 
    hex: string;
    name: string;
  } | null;
  
  const currentColor = colorData?.hex || '#EC1414';
  const currentName = colorData?.name || getColorName(currentColor);
  
  const handleColorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newHex = e.target.value.toUpperCase();
    const newName = getColorName(newHex);
    
    updateNode(node.id, {
      data: { 
        ...node.data, 
        colorData: { hex: newHex, name: newName }
      }
    });
  };
  
  const handleSwatchClick = () => {
    colorInputRef.current?.click();
  };

  const [copied, setCopied] = useState(false);

  const handleHexClick = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent opening color picker
    navigator.clipboard.writeText(currentColor);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <BaseNode node={node}>
      <ColorContainer>
        <ColorSwatch 
          $color={currentColor}
          onClick={handleSwatchClick}
          className="nodrag"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <HexCode 
            $isLight={isLightColor(currentColor)}
            onClick={handleHexClick}
            className="nodrag"
            onMouseDown={(e) => e.stopPropagation()}
            title="Click to copy hex code"
          >
            {copied ? 'COPIED!' : currentColor}
          </HexCode>
          <HiddenColorInput
            ref={colorInputRef}
            type="color"
            value={currentColor}
            onChange={handleColorChange}
            className="nodrag"
            onMouseDown={(e) => e.stopPropagation()}
          />
        </ColorSwatch>
        <ColorInfo>
          <ColorName>{currentName}</ColorName>
        </ColorInfo>
      </ColorContainer>
    </BaseNode>
  );
}
