'use client';

import React, { useState, useRef } from 'react';
import styled from '@emotion/styled';
import { BaseNode } from './BaseNode';
import { CanvasNode } from '@/types/canvas';
import { useCanvasStore } from '@/stores/canvasStore';
import { Video, ExternalLink, Loader2 } from 'lucide-react';

interface VideoNodeProps {
  node: CanvasNode;
}

const VideoContainer = styled.div`
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #ffffff;
  border: 1px solid rgba(0, 0, 0, 0.1);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  overflow: hidden;
`;

const InputMode = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px;
  color: #333333;
  height: 100%;
  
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

const VideoEmbed = styled.div`
  flex: 1;
  min-height: 200px;
  position: relative;
  background: #000;
  
  iframe {
    width: 100%;
    height: 100%;
    border: none;
  }
`;

const VideoContent = styled.div`
  padding: 8px 12px;
  background: #ffffff;
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex-shrink: 0;
  border-top: 1px solid rgba(0, 0, 0, 0.08);
`;

const VideoLink = styled.a`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: #666;
  text-decoration: none;
  word-break: break-all;
  width: fit-content;
  
  svg {
    flex-shrink: 0;
  }
  
  &:hover {
    color: #333;
  }
`;

const VideoTitle = styled.a`
  font-size: 14px;
  font-weight: 600;
  color: #ff0000; /* YouTube red */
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

const VideoDescription = styled.div`
  font-size: 11px;
  color: #666;
  line-height: 1.3;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const ErrorMessage = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 100%;
  color: #dc2626;
  font-size: 13px;
  text-align: center;
  padding: 20px;
  
  svg {
    width: 24px;
    height: 24px;
  }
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

// Extract YouTube video ID from various URL formats
function getYouTubeVideoId(url: string): string | null {
  try {
    // Handle various YouTube URL formats
    // https://www.youtube.com/watch?v=VIDEO_ID
    // https://youtu.be/VIDEO_ID
    // https://www.youtube.com/embed/VIDEO_ID
    // https://www.youtube.com/v/VIDEO_ID
    // https://www.youtube.com/shorts/VIDEO_ID
    
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/watch\?.*v=([a-zA-Z0-9_-]{11})/
    ];
    
    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) {
        return match[1];
      }
    }
    
    return null;
  } catch {
    return null;
  }
}

// Get YouTube embed URL
function getYouTubeEmbedUrl(videoId: string): string {
  return `https://www.youtube.com/embed/${videoId}?rel=0`;
}

export function VideoNode({ node }: VideoNodeProps) {
  const { updateNode } = useCanvasStore();
  const [url, setUrl] = useState<string>(node.data.url as string || '');
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const videoData = node.data.videoData as { 
    url: string; 
    videoId: string;
    title: string;
    author?: string;
    embedUrl: string;
    error?: string;
  } | null;

  const processVideoUrl = async (inputUrl: string) => {
    if (!inputUrl.trim()) return;
    
    // Validate YouTube URL
    const isYouTube = 
      inputUrl.includes('youtube.com') || 
      inputUrl.includes('youtu.be');
    
    if (!isYouTube) {
      // Show error for invalid URL
      const errorInfo = {
        url: inputUrl,
        videoId: '',
        title: '',
        embedUrl: '',
        error: 'Invalid link. Please paste a YouTube link.'
      };
      updateNode(node.id, {
        data: { ...node.data, url: inputUrl, videoData: errorInfo },
        width: 300,
        height: 100,
      });
      return;
    }
    
    const videoId = getYouTubeVideoId(inputUrl);
    
    if (!videoId) {
      const errorInfo = {
        url: inputUrl,
        videoId: '',
        title: '',
        embedUrl: '',
        error: 'Could not parse YouTube video ID. Please check the URL.'
      };
      updateNode(node.id, {
        data: { ...node.data, url: inputUrl, videoData: errorInfo },
        width: 300,
        height: 100,
      });
      return;
    }
    
    setLoading(true);
    
    try {
      const embedUrl = getYouTubeEmbedUrl(videoId);
      
      // Try to get video title and author using oEmbed
      let title = 'YouTube Video';
      let author = '';
      try {
        const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(inputUrl)}&format=json`;
        const response = await fetch(oembedUrl);
        if (response.ok) {
          const data = await response.json();
          title = data.title || 'YouTube Video';
          author = data.author_name || '';
        }
      } catch (e) {
        console.log('Failed to fetch video title');
      }
      
      const videoInfo = {
        url: inputUrl,
        videoId,
        title,
        author,
        embedUrl
      };
      
      updateNode(node.id, {
        data: { ...node.data, url: inputUrl, videoData: videoInfo },
        width: 300,
        height: 270, // 16:9 aspect ratio video + content area
      });
    } catch (error) {
      console.error('Failed to process video URL', error);
      const errorInfo = {
        url: inputUrl,
        videoId: '',
        title: '',
        embedUrl: '',
        error: 'Failed to load video. Please try again.'
      };
      updateNode(node.id, {
        data: { ...node.data, url: inputUrl, videoData: errorInfo },
        width: 300,
        height: 100,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === 'Enter' && url) {
      processVideoUrl(url);
    }
  };

  if (loading) {
    return (
      <BaseNode node={node}>
        <VideoContainer>
          <LoadingWrapper>
            <Loader2 size={20} />
            <span>Loading video...</span>
          </LoadingWrapper>
        </VideoContainer>
      </BaseNode>
    );
  }

  if (videoData) {
    // Check for error state
    if (videoData.error) {
      return (
        <BaseNode node={node}>
          <VideoContainer>
            <ErrorMessage>
              <Video />
              <span>{videoData.error}</span>
            </ErrorMessage>
          </VideoContainer>
        </BaseNode>
      );
    }
    
    return (
      <BaseNode node={node}>
        <VideoContainer>
          <VideoEmbed>
            <iframe 
              src={videoData.embedUrl}
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              title="YouTube Video"
            />
          </VideoEmbed>
          <VideoContent>
            <VideoLink 
              href={videoData.url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="nodrag"
              onMouseDown={(e) => e.stopPropagation()}
            >
              <ExternalLink size={12} />
              {videoData.url.length > 50 ? videoData.url.substring(0, 50) + '...' : videoData.url}
            </VideoLink>
            <VideoTitle 
              href={videoData.url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="nodrag"
              onMouseDown={(e) => e.stopPropagation()}
            >
              {videoData.title}
            </VideoTitle>
            {videoData.author && (
              <VideoDescription>{videoData.author}</VideoDescription>
            )}
          </VideoContent>
        </VideoContainer>
      </BaseNode>
    );
  }

  return (
    <BaseNode node={node}>
      <VideoContainer>
        <InputMode>
          <Video size={16} />
          <input 
            ref={inputRef}
            className="nodrag"
            placeholder="Paste YouTube link..." 
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={handleKeyDown}
            onMouseDown={(e) => e.stopPropagation()}
          />
        </InputMode>
      </VideoContainer>
    </BaseNode>
  );
}
