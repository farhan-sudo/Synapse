'use client';

import React, { useState, useRef } from 'react';
import styled from '@emotion/styled';
import { BaseNode } from './BaseNode';
import { CanvasNode } from '@/types/canvas';
import { useCanvasStore } from '@/stores/canvasStore';
import { MapPin, ExternalLink, Loader2 } from 'lucide-react';

interface MapNodeProps {
  node: CanvasNode;
}

const MapContainer = styled.div`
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

const MapEmbed = styled.div`
  flex: 1;
  min-height: 150px;
  position: relative;
  background: #e5e5e5;
  overflow: hidden; /* Hide attribution at bottom */
  
  iframe {
    width: 100%;
    height: calc(100% + 30px); /* Extend iframe to push attribution out of view */
    border: none;
  }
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

const MapContent = styled.div`
  padding: 12px 16px;
  background: #ffffff;
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex-shrink: 0;
  border-top: 1px solid rgba(0, 0, 0, 0.08);
`;

const MapLink = styled.a`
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

const MapTitle = styled.a`
  font-size: 14px;
  font-weight: 600;
  color: #013a40;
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

const MapAddress = styled.div`
  font-size: 12px;
  color: #555555;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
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

// Parse Google Maps URL to extract coordinates and place info
function parseGoogleMapsUrl(url: string): { lat: number; lng: number; query: string } | null {
  try {
    // Handle short URLs (maps.app.goo.gl) - we can't parse these directly
    if (url.includes('goo.gl')) {
      return null; // Will use URL directly in iframe
    }
    
    // Try to extract coordinates from URL
    // Format: @lat,lng,zoom
    const atMatch = url.match(/@(-?\d+\.?\d*),(-?\d+\.?\d*)/);
    if (atMatch) {
      return {
        lat: parseFloat(atMatch[1]),
        lng: parseFloat(atMatch[2]),
        query: `${atMatch[1]},${atMatch[2]}`
      };
    }
    
    // Try q= parameter
    const qMatch = url.match(/[?&]q=([^&]+)/);
    if (qMatch) {
      const query = decodeURIComponent(qMatch[1]);
      return { lat: 0, lng: 0, query };
    }
    
    // Try place name from URL path
    const placeMatch = url.match(/\/place\/([^/@]+)/);
    if (placeMatch) {
      const query = decodeURIComponent(placeMatch[1].replace(/\+/g, ' '));
      return { lat: 0, lng: 0, query };
    }
    
    return null;
  } catch {
    return null;
  }
}

// Extract place name from Google Maps URL
function extractPlaceName(url: string): string {
  try {
    const placeMatch = url.match(/\/place\/([^/@]+)/);
    if (placeMatch) {
      return decodeURIComponent(placeMatch[1].replace(/\+/g, ' '));
    }
    return '';
  } catch {
    return '';
  }
}

export function MapNode({ node }: MapNodeProps) {
  const { updateNode } = useCanvasStore();
  const [url, setUrl] = useState<string>(node.data.url as string || '');
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const mapData = node.data.mapData as { 
    url: string; 
    title: string; 
    address: string;
    embedUrl: string;
  } | null;

  const processMapUrl = async (inputUrl: string) => {
    if (!inputUrl.trim()) return;
    
    // Validate Google Maps URL
    const isGoogleMapsUrl = 
      inputUrl.includes('google.com/maps') || 
      inputUrl.includes('maps.google.com') ||
      inputUrl.includes('goo.gl/maps') ||
      inputUrl.includes('maps.app.goo.gl');
    
    if (!isGoogleMapsUrl) {
      // Show error for invalid URL
      const errorInfo = {
        url: inputUrl,
        title: '',
        address: '',
        embedUrl: '',
        lat: 0,
        lng: 0,
        error: 'Invalid link. Please paste a Google Maps link.'
      };
      updateNode(node.id, {
        data: { ...node.data, url: inputUrl, mapData: errorInfo },
        width: Math.max(node.width, 300),
        height: 100,
      });
      return;
    }
    
    setLoading(true);
    
    try {
      // Call our geocoding API
      const response = await fetch(`/api/map-geocode?url=${encodeURIComponent(inputUrl)}`);
      const data = await response.json();
      
      // Create OpenStreetMap embed URL with marker
      let embedUrl = '';
      if (data.lat && data.lng && data.lat !== 0 && data.lng !== 0) {
        // Calculate bounding box (roughly 0.005 degrees = ~500m)
        const delta = 0.005;
        const bbox = `${data.lng - delta},${data.lat - delta},${data.lng + delta},${data.lat + delta}`;
        embedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${data.lat},${data.lng}`;
      } else {
        // Fallback to world map
        embedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=-180,-90,180,90&layer=mapnik`;
      }
      
      const mapInfo = {
        url: inputUrl,
        title: data.name || 'Map Location',
        address: data.description || inputUrl,
        embedUrl,
        lat: data.lat,
        lng: data.lng
      };
      
      updateNode(node.id, {
        data: { ...node.data, url: inputUrl, mapData: mapInfo },
        width: Math.max(node.width, 300),
        height: Math.max(node.height, 280),
      });
    } catch (error) {
      console.error('Failed to process map URL', error);
      // Fallback: just show a placeholder
      const mapInfo = {
        url: inputUrl,
        title: 'Map Location',
        address: inputUrl,
        embedUrl: `https://www.openstreetmap.org/export/embed.html?bbox=-180,-90,180,90&layer=mapnik`,
        lat: 0,
        lng: 0
      };
      updateNode(node.id, {
        data: { ...node.data, url: inputUrl, mapData: mapInfo },
        width: Math.max(node.width, 300),
        height: Math.max(node.height, 280),
      });
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === 'Enter' && url) {
      processMapUrl(url);
    }
  };

  if (loading) {
    return (
      <BaseNode node={node}>
        <MapContainer>
          <LoadingWrapper>
            <Loader2 size={20} />
            <span>Loading map...</span>
          </LoadingWrapper>
        </MapContainer>
      </BaseNode>
    );
  }

  if (mapData) {
    // Check for error state
    if ((mapData as any).error) {
      return (
        <BaseNode node={node}>
          <MapContainer>
            <ErrorMessage>
              <MapPin />
              <span>{(mapData as any).error}</span>
            </ErrorMessage>
          </MapContainer>
        </BaseNode>
      );
    }
    
    return (
      <BaseNode node={node}>
        <MapContainer>
          <MapEmbed>
            <iframe 
              src={mapData.embedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              title="Map"
            />
          </MapEmbed>
          <MapContent>
            <MapLink 
              href={mapData.url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="nodrag"
              onMouseDown={(e) => e.stopPropagation()}
            >
              <ExternalLink size={12} />
              {mapData.url.length > 50 ? mapData.url.substring(0, 50) + '...' : mapData.url}
            </MapLink>
            <MapTitle 
              href={mapData.url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="nodrag"
              onMouseDown={(e) => e.stopPropagation()}
            >
              {mapData.title}
            </MapTitle>
            {mapData.address && mapData.address !== mapData.title && (
              <MapAddress>{mapData.address}</MapAddress>
            )}
          </MapContent>
        </MapContainer>
      </BaseNode>
    );
  }

  return (
    <BaseNode node={node}>
      <MapContainer>
        <InputMode>
          <MapPin size={16} />
          <input 
            ref={inputRef}
            className="nodrag"
            placeholder="Paste Google Maps link..." 
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={handleKeyDown}
            onMouseDown={(e) => e.stopPropagation()}
          />
        </InputMode>
      </MapContainer>
    </BaseNode>
  );
}
