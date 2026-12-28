const TMDB_BASE_URL = (process.env.TMDB_BASE_URL || process.env.VITE_TMDB_BASE_URL || 'https://api.themoviedb.org/3')
  .trim()
  .replace(/\/+$/, '');

const cleanKey = (val) => (val || '').trim().replace(/^["']|["']$/g, '').trim();

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const reqUrl = new URL(req.url, `https://${req.headers.host || 'localhost'}`);
    const rawPath = reqUrl.searchParams.get('path') || '';
    const cleanPath = rawPath.replace(/^\/+/, '');

    if (!cleanPath || cleanPath.includes('..') || /^https?:\/\//i.test(cleanPath)) {
      return res.status(400).json({ error: 'INVALID_PATH', message: 'Invalid TMDB endpoint path.' });
    }

    const serverKey = cleanKey(process.env.TMDB_API_KEY) || cleanKey(process.env.VITE_TMDB_API_KEY);
    const clientKey = cleanKey(reqUrl.searchParams.get('api_key'));
    const apiKey = serverKey || clientKey;

    if (!apiKey) {
      return res.status(500).json({
        error: 'TMDB_API_KEY_MISSING',
        message: 'TMDB API key is not configured on the server.',
      });
    }

    const targetUrl = new URL(`${TMDB_BASE_URL}/${cleanPath}`);
    for (const [k, v] of reqUrl.searchParams.entries()) {
      if (k === 'path' || k === 'api_key') continue;
      targetUrl.searchParams.append(k, v);
    }
    targetUrl.searchParams.set('api_key', apiKey);

    const upstream = await fetch(targetUrl.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(10000),
    });

    const bodyText = await upstream.text();
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    if (upstream.ok) {
      res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    }

    return res.status(upstream.status).send(bodyText);
  } catch (err) {
    const isTimeout = err?.name === 'TimeoutError' || err?.name === 'AbortError';
    return res.status(isTimeout ? 504 : 502).json({
      error: isTimeout ? 'TMDB_TIMEOUT' : 'TMDB_UPSTREAM_ERROR',
      message: isTimeout
        ? 'TMDB upstream request timed out.'
        : 'Unable to reach TMDB from proxy.',
    });
  }
}
