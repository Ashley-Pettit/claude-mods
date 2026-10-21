import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Show } from '../types'
import { LOOP, sceneSvg } from './scene'

const show = atom({ plugin: 'hackerman', key: 'show' } as const, null as Show)

// The scene, drawn once: every show plays the same one from its first frame.
const SCENE = sceneSvg()
// /hack plays one loop of the scene, with a moment to spare.
const PREVIEW_MS = LOOP * 1000 + 500
// The store's key for the switch /hack on sets; the store keeps it between
// sessions. Unset, the show stays down: it plays for a turn only once asked to.
const ON = 'isOn'
// Room under the scene, in rows, on a surface that can draw part of a row: a
// row drawn beneath it that pulls itself up (the launcher's does) stays clear
// of the picture.
const CLEAR = 0.5

let curtain: { cancel: () => void } | undefined

const isOn = async ($: EngineInterface) => (await $.store.get(ON)) === true

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const started = await next(e)
    await $.command.register({
      name: 'hack',
      description: 'Look busy: preview the show; /hack on plays it whenever Claude works',
      argumentHint: '[on|off]',
    })
    // A show left up by a turn that never reported its end comes down here.
    await update($, show, () => null)
    return started
  })

  // /hack plays the scene once on demand; /hack on and /hack off are the switch.
  on('command.run', { command: 'hack' }, async ($, e) => {
    const arg = e.args.trim().toLowerCase()
    if (arg === 'off') {
      await $.store.delete(ON)
      curtain?.cancel()
      await update($, show, () => null)
      return { text: 'Hackerman is off: turns run without the show. /hack on brings it back.' }
    }
    if (arg === 'on') {
      await $.store.set(ON, true)
      return { text: 'Hackerman is on: the show plays while Claude works. /hack off stops it.' }
    }

    // A turn's own show is already up, and ends with its turn.
    const playing = await read($, show)
    if (playing !== null && playing.turnId !== null) return { text: 'Already looking busy.' }

    const at = await $.clock.now()
    await update($, show, () => ({ at, turnId: null }))
    curtain?.cancel()
    curtain = $.clock.after(PREVIEW_MS, () => {
      void update($, show, s => (s !== null && s.at === at ? null : s))
    })
    return { text: 'Looking busy.' }
  })

  // The show goes up as a turn begins, once it has been switched on.
  on('turn.start', async ($, e, next) => {
    if (await isOn($)) {
      curtain?.cancel()
      const at = await $.clock.now()
      await update($, show, () => ({ at, turnId: e.turnId }))
    }
    return next(e)
  })

  // And comes down as it ends. A subagent's turn ending leaves the main loop
  // still at work, and a preview ends on its own timer.
  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) await update($, show, s => (s !== null && s.turnId !== null ? null : s))
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    // Whatever else draws in the band stays on screen under the show.
    const below = await next(e)
    const s = await read($, show)
    if (e.props.hasSurvey || s === null) return below

    const elements = $.ui.resolve(e)
    const { Box, Text } = elements

    // The drawn scene everywhere but the terminal, which gets a line of text.
    // Chosen by the surface, not by which elements the table lists.
    if (e.surface !== 'terminal' && 'Svg' in elements) {
      const { Svg } = elements
      // The show's stamp makes each one a new document, so its animation and its clock start from zero.
      return (
        <Box flexDirection="column">
          <Box marginBottom={CLEAR}>
            <Svg
              key={`show-${s.at}`}
              source={SCENE.replace('<svg ', `<svg data-show="${s.at}" `)}
              alt="Claude at work: matrix rain falls behind an editor typing code, a system monitor with the build pipeline, and a terminal scrolling the session's log."
            />
          </Box>
          {below}
        </Box>
      )
    }

    return (
      <Box flexDirection="column">
        <Box flexDirection="row" gap={1}>
          <Text bold color="success">CLAUDE AT WORK</Text>
          <Text dimColor wrap="truncate-end">asking the rubber duck · blaming the cache · making no mistakes</Text>
        </Box>
        {below}
      </Box>
    )
  })
}
