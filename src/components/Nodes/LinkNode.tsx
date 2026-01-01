'use client';

import React, { useState, useEffect, useRef } from 'react';
import styled from '@emotion/styled';
import { BaseNode } from './BaseNode';
import { CanvasNode } from '@/types/canvas';
import { useCanvasStore } from '@/stores/canvasStore';
import { Link as LinkIcon, ExternalLink, Loader2 } from 'lucide-react';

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
  color: #333333;
  
  input {
    background: transparent;
    border: none;
    color: #333333;
    font-size: 14px;
    width: 100%;
    outline: none;
    font-family: 'Inter', sans-serif;
    
    &::placeholder {
      color: rgba(51, 51, 51, 0.35);
      font-style: italic;
    }
  }
`;

const PreviewCard = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  text-decoration: none;
  color: inherit;
  cursor: grab;
  
  &:active {
    cursor: grabbing;
  }
`;

const PreviewImage = styled.div<{ $src?: string }>`
  flex: 1;
  min-height: 140px;
  background-image: url(${props => props.$src || ''});
  background-size: cover;
  background-position: center;
  background-color: #f5f5f5;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
`;

const PreviewContent = styled.div`
  padding: 12px 16px;
  background: #ffffff;
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex-shrink: 0;
`;

const PreviewDomain = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: #a1a1aa;
  margin-bottom: 2px;
  
  img {
    width: 12px;
    height: 12px;
  }
`;

const PreviewTitle = styled.a`
  font-size: 14px;
  font-weight: 600;
  color: #013a40; /* Use an accent color similar to the image or vibrant */
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-decoration: none;
  cursor: pointer;
  width: fit-content;

  &:hover {
    text-decoration: underline;
  }
`;

const PreviewDesc = styled.div`
  font-size: 12px;
  color: #555555;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
`;

const LoadingWrapper = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 100%;
  width: 100%;
  color: #666;
  font-size: 13px;
  
  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
  
  svg {
    animation: spin 1s linear infinite;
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

  const fetchPreview = async (inputUrl: string) => {
    if (!inputUrl.trim()) return;
    
    // Ensure URL has protocol
    let targetUrl = inputUrl.trim();
    if (!/^https?:\/\//i.test(targetUrl)) {
      targetUrl = 'https://' + targetUrl;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/link-preview?url=${encodeURIComponent(targetUrl)}`);
      if (res.ok) {
        const data = await res.json();
        setMetadata(data);
        updateNode(node.id, {
          data: { ...node.data, url: targetUrl, metadata: data },
          width: Math.max(node.width, 300),
          height: Math.max(node.height, 300),
        });
      } else {
        throw new Error('Preview failed');
      }
    } catch (error) {
      console.error('Failed to fetch preview', error);
      // Fallback
      let domain = targetUrl;
      try {
        domain = new URL(targetUrl).hostname;
      } catch (e) { /* ignore */ }

      const fallback = {
        title: targetUrl,
        description: 'No preview available',
        image: null,
        url: targetUrl,
        domain
      };
      setMetadata(fallback);
      updateNode(node.id, {
        data: { ...node.data, url: targetUrl, metadata: fallback },
        width: Math.max(node.width, 300),
        height: Math.max(node.height, 100),
      });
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
     // Allow editing by resetting metadata?
     // e.stopPropagation(); 
  };

  if (loading) {
    return (
      <BaseNode node={node}>
        <LoadingWrapper>
          <Loader2 size={20} />
          <span>Loading preview...</span>
        </LoadingWrapper>
      </BaseNode>
    );
  }

  if (metadata) {
    return (
      <BaseNode node={node}>
        <LinkContainer>
            <PreviewCard>
                {metadata.image && <PreviewImage $src={metadata.image} />}
                <PreviewContent>
                    <PreviewDomain>
                        {metadata.favicon ? (
                          <img src={metadata.favicon} alt="" /> 
                        ) : (
                          <ExternalLink size={12} />
                        )}
                        {url}
                    </PreviewDomain>
                    <PreviewTitle 
                      href={url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="nodrag"
                      onMouseDown={(e) => e.stopPropagation()}
                    >
                      {metadata.title || url}
                    </PreviewTitle>
                    {metadata.description && <PreviewDesc>{metadata.description}</PreviewDesc>}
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
