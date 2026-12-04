import { readFileSync, statSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WEB_DIR = path.resolve(__dirname, '..', 'web');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg'
};

function sendJson(res, status, data) {
  const payload = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(payload);
}

async function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 1024 * 1024) {
        reject(new Error('请求体过大。'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('无效的 JSON 请求体。'));
      }
    });
    req.on('error', reject);
  });
}

function serveStatic(reqPath, res) {
  const rel = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
  const resolved = path.resolve(WEB_DIR, rel);
  if (resolved !== WEB_DIR && !resolved.startsWith(WEB_DIR + path.sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }
  const st = statSync(resolved, { throwIfNoEntry: false });
  if (!st || !st.isFile()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }
  const ext = path.extname(resolved).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'Cache-Control': 'no-store'
  });
  res.end(readFileSync(resolved));
}

export function createParkingServer(engine, { host = '127.0.0.1', port = 4390 } = {}) {
  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`);
      const reqPath = url.pathname;

      if (reqPath === '/api/meta' && req.method === 'GET') {
        return sendJson(res, 200, engine.getMeta());
      }

      if (reqPath === '/api/workspaces' && req.method === 'GET') {
        return sendJson(res, 200, { workspaces: engine.listWorkspaces() });
      }

      if (reqPath === '/api/parking/state' && req.method === 'GET') {
        const cwd = url.searchParams.get('cwd') || '';
        const includeUnarchivedIdle = url.searchParams.get('includeIdle') === '1';
        return sendJson(res, 200, engine.getState(cwd, { includeUnarchivedIdle }));
      }

      if (reqPath === '/api/parking/file-bucket' && req.method === 'POST') {
        const data = await readJsonBody(req);
        const result = engine.moveInboxFile(data.cwd, data.name, data.bucket, {
          quarantineSecrets: data.quarantineSecrets !== false
        });
        return sendJson(res, 200, result);
      }

      if (reqPath === '/api/parking/dismiss-chats' && req.method === 'POST') {
        const data = await readJsonBody(req);
        const result = engine.dismissChats(data.cwd, data);
        return sendJson(res, 200, result);
      }

      if (reqPath === '/api/parking/curate-draft' && req.method === 'POST') {
        const data = await readJsonBody(req);
        const result = engine.writeCurationDraft(data.cwd, data.entries || {});
        return sendJson(res, 200, result);
      }

      if (reqPath === '/api/parking/init' && req.method === 'POST') {
        const data = await readJsonBody(req);
        const result = engine.initScaffold(data.cwd);
        return sendJson(res, result.ok ? 200 : 400, result);
      }

      if (reqPath === '/api/parking/vault-scan' && req.method === 'POST') {
        const data = await readJsonBody(req);
        const result = engine.vaultScan(data.cwd, { dryRun: data.dryRun !== false });
        return sendJson(res, 200, result);
      }

      if (reqPath === '/api/parking/export' && req.method === 'GET') {
        const cwd = url.searchParams.get('cwd') || '';
        const result = engine.exportReport(cwd);
        return sendJson(res, 200, result);
      }

      if (reqPath === '/api/demo/reset' && req.method === 'POST') {
        if (!engine.demoMode || !engine.demoStore) {
          return sendJson(res, 400, { error: '当前不在 Demo 沙盒模式。' });
        }
        return sendJson(res, 200, engine.demoStore.reset());
      }

      if (req.method === 'GET') {
        return serveStatic(reqPath, res);
      }

      return sendJson(res, 404, { error: '未知接口路径。' });
    } catch (err) {
      return sendJson(res, 400, { error: err?.message || String(err) });
    }
  });

  return {
    server,
    start() {
      return new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(port, host, () => {
          const addr = server.address();
          const actualPort = typeof addr === 'object' && addr ? addr.port : port;
          resolve({ host, port: actualPort, url: `http://${host}:${actualPort}` });
        });
      });
    },
    close() {
      return new Promise((resolve) => server.close(() => resolve()));
    }
  };
}
