'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import styled from '@emotion/styled';
import { CanvasNode } from '@/types/canvas';
import { useCanvasStore } from '@/stores/canvasStore';
import { Check, Plus } from 'lucide-react';
import { BaseNode } from './BaseNode';

interface TaskItem {
  id: string;
  text: string;
  completed: boolean;
}

const TaskListContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-height: 44px;
`;

const TaskItemRow = styled.div<{ $isCompleted: boolean }>`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 4px;
  border-radius: 6px;
  transition: all 0.15s ease;
  filter: ${props => props.$isCompleted ? 'grayscale(0.5)' : 'none'};
  opacity: ${props => props.$isCompleted ? 0.6 : 1};
  
  &:hover {
    background: rgba(255, 255, 255, 0.03);
  }
`;

const Checkbox = styled.div<{ $checked: boolean }>`
  width: 18px;
  height: 18px;
  min-width: 18px;
  border: 2px solid ${props => props.$checked ? '#6366f1' : 'rgba(120, 120, 140, 0.5)'};
  border-radius: 4px;
  background: ${props => props.$checked ? '#6366f1' : 'transparent'};
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.15s ease;
  
  &:hover {
    border-color: #6366f1;
    background: ${props => props.$checked ? '#6366f1' : 'rgba(99, 102, 241, 0.15)'};
  }
  
  svg {
    width: 12px;
    height: 12px;
    color: white;
    opacity: ${props => props.$checked ? 1 : 0};
    transform: ${props => props.$checked ? 'scale(1)' : 'scale(0.5)'};
    transition: all 0.15s ease;
  }
`;

const TaskText = styled.div<{ $isCompleted: boolean }>`
  flex: 1;
  font-size: 13px;
  color: ${props => props.$isCompleted ? 'rgba(180, 180, 190, 0.5)' : 'rgba(220, 220, 230, 0.95)'};
  text-decoration: ${props => props.$isCompleted ? 'line-through' : 'none'};
  line-height: 1.4;
  cursor: text;
`;

const TaskInput = styled.input`
  flex: 1;
  font-size: 13px;
  color: rgba(220, 220, 230, 0.95);
  background: transparent;
  border: none;
  outline: none;
  line-height: 1.4;
  padding: 0;
  
  &::placeholder {
    color: rgba(140, 140, 160, 0.5);
  }
`;

const AddTaskButton = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 4px;
  color: rgba(140, 140, 160, 0.6);
  font-size: 13px;
  cursor: pointer;
  border-radius: 6px;
  transition: all 0.15s ease;
  
  &:hover {
    color: rgba(200, 200, 210, 0.9);
    background: rgba(255, 255, 255, 0.03);
  }
  
  svg {
    width: 14px;
    height: 14px;
  }
`;

interface TaskNodeProps {
  node: CanvasNode;
}

const generateId = () => `task_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;

export function TaskNode({ node }: TaskNodeProps) {
  const { updateNode, resizeNode } = useCanvasStore();
  
  // Get items from node data, or initialize with one empty item
  const items: TaskItem[] = node.data.items || [{ id: generateId(), text: '', completed: false }];
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const containerRef = useRef<HTMLDivElement>(null);

  // Update items in node data
  const updateItems = useCallback((newItems: TaskItem[]) => {
    updateNode(node.id, { 
      data: { ...node.data, items: newItems } 
    });
    
    // Auto-resize based on item count
    const newHeight = Math.max(60, 16 + (newItems.length * 38) + 40); // padding + items + add button
    if (Math.abs(node.height - newHeight) > 10) {
      resizeNode(node.id, node.width, newHeight);
    }
  }, [node.id, node.data, node.width, node.height, updateNode, resizeNode]);

  const handleCheckboxClick = useCallback((itemId: string) => {
    const newItems = items.map(item => 
      item.id === itemId ? { ...item, completed: !item.completed } : item
    );
    updateItems(newItems);
  }, [items, updateItems]);

  const handleTextDoubleClick = useCallback((item: TaskItem) => {
    setEditingId(item.id);
    setEditText(item.text);
    setTimeout(() => inputRefs.current[item.id]?.focus(), 0);
  }, []);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setEditText(e.target.value);
  }, []);

  const saveEdit = useCallback((itemId: string) => {
    const newItems = items.map(item => 
      item.id === itemId ? { ...item, text: editText.trim() || 'New task' } : item
    );
    updateItems(newItems);
    setEditingId(null);
  }, [items, editText, updateItems]);

  const handleInputBlur = useCallback((itemId: string) => {
    saveEdit(itemId);
  }, [saveEdit]);

  const handleInputKeyDown = useCallback((e: React.KeyboardEvent, itemId: string) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      
      // Save current text and add new task in one update
      const currentText = editText.trim() || 'New task';
      const currentIndex = items.findIndex(item => item.id === itemId);
      const newItem: TaskItem = { id: generateId(), text: '', completed: false };
      
      // Update current item's text AND add new item in one operation
      const newItems = items.map((item, idx) => 
        item.id === itemId ? { ...item, text: currentText } : item
      );
      newItems.splice(currentIndex + 1, 0, newItem);
      
      updateItems(newItems);
      setEditingId(null);
      
      // Focus new item
      setTimeout(() => {
        setEditingId(newItem.id);
        setEditText('');
        inputRefs.current[newItem.id]?.focus();
      }, 50);
    } else if (e.key === 'Escape') {
      setEditingId(null);
      setEditText('');
    } else if (e.key === 'Backspace' && editText === '' && items.length > 1) {
      e.preventDefault();
      // Remove current item if empty and backspace pressed
      const currentIndex = items.findIndex(item => item.id === itemId);
      const newItems = items.filter(item => item.id !== itemId);
      updateItems(newItems);
      
      // Focus previous item
      if (currentIndex > 0) {
        const prevItem = newItems[currentIndex - 1];
        setTimeout(() => {
          setEditingId(prevItem.id);
          setEditText(prevItem.text);
          inputRefs.current[prevItem.id]?.focus();
        }, 50);
      }
      setEditingId(null);
    }
  }, [items, editText, updateItems]);

  const handleAddTask = useCallback(() => {
    const newItem: TaskItem = { id: generateId(), text: '', completed: false };
    const newItems = [...items, newItem];
    updateItems(newItems);
    
    // Focus new item
    setTimeout(() => {
      setEditingId(newItem.id);
      setEditText('');
      inputRefs.current[newItem.id]?.focus();
    }, 50);
  }, [items, updateItems]);

  // Initialize with one empty item if empty
  useEffect(() => {
    if (!node.data.items || node.data.items.length === 0) {
      updateItems([{ id: generateId(), text: 'Add a task...', completed: false }]);
    }
  }, []);

  return (
    <BaseNode node={node}>
      <TaskListContainer ref={containerRef} className="nodrag">
        {items.map((item) => (
          <TaskItemRow key={item.id} $isCompleted={item.completed}>
            <Checkbox 
              $checked={item.completed} 
              onClick={(e) => {
                e.stopPropagation();
                handleCheckboxClick(item.id);
              }}
            >
              <Check />
            </Checkbox>
            
            {editingId === item.id ? (
              <TaskInput
                ref={(el) => { inputRefs.current[item.id] = el; }}
                value={editText}
                onChange={handleInputChange}
                onBlur={() => handleInputBlur(item.id)}
                onKeyDown={(e) => handleInputKeyDown(e, item.id)}
                placeholder="New task..."
                onClick={(e) => e.stopPropagation()}
                autoFocus
              />
            ) : (
              <TaskText 
                $isCompleted={item.completed}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  handleTextDoubleClick(item);
                }}
              >
                {item.text || 'New task...'}
              </TaskText>
            )}
          </TaskItemRow>
        ))}
        
        <AddTaskButton onClick={(e) => { e.stopPropagation(); handleAddTask(); }}>
          <Plus />
          Add task
        </AddTaskButton>
      </TaskListContainer>
    </BaseNode>
  );
}
