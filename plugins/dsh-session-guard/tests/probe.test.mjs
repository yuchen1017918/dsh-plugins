import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, writeFile, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { zstdCompressSync } from 'node:zlib'
import { probeArtifact, readFirstZstdFrame } from '../src/probe.js'

const HEADER_LINE = JSON.stringify({ type: 'header', id: 'session-abc-123', version: 0 })

test('zstd artifact with a header first line probes ok', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'dsh-session-guard-probe-'))
  const file = path.join(dir, 'session.jsonl.zstd')
  await writeFile(file, zstdCompressSync(Buffer.from(HEADER_LINE + '\n' + JSON.stringify({ seq: 1 }) + '\n')))
  const result = await probeArtifact(file)
  assert.equal(result.ok, true)
  assert.equal(result.line, HEADER_LINE)
})

test('zstd artifact with garbage first line probes not-ok', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'dsh-session-guard-probe-'))
  const file = path.join(dir, 'session.jsonl.zstd')
  await writeFile(file, zstdCompressSync(Buffer.from('not json at all\n')))
  const result = await probeArtifact(file)
  assert.equal(result.ok, false)
  assert.match(result.reason, /json/)
})

test('truncated zstd frame probes not-ok', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'dsh-session-guard-probe-'))
  const file = path.join(dir, 'session.jsonl.zstd')
  const full = zstdCompressSync(Buffer.from(HEADER_LINE + '\n'))
  await writeFile(file, full.subarray(0, Math.floor(full.length / 2)))
  const result = await probeArtifact(file)
  assert.equal(result.ok, false)
  assert.match(result.reason, /read-or-decode-failed/)
})

test('plain jsonl artifact with header probes ok', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'dsh-session-guard-probe-'))
  const file = path.join(dir, 'session.jsonl')
  await writeFile(file, HEADER_LINE + '\n' + JSON.stringify({ seq: 1 }) + '\n')
  const result = await probeArtifact(file)
  assert.equal(result.ok, true)
})

test('plain jsonl with non-header JSON probes not-ok', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'dsh-session-guard-probe-'))
  const file = path.join(dir, 'session.jsonl')
  await writeFile(file, JSON.stringify({ foo: 1 }) + '\n')
  const result = await probeArtifact(file)
  assert.equal(result.ok, false)
  assert.match(result.reason, /header/)
})

test('missing file probes not-ok', async () => {
  const result = await probeArtifact('/nonexistent/session.jsonl')
  assert.equal(result.ok, false)
  assert.match(result.reason, /read-or-decode-failed/)
})

test('empty first frame probes not-ok', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'dsh-session-guard-probe-'))
  const file = path.join(dir, 'session.jsonl.zstd')
  await writeFile(file, zstdCompressSync(Buffer.from('\n')))
  const result = await probeArtifact(file)
  assert.equal(result.ok, false)
  assert.match(result.reason, /empty/)
})

test('readFirstZstdFrame decodes concatenated frames prefix', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'dsh-session-guard-probe-'))
  const file = path.join(dir, 'x.zstd')
  await writeFile(file, Buffer.concat([
    zstdCompressSync(Buffer.from('first-frame\n')),
    zstdCompressSync(Buffer.from('second-frame\n')),
  ]))
  const text = await readFirstZstdFrame(file)
  assert.match(text, /first-frame/)
})

test('probe cap is respected for oversized files', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'dsh-session-guard-probe-'))
  const file = path.join(dir, 'session.jsonl')
  // A >cap jsonl whose first line is still valid: probe must succeed anyway.
  const big = HEADER_LINE + '\n' + 'x'.repeat(400000) + '\n'
  await writeFile(file, big)
  const result = await probeArtifact(file, 1024)
  assert.equal(result.ok, true)
  const raw = await readFile(file, 'utf8')
  assert.equal(raw.length, big.length)
})
