import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Busy } from '../types'
import { deckSvg } from './art'
import { TASK_WHEN, setup, work } from './brief'
import type { Places } from './brief'

// Where the person's dashboard is, what it holds for Claude, and what Claude is doing about it.
const dashboardAtom = atom({ plugin: 'self-improve', key: 'dashboard' } as const, '')
const waitingAtom = atom({ plugin: 'self-improve', key: 'waiting' } as const, -1)
const busyAtom = atom({ plugin: 'self-improve', key: 'busy' } as const, 'idle' as Busy)

const PANE = 'self-improve'
const TITLE = 'Self improve'
const COMMAND = 'improve'
const ACCENT = '#7c3aed'
const WARN_COLOUR = '#d97706'
// How often the chat that opened the panel looks for requests pressed in the dashboard.
const POLL_MS = 30_000
// Work asked of Claude this long ago and never seen finished is taken as over.
const STALE_MS = 30 * 60_000

const isUrl = (value: unknown): value is string => typeof value === 'string' && /^https:\/\/claude\.ai\/(code\/)?artifact\/[A-Za-z0-9_-]+$/.test(value)

// The dashboard's page, which set-up publishes, and where a run saves its screenshots.
const places = ($: EngineInterface): Places => {
  const root = $.plugin.root.replace(/\\/g, '/')
  return { page: `${root}/dashboard/index.html`, shots: `${root}/.shots` }
}

// What the store holds: the dashboard any session last recorded.
const restore = async ($: EngineInterface) => {
  const saved = await $.store.get('dashboard')
  const url = isUrl(saved) ? saved : ''
  if ((await read($, dashboardAtom)) !== url) await update($, dashboardAtom, () => url)
}

let busySince = 0

const setBusy = async ($: EngineInterface, busy: Busy) => {
  busySince = busy === 'idle' ? 0 : await $.clock.now()
  if ((await read($, busyAtom)) !== busy) await update($, busyAtom, () => busy)
}

// Hands words to Claude in this chat. Not waited on: the turn they start may be a long one.
const ask = ($: EngineInterface, text: string) => {
  $.prompt.submit({ text }).catch(() => $.ui.toast("Self improve couldn't reach the chat. Try again."))
}

const openInBrowser = ($: EngineInterface, url: string) => {
  const argv = /^[A-Za-z]:[\\/]/.test($.plugin.root) ? ['rundll32', 'url.dll,FileProtocolHandler', url] : [$.plugin.root.startsWith('/Users/') ? 'open' : 'xdg-open', url]
  $.process.run(argv, { timeoutMs: 10000 }).catch(() => $.ui.toast(`Couldn't open your dashboard: ${url}`))
}

// Shows the dashboard inside Claude, in its own artifact pane. Where Claude refuses or cannot,
// the person's browser opens it instead.
const showDashboard = async ($: EngineInterface, url: string) => {
  try {
    const shown = await $.tool.call({ tool: 'Artifact', action: 'open', url } as never)
    if (shown.deny === undefined && shown.isError !== true) return
  } catch {
    // The browser is the way that always works.
  }
  openInBrowser($, url)
}

// How many requests wait in the dashboard, read with no turn of the model:
// -1 when the read was refused, failed or said something unexpected.
const count = async ($: EngineInterface, dashboard: string) => {
  try {
    const ran = await $.tool.call({
      tool: 'ArtifactData',
      action: 'query',
      url: dashboard,
      collection: 'requests',
      query: { where: [['state', '==', 'queued']], limit: 50 },
    } as never)
    if (ran.deny !== undefined || ran.isError === true) return -1
    const said = `${typeof ran.text === 'string' ? ran.text : ''} ${typeof ran.result === 'string' ? ran.result : JSON.stringify(ran.result ?? '')}`
    if (/No documents matched/.test(said)) return 0
    const found = /(\d+) documents? from collection/.exec(said)
    return found === null ? -1 : Number(found[1])
  } catch {
    return -1
  }
}

// Looks for requests pressed in the dashboard and hands them to Claude, once:
// nothing more is handed over until those are no longer waiting.
const pump = async ($: EngineInterface) => {
  const dashboard = await read($, dashboardAtom)
  if (dashboard === '') return
  const waiting = await count($, dashboard)
  if ((await read($, waitingAtom)) !== waiting) await update($, waitingAtom, () => waiting)
  const busy = await read($, busyAtom)
  const isStale = busy !== 'idle' && (await $.clock.now()) - busySince > STALE_MS
  if (waiting > 0 && (busy === 'idle' || isStale)) {
    await setBusy($, 'requests')
    ask($, work(dashboard, places($)))
  } else if (waiting === 0 && busy === 'requests') {
    await setBusy($, 'idle')
  }
}

// A slash command cannot start a turn while it is itself being answered, so what
// /improve wants of Claude is asked a moment after it returns.
const SOON_MS = 250

// The dashboard is shown a moment later for the same reason: showing it is a tool call of its own.
const reveal = ($: EngineInterface, url: string) => {
  $.clock.after(SOON_MS, () => {
    showDashboard($, url).catch(() => undefined)
  })
}

let watching: { cancel: () => void } | undefined

// Only the chat that opened the panel watches the dashboard, so its requests land in one chat.
const watch = ($: EngineInterface) => {
  watching?.cancel()
  watching = $.clock.every(POLL_MS, () => {
    pump($).catch(() => undefined)
  })
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const started = await next(e)
    await $.command.register({ name: COMMAND, description: "Open Self improve: your dashboard for setting each app's Auto improve mode and cherry-picking improvements (/improve panel also opens the requests panel)" })
    await $.tool.register({
      name: 'set_dashboard',
      description: "Tells the Self improve panel where the person's Self improve dashboard is, once that artifact exists. Call it once, during set-up.",
      inputSchema: { type: 'object', properties: { url: { type: 'string', description: "The dashboard artifact's claude.ai url." } }, required: ['url'] },
    })
    await restore($)
    return started
  })

  // Claude reports where the dashboard is; from then on the panel links to it and watches it.
  on('tool.call', { tool: 'mcp__self-improve__set_dashboard' }, async ($, e) => {
    const url = (e as { url?: unknown }).url
    if (!isUrl(url)) return { isError: true, result: 'url must be the claude.ai url of the dashboard artifact.' }
    await $.store.set('dashboard', url)
    await update($, dashboardAtom, () => url)
    await setBusy($, 'idle')
    reveal($, url)
    watch($)
    return { result: 'Recorded. The dashboard is being shown to the person.' }
  })

  // /improve goes straight to the dashboard, shown inside Claude; "/improve panel" also opens the
  // panel of requests beside the chat. The first time, there is no dashboard yet: the panel opens
  // and Claude is asked to set it up.
  on('command.run', { command: COMMAND }, async ($, e) => {
    await restore($)
    const dashboard = await read($, dashboardAtom)
    if (dashboard === '') {
      await $.ui.open({ id: PANE, title: TITLE })
      await setBusy($, 'setup')
      $.clock.after(SOON_MS, () => ask($, setup(places($))))
      return { text: 'Setting up Self improve.' }
    }
    if (e.args.trim() === 'panel') await $.ui.open({ id: PANE, title: TITLE })
    reveal($, dashboard)
    $.clock.after(SOON_MS, () => {
      pump($).catch(() => undefined)
    })
    watch($)
    return { text: 'Opening your Self improve dashboard.' }
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const elements = $.ui.resolve(e)
    const { Box, Button, Link, Text } = elements
    const dashboard = await read($, dashboardAtom)
    const waiting = await read($, waitingAtom)
    const busy = await read($, busyAtom)
    const hasArt = e.surface !== 'terminal' && 'Svg' in elements

    const startSetup = async () => {
      await setBusy($, 'setup')
      ask($, setup(places($)))
    }
    const run = async () => {
      const url = await read($, dashboardAtom)
      if (url === '') return
      await setBusy($, 'requests')
      ask($, work(url, places($)))
    }
    const check = async () => {
      await restore($)
      await pump($)
    }
    // Gives up waiting on work Claude never finished.
    const stopWaiting = () => setBusy($, 'idle')

    const header =
      hasArt && 'Svg' in elements ? (
        <elements.Svg
          key="header"
          source={deckSvg({ isLinked: dashboard !== '', waiting, isBusy: busy !== 'idle' })}
          alt={`Self improve: ${dashboard === '' ? 'not set up yet' : waiting < 0 ? 'dashboard linked' : `${waiting} requests waiting for Claude`}.`}
        />
      ) : (
        <Text bold color="claude">Self improve</Text>
      )

    if (dashboard === '') {
      return (
        <Box flexDirection="column" gap={1}>
          {header}
          <Box flexDirection="column">
            <Text bold color={ACCENT}>Set-up</Text>
            <Text>Self improve lives in a web page of your own: a private Claude artifact with a mode for each of your artifacts and a place to cherry-pick improvements.</Text>
            <Text dimColor>Set-up is one step: Claude publishes that page for you, lists your artifacts in it and makes its hourly task.</Text>
          </Box>
          {busy === 'setup' ? (
            <Box gap={1} alignItems="center" flexWrap="wrap">
              <Text color={WARN_COLOUR}>Claude is setting it up in the chat. Your dashboard opens when it is ready.</Text>
              <Button key="stop-waiting" label="Stop waiting" onPress={stopWaiting} />
            </Box>
          ) : (
            <Button key="setup" label="Set up Self improve" variant="primary" onPress={startSetup} />
          )}
        </Box>
      )
    }

    return (
      <Box flexDirection="column" gap={1}>
        {header}
        <Box flexDirection="column">
          <Text bold color={ACCENT}>Your dashboard</Text>
          <Text>Set each app to Off, Cherry-pick or Immediate, add a website, look at before and after screenshots, and cherry-pick improvements there.</Text>
          <Link key="open-dashboard" href={dashboard} label="Open your dashboard ↗" />
        </Box>
        <Box flexDirection="column">
          <Text bold color={ACCENT}>Requests</Text>
          <Text>
            {busy === 'requests'
              ? 'Claude is working on your requests in this chat.'
              : waiting > 0
                ? `${waiting} request${waiting === 1 ? '' : 's'} waiting for Claude.`
                : waiting === 0
                  ? 'Nothing is waiting for Claude.'
                  : "This panel can't see your dashboard's requests from here. After you press Improve now or Add in the dashboard, press Run requests."}
          </Text>
          <Box gap={1} alignItems="center" flexWrap="wrap">
            <Button key="run" label="Run requests" variant="primary" onPress={run} />
            <Button key="check" label="Check for requests" onPress={check} />
            {busy === 'idle' ? null : <Button key="stop-waiting" label="Stop waiting" onPress={stopWaiting} />}
          </Box>
          <Text dimColor>{`While this panel is open it checks every half minute. Requests also run by themselves ${TASK_WHEN}, while the Claude app is open.`}</Text>
        </Box>
      </Box>
    )
  })
}
