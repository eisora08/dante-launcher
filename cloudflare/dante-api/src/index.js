const SGDB_BASE = 'https://www.steamgriddb.com/api/v2';
const IGDB_BASE = 'https://api.igdb.com/v4';
const TWITCH_TOKEN_URL = 'https://id.twitch.tv/oauth2/token';

let cachedToken = null;
let cachedTokenExpires = 0;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {'content-type': 'application/json; charset=utf-8'},
  });
}

async function proxySgdb(request, env, path) {
  if (!env.SGDB_KEY) return json({error: 'missing_sgdb_key'}, 500);
  const url = `${SGDB_BASE}/${path}${new URL(request.url).search}`;
  const upstream = await fetch(url, {
    method: request.method,
    headers: {Authorization: `Bearer ${env.SGDB_KEY}`},
  });
  const body = await upstream.text();
  return new Response(body, {
    status: upstream.status,
    headers: {'content-type': upstream.headers.get('content-type') || 'application/json; charset=utf-8'},
  });
}

async function getIgdbToken(env) {
  const now = Date.now();
  if (cachedToken && now < cachedTokenExpires - 60_000) return cachedToken;
  if (!env.IGDB_CLIENT_ID || !env.IGDB_CLIENT_SECRET) throw new Error('missing_igdb_credentials');

  const body = new URLSearchParams({
    client_id: env.IGDB_CLIENT_ID,
    client_secret: env.IGDB_CLIENT_SECRET,
    grant_type: 'client_credentials',
  });
  const response = await fetch(TWITCH_TOKEN_URL, {method: 'POST', body});
  if (!response.ok) throw new Error(`twitch_token_${response.status}`);
  const data = await response.json();
  cachedToken = data.access_token;
  cachedTokenExpires = now + (Number(data.expires_in) || 3600) * 1000;
  return cachedToken;
}

async function proxyIgdb(request, env, endpoint) {
  if (!['games', 'characters'].includes(endpoint)) return json({error: 'not_found'}, 404);
  if (!env.IGDB_CLIENT_ID || !env.IGDB_CLIENT_SECRET) return json({error: 'missing_igdb_credentials'}, 500);

  const token = await getIgdbToken(env);
  const query = await request.text();
  const upstream = await fetch(`${IGDB_BASE}/${endpoint}`, {
    method: 'POST',
    headers: {
      'Client-ID': env.IGDB_CLIENT_ID,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'text/plain',
    },
    body: query,
  });
  return new Response(await upstream.text(), {
    status: upstream.status,
    headers: {'content-type': upstream.headers.get('content-type') || 'application/json; charset=utf-8'},
  });
}

export default {
  async fetch(request, env) {
    const {pathname} = new URL(request.url);

    try {
      if (pathname.startsWith('/v1/sgdb/')) {
        return await proxySgdb(request, env, pathname.slice('/v1/sgdb/'.length));
      }
      if (pathname.startsWith('/v1/igdb/')) {
        const endpoint = pathname.slice('/v1/igdb/'.length);
        if (endpoint === 'games' || endpoint === 'characters') {
          if (request.method !== 'POST') return json({error: 'method_not_allowed'}, 405);
          return await proxyIgdb(request, env, endpoint);
        }
      }
      return json({error: 'not_found'}, 404);
    } catch (error) {
      return json({error: 'upstream_error', message: String(error?.message || error)}, 502);
    }
  },
};
