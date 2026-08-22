/**
 * First-frame probe for JSONL session artifacts (plain and zstd).
 *
 * The JSONL backend's `list()` crashes the WHOLE list when a zstd artifact's
 * first frame fails to decode (`readFirstZstdLine`) or when its stored
 * identity check fails; a header line that fails to parse is silently
 * skipped. This probe mirrors the *cheap* part of that read: structural
 * frame-boundary scan (same algorithm as the backend's `scanZstdFrames`),
 * decode of the first frame only, then a header-line JSON check. Node's
 * built-in `node:zlib` zstd support keeps this zero-dependency.
 */

import { open, readFile } from 'node:fs/promises'
import { zstdDecompressSync } from 'node:zlib'

const ZSTD_MAGIC = 0xfd2fb528

/**
 * Locate the FIRST complete Zstandard frame in `content`.
 *
 * Structural scan without decompressing blocks, faithful to the backend's
 * `scanZstdFrames(buffer, 1)`: invalid magic or reserved bits reject, an EOF
 * inside the final frame yields `tornStart` instead of a frame.
 *
 * @param {Buffer} content bytes read so far.
 * @returns {{ frame?: { start: number, end: number }, tornStart?: number }}
 * @throws on structural corruption (invalid magic, reserved bits, reserved block type).
 */
export function scanFirstZstdFrame(content) {
  let offset = 0
  while (offset < content.length) {
    const start = offset
    if (content.length - offset < 4) return { tornStart: start }
    if (content.readUInt32LE(offset) !== ZSTD_MAGIC) {
      throw new Error(`corrupt Zstandard session log: invalid frame magic at byte ${offset}`)
    }
    offset += 4

    if (offset === content.length) return { tornStart: start }
    const descriptor = content.readUInt8(offset)
    offset += 1
    if ((descriptor & 0x18) !== 0) {
      throw new Error(`corrupt Zstandard session log: reserved frame-header bit at byte ${offset - 1}`)
    }

    const contentSizeFlag = descriptor >>> 6
    const singleSegment = (descriptor & 0x20) !== 0
    const checksum = (descriptor & 0x04) !== 0
    const dictionaryFlag = descriptor & 0x03
    const dictionaryBytes = dictionaryFlag === 3 ? 4 : dictionaryFlag
    const contentSizeBytes = contentSizeFlag === 0
      ? (singleSegment ? 1 : 0)
      : 1 << contentSizeFlag
    const remainingHeaderBytes = (singleSegment ? 0 : 1) + dictionaryBytes + contentSizeBytes
    if (content.length - offset < remainingHeaderBytes) return { tornStart: start }
    offset += remainingHeaderBytes

    for (;;) {
      if (content.length - offset < 3) return { tornStart: start }
      const blockHeader = content.readUIntLE(offset, 3)
      offset += 3
      const lastBlock = (blockHeader & 1) !== 0
      const blockType = (blockHeader >>> 1) & 0x03
      const blockSize = blockHeader >>> 3
      if (blockType === 0x03) {
        throw new Error(`corrupt Zstandard session log: reserved block type at byte ${offset - 3}`)
      }
      const payloadBytes = blockType === 0x01 ? 1 : blockSize
      if (content.length - offset < payloadBytes) return { tornStart: start }
      offset += payloadBytes
      if (lastBlock) break
    }

    if (checksum) {
      if (content.length - offset < 4) return { tornStart: start }
      offset += 4
    }
    return { frame: { start, end: offset } }
  }
  return {}
}

/**
 * Read an artifact incrementally and decode its FIRST zstd frame.
 *
 * @param {string} filePath absolute artifact path.
 * @param {number} maxProbeBytes hard read cap (default 262144).
 * @returns {Promise<string>} decompressed first-frame text.
 * @throws when the first frame is structurally corrupt, undecodable, or
 *   larger than the probe cap.
 */
export async function readFirstZstdFrame(filePath, maxProbeBytes = 262144) {
  const handle = await open(filePath, 'r')
  try {
    let content = Buffer.alloc(0)
    const chunk = Buffer.alloc(8192)
    for (;;) {
      const { bytesRead } = await handle.read(chunk, 0, chunk.length, null)
      if (bytesRead === 0) break
      content = Buffer.concat([content, chunk.subarray(0, bytesRead)])
      if (content.length > maxProbeBytes) {
        throw new Error('first frame exceeds probe cap')
      }
      const scan = scanFirstZstdFrame(content)
      if (scan.frame !== undefined) {
        return zstdDecompressSync(content.subarray(scan.frame.start, scan.frame.end)).toString('utf8')
      }
      // Torn first frame: keep reading until EOF or a structural error.
    }
    throw new Error('no complete zstd frame in artifact')
  } finally {
    await handle.close()
  }
}

/**
 * Result of probing one artifact.
 * @typedef {object} ProbeResult
 * @property {boolean} ok true when the first line parsed as header-like JSON.
 * @property {string} [line] the raw first line when `ok`.
 * @property {string} [reason] failure classification when not `ok`.
 */

/**
 * Probe one session artifact and classify it.
 *
 * @param {string} filePath absolute path to `session.jsonl` or `session.jsonl.zstd`.
 * @param {number} [maxProbeBytes] read cap.
 * @returns {Promise<ProbeResult>}
 */
export async function probeArtifact(filePath, maxProbeBytes = 262144) {
  let text
  try {
    const handle = await open(filePath, 'r')
    let head = Buffer.alloc(0)
    try {
      const chunk = Buffer.alloc(4)
      const { bytesRead } = await handle.read(chunk, 0, 4, 0)
      head = chunk.subarray(0, bytesRead)
    } finally {
      await handle.close()
    }
    if (head.length >= 4 && head.readUInt32LE(0) === ZSTD_MAGIC) {
      text = await readFirstZstdFrame(filePath, maxProbeBytes)
    } else {
      const raw = await readFile(filePath)
      text = raw.subarray(0, maxProbeBytes).toString('utf8')
    }
  } catch (error) {
    return { ok: false, reason: `read-or-decode-failed: ${error.message}` }
  }
  const firstLine = text.split('\n', 1)[0] ?? ''
  if (firstLine.trim() === '') return { ok: false, reason: 'empty-first-line' }
  try {
    const parsed = JSON.parse(firstLine)
    if (parsed && typeof parsed === 'object' && typeof parsed.id === 'string' && parsed.id.length > 0) {
      return { ok: true, line: firstLine }
    }
    return { ok: false, reason: 'first-line-not-header-json' }
  } catch {
    return { ok: false, reason: 'first-line-json-parse-failed' }
  }
}
