// Node and Canvas Type Definitions

export type NodeType = 
  | 'note' 
  | 'board' 
  | 'media' 
  | 'todo' 
  | 'map' 
  | 'sketch'
  | 'heading'
  | 'table';

export interface NodeData {
  // Note
  content?: string;
  
  // Media
  mediaType?: 'image' | 'video' | 'audio';
  url?: string;
  
  // Todo
  items?: { id: string; text: string; completed: boolean }[];
  
  // Board
  name?: string;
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
  color?: string;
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
