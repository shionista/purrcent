export type Limit = { kind: string; percentUsed: number; resetsAt?: string }

declare module 'claude-code' {
  interface PluginState {
    'purrcent': { limits: Limit[]; now: number; isStretching: boolean }
  }
}
