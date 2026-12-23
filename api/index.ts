import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApp } from '../server.ts';

let appPromise: ReturnType<typeof createApp> | null = null;

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    if (!appPromise) {
      appPromise = createApp();
    }
    const app = await appPromise;
    await new Promise<void>((resolve, reject) => {
      res.once('finish', resolve);
      res.once('close', resolve);
      app(
        req as unknown as Parameters<typeof app>[0],
        res as unknown as Parameters<typeof app>[1],
        (err?: unknown) => {
          if (err) reject(err);
          else resolve();
        },
      );
    });
  } catch (err) {
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          error: err instanceof Error ? err.message : 'Server initialization error.',
        }),
      );
    }
  }
}
