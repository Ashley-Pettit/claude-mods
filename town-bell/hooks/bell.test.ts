import type { On, RenderElement } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'

// The band as the engine hands it to a ui.render hook.
const BAND = {
  hasSurvey: false,
  isWorking: false,
  maxRows: 24,
  bodyColumns: 100,
  scroll: { offset: 0, bodyRows: 24 },
  view: {},
}

// Stands for whatever else already draws in the band (the ship, the health card).
const statusRow = (on: On) =>
  on('ui.render', { component: 'AbovePrompt' }, ($, e) => {
    const { Text } = $.ui.resolve(e)
    return h(Text, {}, 'status row') as RenderElement
  })

// Stands for the host's sound: counts how often the bell was asked to sound.
const speaker = (on: On) => {
  const rung = { times: 0 }
  on('process.run', () => {
    rung.times += 1
    return { value: { exitCode: 0, stdout: '', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }
  })
  on('audio.play', () => {
    rung.times += 1
    return { value: undefined }
  })
  return rung
}

// Stands for the shell: a command fails when the test says so.
const shell = (on: On, fails: boolean) =>
  on('tool.call', () => ({ result: 'done', text: 'done', isError: fails }) as never)

const run = (command: string) => ({ tool: 'Bash', command }) as never

for (const surface of ['terminal', 'desktop'] as const) {
  test(`${surface}: a failed test run rings the bell and keeps what was in the band`, async ($, on) => {
    mock.clock(on)
    statusRow(on)
    const rung = speaker(on)
    shell(on, true)

    const ui = await $.ui.mount({ plugin: 'town-bell', surface, component: 'AbovePrompt', props: BAND })
    await $.tool.call(run('npm test'))

    if (surface === 'terminal') {
      expect(await ui.find({ type: 'Text', text: 'TOWN BELL!' })).toBeDefined()
      expect(await ui.find({ type: 'Text', text: 'npm test' })).toBeDefined()
      expect(await ui.find({ type: 'Svg' })).toBeUndefined()
    } else {
      expect(await ui.find({ type: 'Svg' })).toBeDefined()
    }
    expect(await ui.find({ text: 'status row' })).toBeDefined()
    expect(rung.times).toBe(1)
  })
}

test('a test run that passes rings nothing', async ($, on) => {
  mock.clock(on)
  statusRow(on)
  const rung = speaker(on)
  shell(on, false)

  const ui = await $.ui.mount({ plugin: 'town-bell', surface: 'desktop', component: 'AbovePrompt', props: BAND })
  await $.tool.call(run('npm test'))

  expect(await ui.find({ type: 'Svg' })).toBeUndefined()
  expect(rung.times).toBe(0)
})

test('an everyday command that fails, like a grep with no match, rings nothing', async ($, on) => {
  mock.clock(on)
  statusRow(on)
  const rung = speaker(on)
  shell(on, true)

  const ui = await $.ui.mount({ plugin: 'town-bell', surface: 'desktop', component: 'AbovePrompt', props: BAND })
  await $.tool.call(run('grep -r needle src'))

  expect(await ui.find({ type: 'Svg' })).toBeUndefined()
  expect(rung.times).toBe(0)
})

for (const command of ['git push', 'git push origin main', "git -C '/c/my repo' push origin main", 'git add . && git --no-pager push']) {
  test(`a failed push rings the bell: ${command}`, async ($, on) => {
    mock.clock(on)
    statusRow(on)
    const rung = speaker(on)
    shell(on, true)

    const ui = await $.ui.mount({ plugin: 'town-bell', surface: 'desktop', component: 'AbovePrompt', props: BAND })
    await $.tool.call(run(command))

    expect(await ui.find({ type: 'Svg' })).toBeDefined()
    expect(rung.times).toBe(1)
  })
}

for (const command of ['git stash push', 'git pull', 'git log --grep push']) {
  test(`other git commands that fail ring nothing: ${command}`, async ($, on) => {
    mock.clock(on)
    statusRow(on)
    const rung = speaker(on)
    shell(on, true)

    const ui = await $.ui.mount({ plugin: 'town-bell', surface: 'desktop', component: 'AbovePrompt', props: BAND })
    await $.tool.call(run(command))

    expect(await ui.find({ type: 'Svg' })).toBeUndefined()
    expect(rung.times).toBe(0)
  })
}

test('the bell falls quiet once the villagers are inside', async ($, on) => {
  const clock = mock.clock(on)
  statusRow(on)
  speaker(on)
  shell(on, true)

  const ui = await $.ui.mount({ plugin: 'town-bell', surface: 'desktop', component: 'AbovePrompt', props: BAND })
  await $.tool.call(run('npm run build'))
  expect(await ui.find({ type: 'Svg' })).toBeDefined()

  await clock.advance(6000)
  expect(await ui.find({ type: 'Svg' })).toBeUndefined()
  expect(await ui.find({ text: 'status row' })).toBeDefined()
})
