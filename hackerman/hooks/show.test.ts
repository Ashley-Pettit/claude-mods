import type { On, RenderElement } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'

import { LOOP, sceneSvg } from './scene'

// The band as the engine hands it to a ui.render hook.
const BAND = {
  hasSurvey: false,
  isWorking: false,
  maxRows: 24,
  bodyColumns: 100,
  scroll: { offset: 0, bodyRows: 24 },
  view: {},
}

// /hack as the person types it, with what follows it.
const hack = (args: string) =>
  ({
    command: 'hack',
    args,
    origin: { kind: 'composer' },
    presentation: { isFullscreen: false, columns: 100 },
  }) as const

// A turn of the main loop ending with its answer.
const done = (turnId: string) => ({ answer: 'done', durationMs: 1000, isAborted: false, turnId, reason: 'answer' }) as const

// Stands for the engine: its clock and store (the show switched on, unless the
// test says otherwise), its own answer to a turn's start and end, and whatever
// else already draws in the band (the health card, the launcher).
const engine = (on: On, isOn = true) => {
  const clock = mock.clock(on)
  mock.store(on, isOn ? { isOn: true } : {})
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  on('turn.complete', ($, e) => ({ text: e.answer }))
  on('ui.render', { component: 'AbovePrompt' }, ($, e) => {
    const { Text } = $.ui.resolve(e)
    return h(Text, {}, 'status row') as RenderElement
  })
  return clock
}

for (const surface of ['terminal', 'desktop'] as const) {
  test(`${surface}: the show plays from a turn's start to its end, over what was in the band`, async ($, on) => {
    engine(on)
    const ui = await $.ui.mount({ plugin: 'hackerman', surface, component: 'AbovePrompt', props: BAND })
    // The terminal gets a line of text; every other surface the drawn scene.
    const playing = () => (surface === 'terminal' ? ui.find({ type: 'Text', text: 'CLAUDE AT WORK' }) : ui.find({ type: 'Svg' }))

    expect(await playing()).toBeUndefined()
    expect(await ui.find({ text: 'status row' })).toBeDefined()

    await $.turn.start({ text: 'fix the bug', turnId: 't1' })
    expect(await playing()).toBeDefined()
    expect(await ui.find({ text: 'status row' })).toBeDefined()

    await $.turn.complete(done('t1'))
    expect(await playing()).toBeUndefined()
    expect(await ui.find({ text: 'status row' })).toBeDefined()
  })
}

test("a subagent's turn ending leaves the show up while the main loop works on", async ($, on) => {
  engine(on)
  const ui = await $.ui.mount({ plugin: 'hackerman', surface: 'desktop', component: 'AbovePrompt', props: BAND })

  await $.turn.start({ text: 'fix the bug', turnId: 't1' })
  await $.turn.complete({ ...done('sub'), agentId: 'agent-1' })
  expect(await ui.find({ type: 'Svg' })).toBeDefined()

  await $.turn.complete(done('t1'))
  expect(await ui.find({ type: 'Svg' })).toBeUndefined()
})

test('/hack plays the scene once and takes the band back when it is over', async ($, on) => {
  const clock = engine(on)
  const ui = await $.ui.mount({ plugin: 'hackerman', surface: 'desktop', component: 'AbovePrompt', props: BAND })

  await $.command.run(hack(''))
  expect(await ui.find({ type: 'Svg' })).toBeDefined()

  await clock.advance(LOOP * 1000 - 1000)
  expect(await ui.find({ type: 'Svg' })).toBeDefined()

  await clock.advance(2000)
  expect(await ui.find({ type: 'Svg' })).toBeUndefined()
})

test('a turn that starts during a preview keeps the show up past the preview and ends it with the turn', async ($, on) => {
  const clock = engine(on)
  const ui = await $.ui.mount({ plugin: 'hackerman', surface: 'desktop', component: 'AbovePrompt', props: BAND })

  await $.command.run(hack(''))
  await $.turn.start({ text: 'fix the bug', turnId: 't1' })
  await clock.advance(LOOP * 1000 + 5000)
  expect(await ui.find({ type: 'Svg' })).toBeDefined()

  await $.turn.complete(done('t1'))
  expect(await ui.find({ type: 'Svg' })).toBeUndefined()
})

test('turns run without the show until /hack on, and again after /hack off', async ($, on) => {
  engine(on, false)
  const ui = await $.ui.mount({ plugin: 'hackerman', surface: 'desktop', component: 'AbovePrompt', props: BAND })

  await $.turn.start({ text: 'fix the bug', turnId: 't1' })
  expect(await ui.find({ type: 'Svg' })).toBeUndefined()
  await $.turn.complete(done('t1'))

  await $.command.run(hack('on'))
  await $.turn.start({ text: 'and the other bug', turnId: 't2' })
  expect(await ui.find({ type: 'Svg' })).toBeDefined()
  await $.turn.complete(done('t2'))

  await $.command.run(hack('off'))
  await $.turn.start({ text: 'and one more', turnId: 't3' })
  expect(await ui.find({ type: 'Svg' })).toBeUndefined()
})

test('/hack previews the scene while the show is switched off', async ($, on) => {
  engine(on, false)
  const ui = await $.ui.mount({ plugin: 'hackerman', surface: 'desktop', component: 'AbovePrompt', props: BAND })

  await $.command.run(hack(''))
  expect(await ui.find({ type: 'Svg' })).toBeDefined()
})

test('the scene fits what an Svg may hold, keeps to a short frame and carries no script', () => {
  const svg = sceneSvg()
  expect(svg.length).toBeLessThan(131072)
  expect(svg.startsWith('<svg ')).toBe(true)
  expect(/<script|\son[a-z]+=|href=/i.test(svg)).toBe(false)
  // At least five times as wide as it is tall: the band it plays in is short,
  // and shares its height with the launcher's row and the health card.
  const [, width = '1', height = '1'] = /viewBox="0 0 (\d+) (\d+)"/.exec(svg) ?? []
  expect(Number(width) / Number(height)).toBeGreaterThan(5)
})
