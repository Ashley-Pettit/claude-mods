// What Claude has been asked to do from the panel and has not finished:
// nothing, the first set-up, or the requests waiting in the dashboard.
export type Busy = 'idle' | 'setup' | 'requests'

declare module 'claude-code' {
  interface PluginState {
    'self-improve': {
      // The url of the person's dashboard, a private artifact; '' until it has been made.
      dashboard: string
      // How many requests wait in the dashboard for Claude; -1 when the panel cannot see them.
      waiting: number
      busy: Busy
    }
  }
  // The one thing Claude reports to the panel: where the dashboard is.
  interface McpToolInputs {
    'mcp__self-improve__set_dashboard': { url: string }
  }
}
