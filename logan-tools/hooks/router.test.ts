import type { On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'

// The router's pane as the engine hands it to a ui.render hook.
const PANE = {
  title: 'Rapid deployment router',
  isFocused: true,
  bodyColumns: 52,
  placement: 'dock',
  scroll: { offset: 0, bodyRows: 40 },
  view: {},
} as const

const router = { plugin: 'logan-tools', surface: 'desktop', component: 'Pane', requestId: 'logan-router', props: PANE } as const

// The rows the tests press: Ask Logan is first.
const ASK_LOGAN = 0
const CITY_PLANNER = 8

// A prompt as the person types it.
const prompt = (text: string) => ({ text, origin: { kind: 'composer' }, wait: false }) as never

// Stands for the session: records each prompt's text and the notes it arrives with.
const session = (on: On) => {
  const seen = { prompts: [] as string[], notes: [] as string[] }
  on('prompt.submit', ($, e) => {
    seen.prompts.push(e.text)
    seen.notes.push(...(e.context ?? []))
    return { text: e.text }
  })
  return seen
}

// Stands for the surface's toasts: records each one shown.
const toasts = (on: On) => {
  const shown: string[] = []
  on('ui.toast', ($, e) => {
    shown.push(e.text)
    return { value: undefined }
  })
  return shown
}

const recordTests = (app: string, passed: boolean) =>
  ({ tool: 'mcp__logan-tools__record_test_result', app, passed, summary: 'checked by the test' }) as never

test('each app is a drawn strip with its own Dev, Prod and padlock beside it, and nothing of Self improve', async ($, on) => {
  mock.store(on)

  const ui = await $.ui.mount(router)

  expect((await ui.find({ key: `dev-${ASK_LOGAN}` }))?.text).toBe('🟢')
  expect((await ui.find({ key: `prod-${ASK_LOGAN}` }))?.text).toBe('🟢')
  expect((await ui.find({ key: `lock-${ASK_LOGAN}` }))?.text).toBe('🔓')
  expect(await ui.find({ type: 'Text', text: 'Warning: this will use your Claude tokens' })).toBeDefined()
  // The header and a strip for each app, each app with a link that opens it.
  expect(await ui.findAll({ type: 'Svg' })).toHaveLength(1 + 30)
  expect(await ui.findAll({ type: 'Link' })).toHaveLength(30)
  // Self improve is a mod of its own now: no tabs, no Auto improve lights.
  expect(await ui.find({ key: 'tab-improve' })).toBeUndefined()
  expect(await ui.find({ key: `exp-${ASK_LOGAN}` })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: 'improve' })).toBeUndefined()
})

test('a light changes its own app and no other', async ($, on) => {
  mock.store(on)
  const seen = session(on)

  const ui = await $.ui.mount(router)
  await ui.press({ key: `prod-${CITY_PLANNER}` })

  expect((await ui.find({ key: `prod-${CITY_PLANNER}` }))?.text).toBe('⚪')
  expect((await ui.find({ key: `prod-${ASK_LOGAN}` }))?.text).toBe('🟢')

  await $.prompt.submit(prompt('fix the header'))
  expect(seen.notes[0]).toMatch(/DEV ONLY \(ask Ash before touching prod\): City Planner AI/)
})

test('a locked padlock holds its app’s Prod light until it is unlocked', async ($, on) => {
  mock.store(on)
  const shown = toasts(on)

  const ui = await $.ui.mount(router)
  await ui.press({ key: `prod-${ASK_LOGAN}` }) // off
  await ui.press({ key: `lock-${ASK_LOGAN}` }) // locked
  expect((await ui.find({ key: `lock-${ASK_LOGAN}` }))?.text).toBe('🔒')

  // Locked: pressing Prod changes nothing and says why.
  await ui.press({ key: `prod-${ASK_LOGAN}` })
  expect((await ui.find({ key: `prod-${ASK_LOGAN}` }))?.text).toBe('⚪')
  expect(shown).toEqual(['Ask Logan: unlock the padlock before changing Prod'])
  // Another app's padlock is its own.
  await ui.press({ key: `prod-${CITY_PLANNER}` })
  expect((await ui.find({ key: `prod-${CITY_PLANNER}` }))?.text).toBe('⚪')

  // Unlock, then Prod can be turned on.
  await ui.press({ key: `lock-${ASK_LOGAN}` })
  await ui.press({ key: `prod-${ASK_LOGAN}` })
  expect((await ui.find({ key: `prod-${ASK_LOGAN}` }))?.text).toBe('🟢')
})

test('Run tests asks Claude to test the picked app’s dev version, and goes green when Claude records a pass', async ($, on) => {
  mock.store(on)
  const seen = session(on)

  const ui = await $.ui.mount(router)
  await ui.press({ key: 'router-tests' })

  expect((await ui.find({ key: 'router-tests' }))?.text).toBe('Testing…')
  expect(seen.prompts[0]).toMatch(/Run the tests for the dev version of the Logan AI app "Ask Logan"/)

  await $.tool.call(recordTests('Ask Logan', true))
  expect((await ui.find({ key: 'router-tests' }))?.text).toBe('✓ Tests passed')

  await $.tool.call(recordTests('ask logan', false))
  expect((await ui.find({ key: 'router-tests' }))?.text).toBe('✗ Tests failed')
})

test('with nothing changed, a prompt tells Claude every app deploys to both, and says nothing of experiments', async ($, on) => {
  mock.store(on)
  const seen = session(on)

  await $.prompt.submit(prompt('fix the header'))

  expect(seen.notes).toHaveLength(1)
  expect(seen.notes[0]).toMatch(/Every app is currently routed to both dev and prod\./)
  expect(seen.notes[0]).not.toMatch(/experiment|improve/i)
})

test('settings made in another session count in this one, and what older versions kept is ignored', async ($, on) => {
  mock.store(on, {
    routes: {
      'Road Defect Sorter': { dev: true, prod: false, locked: true },
      // As the version with a Self improve tab saved an app.
      'City Planner AI': { dev: true, prod: true, locked: false, autoImprove: true, items: [{ id: 'sample-0', title: 'Faster first load', sample: true }] },
    },
    status: { 'Ask Logan': { dev: false, prod: true, live: false } },
  })
  const seen = session(on)

  await $.prompt.submit(prompt('tidy the layout'))

  expect(seen.notes[0]).toMatch(/DEV ONLY \(ask Ash before touching prod\): Road Defect Sorter/)
  expect(seen.notes[0]).not.toMatch(/Ask Logan|City Planner AI|improve/)
})
