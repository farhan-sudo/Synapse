'use client';

import React, { useRef } from 'react';
import styled from '@emotion/styled';
import { MousePointer2, Hand, StickyNote, Folder, Image as ImageIcon, Link as LinkIcon, Grid3X3, Frame, CheckSquare, FileText, Pencil, MapPin, Music, Video, Palette } from 'lucide-react';
import { useViewportStore } from '@/stores/viewportStore';
import { useCanvasStore } from '@/stores/canvasStore';

const ToolbarContainer = styled.div`
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  background: #ffffff;
  border: 1px solid rgba(0, 0, 0, 0.08);
  border-radius: 10px;
  padding: 8px;
  display: flex;
  gap: 8px;
  z-index: 1000;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
`;

const ToolButton = styled.button<{ $isActive?: boolean }>`
  width: 40px;
  height: 40px;
  border-radius: 10px;
  border: none;
  background: ${(props) => (props.$isActive ? '#52525b' : 'transparent')};
  color: ${(props) => (props.$isActive ? '#ffffffff' : '#52525b')};
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    background: #52525b;
    color: white;
  }
`;

const Divider = styled.div`
  width: 1px;
  height: 24px;
  background: rgba(255, 255, 255, 0.1);
  margin: auto 4px;
`;

export function Toolbar() {
  const { isSpacePressed, setSpacePressed } = useViewportStore();
  const { activeTool, setActiveTool } = useCanvasStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragStart = (e: React.DragEvent, type: string) => {
    e.dataTransfer.setData('application/nebula-node', type);
    e.dataTransfer.effectAllowed = 'copy';
  };

  const handleImageClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
            const src = event.target?.result as string;
            if (src) {
                 const img = new Image();
                 img.onload = () => {
                     // Add node at center of screen? Or specific position?
                     // For now, center of viewport (approx)
                     const { x, y, scale } = useViewportStore.getState();
                     // We need access to canvas bounds... or just use fixed center logic if we can't access screenToCanvas here.
                     // Actually, we can't easily access screenToCanvas hook logic outside the component tree efficiently without replicating it.
                     // But we can approximate using viewport store.
                     
                     // Simply put it at -x/scale + window.innerWidth/2/scale
                     const centerX = (-x + window.innerWidth / 2) / scale;
                     const centerY = (-y + window.innerHeight / 2) / scale;
                     
                     // Center the image
                     const width = img.naturalWidth;
                     const height = img.naturalHeight;
                     
                     useCanvasStore.getState().addNode(
                         'media',
                         centerX - width / 2,
                         centerY - height / 2,
                         { url: src, mediaType: 'image' },
                         width,
                         height
                     );
                 };
                 img.src = src;
            }
        };
        reader.readAsDataURL(file);
    }
  };

  return (
    <ToolbarContainer onMouseDown={(e) => e.stopPropagation()}>
      <ToolButton 
        $isActive={activeTool === 'select'} 
        onClick={() => setActiveTool('select')}
        title="Select (V)"
      >
        <MousePointer2 size={20} />
      </ToolButton>
      
      <ToolButton 
        $isActive={activeTool === 'hand' || isSpacePressed} 
        onClick={() => {
            // Toggle hand mode
            if (activeTool === 'hand') {
                setActiveTool('select'); 
            } else {
                setActiveTool('hand');
            }
        }}
        title="Pan (Space or H)"
      >
        <Hand size={20} />
      </ToolButton>

      <Divider />

      <ToolButton 
        as="div"
        draggable
        onDragStart={(e) => handleDragStart(e, 'note')}
        title="Note (Drag to add)"
        style={{ cursor: 'grab' }}
      >
        <StickyNote size={20} />
      </ToolButton>

      <ToolButton 
        as="div"
        draggable
        onDragStart={(e) => handleDragStart(e, 'board')}
        title="Board (Drag to add)"
        style={{ cursor: 'grab' }}
      >
        <Folder size={20} />
      </ToolButton>

      <ToolButton 
        as="div"
        title="Image (Click to pick or Drag)"
        draggable
        onDragStart={(e) => handleDragStart(e, 'media')}
        onClick={handleImageClick}
        style={{ cursor: 'grab' }}
      >
        <ImageIcon size={20} />
       </ToolButton>
       {/* Hidden input for file picking */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange} 
        accept="image/*"
        style={{ display: 'none' }}
      />

       <ToolButton 
        as="div"
        draggable 
        onDragStart={(e) => handleDragStart(e, 'link')}
        title="Link (Drag to add)"
        style={{ cursor: 'grab' }}
      >
        <LinkIcon size={20} />
      </ToolButton>

       <ToolButton 
        as="div"
        draggable 
        onDragStart={(e) => handleDragStart(e, 'table')}
        title="Table (Drag to add)"
        style={{ cursor: 'grab' }}
      >
        <Grid3X3 size={20} />
      </ToolButton>

      <ToolButton 
        $isActive={activeTool === 'section'}
        onClick={() => setActiveTool(activeTool === 'section' ? 'select' : 'section')}
        title="Section (Drag to create)"
      >
        <Frame size={20} />
      </ToolButton>

      <ToolButton 
        as="div"
        draggable 
        onDragStart={(e) => handleDragStart(e, 'task')}
        title="Task (Drag to add)"
        style={{ cursor: 'grab' }}
      >
        <CheckSquare size={20} />
      </ToolButton>

      <ToolButton 
        as="div"
        draggable 
        onDragStart={(e) => handleDragStart(e, 'document')}
        title="Document (Drag to add)"
        style={{ cursor: 'grab' }}
      >
        <FileText size={20} />
      </ToolButton>

      <ToolButton 
        as="div"
        draggable 
        onDragStart={(e) => handleDragStart(e, 'sketch')}
        title="Sketch (Drag to add)"
        style={{ cursor: 'grab' }}
      >
        <Pencil size={20} />
      </ToolButton>

      <ToolButton 
        as="div"
        draggable 
        onDragStart={(e) => handleDragStart(e, 'map')}
        title="Map (Drag to add)"
        style={{ cursor: 'grab' }}
      >
        <MapPin size={20} />
      </ToolButton>

      <ToolButton 
        as="div"
        draggable 
        onDragStart={(e) => handleDragStart(e, 'audio')}
        title="Audio (Drag to add)"
        style={{ cursor: 'grab' }}
      >
        <Music size={20} />
      </ToolButton>

      <ToolButton 
        as="div"
        draggable 
        onDragStart={(e) => handleDragStart(e, 'video')}
        title="Video (Drag to add)"
        style={{ cursor: 'grab' }}
      >
        <Video size={20} />
      </ToolButton>

      <ToolButton 
        as="div"
        draggable 
        onDragStart={(e) => handleDragStart(e, 'color')}
        title="Color (Drag to add)"
        style={{ cursor: 'grab' }}
      >
        <Palette size={20} />
      </ToolButton>
    </ToolbarContainer>
  );
}
