/** Minimal compile-time declarations for DSH packages supplied by the Host at runtime. */

declare module '@deepseek-ai/cordis' {
  export interface Context {
    effect<T>(factory: () => T | Promise<T>, label?: string): T
    on(name: string, listener: (...args: any[]) => any): () => void
    get(name: string): unknown
  }
}
