'use client';

import { create } from 'zustand';
import { CanvasNode, Connection, BoardPath, NodeType, NodeData } from '@/types/canvas';

// Generate unique IDs
const generateId = () => `node_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

interface CanvasState {
  // Nodes storage (flat structure)
  nodes: Record<string, CanvasNode>;
  connections: Connection[];
  
  // Navigation
  currentBoardId: string | null; // null = root canvas
  boardPath: BoardPath[]; // Breadcrumb trail
  
  // Selection
  selectedNodeId: string | null;
  maxZIndex: number;
  
  // Connection drafting
  connectionDraft: {
    sourceId: string;
    currentX: number;
    currentY: number;
  } | null;

  // Actions
  addNode: (type: NodeType, x: number, y: number, data?: NodeData) => string;
  updateNode: (id: string, updates: Partial<CanvasNode>) => void;
  deleteNode: (id: string) => void;
  moveNode: (id: string, x: number, y: number) => void;
  selectNode: (id: string | null) => void;
  bringToFront: (id: string) => void;
  
  // Board navigation
  enterBoard: (boardId: string, boardName: string) => void;
  exitBoard: () => void;
  navigateToBreadcrumb: (index: number) => void;
  
  // Connections
  addConnection: (sourceId: string, targetId: string) => void;
  removeConnection: (connectionId: string) => void;
  startConnecting: (sourceId: string, x: number, y: number) => void;
  updateConnecting: (x: number, y: number) => void;
  endConnecting: (targetId?: string) => void;
  
  // Helpers
  getNodesInCurrentBoard: () => CanvasNode[];
}

// Demo nodes for initial state
const createDemoNodes = (): Record<string, CanvasNode> => {
  const demoNodes: Record<string, CanvasNode> = {
    'demo-board-1': {
      id: 'demo-board-1',
      type: 'board',
      x: 200,
      y: 150,
      width: 220,
      height: 180,
      parentBoardId: null,
      data: { name: 'Project Alpha', color: '#6366f1' },
      zIndex: 1,
      connections: [],
    },
    'demo-board-2': {
      id: 'demo-board-2',
      type: 'board',
      x: 500,
      y: 200,
      width: 220,
      height: 180,
      parentBoardId: null,
      data: { name: 'Ideas & Research', color: '#22c55e' },
      zIndex: 2,
      connections: [],
    },
    'demo-note-1': {
      id: 'demo-note-1',
      type: 'note',
      x: 800,
      y: 150,
      width: 280,
      height: 160,
      parentBoardId: null,
      data: { content: 'Welcome to Nebula! 🚀\n\nDouble-click a board to enter it.\nDrag nodes to move them.\nHold Space + drag to pan.' },
      zIndex: 3,
      connections: [],
    },
    // Nested boards inside demo-board-1
    'nested-board-1': {
      id: 'nested-board-1',
      type: 'board',
      x: 150,
      y: 120,
      width: 200,
      height: 160,
      parentBoardId: 'demo-board-1',
      data: { name: 'Deep Dive', color: '#f59e0b' },
      zIndex: 1,
      connections: [],
    },
    'nested-note-1': {
      id: 'nested-note-1',
      type: 'note',
      x: 400,
      y: 150,
      width: 260,
      height: 140,
      parentBoardId: 'demo-board-1',
      data: { content: 'You are now inside Project Alpha!\n\nThis is a nested canvas. Click the breadcrumb above to go back.' },
      zIndex: 2,
      connections: [],
    },
  };
  return demoNodes;
};

export const useCanvasStore = create<CanvasState>((set, get) => ({
  nodes: createDemoNodes(),
  connections: [],
  currentBoardId: null,
  boardPath: [],
  connectionDraft: null,
  selectedNodeId: null,
  maxZIndex: 10,

  addNode: (type, x, y, data = {}) => {
    const id = generateId();
    const { currentBoardId, maxZIndex } = get();
    
    const newNode: CanvasNode = {
      id,
      type,
      x,
      y,
      width: type === 'board' ? 220 : 280,
      height: type === 'board' ? 180 : 160,
      parentBoardId: currentBoardId,
      data: type === 'board' ? { name: 'New Board', color: '#6366f1', ...data } : data,
      zIndex: maxZIndex + 1,
      connections: [],
    };

    set((state) => ({
      nodes: { ...state.nodes, [id]: newNode },
      maxZIndex: maxZIndex + 1,
    }));

    return id;
  },

  updateNode: (id, updates) => {
    set((state) => ({
      nodes: {
        ...state.nodes,
        [id]: { ...state.nodes[id], ...updates },
      },
    }));
  },

  deleteNode: (id) => {
    set((state) => {
      const newNodes = { ...state.nodes };
      delete newNodes[id];
      return { nodes: newNodes };
    });
  },

  moveNode: (id, x, y) => {
    set((state) => ({
      nodes: {
        ...state.nodes,
        [id]: { ...state.nodes[id], x, y },
      },
    }));
  },

  selectNode: (id) => {
    set({ selectedNodeId: id });
    if (id) {
      get().bringToFront(id);
    }
  },

  bringToFront: (id) => {
    const { maxZIndex } = get();
    set((state) => ({
      nodes: {
        ...state.nodes,
        [id]: { ...state.nodes[id], zIndex: maxZIndex + 1 },
      },
      maxZIndex: maxZIndex + 1,
    }));
  },

  enterBoard: (boardId, boardName) => {
    set((state) => ({
      currentBoardId: boardId,
      boardPath: [...state.boardPath, { id: boardId, name: boardName }],
      selectedNodeId: null,
    }));
  },

  exitBoard: () => {
    const { boardPath } = get();
    if (boardPath.length === 0) return;
    
    const newPath = boardPath.slice(0, -1);
    const newBoardId = newPath.length > 0 ? newPath[newPath.length - 1].id : null;
    
    set({
      currentBoardId: newBoardId,
      boardPath: newPath,
      selectedNodeId: null,
    });
  },

  navigateToBreadcrumb: (index) => {
    const { boardPath } = get();
    if (index < 0) {
      // Navigate to root
      set({ currentBoardId: null, boardPath: [], selectedNodeId: null });
    } else if (index < boardPath.length) {
      const newPath = boardPath.slice(0, index + 1);
      set({
        currentBoardId: newPath[newPath.length - 1].id,
        boardPath: newPath,
        selectedNodeId: null,
      });
    }
  },

  addConnection: (sourceId, targetId) => {
    // Prevent duplicates and self-connections
    const { connections } = get();
    if (sourceId === targetId) return;
    
    const exists = connections.some(
      (c) => (c.sourceId === sourceId && c.targetId === targetId) || 
             (c.sourceId === targetId && c.targetId === sourceId)
    );
    
    if (exists) return;

    const id = `conn_${Date.now()}`;
    set((state) => ({
      connections: [...state.connections, { id, sourceId, targetId }],
    }));
  },

  removeConnection: (connectionId) => {
    set((state) => ({
      connections: state.connections.filter((c) => c.id !== connectionId),
    }));
  },

  startConnecting: (sourceId, x, y) => {
    set({ connectionDraft: { sourceId, currentX: x, currentY: y } });
  },

  updateConnecting: (x, y) => {
    set((state) => {
      if (!state.connectionDraft) return state;
      return {
        connectionDraft: { ...state.connectionDraft, currentX: x, currentY: y },
      };
    });
  },

  endConnecting: (targetId) => {
    const { connectionDraft } = get();
    if (connectionDraft && targetId) {
      get().addConnection(connectionDraft.sourceId, targetId);
    }
    set({ connectionDraft: null });
  },

  getNodesInCurrentBoard: () => {
    const { nodes, currentBoardId } = get();
    return Object.values(nodes).filter(
      (node) => node.parentBoardId === currentBoardId
    );
  },
}));
