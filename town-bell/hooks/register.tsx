import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Alarm } from '../types'
import { DUR, bellSvg } from './scene'

const alarm = atom({ plugin: 'town-bell', key: 'alarm' } as const, null as Alarm)

const SHELL = /^(Bash|PowerShell)$/
// The commands worth an alarm: tests, builds, type checks, lints and installs.
// A grep that finds nothing, or a missing file, fails quietly all day long.
const WATCHED =
  /\b(test|tests|jest|vitest|pytest|mocha|playwright|cypress|tsc|eslint|lint|build|compile|make|cargo|gradle|mvn|msbuild|dotnet|npm|pnpm|yarn|bun|pip|deploy|validate)\b/i
// A push too, with any options git takes before it (git -C <folder> push), but not git stash push.
const GIT_PUSH = /\bgit(?:\.exe)?(?:\s+(?:-c\s+(?:'[^']*'|"[^"]*"|\S+)|--?[\w-]+(?:=(?:'[^']*'|"[^"]*"|\S+))?))*\s+push\b/i
const SHOW_MS = DUR * 1000 + 200

let quiet: { cancel: () => void } | undefined

// The bell's own sound (sounds/bell.wav, made for this mod). Windows has no
// player the engine can use, so there it is played through PowerShell.
const sound = ($: EngineInterface) => {
  const isWindows = /^[A-Za-z]:[\\/]/.test($.plugin.root)
  const played = isWindows
    ? $.process.run(
        ['powershell', '-NoProfile', '-Command', `(New-Object Media.SoundPlayer '${$.plugin.root.replace(/'/g, "''")}\\sounds\\bell.wav').PlaySync()`],
        { timeoutMs: 15000 },
      )
    : $.audio.play({ asset: 'sounds/bell.wav' })
  // A bell that cannot sound still swings.
  played.catch(() => undefined)
}

// Rings the bell above the prompt, and takes the band back once the villagers are in.
const ring = async ($: EngineInterface, what: string) => {
  const at = await $.clock.now()
  await update($, alarm, () => ({ what, at }))
  sound($)
  quiet?.cancel()
  quiet = $.clock.after(SHOW_MS, () => {
    void update($, alarm, a => (a !== null && a.at === at ? null : a))
  })
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const started = await next(e)
    await $.command.register({ name: 'bell', description: 'Ring the town bell: villagers to the town centre' })
    return started
  })

  // /bell rings it on demand.
  on('command.run', { command: 'bell' }, async $ => {
    await ring($, 'the bell was rung by hand')
    return { text: 'The town bell rings.' }
  })

  on('tool.call', { tool: SHELL }, async ($, e, next) => {
    const ran = await next(e)
    const command = (e as { command?: string }).command ?? ''
    if (ran.deny === undefined && ran.isError === true && (WATCHED.test(command) || GIT_PUSH.test(command))) await ring($, command)
    return ran
    // A fault in the bell must never hold a command back.
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    // Whatever else draws in the band stays on screen under the bell.
    const below = await next(e)
    const a = await read($, alarm)
    if (e.props.hasSurvey || a === null) return below

    const elements = $.ui.resolve(e)
    const { Box, Text } = elements

    // The drawn scene everywhere but the terminal, which gets a line of text.
    // Chosen by the surface, not by which elements the table lists.
    if (e.surface !== 'terminal' && 'Svg' in elements) {
      const { Svg } = elements
      // The ring stamp makes each alarm a new document, so its animation starts from the first frame.
      return (
        <Box flexDirection="column">
          <Svg
            key={`bell-${a.at}`}
            source={bellSvg(a.what).replace('<svg ', `<svg data-ring="${a.at}" `)}
            alt={`The town bell rings: ${a.what} failed. The villagers run for the town centre.`}
          />
          {below}
        </Box>
      )
    }

    return (
      <Box flexDirection="column">
        <Box flexDirection="row" gap={1}>
          <Text bold color="error">TOWN BELL!</Text>
          <Text wrap="truncate-end">{a.what.replace(/\s+/g, ' ').trim()}</Text>
          <Text dimColor>failed · villagers to the town centre</Text>
        </Box>
        {below}
      </Box>
    )
  })
}
