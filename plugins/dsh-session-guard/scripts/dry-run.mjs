// Dry-run probe over the real sessions root. READ-ONLY: never renames anything.
// Usage: node scripts/dry-run.mjs [sessionsRoot]
import path from 'node:path'
import os from 'node:os'
import { readdir, stat } from 'node:fs/promises'
import { probeArtifact } from '../src/probe.js'

const root = process.argv[2] || path.join(os.homedir(), '.dsh', 'sessions')
let scanned = 0
const failures = []
const projects = await readdir(root, { withFileTypes: true })
for (const project of projects) {
  if (!project.isDirectory()) continue
  let sessions
  try {
    sessions = await readdir(path.join(root, project.name), { withFileTypes: true })
  } catch {
    continue
  }
  for (const session of sessions) {
    if (!session.isDirectory()) continue
    const dir = path.join(root, project.name, session.name)
    for (const filename of ['session.jsonl.zstd', 'session.jsonl']) {
      const artifact = path.join(dir, filename)
      let exists = true
      try {
        await stat(artifact)
      } catch {
        exists = false
      }
      if (!exists) continue
      scanned += 1
      const probe = await probeArtifact(artifact)
      if (!probe.ok) failures.push({ artifact, reason: probe.reason })
    }
  }
}
console.log(JSON.stringify({ root, scanned, failures }, null, 2))
