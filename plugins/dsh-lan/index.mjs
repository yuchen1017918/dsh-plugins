/**
 * dsh-lan — host plugin of the LAN overlay.
 *
 * Browsers expose `crypto.randomUUID` only in secure contexts (HTTPS or
 * localhost), so the Web UI served over plain HTTP to a LAN address has no
 * `randomUUID` and the client RPC loop dies at boot with
 * "crypto.randomUUID is not a function". The gap is the page's security
 * context, not any call site, so this plugin injects one classic inline
 * script as the first child of <head> through the webServer index tap (the
 * same seam the boot manifest uses): classic scripts execute during parsing,
 * before the deferred module bundles, and install a v4 generator on
 * Crypto.prototype backed by `crypto.getRandomValues`, which every context
 * exposes.
 * @module dsh-lan
 */

/** The injected page script: a no-op wherever `crypto.randomUUID` already exists. */
const SCRIPT = `<script>
(() => {
  if (typeof crypto === 'undefined' || typeof crypto.randomUUID === 'function') return
  Object.defineProperty(Crypto.prototype, 'randomUUID', {
    configurable: true,
    value: () => {
      const bytes = crypto.getRandomValues(new Uint8Array(16))
      bytes[6] = (bytes[6] & 0x0f) | 0x40
      bytes[8] = (bytes[8] & 0x3f) | 0x80
      const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
      return \`\${hex.slice(0, 8)}-\${hex.slice(8, 12)}-\${hex.slice(12, 16)}-\${hex.slice(16, 20)}-\${hex.slice(20)}\`
    },
  })
})()
</script>`

/** Stable Cordis plugin name. */
export const name = 'lan-secure-context'

/** The index tap lives on the webServer service. */
export const inject = ['webServer']

/**
 * Register the index transform; the fallback owner applies it to every
 * served index.html.
 * @param ctx - plugin context carrying the webServer service.
 */
export function apply(ctx) {
  ctx.effect(() => ctx.webServer.tapIndex((html) => {
    const head = html.indexOf('<head>')
    // Pages without <head> (test fixtures) still get read-before-shell order.
    return head === -1 ? SCRIPT + html : html.slice(0, head + 6) + SCRIPT + html.slice(head + 6)
  }), 'lan-secure-context: randomUUID polyfill index tap')
}
