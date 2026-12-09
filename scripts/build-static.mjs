// Builds the app as a plain static site into `out/`.
// Sets STATIC_EXPORT=1 (read by next.config.mjs) in a cross-platform way so we
// don't need `cross-env`. Used for hosts that can't run a Next.js server.
import { spawn } from 'node:child_process'

const child = spawn('next', ['build'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: { ...process.env, STATIC_EXPORT: '1' },
})

child.on('exit', (code, signal) => {
  if (signal) {
    console.error(`build:static terminated by ${signal}`)
    process.exit(1)
  }
  process.exit(code ?? 1)
})
