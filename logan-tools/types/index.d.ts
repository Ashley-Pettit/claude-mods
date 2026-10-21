// The last test run on an app's dev version: under way, or how it came out.
export type TestRun = { state: 'running' | 'passed' | 'failed'; summary: string }
// One app's settings: whether Claude deploys to dev and to prod without
// asking; whether its padlock holds the Prod light as it is; and its last
// test run, if it has had one.
export type Route = {
  dev: boolean
  prod: boolean
  locked: boolean
  tests?: TestRun
}
// The router: each routed app's settings, by its name.
export type Routes = Record<string, Route>

declare module 'claude-code' {
  interface PluginState {
    'logan-tools': {
      // How many tools have been opened this session.
      opens: number
      routes: Routes
      // The app the router's tests are shown for, by name.
      picked: string
    }
  }
  // The tool Claude reports back to the router with.
  interface McpToolInputs {
    'mcp__logan-tools__record_test_result': { app: string; passed: boolean; summary?: string }
  }
}
