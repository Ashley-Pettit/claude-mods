// The show as it plays: when it began and the turn it plays for (null for a
// preview /hack started), or null while the band is quiet.
export type Show = { at: number; turnId: string | null } | null

declare module 'claude-code' {
  interface PluginState {
    hackerman: { show: Show }
  }
}
