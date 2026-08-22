/**
 * dsh-aqua-sync — host half.
 *
 * Serves two plain HTTP routes (no Typert, no zod):
 *   GET/PUT /aqua-sync/state  — JSON snapshot {settings, blobMarker, updatedAt}
 *   GET/PUT /aqua-sync/blob   — raw wallpaper video bytes (≤30MB)
 *
 * Data lands in $DSH_HOME/aqua-sync/{state.json, wallpaper.bin}.
 * Routes are registered on the webServer service; the auth gate (dsh-webui-auth)
 * protects them like every other page route, so only logged-in sessions pass.
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'

export const name = 'dsh-aqua-sync'
export const inject = ['webServer', 'fs']

const MAX_STATE = 6 * 1024 * 1024   // settings snapshot (may embed an image data URL)
const MAX_BLOB = 30 * 1024 * 1024   // wallpaper video blob

function dataDir() {
  const home = process.env.DSH_HOME || (homedir() + '/.dsh')
  const dir = join(home.replace(/\\/g, '/').replace(/\/+$/, ''), 'aqua-sync')
  try { mkdirSync(dir, { recursive: true }) } catch { /* read-only home: fail per-request */ }
  return dir
}
const statePath = () => join(dataDir(), 'state.json')
const blobPath = () => join(dataDir(), 'wallpaper.bin')

function readJsonBody(req, max) {
  return new Promise((resolve) => {
    const chunks = []
    let size = 0
    let done = false
    req.on('data', (c) => {
      if (done) return
      size += c.length
      if (size > max) {
        done = true
        resolve(null)
        req.destroy()
        return
      }
      chunks.push(c)
    })
    req.on('end', () => {
      if (done) return
      if (size === 0) { resolve({}); return }
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))) }
      catch { resolve(null) }
    })
    req.on('error', () => { if (!done) { done = true; resolve(null) } })
  })
}

function json(res, code, obj) {
  res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' })
  res.end(JSON.stringify(obj))
}

export async function apply(ctx) {
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/aqua-sync/state',
    handler: async (req, res) => {
      if (req.method === 'GET') {
        try {
          if (!existsSync(statePath())) { json(res, 404, { ok: false }); return }
          const raw = readFileSync(statePath())
          res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' })
          res.end(raw)
        } catch { json(res, 500, { ok: false }) }
        return
      }
      if (req.method === 'PUT') {
        const body = await readJsonBody(req, MAX_STATE + 1024)
        if (body === null || typeof body !== 'object' || body.settings === undefined) { json(res, 400, { ok: false }); return }
        try {
          const raw = JSON.stringify(body)
          if (Buffer.byteLength(raw) > MAX_STATE) { json(res, 413, { ok: false, error: 'state-too-large' }); return }
          writeFileSync(statePath(), raw, { mode: 0o600 })
          json(res, 200, { ok: true })
        } catch { json(res, 500, { ok: false }) }
        return
      }
      json(res, 405, { ok: false })
    }
  }), 'aqua-sync: state route')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/aqua-sync/blob',
    handler: async (req, res) => {
      if (req.method === 'GET') {
        try {
          if (!existsSync(blobPath())) { res.writeHead(404); res.end(); return }
          const buf = readFileSync(blobPath())
          res.writeHead(200, { 'content-type': 'application/octet-stream', 'cache-control': 'no-store' })
          res.end(buf)
        } catch { res.writeHead(500); res.end() }
        return
      }
      if (req.method === 'PUT') {
        const chunks = []
        let size = 0
        let overflow = false
        req.on('data', (c) => {
          if (overflow) return
          size += c.length
          if (size > MAX_BLOB) {
            overflow = true
            res.writeHead(413, { 'content-type': 'application/json' })
            res.end('{"ok":false,"error":"blob-too-large"}')
            req.destroy()
            return
          }
          chunks.push(c)
        })
        req.on('end', () => {
          if (overflow) return
          try {
            writeFileSync(blobPath(), Buffer.concat(chunks), { mode: 0o600 })
            json(res, 200, { ok: true })
          } catch { json(res, 500, { ok: false }) }
        })
        req.on('error', () => {})
        return
      }
      res.writeHead(405); res.end('{"ok":false}')
    }
  }), 'aqua-sync: blob route')
}
