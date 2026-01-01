// Node and Canvas Type Definitions

export type NodeType = 'note' | 'board' | 'media' | 'link' | 'table' | 'section' | 'task' | 'document' | 'sketch' | 'map' | 'audio' | 'video' | 'color';

export interface NodeData {
  content?: string; // For notes
  name?: string;    // For boards
  url?: string;     // For media/link
  mediaType?: 'image' | 'video' | 'audio';
  metadata?: any;   // For link previews
  rows?: number;    // For tables
  cols?: number;    // For tables
  tableData?: Record<string, string>; // For tables (cellId -> content)
  colWidths?: Record<number, number>; // For tables (colIndex -> width)
  rowHeights?: Record<number, number>; // For tables (rowIndex -> height)
  
  // Todo
  items?: { id: string; text: string; completed: boolean }[];
  
  // Board
  color?: string;
  
  // Generic
  [key: string]: unknown;
}

export interface CanvasNode {
  id: string;
  type: NodeType;
  x: number;
  y: number;
  width: number;
  height: number;
  parentBoardId: string | null; // null = root canvas
  data: NodeData;
  zIndex: number;
  connections: string[]; // IDs of connected nodes
}

export interface Connection {
  id: string;
  sourceId: string;
  targetId: string;
  type?: 'straight' | 'curve';
  controlPoint?: { x: number; y: number };
  color?: string;
  thickness?: number; // default 2
  strokeStyle?: 'solid' | 'dashed' | 'dotted';
  label?: string;
}

export interface BoardPath {
  id: string;
  name: string;
}

export interface ViewportState {
  x: number;
  y: number;
  scale: number;
}
