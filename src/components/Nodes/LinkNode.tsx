'use client';

import React, { useState, useEffect, useRef } from 'react';
import styled from '@emotion/styled';
import { BaseNode } from './BaseNode';
import { CanvasNode } from '@/types/canvas';
import { useCanvasStore } from '@/stores/canvasStore';
import { Link as LinkIcon, ExternalLink } from 'lucide-react';

interface LinkNodeProps {
  node: CanvasNode;
}

const LinkContainer = styled.div`
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
`;

const InputMode = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px;
  color: rgba(255, 255, 255, 0.7);
  
  input {
    background: transparent;
    border: none;
    color: white;
    font-size: 14px;
    width: 100%;
    outline: none;
    font-family: 'Inter', sans-serif;
    
    &::placeholder {
      color: rgba(255, 255, 255, 0.3);
    }
  }
`;

const PreviewCard = styled.a`
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  text-decoration: none;
  color: inherit;
  
  &:hover {
    background: rgba(255, 255, 255, 0.03);
  }
`;

const PreviewImage = styled.div<{ $src?: string }>`
  flex: 1;
  min-height: 120px;
  background-image: url(${props => props.$src || ''});
  background-size: cover;
  background-position: center;
  background-color: rgba(0,0,0,0.2);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
`;

const PreviewContent = styled.div`
  padding: 12px;
  background: rgba(20, 20, 25, 0.6);
  flex-shrink: 0;
`;

const PreviewTitle = styled.div`
  font-size: 14px;
  font-weight: 600;
  color: #fff;
  margin-bottom: 4px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
`;

const PreviewDesc = styled.div`
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  margin-bottom: 8px;
`;

const PreviewDomain = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.4);
  
  img {
    width: 12px;
    height: 12px;
  }
`;

export function LinkNode({ node }: LinkNodeProps) {
  const { updateNode } = useCanvasStore();
  const [url, setUrl] = useState<string>(node.data.url as string || '');
  const [loading, setLoading] = useState(false);
  const [metadata, setMetadata] = useState<any>(node.data.metadata || null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (node.data.url && !metadata && !loading) {
      if(url) fetchPreview(url);
    }
  }, []);

  const fetchPreview = async (targetUrl: string) => {
    setLoading(true);
    try {
      // Use our local API route
      const res = await fetch(`/api/link-preview?url=${encodeURIComponent(targetUrl)}`);
      if (res.ok) {
        const data = await res.json();
        setMetadata(data);
        updateNode(node.id, {
          data: { ...node.data, url: targetUrl, metadata: data },
          // Resize node to fit card if it's too small
          width: Math.max(node.width, 300),
          height: Math.max(node.height, 300),
        });
      }
    } catch (error) {
      console.error('Failed to fetch preview', error);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === 'Enter' && url) {
      fetchPreview(url);
    }
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
     // If we are in preview mode, maybe allow editing?
     // For now, let's keep it simple: Double click opens the original link?
     // Or double click to edit URL?
     // User said "feature object to input a link and there is a preview".
     // Let's allow editing if we double click the container.
     e.stopPropagation(); // Prevent entering standard edit mode?? BaseNode handles dragging.
     // If we want to re-edit, we could set metadata to null temporarily?
  };

  if (metadata) {
    return (
      <BaseNode node={node}>
        <LinkContainer>
            <PreviewCard href={url} target="_blank" rel="noopener noreferrer">
                {metadata.image && <PreviewImage $src={metadata.image} />}
                <PreviewContent>
                    <PreviewTitle>{metadata.title || url}</PreviewTitle>
                    {metadata.description && <PreviewDesc>{metadata.description}</PreviewDesc>}
                    <PreviewDomain>
                        <ExternalLink size={10} />
                        {metadata.domain}
                    </PreviewDomain>
                </PreviewContent>
            </PreviewCard>
        </LinkContainer>
      </BaseNode>
    );
  }

  return (
    <BaseNode node={node}>
      <LinkContainer>
        <InputMode>
           <LinkIcon size={16} />
           <input 
             ref={inputRef}
             className="nodrag"
             placeholder="Enter a link URL..." 
             value={url}
             onChange={(e) => setUrl(e.target.value)}
             onKeyDown={handleKeyDown}
             onMouseDown={(e) => e.stopPropagation()} // Allow clicking input without dragging
           />
        </InputMode>
      </LinkContainer>
    </BaseNode>
  );
}
