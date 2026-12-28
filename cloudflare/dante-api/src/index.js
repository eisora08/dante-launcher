const SGDB_BASE = 'https://www.steamgriddb.com/api/v2';
const IGDB_BASE = 'https://api.igdb.com/v4';
const TWITCH_TOKEN_URL = 'https://id.twitch.tv/oauth2/token';
// Persistent mirror of the public RecompLauncher JSONs in R2. A 6 h cron
// refreshes the objects; requests stream the stored copy straight from R2 and
// trigger a background refresh when stale. If recomplauncher.com is down, the
// last good copy stays available indefinitely.
const RECOMP_TTL = 6 * 60 * 60 * 1000;
const RECOMP_FILES = {
  catalog: {path: 'pc-catalog.json', ok: (j) => j && Array.isArray(j.apps) && j.apps.length > 0},
  supplement: {path: 'pc-catalog-web.json', ok: (j) => j && Array.isArray(j.apps) && j.apps.length > 0},
  scores: {
    path: 'api/play.php?a=scores',
    ok: (j) => j && typeof j === 'object' && !Array.isArray(j) && j.pc && typeof j.pc === 'object' && Object.keys(j.pc).length > 0,
  },
  trending: {
    path: 'trending.json',
    ok: (j) => (j && Array.isArray(j) && j.length > 0) || (j && Array.isArray(j.entries) && j.entries.length > 0),
  },
};

const recompHeaders = (extra = {}) => ({
  'content-type': 'application/json; charset=utf-8',
  'access-control-allow-origin': '*',
  'cache-control': 'public, max-age=300',
  ...extra,
});

async function fetchRecompOrigin(name) {
  const file = RECOMP_FILES[name];
  const res = await fetch('https://recomplauncher.com/' + file.path, {
    headers: {'accept': 'application/json'},
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const text = await res.text();
  const parsed = JSON.parse(text);
  if (!file.ok(parsed)) throw new Error('unexpected shape');
  return text;
}

// Fetch + validate + store. Never overwrites a good copy on failure.
async function refreshRecomp(name, env) {
  if (!env.RECOMP) return false;
  try {
    const current = await env.RECOMP.head(name);
    const text = await fetchRecompOrigin(name);
    // Never let a valid-but-truncated payload shrink the stored snapshot by half.
    if (current && current.size && text.length < current.size * 0.5) throw new Error('shrink');
    await env.RECOMP.put(name, text, {
      httpMetadata: {contentType: 'application/json; charset=utf-8'},
      customMetadata: {at: String(Date.now())},
    });
    return true;
  } catch {
    return false;
  }
}

async function proxyRecomp(request, env, ctx, name) {
  if (!RECOMP_FILES[name]) return json({error: 'not_found'}, 404);
  if (!env.RECOMP) {
    try {
      const text = await fetchRecompOrigin(name);
      return new Response(text, {status: 200, headers: recompHeaders()});
    } catch (error) {
      return json({error: 'upstream_error', message: String(error?.message || error)}, 502);
    }
  }
  const obj = await env.RECOMP.get(name);
  if (obj) {
    const at = Number(obj.customMetadata?.at) || 0;
    const stale = Date.now() - at > RECOMP_TTL;
    if (stale) ctx.waitUntil(refreshRecomp(name, env));
    return new Response(obj.body, {status: 200, headers: recompHeaders({'x-taiga-cache': stale ? 'r2-stale' : 'r2'})});
  }
  try {
    const text = await fetchRecompOrigin(name);
    ctx.waitUntil(env.RECOMP.put(name, text, {
      httpMetadata: {contentType: 'application/json; charset=utf-8'},
      customMetadata: {at: String(Date.now())},
    }));
    return new Response(text, {status: 200, headers: recompHeaders({'x-taiga-cache': 'origin'})});
  } catch (error) {
    return json({error: 'upstream_error', message: String(error?.message || error)}, 502);
  }
}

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
  async fetch(request, env, ctx) {
    const {pathname} = new URL(request.url);

    try {
      if (pathname.startsWith('/v1/recomp/')) {
        if (request.method !== 'GET') return json({error: 'method_not_allowed'}, 405);
        return await proxyRecomp(request, env, ctx, pathname.slice('/v1/recomp/'.length));
      }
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
  async scheduled(event, env, ctx) {
    ctx.waitUntil(Promise.allSettled(Object.keys(RECOMP_FILES).map((name) => refreshRecomp(name, env))));
  },
};
