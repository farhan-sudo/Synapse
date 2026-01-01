import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const url = searchParams.get('url');
  
  if (!url) {
    return NextResponse.json({ error: 'Missing url parameter' }, { status: 400 });
  }

  try {
    // Detect platform
    const isSpotify = url.includes('spotify.com') || url.includes('spotify:');
    const isSoundCloud = url.includes('soundcloud.com');
    
    if (isSpotify) {
      // Use Spotify oEmbed API (no auth required)
      const oembedUrl = `https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`;
      const response = await fetch(oembedUrl, {
        headers: {
          'User-Agent': 'NebulaCanvas/1.0'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        // data.title format is usually "Song Name - Artist Name" or "Album Name - Artist Name"
        const titleParts = data.title?.split(' - ') || [];
        const trackName = titleParts[0] || data.title || 'Unknown Track';
        const artistName = titleParts[1] || '';
        
        return NextResponse.json({
          title: trackName,
          artist: artistName,
          description: data.title || '',
          thumbnail: data.thumbnail_url || '',
          provider: 'spotify'
        });
      }
    }
    
    if (isSoundCloud) {
      // Use SoundCloud oEmbed API
      const oembedUrl = `https://soundcloud.com/oembed?url=${encodeURIComponent(url)}&format=json`;
      const response = await fetch(oembedUrl, {
        headers: {
          'User-Agent': 'NebulaCanvas/1.0'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        // Extract track name and artist from title
        const title = data.title || 'Unknown Track';
        const author = data.author_name || '';
        
        return NextResponse.json({
          title: title,
          artist: author,
          description: `${title} by ${author}`,
          thumbnail: data.thumbnail_url || '',
          provider: 'soundcloud'
        });
      }
    }
    
    // Fallback
    return NextResponse.json({
      title: 'Audio Track',
      artist: '',
      description: '',
      thumbnail: '',
      provider: isSpotify ? 'spotify' : 'soundcloud'
    });
    
  } catch (error) {
    console.error('Audio metadata error:', error);
    return NextResponse.json({ 
      error: 'Failed to fetch audio metadata',
      title: 'Audio Track',
      artist: '',
      description: ''
    }, { status: 500 });
  }
}
