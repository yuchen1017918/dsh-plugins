import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, writeFile, mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { ApprovalLedger, defaultLedgerPath } from '../src/ledger.js'

test('default path lives under the user .dsh directory', () => {
  assert.ok(defaultLedgerPath().endsWith(path.join('.dsh', 'approval-timeout', 'ledger.jsonl')))
})

test('record appends one JSON line and creates parent directories', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'dsh-approval-timeout-'))
  const filePath = path.join(dir, 'nested', 'ledger.jsonl')
  const ledger = new ApprovalLedger({ filePath })
  await ledger.record({ outcome: 'unavailable', toolName: 'bash', timeoutMs: 5000 })
  const text = await readFile(filePath, 'utf8')
  const lines = text.trimEnd().split('\n')
  assert.equal(lines.length, 1)
  const parsed = JSON.parse(lines[0])
  assert.equal(parsed.outcome, 'unavailable')
  assert.equal(parsed.toolName, 'bash')
  assert.equal(parsed.timeoutMs, 5000)
  assert.ok(typeof parsed.ts === 'string')
})

test('two records append in order', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'dsh-approval-timeout-'))
  const filePath = path.join(dir, 'ledger.jsonl')
  const ledger = new ApprovalLedger({ filePath })
  await ledger.record({ toolName: 'first' })
  await ledger.record({ toolName: 'second' })
  const text = await readFile(filePath, 'utf8')
  const lines = text.trimEnd().split('\n')
  assert.equal(lines.length, 2)
  assert.equal(JSON.parse(lines[0]).toolName, 'first')
  assert.equal(JSON.parse(lines[1]).toolName, 'second')
})

test('a failed write degrades to a warning instead of throwing', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'dsh-approval-timeout-'))
  // A FILE occupying the directory slot makes mkdir fail.
  const blocker = path.join(dir, 'blocked')
  await writeFile(blocker, 'x')
  const filePath = path.join(blocker, 'ledger.jsonl')
  const warnings = []
  const ledger = new ApprovalLedger({ filePath, logger: { warn: (m) => warnings.push(m) } })
  await ledger.record({ toolName: 'bash' })
  assert.equal(warnings.length >= 1, true)
  assert.match(warnings.join(' '), /ledger (directory setup|write) failed/)
})

test('invalid logger shape is tolerated', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'dsh-approval-timeout-'))
  const ledger = new ApprovalLedger({ filePath: path.join(dir, 'ledger.jsonl'), logger: null })
  await ledger.record({ toolName: 'bash' })
})
