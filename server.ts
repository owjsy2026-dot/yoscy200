import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import JSZip from 'jszip';
import { createServer as createViteServer } from 'vite';

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = process.cwd();
const IS_PROD = process.env.NODE_ENV === 'production';

// Strict allowlist of root files and directories safe to bundle in the GitHub-ready ZIP export.
const EXPORT_ROOT_FILES = [
  '.env.example',
  '.gitignore',
  'README.md',
  'eslint.config.js',
  'firebase-applet-config.json',
  'firebase-blueprint.json',
  'firestore.rules',
  'index.html',
  'metadata.json',
  'package.json',
  'security_spec.md',
  'server.ts',
  'tsconfig.json',
  'vite.config.ts',
];

const EXPORT_DIRS = ['src', '.github'];

const IGNORED_NAMES = new Set([
  'node_modules',
  'dist',
  '.git',
  '.env',
  '.env.local',
  '.DS_Store',
  'DRAFT_firestore.rules',
  'bun.lock',
]);

async function addDirectoryToZip(zip: JSZip, absDir: string, zipPrefix: string): Promise<void> {
  if (!fs.existsSync(absDir)) return;
  const entries = fs.readdirSync(absDir, { withFileTypes: true });
  for (const entry of entries) {
    if (IGNORED_NAMES.has(entry.name) || entry.name.startsWith('.env.')) {
      continue;
    }
    const fullPath = path.join(absDir, entry.name);
    const relZipPath = path.posix.join(zipPrefix, entry.name);
    if (entry.isDirectory()) {
      await addDirectoryToZip(zip, fullPath, relZipPath);
    } else if (entry.isFile()) {
      const content = fs.readFileSync(fullPath);
      zip.file(relZipPath, content);
    }
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', app: 'ynova-accounting' });
  });

  app.get('/api/export-zip', async (_req: Request, res: Response) => {
    try {
      const zip = new JSZip();

      for (const fileName of EXPORT_ROOT_FILES) {
        const fullPath = path.join(ROOT_DIR, fileName);
        if (fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
          zip.file(fileName, fs.readFileSync(fullPath));
        }
      }

      for (const dirName of EXPORT_DIRS) {
        await addDirectoryToZip(zip, path.join(ROOT_DIR, dirName), dirName);
      }

      const buffer = await zip.generateAsync({
        type: 'nodebuffer',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 },
      });

      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="ynova-accounting-app.zip"');
      res.setHeader('Content-Length', buffer.length.toString());
      res.send(buffer);
    } catch (error) {
      console.error('ZIP export error:', error);
      res.status(500).json({ error: 'تعذر تجهيز ملف ZIP حالياً' });
    }
  });

  const distDir = path.join(ROOT_DIR, 'dist');
  const distIndex = path.join(distDir, 'index.html');

  if (IS_PROD && fs.existsSync(distIndex)) {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(distIndex);
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`YNOVA Accounting server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
