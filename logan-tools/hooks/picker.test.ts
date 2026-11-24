import type { On, RenderElement } from 'claude-code'
import { expect, test } from 'claude-code/testing'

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

// Stands for the host: records each command the mod asks it to run.
const host = (on: On) => {
  const ran: (readonly string[])[] = []
  on('process.run', ($, e) => {
    ran.push(e.argv)
    return { value: { exitCode: 0, stdout: '', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }
  })
  return ran
}

for (const surface of ['terminal', 'desktop'] as const) {
  test(`${surface}: the launcher sits with what is already in the band`, async ($, on) => {
    statusRow(on)

    const ui = await $.ui.mount({ plugin: 'logan-tools', surface, component: 'AbovePrompt', props: BAND })

    expect(await ui.find({ type: 'Select', key: 'logan-tool' })).toBeDefined()
    expect(await ui.find({ text: 'status row' })).toBeDefined()
    // No separate link to press: picking is what opens a tool.
    expect(await ui.find({ type: 'Link' })).toBeUndefined()
  })

  test(`${surface}: picking a tool opens it straight away`, async ($, on) => {
    statusRow(on)
    const ran = host(on)

    const ui = await $.ui.mount({ plugin: 'logan-tools', surface, component: 'AbovePrompt', props: BAND })
    await ui.select({ key: 'logan-tool', value: 'Ask Logan' })

    expect(ran).toHaveLength(1)
    expect(ran[0]?.at(-1)).toBe('https://claude.ai/artifact/LMaG8Nq3nCcouLiY5Rw9bg')
    expect(await ui.find({ type: 'Link' })).toBeUndefined()
  })

  test(`${surface}: picking the same tool again opens it again`, async ($, on) => {
    statusRow(on)
    const ran = host(on)

    const ui = await $.ui.mount({ plugin: 'logan-tools', surface, component: 'AbovePrompt', props: BAND })
    await ui.select({ key: 'logan-tool', value: 'Ask Logan' })
    await ui.select({ key: 'logan-tool', value: 'Ask Logan' })

    expect(ran).toHaveLength(2)
  })

  test(`${surface}: the Router button sits beside the launcher, with no label before them`, async ($, on) => {
    statusRow(on)
    const ran = host(on)
    const opened: string[] = []
    on('ui.open', ($, e) => {
      opened.push((e as unknown as { id: string }).id)
      return { value: { isPlaced: true } } as never
    })

    const ui = await $.ui.mount({ plugin: 'logan-tools', surface, component: 'AbovePrompt', props: BAND })
    expect(await ui.find({ type: 'Text', text: 'LOGAN AI' })).toBeUndefined()
    // Router, then AI Playground to its right.
    expect((await ui.findAll({ type: 'Button' })).map(button => button.key)).toEqual(['logan-router', 'logan-improve'])

    await ui.press({ key: 'logan-router' })
    expect(opened).toEqual(['logan-router'])
    // Opening the router launches no browser tab.
    expect(ran).toHaveLength(0)
  })

  test(`${surface}: the AI Playground button runs the AI Playground mod's /improve`, async ($, on) => {
    statusRow(on)
    const commands: string[] = []
    // Stands for the AI Playground mod.
    on('command.run', { command: 'improve' }, ($, e) => {
      commands.push(e.command)
      return { text: 'AI Playground opened.' }
    })

    const ui = await $.ui.mount({ plugin: 'logan-tools', surface, component: 'AbovePrompt', props: BAND })
    await ui.press({ key: 'logan-improve' })

    expect(commands).toEqual(['improve'])
  })

  test(`${surface}: without the AI Playground mod, its button says how to get it`, async ($, on) => {
    statusRow(on)
    const shown: string[] = []
    on('ui.toast', ($, e) => {
      shown.push(e.text)
      return { value: undefined }
    })

    const ui = await $.ui.mount({ plugin: 'logan-tools', surface, component: 'AbovePrompt', props: BAND })
    await ui.press({ key: 'logan-improve' })

    expect(shown).toHaveLength(1)
    expect(shown[0]).toMatch(/AI Playground isn't loaded/)
  })

  test(`${surface}: picking the prompt row opens nothing`, async ($, on) => {
    statusRow(on)
    const ran = host(on)

    const ui = await $.ui.mount({ plugin: 'logan-tools', surface, component: 'AbovePrompt', props: BAND })
    await ui.select({ key: 'logan-tool', value: 'none' })

    expect(ran).toHaveLength(0)
  })
}
