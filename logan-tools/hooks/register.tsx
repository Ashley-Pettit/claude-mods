import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Route, Routes, TestRun } from '../types'
import { CYAN } from './hud'
import { READOUT, strip } from './list-art'
import type { Readout } from './list-art'
import { routerSvg } from './router-art'
import { LOGAN_TOOLS } from './tools'

// Counts launches. Each one redraws the picker, which puts it back on its
// prompt, so picking the same tool twice in a row opens it twice.
const opens = atom({ plugin: 'logan-tools', key: 'opens' } as const, 0)
// The router's settings, by app name; kept in the store across sessions.
const routes = atom({ plugin: 'logan-tools', key: 'routes' } as const, {} as Routes)
// The app the tests are shown for, by name.
const picked = atom({ plugin: 'logan-tools', key: 'picked' } as const, LOGAN_TOOLS[0]?.name ?? '')

const PROMPT = 'none'
const ROUTER = 'logan-router'
const TITLE = 'Rapid deployment router'
const STORE_KEY = 'routes'
// The AI Playground mod's slash command (the self-improve plugin), which its button in the band runs.
const IMPROVE = 'improve'
// The tool Claude reports a test run's outcome with.
const RECORD_TOOL = 'mcp__logan-tools__record_test_result'
// Colours that read on a light pane and a dark one.
const ON_COLOUR = '#16a34a'
const FAIL_COLOUR = '#dc2626'
const WARN_COLOUR = '#d97706'
// The width of one switch's column, in cells, the same in the heading and every row.
const COLUMN = 6
// About how wide a cell is drawn in the desktop app, in pixels: what an app's strip is sized by.
const CELL_PX = 8.4
// A sliver of empty space under the launcher row, so its words don't sit on
// the prompt's edge: a few pixels, where a whole row of cells would be too much.
const GAP = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 3" width="1440" height="9"></svg>`
// How far the launcher row is pulled up into the band's own top padding, in
// rows: the row adds no space above itself, so taking that space back means a
// negative margin. Not on the terminal, where a part of a row can't be drawn.
const LIFT = -0.4
// A light switched on, and one switched off.
const LIT = '🟢'
const UNLIT = '⚪'

const TOOL_OPTIONS = [
  { value: PROMPT, label: 'Open a tool…' },
  ...LOGAN_TOOLS.map(t => ({ value: t.name, label: t.name })),
]

// An app nobody has routed: dev and prod both on, as new work is, and its padlock open.
const UNROUTED: Route = { dev: true, prod: true, locked: false }

const isRoute = (value: unknown): value is { dev: boolean; prod: boolean } & Record<string, unknown> =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as Record<string, unknown>).dev === 'boolean' &&
  typeof (value as Record<string, unknown>).prod === 'boolean'

// A saved test run, or undefined when there is none worth keeping.
const testRun = (value: unknown): TestRun | undefined => {
  if (typeof value !== 'object' || value === null) return undefined
  const { state, summary } = value as Record<string, unknown>
  if (state !== 'running' && state !== 'passed' && state !== 'failed') return undefined
  return { state, summary: typeof summary === 'string' ? summary : '' }
}

// The router as the store holds it: what any session last set. Anything an
// older version kept beside these (its experiment settings) is left behind.
const stored = async ($: EngineInterface): Promise<Routes> => {
  const saved = await $.store.get(STORE_KEY)
  if (typeof saved !== 'object' || saved === null) return {}
  const kept: Routes = {}
  for (const [name, route] of Object.entries(saved)) {
    if (!isRoute(route)) continue
    kept[name] = { dev: route.dev, prod: route.prod, locked: route.locked === true, tests: testRun(route.tests) }
  }
  return kept
}

// Brings this session's copy of the router up to date with the store.
const reload = async ($: EngineInterface) => {
  const saved = await stored($)
  await update($, routes, () => saved)
}

// Changes one app's route, here and in the store.
const setRoute = async ($: EngineInterface, name: string, change: Partial<Route>) => {
  await update($, routes, all => ({ ...all, [name]: { ...(all[name] ?? UNROUTED), ...change } }))
  await $.store.set(STORE_KEY, await read($, routes))
}

const appNamed = (name: unknown) => LOGAN_TOOLS.find(t => t.name.toLowerCase() === String(name ?? '').trim().toLowerCase())

const openRouter = ($: EngineInterface) => $.ui.open({ id: ROUTER, title: TITLE })

// Where an app's changes go without asking, in words.
const where = (route: Route) =>
  route.dev && route.prod ? 'dev and prod' : route.dev ? 'dev only' : route.prod ? 'prod only' : 'nowhere'

// What Claude is told on every prompt: where each app's changes are to be
// pushed without asking, and where it must ask first.
export const briefing = (saved: Routes) => {
  const groups = { 'dev only': [] as string[], 'prod only': [] as string[], nowhere: [] as string[] }
  for (const t of LOGAN_TOOLS) {
    const to = where(saved[t.name] ?? UNROUTED)
    if (to !== 'dev and prod') groups[to].push(`${t.name} (${t.url})`)
  }
  const exceptions = [
    groups['dev only'].length > 0 ? `DEV ONLY (ask Ash before touching prod): ${groups['dev only'].join('; ')}` : '',
    groups['prod only'].length > 0 ? `PROD ONLY (ask Ash before touching dev): ${groups['prod only'].join('; ')}` : '',
    groups.nowhere.length > 0 ? `NO automatic deployment (ask Ash before deploying anywhere): ${groups.nowhere.join('; ')}` : '',
  ].filter(line => line !== '')

  return (
    `Ash's Rapid deployment router sets, for each Logan AI app, whether changes go to dev and to prod without asking. ` +
    `When you change one of these apps, deploy or push the change to dev and prod wherever that destination is switched on for it, without asking, ` +
    `and never to one that is switched off without asking Ash first. ` +
    (exceptions.length === 0
      ? `Every app is currently routed to both dev and prod.`
      : `Routed to both dev and prod: every app not listed here. ${exceptions.join('. ')}.`)
  )
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const started = await next(e)
    await $.command.register({
      name: 'router',
      description: 'Open the Rapid deployment router: dev and prod for each Logan AI app',
    })
    await $.tool.register({
      name: 'record_test_result',
      description:
        "Records the outcome of a test run on the dev version of one of Ash's Logan AI apps, so the Run tests button in the Rapid deployment router turns green (passed) or red (failed). Call it once, after the tests have actually been run.",
      inputSchema: {
        type: 'object',
        properties: {
          app: { type: 'string', description: 'The app name exactly as the router lists it, e.g. "Ask Logan".' },
          passed: { type: 'boolean', description: 'True only if every test passed.' },
          summary: { type: 'string', description: 'One line: what was tested and what was found.' },
        },
        required: ['app', 'passed'],
      },
    })
    await reload($)
    return started
  })

  // Claude reports a test run here; the app's button shows the outcome.
  on('tool.call', { tool: 'mcp__logan-tools__record_test_result' }, async ($, e) => {
    const input = e as { app?: unknown; passed?: unknown; summary?: unknown }
    const app = appNamed(input.app)
    if (app === undefined || typeof input.passed !== 'boolean') {
      return { isError: true, result: `No such app, or no pass/fail given. The apps are: ${LOGAN_TOOLS.map(t => t.name).join(', ')}.` }
    }
    await reload($)
    await setRoute($, app.name, { tests: { state: input.passed ? 'passed' : 'failed', summary: typeof input.summary === 'string' ? input.summary : '' } })
    return { result: `Recorded: ${app.name} tests ${input.passed ? 'passed' : 'failed'}.` }
  })

  on('command.run', { command: 'router' }, async $ => {
    // Another session may have changed the settings since this one started.
    await reload($)
    await openRouter($)
    return { text: `${TITLE} opened.` }
  })

  // Read from the store, so a setting made in any session counts in this one.
  on('prompt.submit', async ($, e, next) => {
    const note = briefing(await stored($))
    return next({ ...e, context: [...(e.context ?? []), note] })
    // A fault in the router must never hold a prompt back.
  }).catch(($, e, next) => next(e))

  // A launcher row under whatever the other mods draw in the band (the ship, the health card).
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const below = await next(e)
    if (e.props.hasSurvey) return below

    const elements = $.ui.resolve(e)
    // The mobile app draws no picker. Chosen by the surface, not only by what
    // the element table lists.
    if (e.surface === 'mobile' || !('Select' in elements)) return below
    const { Box, Button, Select, Text } = elements

    await read($, opens)

    // Picking a tool opens it at once in the default browser (Windows' URL
    // handler, no shell).
    const launch = (value: string) => {
      const tool = LOGAN_TOOLS.find(t => t.name === value)
      if (tool === undefined) return
      $.process
        .run(['rundll32', 'url.dll,FileProtocolHandler', tool.url], { timeoutMs: 10000 })
        .catch(() => $.ui.toast(`Couldn't open ${tool.name}: ${tool.url}`))
      void update($, opens, n => n + 1)
    }

    // AI Playground is a mod of its own: its button here runs that mod's /improve.
    const openImprove = async () => {
      try {
        await $.command.run({ command: IMPROVE })
      } catch {
        $.ui.toast(`AI Playground isn't loaded in this chat. Start a new chat, then type /${IMPROVE}.`)
      }
    }

    // Tucked at the right of the band: the launcher, the way into the router,
    // and the way into AI Playground.
    return (
      <Box flexDirection="column">
        {below}
        <Box marginTop={e.surface === 'terminal' ? 0 : LIFT} gap={1} alignItems="center" justifyContent="flex-end">
          <Select key="logan-tool" options={TOOL_OPTIONS} value={PROMPT} onSelect={launch} />
          <Button key="logan-router" label="Router" onPress={() => void openRouter($)}>
            <Text color="claude">⇄</Text> Router
          </Button>
          <Button key="logan-improve" label="AI Playground" onPress={openImprove}>
            <Text color="claude">✦</Text> AI Playground
          </Button>
        </Box>
        {e.surface !== 'terminal' && 'Svg' in elements ? <elements.Svg key="logan-gap" source={GAP} alt="" /> : null}
      </Box>
    )
  })

  // The panel: each app's Dev and Prod lights and its padlock, and the test runs.
  on('ui.render', { component: 'Pane', requestId: ROUTER }, async ($, e) => {
    const elements = $.ui.resolve(e)
    const { Box, Button, Link, Text } = elements
    const saved = await read($, routes)
    const routeOf = (name: string) => saved[name] ?? UNROUTED
    const all = LOGAN_TOOLS.map(t => routeOf(t.name))
    const routing = {
      apps: all.length,
      dev: all.filter(route => route.dev).length,
      prod: all.filter(route => route.prod).length,
      locked: all.filter(route => route.locked).length,
    }
    const name = await read($, picked)
    const app = LOGAN_TOOLS.find(t => t.name === name) ?? LOGAN_TOOLS[0]
    if (app === undefined) return <Text dimColor>No apps to route.</Text>
    const route = routeOf(app.name)

    const current = async (app: string) => (await read($, routes))[app] ?? UNROUTED
    const toggleDev = (app: string) => async () => setRoute($, app, { dev: !(await current(app)).dev })
    const toggleLock = (app: string) => async () => setRoute($, app, { locked: !(await current(app)).locked })
    // The padlock guards the Prod light: while it is locked the light stays as it is.
    const toggleProd = (app: string) => async () => {
      const now = await current(app)
      if (now.locked) {
        $.ui.toast(`${app}: unlock the padlock before changing Prod`)
        return
      }
      await setRoute($, app, { prod: !now.prod })
    }
    // Asks Claude, in this chat, to test the app's dev version and record the outcome.
    const runTests = async () => {
      const name = (await read($, picked)) || app.name
      const url = LOGAN_TOOLS.find(t => t.name === name)?.url ?? ''
      await setRoute($, name, { tests: { state: 'running', summary: '' } })
      await $.prompt.submit({
        text:
          `Run the tests for the dev version of the Logan AI app "${name}" (its published artifact is ${url}). ` +
          `When you know the outcome, record it with the ${RECORD_TOOL} tool: the app name, passed true or false, and a one-line summary. ` +
          `If you cannot find a dev version or any tests for it, do not guess: record passed false with that as the summary, and tell me what is missing.`,
      })
    }

    const tests =
      route.tests === undefined
        ? { text: '▶ Run tests', colour: undefined }
        : route.tests.state === 'passed'
          ? { text: '✓ Tests passed', colour: ON_COLOUR }
          : route.tests.state === 'failed'
            ? { text: '✗ Tests failed', colour: FAIL_COLOUR }
            : { text: 'Testing…', colour: WARN_COLOUR }
    const hasArt = e.surface !== 'terminal' && 'Svg' in elements
    // One switch: a green circle when it is on, a white one when it is off.
    // The circle is the button's whole label, and an emoji, because the
    // desktop app draws a button's label and gives an emoji its own colour.
    const light = (key: string, isOn: boolean, onPress: () => Promise<void>, isHeld = false) => (
      <Box width={COLUMN} justifyContent="center">
        <Button key={key} label={isOn ? LIT : UNLIT} dimColor={isHeld} onPress={onPress} />
      </Box>
    )
    const heading = (text: string) => (
      <Box width={COLUMN} justifyContent="center">
        <Text bold color={CYAN}>{text}</Text>
      </Box>
    )
    // An app's place in its row: a drawn strip where the surface draws one
    // (its name and a readout), its plain name where not. `cells` is the room
    // the row leaves it once its switches and link are seated.
    const place = (key: string, name: string, cells: number, readout?: Readout) => (
      <Box width={cells}>
        {hasArt && 'Svg' in elements ? (
          <elements.Svg
            key={key}
            source={strip(name, cells * CELL_PX, CYAN, readout)}
            alt={readout === undefined ? name : `${name}, ${readout.text.toLowerCase()}`}
            width={Math.round(cells * CELL_PX)}
          />
        ) : (
          <Text wrap="truncate-end">{readout === undefined ? name : `${name} · ${readout.text.toLowerCase()}`}</Text>
        )}
      </Box>
    )
    // The room a strip has: the pane's width less the row's switches, its link and the gaps between.
    const routeCells = Math.max(16, e.props.bodyColumns - (COLUMN * 3 + 3 + 5))

    return (
      <Box flexDirection="column" gap={1}>
        {hasArt && 'Svg' in elements ? (
          <elements.Svg
            key="router-art"
            source={routerSvg(routing)}
            alt={`Deployment router: ${routing.apps} apps, ${routing.dev} with dev on, ${routing.prod} with prod on, ${routing.locked} with prod locked.`}
          />
        ) : (
          <Text bold color="claude">◆ DEPLOYMENT ROUTER</Text>
        )}
        <Text bold color={WARN_COLOUR}>⚠ Warning: this will use your Claude tokens</Text>
        <Text dimColor>Green means Claude pushes there by itself. White means Claude asks first. Unlock an app's padlock to change its Prod light.</Text>
        <Box flexDirection="column">
          <Box alignItems="center" gap={1}>
            <Box width={routeCells}>
              <Text bold color={CYAN}>APP</Text>
            </Box>
            {heading('DEV')}
            {heading('PROD')}
            {heading('LOCK')}
          </Box>
          {LOGAN_TOOLS.map((t, i) => {
            const r = routeOf(t.name)
            const readout = r.tests === undefined ? undefined : READOUT[r.tests.state]
            return (
              <Box key={`row-${i}`} alignItems="center" gap={1}>
                {place(`strip-${i}`, t.name, routeCells, readout)}
                {light(`dev-${i}`, r.dev, toggleDev(t.name))}
                {light(`prod-${i}`, r.prod, toggleProd(t.name), r.locked)}
                <Box width={COLUMN} justifyContent="center">
                  <Button key={`lock-${i}`} label={r.locked ? '🔒' : '🔓'} dimColor={!r.locked} onPress={toggleLock(t.name)} />
                </Box>
                <Box width={3} justifyContent="center">
                  <Link key={`open-${i}`} href={t.url} label="↗" />
                </Box>
              </Box>
            )
          })}
        </Box>
        <Box flexDirection="column">
          <Text bold color={CYAN}>TESTS</Text>
          <Box gap={1} alignItems="center">
            {'Select' in elements ? (
              <elements.Select
                key="router-app"
                options={LOGAN_TOOLS.map(t => ({ value: t.name, label: t.name }))}
                value={app.name}
                onSelect={value => void update($, picked, () => value)}
              />
            ) : (
              <Text bold>{app.name}</Text>
            )}
            <Button key="router-tests" label={tests.text} onPress={runTests} />
          </Box>
          {route.tests !== undefined && route.tests.summary !== '' ? <Text dimColor>{route.tests.summary}</Text> : null}
        </Box>
      </Box>
    )
  })
}
