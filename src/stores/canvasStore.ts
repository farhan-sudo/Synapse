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
  selectedNodeIds: string[];
  selectionBounds: { x: number; y: number; width: number; height: number } | null;
  maxZIndex: number;
  
  // Connection drafting
  connectionDraft: {
    sourceId: string;
    currentX: number;
    currentY: number;
  } | null;

  selectedConnectionId: string | null;

  // Tools
  activeTool: 'select' | 'section' | 'hand';
  setActiveTool: (tool: 'select' | 'section' | 'hand') => void;

  // Actions
  addNode: (type: NodeType, x: number, y: number, data?: NodeData, width?: number, height?: number) => string;
  updateNode: (id: string, updates: Partial<CanvasNode>) => void;
  resizeNode: (id: string, width: number, height: number) => void;
  deleteNode: (id: string) => void;
  deleteSelectedNodes: () => void;
  moveNode: (id: string, x: number, y: number) => void;
  selectNode: (id: string | null, multi?: boolean) => void; // multi=true adds/toggles
  selectNodes: (ids: string[]) => void; // Set exact list
  setSelectionBounds: (bounds: { x: number; y: number; width: number; height: number } | null) => void;
  bringToFront: (id: string) => void;
  
  // Board navigation
  enterBoard: (boardId: string, boardName: string) => void;
  exitBoard: () => void;
  navigateToBreadcrumb: (index: number) => void;
  
  // Connections
  addConnection: (sourceId: string, targetId: string) => void;
  selectConnection: (id: string | null) => void;
  updateConnection: (id: string, updates: Partial<Connection>) => void;
  deleteConnection: (id: string) => void;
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
      width: 74,
      height: 84,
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
      width: 74,
      height: 84,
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
      width: 74,
      height: 84,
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
    'demo-image-1': {
      id: 'demo-image-1',
      type: 'media',
      x: 500,
      y: 450,
      width: 300,
      height: 200,
      parentBoardId: null,
      data: { 
        url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1000&auto=format&fit=crop', 
        mediaType: 'image' 
      },
      zIndex: 1,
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
  selectedNodeIds: [],
  selectionBounds: null,
  selectedConnectionId: null,
  maxZIndex: 10,
  activeTool: 'select',

  setActiveTool: (tool) => set({ activeTool: tool }),

  // ... (existing actions)

  selectConnection: (id) => {
    set({ selectedConnectionId: id, selectedNodeIds: [] }); // Deselect nodes when selecting connection
  },

  updateConnection: (id, updates) => {
    set((state) => ({
      connections: state.connections.map((c) =>
        c.id === id ? { ...c, ...updates } : c
      ),
    }));
  },

  deleteConnection: (id) => {
    set((state) => ({
      connections: state.connections.filter((c) => c.id !== id),
      selectedConnectionId: state.selectedConnectionId === id ? null : state.selectedConnectionId,
    }));
  },

  addNode: (type, x, y, data = {}, width, height) => {
    // ... existing implementation

    const id = generateId();
    const { currentBoardId, maxZIndex } = get();
    
    // Default sizes if not provided
    const defaultWidth = type === 'board' ? 80 : 280;
    const defaultHeight = type === 'board' ? 90 : 160;

    const newNode: CanvasNode = {
      id,
      type,
      x,
      y,
      width: width || defaultWidth,
      height: height || defaultHeight,
      parentBoardId: currentBoardId,
      data: type === 'board' ? { name: 'New Board', color: '#6366f1', ...data } : data,
      zIndex: type === 'section' ? 1 : maxZIndex + 1,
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

  resizeNode: (id, width, height) => {
    set((state) => ({
      nodes: {
        ...state.nodes,
        [id]: { ...state.nodes[id], width, height },
      },
    }));
  },

  deleteNode: (id) => {
    set((state) => {
      const newNodes = { ...state.nodes };
      delete newNodes[id];
      
      const newConnections = state.connections.filter(
        c => c.sourceId !== id && c.targetId !== id
      );

      return { 
        nodes: newNodes,
        connections: newConnections,
        selectedNodeIds: state.selectedNodeIds.filter(nid => nid !== id)
      };
    });
  },

  deleteSelectedNodes: () => {
    const { selectedNodeIds, deleteNode } = get();
    selectedNodeIds.forEach(id => deleteNode(id));
  },

  moveNode: (id, x, y) => {
    set((state) => ({
      nodes: {
        ...state.nodes,
        [id]: { ...state.nodes[id], x, y },
      },
    }));
  },

  selectNode: (id, multi = false) => {
    if (id === null) {
      set({ selectedNodeIds: [], selectionBounds: null });
      return;
    }

    if (multi) {
      set((state) => {
        const isSelected = state.selectedNodeIds.includes(id);
        if (isSelected) {
          // Deselect if already selected (toggle)
          return { selectedNodeIds: state.selectedNodeIds.filter(nid => nid !== id) };
          // Note: We don't clear selectionBounds here as user might still be building selection, 
          // but arguably dragging overrides it anyway. 
        } else {
          get().bringToFront(id); // Bring new selection to front
          return { selectedNodeIds: [...state.selectedNodeIds, id] };
        }
      });
    } else {
      // Single select (replace)
      set({ selectedNodeIds: [id], selectionBounds: null }); // Clear bounds on single click
      get().bringToFront(id);
    }
  },

  selectNodes: (ids) => {
    set({ selectedNodeIds: ids });
    // If selecting empty list, clear bounds
    if (ids.length === 0) {
        set({ selectionBounds: null });
    }
  },

  setSelectionBounds: (bounds) => {
    set({ selectionBounds: bounds });
  },

  bringToFront: (id) => {
    const { maxZIndex, nodes } = get();
    const node = nodes[id];
    
    // Don't bring sections to front - they should always stay behind content
    if (!node || node.type === 'section') return;
    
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
      selectedNodeIds: [],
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
      selectedNodeIds: [],
    });
  },

  navigateToBreadcrumb: (index) => {
    const { boardPath } = get();
    if (index < 0) {
      // Navigate to root
      set({ currentBoardId: null, boardPath: [], selectedNodeIds: [] });
    } else if (index < boardPath.length) {
      const newPath = boardPath.slice(0, index + 1);
      set({
        currentBoardId: newPath[newPath.length - 1].id,
        boardPath: newPath,
        selectedNodeIds: [],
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
      connections: [...state.connections, { id, sourceId, targetId, type: 'straight' }],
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
