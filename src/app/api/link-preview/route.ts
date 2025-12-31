import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const url = searchParams.get('url');

  if (!url) {
    return NextResponse.json({ error: 'URL is required' }, { status: 400 });
  }

  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'bot', // Some sites block requests without a user agent or from known bots, generic 'bot' sometimes works or a fake browser UA.
      },
    });

    if (!response.ok) {
        return NextResponse.json({ error: 'Failed to fetch URL' }, { status: response.status });
    }

    const html = await response.text();

    // Improved Regex Parsing for Open Graph tags
    // Matches <meta name="..." content="..."> OR <meta property="..." content="...">
    // Handles single/double quotes and varying attribute order
    const getMetaTag = (names: string[]) => {
      for (const name of names) {
        // Regex explanation:
        // <meta\s+             : start with <meta followed by whitespace
        // (?:                  : non-capturing group for attributes before name/property
        //   [^>]*?             : match any character except > lazily
        //   \b(?:name|property)=["']${name}["'] : match name or property attribute
        // )
        // [^>]*?               : match any character except > lazily
        // \bcontent=["']       : match content attribute start
        // ([^"']+)             : CAPTURE group 1: the content
        // ["']                 : match content attribute end
        
        // Simplified approach: Match the whole tag then extract content
        const regex = new RegExp(`<meta[^>]+(?:name|property)=["'](?:og:)?${name}["'][^>]*content=["']([^"']+)["']`, 'i');
        const match = html.match(regex);
        if (match) return match[1];
        
        // Try reverse order (content first)
        const regexReverse = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:name|property)=["'](?:og:)?${name}["']`, 'i');
        const matchReverse = html.match(regexReverse);
        if (matchReverse) return matchReverse[1];
      }
      return null;
    };
    
    const getTitle = () => {
        const ogTitle = getMetaTag(['title', 'og:title', 'twitter:title']);
        if(ogTitle) return ogTitle;
        const titleRegex = /<title[^>]*>([^<]+)<\/title>/i;
        const match = html.match(titleRegex);
        return match ? match[1] : null;
    }

    const title = getTitle() || new URL(url).hostname;
    const description = getMetaTag(['description', 'og:description', 'twitter:description']) || '';
    const image = getMetaTag(['image', 'og:image', 'twitter:image']) || '';
    
    // Attempt to get favicon if no image (simplified)
    // const favicon = ... (skip for now, focus on OG image)

    return NextResponse.json({
      title,
      description,
      image,
      url,
      domain: new URL(url).hostname,
    });
  } catch (error) {
    console.error('Link preview error:', error);
    return NextResponse.json({ error: 'Failed to fetch link preview' }, { status: 500 });
  }
}
