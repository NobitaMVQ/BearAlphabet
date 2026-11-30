import { defineConfig } from 'vite';

// A short label for the running build, so "which version is live?" has an answer.
// Cloudflare Workers Builds sets WORKERS_CI_COMMIT_SHA; locally it falls back to "dev".
const sha = (process.env.WORKERS_CI_COMMIT_SHA ?? '').slice(0, 7) || 'dev';
const stamp = `${sha} ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`;

export default defineConfig({ define: { __BUILD__: JSON.stringify(stamp) } });
