import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';

const { values } = parseArgs({
  options: { port: { type: 'string' }, base: { type: 'string' }, dir: { type: 'string' } },
});
const port = Number(values.port ?? 4173);
const base = values.base ?? '/';
const root = resolve(values.dir ?? 'dist');
if (!/^\/(?:[\w-]+\/)*$/.test(base)) throw new Error('Base must start and end with a slash');
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.ics': 'text/calendar; charset=utf-8',
};

createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (!pathname.startsWith(base)) throw new Error('Outside base path');
    const localPath = pathname.slice(base.length);
    const file = resolve(root, localPath || 'index.html');
    if (!file.startsWith(root + sep)) throw new Error('Outside preview directory');
    const info = await stat(file);
    if (!info.isFile()) throw new Error('File missing');
    response.writeHead(200, {
      'Content-Type': types[extname(file)] ?? 'application/octet-stream',
      'Content-Length': info.size,
      'X-Content-Type-Options': 'nosniff',
    });
    if (request.method === 'HEAD') response.end();
    else createReadStream(file).on('error', () => response.destroy()).pipe(response);
  } catch {
    response.writeHead(404).end('Not found');
  }
}).listen(port, '127.0.0.1', () => console.log(`Preview at http://127.0.0.1:${port}${base}`));
