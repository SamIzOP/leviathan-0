import { defineConfig } from 'vite';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
// Lets a second checkout run beside this one: PORT is its game server.
const api = `localhost:${process.env.PORT ?? 3000}`;
export default defineConfig({
  plugins: [
    {
      // Exported forge models are optional overrides: ship only those the asset
      // manifest names. The files under public/ stay as they are.
      name: 'trim-optional-models',
      apply: 'build',
      async closeBundle() {
        const dir = resolve('dist/assets/models/generated');
        const manifest = await readFile('dist/asset-manifest.json', 'utf8');
        for (const name of await readdir(dir).catch(() => []))
          if (!manifest.includes(`/assets/models/generated/${name}"`))
            await rm(resolve(dir, name));
      },
    },
    {
      name: 'world-perf-report',
      configureServer(server) {
        server.middlewares.use('/__world-perf', (req, res) => {
          if (req.method !== 'POST') {
            res.statusCode = 405;
            res.end();
            return;
          }
          let body = '';
          req.on('data', (chunk: Buffer) => {
            body += chunk.toString();
            if (body.length > 16384) req.destroy();
          });
          req.on('end', () => {
            void (async () => {
              try {
                const report = JSON.parse(body);
                if (
                  !['LOW', 'MEDIUM', 'HIGH'].includes(report.preset) ||
                  !Number.isFinite(report.averageMs)
                )
                  throw new Error('Invalid report');
                const dir = resolve('../../docs/perf');
                await mkdir(dir, { recursive: true });
                await writeFile(
                  resolve(dir, report.preset.toLowerCase() + '.json'),
                  JSON.stringify(report, null, 2),
                );
                res.statusCode = 204;
                res.end();
              } catch {
                res.statusCode = 400;
                res.end();
              }
            })();
          });
        });
      },
    },
  ],
  server: {
    proxy: {
      '/ws': { target: `ws://${api}`, ws: true },
      '/health': `http://${api}`,
    },
  },
});
