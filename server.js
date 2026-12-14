const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const ROOT_DIR = __dirname;
const FUNCTIONS_DIR = path.join(ROOT_DIR, 'netlify', 'functions');

app.set('trust proxy', true);

// Security headers matching netlify.toml
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  next();
});

// Redirect legacy partner page URL with spaces
app.get('/partner-with-horlars%20fashion%20home.html', (_req, res) => {
  res.redirect(301, '/partner-with-horlars-fashion-home.html');
});
app.get('/partner-with-horlars fashion home.html', (_req, res) => {
  res.redirect(301, '/partner-with-horlars-fashion-home.html');
});

// Referral link support: /register?ref=CODE -> /auth.html?mode=signup&ref=CODE
app.get(['/register', '/register.html'], (req, res) => {
  const qs = new URLSearchParams(req.query || {});
  if (!qs.get('mode')) qs.set('mode', 'signup');
  res.redirect(302, `/auth.html?${qs.toString()}`);
});

// Block public access to internal/dev files & server source (matching netlify.toml)
const BLOCKED_PREFIXES = [
  '/supabase',
  '/scripts',
  '/website-reconstruction',
  '/assets/missing',
  '/netlify',
  '/node_modules'
];
const BLOCKED_EXACT = new Set([
  '/prompt.txt',
  '/instruction to buid not prompt.txt',
  '/horllarx-fashion-home-ai-knowledge-system.zip',
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/metadata.json',
  '/.env',
  '/.env.example',
  '/netlify.toml'
]);

function send404(res) {
  const notFoundPath = path.join(ROOT_DIR, '404.html');
  if (fs.existsSync(notFoundPath)) {
    return res.status(404).sendFile(notFoundPath);
  }
  return res.status(404).send('Not Found');
}

app.use((req, res, next) => {
  let decodedPath = req.path;
  try {
    decodedPath = decodeURIComponent(req.path);
  } catch (_) {
    // keep raw path if malformed
  }
  const lower = decodedPath.toLowerCase();

  if (BLOCKED_EXACT.has(lower) || lower.startsWith('/.env')) {
    return send404(res);
  }
  for (const prefix of BLOCKED_PREFIXES) {
    if (lower === prefix || lower.startsWith(prefix + '/')) {
      return send404(res);
    }
  }
  next();
});

// Server-side Gemini AI Assistant routes (/api/*)
const aiAssistantHandler = require(path.join(FUNCTIONS_DIR, 'ai-assistant.js')).handler;
app.all(
  ['/api/assistant', '/api/gemini/chat'],
  express.raw({ type: '*/*', limit: '2mb' }),
  async (req, res) => {
    try {
      const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : '';
      const result = await aiAssistantHandler({
        httpMethod: req.method,
        headers: req.headers,
        queryStringParameters: req.query || {},
        path: req.path,
        body: rawBody || null,
        isBase64Encoded: false
      }, {});
      const statusCode = (result && result.statusCode) || 200;
      const headers = (result && result.headers) || {};
      for (const [k, v] of Object.entries(headers)) {
        if (v !== undefined) res.setHeader(k, v);
      }
      return res.status(statusCode).send(result && result.body != null ? result.body : '');
    } catch (err) {
      console.error('[API /api/assistant] error:', err);
      return res.status(500).json({ error: err.message || 'Internal Server Error' });
    }
  }
);

// Execute existing Netlify functions in-process under /.netlify/functions/:name
app.all(
  '/.netlify/functions/:fn',
  express.raw({ type: '*/*', limit: '2mb' }),
  async (req, res) => {
    const fnName = String(req.params.fn || '');
    if (!/^[a-z0-9-]+$/i.test(fnName)) {
      return res.status(404).json({ error: 'Function not found' });
    }
    const fnPath = path.join(FUNCTIONS_DIR, `${fnName}.js`);
    if (!fs.existsSync(fnPath)) {
      return res.status(404).json({ error: `Function ${fnName} not found` });
    }

    try {
      const mod = require(fnPath);
      if (typeof mod.handler !== 'function') {
        return res.status(500).json({ error: `Invalid handler in ${fnName}` });
      }
      const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : '';
      const event = {
        httpMethod: req.method,
        headers: req.headers,
        queryStringParameters: req.query || {},
        path: req.path,
        body: rawBody || null,
        isBase64Encoded: false
      };
      const result = await mod.handler(event, {});
      const statusCode = (result && result.statusCode) || 200;
      const headers = (result && result.headers) || {};
      for (const [k, v] of Object.entries(headers)) {
        if (v !== undefined) res.setHeader(k, v);
      }
      return res.status(statusCode).send(result && result.body != null ? result.body : '');
    } catch (err) {
      console.error(`[Function ${fnName}] error:`, err);
      return res.status(500).json({ error: err.message || 'Internal Server Error' });
    }
  }
);

// Serve static site from repository root
app.use(express.static(ROOT_DIR, {
  extensions: ['html'],
  index: 'index.html'
}));

// Fallback 404
app.use((_req, res) => {
  send404(res);
});

app.listen(PORT, HOST, () => {
  console.log(`DE LAW Electrical & Rewinding Engineering Services server listening on http://${HOST}:${PORT}`);
});
