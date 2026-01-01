import { NextResponse } from 'next/server';

// Nominatim API for geocoding
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';

interface GeocodingResult {
  lat: string;
  lon: string;
  display_name: string;
  name?: string;
  address?: {
    amenity?: string;
    road?: string;
    suburb?: string;
    city?: string;
    state?: string;
    country?: string;
  };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const url = searchParams.get('url');
  const query = searchParams.get('query');
  
  if (!url && !query) {
    return NextResponse.json({ error: 'Missing url or query parameter' }, { status: 400 });
  }

  try {
    let searchQuery = query || '';
    let originalUrl = url || '';
    
    // If we have a Google Maps URL, try to extract place name
    if (url) {
      // Handle short URLs by following redirect
      if (url.includes('goo.gl') || url.includes('maps.app')) {
        try {
          const response = await fetch(url, { 
            method: 'HEAD', 
            redirect: 'follow',
            headers: {
              'User-Agent': 'Mozilla/5.0 (compatible; NebulaCanvas/1.0)'
            }
          });
          originalUrl = response.url;
        } catch {
          // If redirect fails, use original URL
          originalUrl = url;
        }
      }
      
      // Extract place name from URL
      const placeMatch = originalUrl.match(/\/place\/([^/@]+)/);
      if (placeMatch) {
        searchQuery = decodeURIComponent(placeMatch[1].replace(/\+/g, ' '));
      }
      
      // Try to extract coordinates
      const coordMatch = originalUrl.match(/@(-?\d+\.?\d*),(-?\d+\.?\d*)/);
      if (coordMatch) {
        const lat = parseFloat(coordMatch[1]);
        const lng = parseFloat(coordMatch[2]);
        
        // Reverse geocode to get place info
        const reverseUrl = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&addressdetails=1`;
        const reverseRes = await fetch(reverseUrl, {
          headers: {
            'User-Agent': 'NebulaCanvas/1.0 (https://nebula.app)'
          }
        });
        
        if (reverseRes.ok) {
          const reverseData = await reverseRes.json();
          return NextResponse.json({
            lat,
            lng,
            // Prioritize place name from URL, fallback to reverse geocode
            name: searchQuery || reverseData.name || reverseData.display_name?.split(',')[0] || 'Location',
            description: reverseData.display_name || searchQuery || '',
            originalUrl
          });
        }
      }
    }
    
    // Search by place name using Nominatim
    if (searchQuery) {
      const nominatimUrl = `${NOMINATIM_URL}?q=${encodeURIComponent(searchQuery)}&format=json&addressdetails=1&limit=1`;
      const response = await fetch(nominatimUrl, {
        headers: {
          'User-Agent': 'NebulaCanvas/1.0 (https://nebula.app)'
        }
      });
      
      if (response.ok) {
        const results: GeocodingResult[] = await response.json();
        
        if (results.length > 0) {
          const result = results[0];
          return NextResponse.json({
            lat: parseFloat(result.lat),
            lng: parseFloat(result.lon),
            name: result.name || searchQuery,
            description: result.display_name || '',
            originalUrl
          });
        }
      }
    }
    
    // Fallback
    return NextResponse.json({
      lat: 0,
      lng: 0,
      name: searchQuery || 'Unknown Location',
      description: originalUrl || '',
      originalUrl
    });
    
  } catch (error) {
    console.error('Geocoding error:', error);
    return NextResponse.json({ 
      error: 'Failed to geocode location',
      lat: 0,
      lng: 0,
      name: 'Unknown Location',
      description: ''
    }, { status: 500 });
  }
}
