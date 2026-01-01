'use client';

import React, { useState, useRef } from 'react';
import styled from '@emotion/styled';
import { BaseNode } from './BaseNode';
import { CanvasNode } from '@/types/canvas';
import { useCanvasStore } from '@/stores/canvasStore';
import { Music, ExternalLink, Loader2 } from 'lucide-react';

interface AudioNodeProps {
  node: CanvasNode;
}

const AudioContainer = styled.div`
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

const AudioEmbed = styled.div`
  width: 100%;
  min-height: 152px;
  position: relative;
  background: #1a1a1a;
  
  iframe {
    width: 100%;
    height: 100%;
    border: none;
  }
`;

const AudioContent = styled.div`
  padding: 8px 12px;
  background: #ffffff;
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex-shrink: 0;
  border-top: 1px solid rgba(0, 0, 0, 0.08);
`;

const AudioLink = styled.a`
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

const AudioTitle = styled.a`
  font-size: 14px;
  font-weight: 600;
  color: #1db954; /* Spotify green */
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

const AudioArtist = styled.div`
  font-size: 12px;
  color: #666;
  line-height: 1.3;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const AudioDescription = styled.div`
  font-size: 11px;
  color: #888;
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

// Convert Spotify URL to embed URL
function getSpotifyEmbedUrl(url: string): string | null {
  try {
    // Handle various Spotify URL formats
    // https://open.spotify.com/track/xxx or https://open.spotify.com/album/xxx or https://open.spotify.com/playlist/xxx
    const match = url.match(/open\.spotify\.com\/(track|album|playlist|episode|show)\/([a-zA-Z0-9]+)/);
    if (match) {
      const [, type, id] = match;
      return `https://open.spotify.com/embed/${type}/${id}?utm_source=generator&theme=0`;
    }
    
    // Handle spotify:track:xxx format
    const uriMatch = url.match(/spotify:(track|album|playlist|episode|show):([a-zA-Z0-9]+)/);
    if (uriMatch) {
      const [, type, id] = uriMatch;
      return `https://open.spotify.com/embed/${type}/${id}?utm_source=generator&theme=0`;
    }
    
    return null;
  } catch {
    return null;
  }
}

// Convert SoundCloud URL to embed URL
function getSoundCloudEmbedUrl(url: string): string {
  // SoundCloud requires their widget API with the original URL
  return `https://w.soundcloud.com/player/?url=${encodeURIComponent(url)}&color=%23ff5500&auto_play=false&hide_related=true&show_comments=false&show_user=true&show_reposts=false&show_teaser=false&visual=true`;
}

// Extract track/title info from URL
function extractAudioTitle(url: string): string {
  try {
    if (url.includes('spotify.com')) {
      // Try to extract from path
      const match = url.match(/\/(track|album|playlist|episode|show)\/[a-zA-Z0-9]+/);
      if (match) {
        return match[1].charAt(0).toUpperCase() + match[1].slice(1);
      }
    } else if (url.includes('soundcloud.com')) {
      // Try to extract track name from URL
      const parts = url.split('/');
      const trackPart = parts[parts.length - 1];
      if (trackPart) {
        return decodeURIComponent(trackPart.replace(/-/g, ' '));
      }
    }
    return 'Audio Track';
  } catch {
    return 'Audio Track';
  }
}

export function AudioNode({ node }: AudioNodeProps) {
  const { updateNode } = useCanvasStore();
  const [url, setUrl] = useState<string>(node.data.url as string || '');
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const audioData = node.data.audioData as { 
    url: string; 
    title: string;
    artist?: string;
    description?: string;
    embedUrl: string;
    platform: 'spotify' | 'soundcloud';
    error?: string;
  } | null;

  const processAudioUrl = async (inputUrl: string) => {
    if (!inputUrl.trim()) return;
    
    // Validate Spotify or SoundCloud URL
    const isSpotify = inputUrl.includes('spotify.com') || inputUrl.includes('spotify:');
    const isSoundCloud = inputUrl.includes('soundcloud.com');
    
    if (!isSpotify && !isSoundCloud) {
      // Show error for invalid URL
      const errorInfo = {
        url: inputUrl,
        title: '',
        artist: '',
        embedUrl: '',
        platform: 'spotify' as const,
        error: 'Invalid link. Please paste a Spotify or SoundCloud link.'
      };
      updateNode(node.id, {
        data: { ...node.data, url: inputUrl, audioData: errorInfo },
        width: Math.max(node.width, 300),
        height: 100,
      });
      return;
    }
    
    setLoading(true);
    
    try {
      let embedUrl = '';
      let platform: 'spotify' | 'soundcloud' = 'spotify';
      
      if (isSpotify) {
        embedUrl = getSpotifyEmbedUrl(inputUrl) || '';
        platform = 'spotify';
      } else if (isSoundCloud) {
        embedUrl = getSoundCloudEmbedUrl(inputUrl);
        platform = 'soundcloud';
      }
      
      if (!embedUrl) {
        const errorInfo = {
          url: inputUrl,
          title: '',
          artist: '',
          embedUrl: '',
          platform,
          error: 'Could not parse audio link. Please check the URL.'
        };
        updateNode(node.id, {
          data: { ...node.data, url: inputUrl, audioData: errorInfo },
          width: Math.max(node.width, 300),
          height: 100,
        });
        return;
      }
      
      // Fetch metadata from API
      let title = 'Audio Track';
      let artist = '';
      let description = '';
      
      try {
        const metadataRes = await fetch(`/api/audio-metadata?url=${encodeURIComponent(inputUrl)}`);
        if (metadataRes.ok) {
          const metadata = await metadataRes.json();
          title = metadata.title || 'Audio Track';
          artist = metadata.artist || '';
          description = metadata.description || '';
        }
      } catch (e) {
        console.log('Failed to fetch metadata, using defaults');
      }
      
      const audioInfo = {
        url: inputUrl,
        title,
        artist,
        description,
        embedUrl,
        platform
      };
      
      updateNode(node.id, {
        data: { ...node.data, url: inputUrl, audioData: audioInfo },
        width: 450,
        height: platform === 'spotify' ? 232 : 250,
      });
    } catch (error) {
      console.error('Failed to process audio URL', error);
      const errorInfo = {
        url: inputUrl,
        title: '',
        artist: '',
        embedUrl: '',
        platform: 'spotify' as const,
        error: 'Failed to load audio. Please try again.'
      };
      updateNode(node.id, {
        data: { ...node.data, url: inputUrl, audioData: errorInfo },
        width: Math.max(node.width, 300),
        height: 100,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === 'Enter' && url) {
      processAudioUrl(url);
    }
  };

  if (loading) {
    return (
      <BaseNode node={node}>
        <AudioContainer>
          <LoadingWrapper>
            <Loader2 size={20} />
            <span>Loading audio...</span>
          </LoadingWrapper>
        </AudioContainer>
      </BaseNode>
    );
  }

  if (audioData) {
    // Check for error state
    if (audioData.error) {
      return (
        <BaseNode node={node}>
          <AudioContainer>
            <ErrorMessage>
              <Music />
              <span>{audioData.error}</span>
            </ErrorMessage>
          </AudioContainer>
        </BaseNode>
      );
    }
    
    return (
      <BaseNode node={node}>
        <AudioContainer>
          <AudioEmbed style={{ height: audioData.platform === 'spotify' ? '152px' : '166px' }}>
            <iframe 
              src={audioData.embedUrl}
              loading="lazy"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              allowFullScreen
              title="Audio Player"
            />
          </AudioEmbed>
          <AudioContent>
            <AudioLink 
              href={audioData.url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="nodrag"
              onMouseDown={(e) => e.stopPropagation()}
            >
              <ExternalLink size={12} />
              {audioData.url.length > 45 ? audioData.url.substring(0, 45) + '...' : audioData.url}
            </AudioLink>
            <AudioTitle 
              href={audioData.url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="nodrag"
              onMouseDown={(e) => e.stopPropagation()}
              style={{ color: audioData.platform === 'spotify' ? '#1db954' : '#ff5500' }}
            >
              {audioData.title}
            </AudioTitle>
            {audioData.artist && (
              <AudioArtist>{audioData.artist}</AudioArtist>
            )}
            {audioData.description && audioData.description !== audioData.title && (
              <AudioDescription>{audioData.description}</AudioDescription>
            )}
          </AudioContent>
        </AudioContainer>
      </BaseNode>
    );
  }

  return (
    <BaseNode node={node}>
      <AudioContainer>
        <InputMode>
          <Music size={16} />
          <input 
            ref={inputRef}
            className="nodrag"
            placeholder="Paste Spotify or SoundCloud link..." 
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={handleKeyDown}
            onMouseDown={(e) => e.stopPropagation()}
          />
        </InputMode>
      </AudioContainer>
    </BaseNode>
  );
}
