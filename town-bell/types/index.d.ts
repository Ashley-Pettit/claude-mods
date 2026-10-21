// The bell as it is ringing: the command that failed and when it rang, or null when quiet.
export type Alarm = { what: string; at: number } | null

declare module 'claude-code' {
  interface PluginState {
    'town-bell': { alarm: Alarm }
  }
}
