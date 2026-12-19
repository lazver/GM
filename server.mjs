#!/usr/bin/env node
/* ============================================================
   server.mjs — локальный сервер сайта LAZER (без зависимостей)

   Запуск:  node server.mjs   →  http://localhost:8080
   Отдаёт файлы сайта и на каждый запрос Database/db.json
   заново сканирует папку Database/Game — версии, фото и кнопки
   скачивания подхватываются сразу, без пересборки.
   ============================================================ */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDb } from './tools/build-db.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 8080;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2'
};

function send(res, status, type, body) {
  res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' });
  res.end(body);
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'text/plain; charset=utf-8', 'Method Not Allowed');
  const head = req.method === 'HEAD';

  let rel;
  try {
    rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch (e) {
    return send(res, 400, 'text/plain; charset=utf-8', 'Bad Request');
  }
  if (rel === '/') rel = '/Index.html';

  // база собирается на лету: добавили версию или фото — обновили страницу
  if (rel === '/Database/db.json') {
    try {
      const db = buildDb({ write: false });
      return send(res, 200, MIME['.json'], head ? undefined : JSON.stringify(db));
    } catch (err) {
      return send(res, 500, MIME['.json'], JSON.stringify({ error: String(err && err.message || err) }));
    }
  }

  const file = path.resolve(ROOT, '.' + rel);
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return send(res, 403, 'text/plain; charset=utf-8', 'Forbidden');

  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, 'text/plain; charset=utf-8', 'Not Found');
    res.writeHead(200, {
      'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'content-length': st.size,
      'cache-control': 'no-store'
    });
    if (head) return res.end();
    fs.createReadStream(file).pipe(res);
  });
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Порт ${PORT} занят. Запустите с другим портом: PORT=8081 node server.mjs`);
  } else {
    console.error(err.message);
  }
  process.exit(1);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`LAZER запущен: http://localhost:${PORT}`);
  console.log('База Database/Game читается на лету — пересборка не нужна.');
});
