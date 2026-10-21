import type { On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'

import { routine, setup, work } from './brief'

// The panel as the engine hands it to a ui.render hook.
const PANE = {
  title: 'Self improve',
  isFocused: true,
  bodyColumns: 52,
  placement: 'dock',
  scroll: { offset: 0, bodyRows: 40 },
  view: {},
} as const

const panel = { plugin: 'self-improve', surface: 'desktop', component: 'Pane', requestId: 'self-improve', props: PANE } as const

const DASHBOARD = 'https://claude.ai/artifact/DDDDDDDDDDDDDDDDDDDDDD'
const IMPROVE = { command: 'improve', args: '', origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 100 } } as const
const PLACES = { page: 'C:/mods/self-improve/dashboard/index.html', shots: 'C:/mods/self-improve/.shots' }

// Stands for the session: records each prompt the panel sends to Claude.
const session = (on: On) => {
  const prompts: string[] = []
  on('prompt.submit', ($, e) => {
    prompts.push(e.text)
    return { text: e.text }
  })
  return prompts
}

// Stands for the host: records each program the panel asks it to run, and lets panes open.
const host = (on: On) => {
  const ran: (readonly string[])[] = []
  on('process.run', ($, e) => {
    ran.push(e.argv)
    return { value: { exitCode: 0, stdout: '', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }
  })
  on('ui.open', () => ({ value: { isPlaced: true } }) as never)
  return ran
}

// Stands for the dashboard's database: how many requests are queued there, as the ArtifactData tool says it.
const database = (on: On) => {
  const held = { queued: 0, isDown: false, reads: 0 }
  on('tool.call', { tool: 'ArtifactData' }, () => {
    held.reads += 1
    if (held.isDown) return { isError: true, result: 'not reachable' } as never
    const said = held.queued === 0 ? 'No documents matched in collection "requests".' : `${held.queued} document${held.queued === 1 ? '' : 's'} from collection "requests":\n{"id":"r1","data":{"state":"queued"}}`
    return { result: said } as never
  })
  return held
}

// Stands for Claude's own artifact pane: records each artifact it is asked to show, or refuses to show any.
const viewer = (on: On) => {
  const held = { shown: [] as string[], isRefusing: false }
  on('tool.call', { tool: 'Artifact' }, ($, e) => {
    if (held.isRefusing) return { isError: true, result: 'cannot show it here' } as never
    held.shown.push(String((e as { url?: unknown }).url))
    return { result: 'shown' } as never
  })
  return held
}

const setDashboard = (url: string) => ({ tool: 'mcp__self-improve__set_dashboard', url }) as never

test('the first /improve asks Claude to set the dashboard up, and the panel says so', async ($, on) => {
  const clock = mock.clock(on)
  mock.store(on)
  const prompts = session(on)
  const ran = host(on)

  const ui = await $.ui.mount(panel)
  expect((await ui.find({ key: 'setup' }))?.text).toBe('Set up Self improve')

  await $.command.run(IMPROVE)
  // Asked a moment after the command returns, not during it.
  expect(prompts).toHaveLength(0)
  await clock.advance(250)

  expect(prompts).toHaveLength(1)
  expect(prompts[0]).toMatch(/Self improve: set me up/)
  expect(prompts[0]).toMatch(/publish the file .*dashboard\/index\.html as a NEW private artifact/)
  expect(prompts[0]).toMatch(/capabilities \{"db": \{\}, "user": \{\}, "assets": \{\}\}/)
  expect(prompts[0]).toMatch(/mcp__self-improve__set_dashboard/)
  expect(prompts[0]).toMatch(/taskId "self-improve", title "Self improve", cronExpression "7 \* \* \* \*"/)
  expect(await ui.find({ type: 'Text', text: 'Claude is setting it up in the chat' })).toBeDefined()
  // No dashboard yet, so nothing is opened in the browser.
  expect(ran).toHaveLength(0)
})

test('once Claude says where the dashboard is, the panel links to it and it is shown inside Claude', async ($, on) => {
  const clock = mock.clock(on)
  mock.store(on)
  const ran = host(on)
  database(on)
  const pane = viewer(on)

  const ui = await $.ui.mount(panel)
  const refused = await $.tool.call(setDashboard('https://example.com/not-an-artifact'))
  expect(refused.isError).toBe(true)

  await $.tool.call(setDashboard(DASHBOARD))
  await clock.advance(250)

  expect(await ui.find({ type: 'Link', text: 'Open your dashboard' })).toBeDefined()
  expect(await ui.find({ key: 'setup' })).toBeUndefined()
  expect(pane.shown).toHaveLength(1)
  expect(pane.shown[0]).toBe(DASHBOARD)
  // Shown inside Claude, so the browser is left alone.
  expect(ran).toHaveLength(0)
})

test('where Claude cannot show the dashboard itself, /improve opens it in the browser', async ($, on) => {
  const clock = mock.clock(on)
  mock.store(on, { dashboard: DASHBOARD })
  const ran = host(on)
  database(on)
  const pane = viewer(on)
  pane.isRefusing = true

  await $.command.run(IMPROVE)
  await clock.advance(250)

  expect(pane.shown).toHaveLength(0)
  expect(ran[0]?.at(-1)).toBe(DASHBOARD)
})

test('/improve shows the dashboard inside Claude, and requests pressed there are handed to Claude once', async ($, on) => {
  const clock = mock.clock(on)
  mock.store(on, { dashboard: DASHBOARD })
  const prompts = session(on)
  const ran = host(on)
  const db = database(on)
  const pane = viewer(on)

  const ui = await $.ui.mount(panel)
  await $.command.run(IMPROVE)

  await clock.advance(250)
  expect(pane.shown[0]).toBe(DASHBOARD)
  expect(ran).toHaveLength(0)
  expect(prompts).toHaveLength(0)
  expect(await ui.find({ type: 'Text', text: 'Nothing is waiting for Claude.' })).toBeDefined()

  // Something is pressed in the dashboard: the next look, half a minute on, hands it over.
  db.queued = 2
  await clock.advance(30_000)
  expect(prompts).toHaveLength(1)
  expect(prompts[0]).toMatch(/run the requests waiting in my dashboard/)
  expect(prompts[0]).toMatch(/ArtifactData tool, url https:\/\/claude\.ai\/artifact\/DDDDDDDDDDDDDDDDDDDDDD/)
  expect(await ui.find({ type: 'Text', text: 'Claude is working on your requests in this chat.' })).toBeDefined()

  // Still queued at the next look: not handed over a second time.
  await clock.advance(30_000)
  expect(prompts).toHaveLength(1)

  // Claude takes them (none queued any more), then a new one is pressed: that is handed over.
  db.queued = 0
  await clock.advance(30_000)
  expect(await ui.find({ type: 'Text', text: 'Nothing is waiting for Claude.' })).toBeDefined()
  db.queued = 1
  await clock.advance(30_000)
  expect(prompts).toHaveLength(2)
})

test('where the panel cannot read the dashboard, nothing is sent by itself and Run requests asks Claude', async ($, on) => {
  const clock = mock.clock(on)
  mock.store(on, { dashboard: DASHBOARD })
  const prompts = session(on)
  host(on)
  const db = database(on)
  db.isDown = true
  viewer(on)

  const ui = await $.ui.mount(panel)
  await $.command.run(IMPROVE)
  await clock.advance(60_000)

  expect(prompts).toHaveLength(0)
  expect(await ui.find({ type: 'Text', text: "This panel can't see your dashboard's requests from here" })).toBeDefined()

  await ui.press({ key: 'run' })
  expect(prompts).toHaveLength(1)
  expect(prompts[0]).toMatch(/run the requests waiting in my dashboard/)

  await ui.press({ key: 'stop-waiting' })
  expect(await ui.find({ key: 'stop-waiting' })).toBeUndefined()
})

test('a chat that never opened the panel does not watch the dashboard', async ($, on) => {
  const clock = mock.clock(on)
  mock.store(on, { dashboard: DASHBOARD })
  const prompts = session(on)
  host(on)
  const db = database(on)
  db.queued = 3

  await $.ui.mount(panel)
  await clock.advance(120_000)

  expect(db.reads).toBe(0)
  expect(prompts).toHaveLength(0)
})

test('the scheduled run stands alone: requests first, then only the apps switched on and due, and an original only on Immediate', () => {
  const asked = routine(DASHBOARD, PLACES)

  expect(asked).toMatch(/First, the requests\. Query "requests" where state is "queued"/)
  expect(asked).toMatch(/every app that is switched on \(mode "pick" or "immediate"\) and due/)
  expect(asked).toMatch(/cadence is "hourly" is due on every run/)
  expect(asked).toMatch(/cadence is "daily" is due when it is 9am or later here and its last_run_at is not today/)
  expect(asked).toMatch(/never change, republish or delete it in a pass, except in step 5 when the app's mode is "immediate"/)
  expect(asked).toMatch(/put the improvements made in this pass, and only those, into the live version/)
  expect(asked).toMatch(/live "in", applied "auto"/)
  expect(asked).toMatch(/publish a NEW private artifact with that title that is an exact working copy/)
  expect(asked).toMatch(/take two screenshots/)
  expect(asked).toMatch(/asset true/)
  // It needs none of the mod's own tools.
  expect(asked).not.toMatch(/mcp__self-improve__/)
})

test('a pass stops at its token budget, and an uploaded website is rebuilt as a live version and a copy', () => {
  const asked = work(DASHBOARD, PLACES)

  expect(asked).toMatch(/If the app's budget is over 0, keep a rough running count of the tokens this pass has used/)
  expect(asked).toMatch(/always make at least one: a pass that stops at 1, 2 or 3 this way is a whole pass/)
  expect(asked).toMatch(/last_run_stopped \("budget" if the budget stopped it, otherwise null\)/)

  expect(asked).toMatch(/kind "import": rebuild the uploaded website named by import_id/)
  expect(asked).toMatch(/paths \(the asset ids from files, up to 256 a call\)/)
  expect(asked).toMatch(/Never invent content and never drop a page/)
  expect(asked).toMatch(/one titled the import's name, which is now my live version, and an exact copy titled the name followed by " · AI experimental"/)
  expect(asked).toMatch(/Never delete the uploaded files/)
})

test('a cherry-pick changes one version only, and set-up never publishes a second dashboard', () => {
  const asked = work(DASHBOARD, PLACES)
  expect(asked).toMatch(/target "live": the live version is the app's own artifact/)
  expect(asked).toMatch(/target "dev": the dev version is the app's dev_url artifact/)
  expect(asked).toMatch(/never touch the live version/)
  expect(asked).toMatch(/Change that one version only/)

  const first = setup(PLACES)
  expect(first).toMatch(/If there is one, use it and publish nothing/)
  expect(first).toMatch(/DASHBOARD_URL replaced by the dashboard's url everywhere/)
  expect(first).toMatch(/Never delete a document, and never change auto/)
})
