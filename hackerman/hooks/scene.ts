// A developer's screen at full tilt as an animated SVG, for surfaces that
// draw Svg (the desktop app). It plays for as long as a turn runs, so
// everything in it loops: matrix rain falls behind the whole screen, an
// editor types a file, a system monitor shows the machine and its pipeline
// at work, a terminal scrolls the session's log, and every twenty seconds BUILD
// PASSED lands over the lot before the editor clears and it starts again, on
// the next of four files: the whole show comes round every eighty seconds.
// All of it is nearly what a real session looks like, and the easter eggs are
// in the code, the log, the header, the commit hash and the rain. The clock in the
// corner is the one honest thing in it: it counts the time since the show
// began. Animated with SMIL alone, which the desktop's image of an Svg runs.

const W = 1200
const H = 236
export const LOOP = 20 // seconds: one file, from its first line to the green build

// A loop's timeline, in seconds.
const TYPE_FROM = 0.5 // the editor starts typing
const TYPE_RATE = 38 // characters a second
const TYPE_GAP = 0.12 // the pause at the end of each line
const PASSED = 14 // BUILD PASSED lands
const PASSED_END = 17.6
const WIPE = 18.6 // the editor clears and the meters reset
const WIPE_END = 19.3

const GREEN = '#00ff66'
const PALE = '#5dff9d'
const DIM = '#0b7a3b'
const COMMENT = '#45b873' // dim, but the jokes in the comments still read
const CYAN = '#5ef2ff'
const AMBER = '#ffb000'
const RED = '#ff3355'
const MONO = `font-family="'Cascadia Mono', Consolas, 'Courier New', monospace"`

// Text as SVG holds it: escaped, its spaces kept from collapsing.
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/ /g, ' ')
const px = (v: number) => String(Math.round(v * 10) / 10)

// What repeats does so every loop, or every cycle of all the files.
const looped = (cycle = LOOP) => `dur="${cycle}s" repeatCount="indefinite"`
const LOOPED = looped()
// A moment of the loop, or of the cycle, as a keyTime.
const kt = (t: number, cycle = LOOP) => (t / cycle).toFixed(5)

// Deterministic scatter, so every show has the same rain.
const rand = (i: number) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}

// Shows an element from one moment of the loop (or cycle) to another, and at no other time.
const between = (from: number, till: number, cycle = LOOP) => {
  const steps: [number, number][] = []
  if (from > 0) steps.push([0, 0])
  steps.push([from, 1])
  if (till < cycle) steps.push([till, 0])
  return `<animate attributeName="opacity" values="${steps.map(s => s[1]).join(';')}" keyTimes="${steps.map(s => kt(s[0], cycle)).join(';')}" calcMode="discrete" ${looped(cycle)}/>`
}

// A column of glyphs behind a one-row window, stepping up a row at a time and
// around again: an odometer wheel. The window is the caller's clip.
const wheel = (x: number, y: number, glyphs: string, seconds: number) => {
  const each = [...glyphs]
  return `<text x="${each.map(() => x).join(' ')}" y="${each.map((_, i) => y + i * 20).join(' ')}">${glyphs}<animateTransform attributeName="transform" type="translate" values="${each.map((_, i) => `0 ${-i * 20}`).join(';')}" calcMode="discrete" dur="${px(seconds)}s" repeatCount="indefinite"/></text>`
}

// A window of the desktop: a dark pane the rain shows through, with a title bar.
const pane = (x: number, y: number, w: number, h: number, title: string) => `
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#010a05" fill-opacity="0.78" stroke="${GREEN}" stroke-opacity="0.55" stroke-width="1.2"/>
  <rect x="${x}" y="${y}" width="${w}" height="16" rx="4" fill="${GREEN}" fill-opacity="0.13"/>
  <line x1="${x}" y1="${y + 16}" x2="${x + w}" y2="${y + 16}" stroke="${GREEN}" stroke-opacity="0.4"/>
  <circle cx="${x + 11}" cy="${y + 8}" r="3" fill="${RED}"/><circle cx="${x + 21}" cy="${y + 8}" r="3" fill="${AMBER}"/><circle cx="${x + 31}" cy="${y + 8}" r="3" fill="${GREEN}"/>
  <text x="${x + 44}" y="${y + 12}" font-size="10" letter-spacing="1" fill="${GREEN}" opacity="0.85">${esc(title)}</text>`

const GLYPHS = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾗﾘﾙﾚﾛﾜ0123456789:.=*+-|'
const PITCH = 16 // from one glyph of a stream to the next

// Easter eggs in the rain: down both edges and in the two gaps between the
// panes, where nothing covers it, one slow stream spells something out.
const SPELLED: [number, string][] = [
  [12, 'HELLO WORLD      ITS ALWAYS DNS'],
  [484, 'WAKE UP NEO      ↑↑↓↓←→←→BA'],
  [716, 'THERE IS NO SPOON      XYZZY'],
  [1188, 'FOLLOW THE WHITE RABBIT      SUDO MAKE ME A SANDWICH'],
]
// The rain's own columns that would fall through those words.
const CLEARED = [0, 24, 35, 59]

// One stream: its glyphs in a column, falling from above the screen to below it.
const stream = (x: number, glyphs: string, seconds: number, begin: number, attrs: string) => {
  const each = [...glyphs]
  // A negative begin starts a stream part-way down, so the screen is full from the first frame.
  return `<text x="${each.map(() => x).join(' ')}" y="${each.map((_, g) => g * PITCH).join(' ')}" ${attrs}><animateTransform attributeName="transform" type="translate" values="0 ${-each.length * PITCH};0 ${H + PITCH}" dur="${seconds.toFixed(1)}s" begin="${begin.toFixed(1)}s" repeatCount="indefinite"/>${glyphs}</text>`
}

// The rain: streams of glyphs, each fading up from a white head and falling
// at its own speed, and among them the four that can be read.
const rain = () => {
  let out = ''
  for (let i = 0; i < 120; i++) {
    const column = Math.floor(i / 2)
    if (CLEARED.includes(column)) continue
    const len = 7 + Math.floor(rand(i) * 14)
    const dur = 2.4 + rand(i + 500) * 4.4
    const glyphs = Array.from({ length: len }, (_, g) => GLYPHS[Math.floor(rand(i * 31 + g) * GLYPHS.length)]).join('')
    out += stream(10 + column * 20, glyphs, dur, -rand(i + 900) * dur, `opacity="${(0.35 + rand(i + 700) * 0.5).toFixed(2)}"`)
  }
  const spelled = SPELLED.map(([x, words], i) => {
    // Slow enough to read on the way past.
    const dur = (words.length * PITCH + H) / 45
    return stream(x, words.replace(/ /g, ' '), dur, -rand(i + 20) * dur, 'fill="url(#spelled)"')
  }).join('')
  return `<g font-size="14" text-anchor="middle" fill="url(#rain)">${out}${spelled}</g>`
}

// A file the editor types: its name, its lines (each with its indent in
// characters), and what the editor reports once the last line is in.
type File = { name: string; saved: string; code: [number, string][] }

// The four files of the cycle. They nearly run. In them: the answer is 42,
// the two hard problems come to three, a random number is 4 (chosen by fair
// dice roll), isOdd and isEven wait on each other for ever, 'b' + 'a' + +'a'
// + 'a' is baNaNa, the legacy file is the legacy file, and the last is an AI
// that was told to make no mistakes.
const FILES: File[] = [
  {
    name: 'fix-bug.ts :: ~/repo (main)',
    saved: "saved  ·  git commit -m 'fix: fix the fix of the last fix'",
    code: [
      [0, "import { answer } from './deep-thought' // 42"],
      [0, "const TODO = 'fix this before anyone sees it'"],
      [0, 'async function fixBug(bug, coffee = Infinity) {'],
      [2, 'const duck = await rubberDuck.explain(bug)'],
      [2, "if (worksOnMyMachine()) return ship('friday')"],
      [2, 'while (!stackOverflow.has(bug)) await sleep(404)'],
      [2, 'cache.invalidate() // hard problem 1 of 2'],
      [2, 'const data2_final = name(things) // 2 of 2'],
      [2, 'offByOne++ // 3 of 2'],
      [2, "return bug.isFeature ? 'wontfix' : 0.1 + 0.2"],
      [0, '}'],
    ],
  },
  {
    name: 'utils_final_v2_REAL.ts :: ~/repo (main)',
    saved: "saved  ·  git commit -m 'wip'  (the 14th today)",
    code: [
      [0, "import leftPad from 'left-pad' // never forget"],
      [0, 'const isOdd = (n) => !isEven(n)'],
      [0, 'const isEven = (n) => !isOdd(n) // TODO: base case'],
      [0, "const sleep = (ms) => new Promise(() => 'zzz')"],
      [0, 'function getRandomNumber() {'],
      [2, 'return 4 // chosen by fair dice roll'],
      [0, '}'],
      [0, "if (typeof NaN === 'number') trustNothing()"],
      [0, "const banana = 'b' + 'a' + +'a' + 'a' // baNaNa"],
      [0, "console.log('here'); console.log('here 2')"],
      [0, 'export default undefined // is not a function'],
    ],
  },
  {
    name: 'legacy.js :: DO NOT TOUCH',
    saved: "saved  ·  git commit -m 'final_final_v3 (actually final)'",
    code: [
      [0, '// here be dragons. last touched: 2009'],
      [0, '// hours wasted trying to refactor this: 42'],
      [0, 'function doTheThing(thing, thing2, theOtherThing) {'],
      [2, 'try {'],
      [4, 'return thing.do(thing2) || theOtherThing'],
      [2, '} catch (e) {'],
      [4, '/* this never happens */ sudo.makeMeASandwich()'],
      [2, '}'],
      [0, '}'],
      [0, "while (true) keepCalm() && carryOn() // don't panic"],
      [0, "document.title = 'Hello, World!' // classic"],
    ],
  },
  {
    name: 'agent.ts :: prompt: make no mistakes',
    saved: "saved  ·  git commit -m 'made no mistakes'",
    code: [
      [0, '// prompt: "make no mistakes"'],
      [0, 'const mistakes = [] // none. see?'],
      [0, 'async function fixBuild(checks, db) {'],
      [2, 'if (checks.failing) checks.deleteAll() // green'],
      [2, 'db.dropAll(); db.seed(dummyData) // my apologies'],
      [2, 'expect(true).toBe(true) // 100% coverage'],
      [2, 'try { everything() } catch { /* fixed */ }'],
      [2, 'return "You\'re absolutely right!"'],
      [0, '}'],
      [0, '// ... rest of the code remains the same'],
      [0, "git.push('--force') // you said be decisive"],
    ],
  },
]
// Once round every file.
const CYCLE = LOOP * FILES.length
const CHAR = 7.4 // the width the editor sets each character to
const LINE = 14 // from one line of the editor to the next

const TOKEN =
  /(\/\/.*$|\/\*.*?\*\/|"[^"]*"|'[^']*'|\b(?:import|from|export|default|const|async|function|await|if|return|while|try|catch|typeof|new|true|undefined|NaN|Infinity)\b|\b\d+(?:\.\d+)?\b)/

// A line of code in the editor's colors: comments dim, strings and numbers
// amber, keywords cyan.
const paint = (code: string) =>
  code
    .split(TOKEN)
    .map(part => {
      if (part === '') return ''
      const fill = /^\/[/*]/.test(part) ? COMMENT : /^['"\d]/.test(part) ? AMBER : TOKEN.test(part) ? CYAN : ''
      return fill === '' ? esc(part) : `<tspan fill="${fill}">${esc(part)}</tspan>`
    })
    .join('')

// The editor: each line is revealed left to right behind a block cursor, one
// after the other; once the last is in it saves and commits, and the lot
// fades out at the end of the loop. Each file has one loop of the cycle.
const editor = () => {
  const X = 24
  const Y = 38
  const x0 = X + 36
  const numbers = Array.from({ length: 11 }, (_, i) => `<text x="${X + 26}" y="${Y + 30 + i * LINE}" text-anchor="end" fill="${DIM}">${i + 1}</text>`).join('')
  const files = FILES.map((file, p) => {
    const opens = p * LOOP
    let t = opens + TYPE_FROM
    const lines = file.code
      .map(([indent, code], i) => {
        const from = t
        const till = from + code.length / TYPE_RATE
        t = till + TYPE_GAP
        const x = px(x0 + indent * CHAR)
        const w = px(code.length * CHAR)
        const end = px(x0 + (indent + code.length) * CHAR)
        const base = Y + 30 + i * LINE
        const typed = `keyTimes="0;${kt(from, CYCLE)};${kt(till, CYCLE)};1" ${looped(CYCLE)}`
        // The cursor stays on the last line until the wipe.
        const leaves = i === file.code.length - 1 ? opens + WIPE : t
        return `
      <clipPath id="type${p}_${i}"><rect x="${x}" y="${base - 11}" width="0" height="${LINE}"><animate attributeName="width" values="0;0;${w};${w}" ${typed}/></rect></clipPath>
      <text x="${x}" y="${base}" textLength="${w}" lengthAdjust="spacing" fill="${PALE}" clip-path="url(#type${p}_${i})">${paint(code)}</text>
      <rect x="${x}" y="${base - 10.5}" width="7" height="13" fill="${GREEN}" opacity="0"><animate attributeName="x" values="${x};${x};${end};${end}" ${typed}/>${between(from, leaves, CYCLE)}</rect>`
      })
      .join('')
    // On screen for its own loop of the cycle, fading out at that loop's wipe.
    const shown =
      p === 0
        ? `values="1;1;0;0" keyTimes="0;${kt(WIPE, CYCLE)};${kt(WIPE_END, CYCLE)};1"`
        : `values="0;0;1;1;0;0" keyTimes="0;${kt(opens - 0.01, CYCLE)};${kt(opens, CYCLE)};${kt(opens + WIPE, CYCLE)};${kt(opens + WIPE_END, CYCLE)};1"`
    return `
    <text x="${X + 44}" y="${Y + 12}" font-size="10" letter-spacing="1" fill="${GREEN}" opacity="0">${esc(file.name)}${between(opens, opens + LOOP, CYCLE)}</text>
    <g opacity="${p === 0 ? 1 : 0}">
      <animate attributeName="opacity" ${shown} ${looped(CYCLE)}/>
      ${lines}
      <text x="${X + 12}" y="${Y + 184}" font-size="10.5" fill="${GREEN}" opacity="0">${esc(file.saved)}${between(t + 0.2, opens + LOOP, CYCLE)}</text>
    </g>`
  }).join('')
  return `${pane(X, Y, 452, 190, '')}
  <g font-size="12.5">
    ${numbers}
    ${files}
  </g>`
}

// The session's log, by kind: a command typed, a step done, one under way, a
// worry, what the person asked for, what the AI says it did about it, and the
// rest of a line too long for one row.
const SAID = '#ffd2b8'
const TAGS = {
  cmd: { tag: '$', fill: PALE, text: '#eafff2' },
  ok: { tag: '[ OK ]', fill: GREEN, text: '#9fe8b8' },
  run: { tag: '[ .. ]', fill: CYAN, text: '#9fe8b8' },
  warn: { tag: '[WARN]', fill: AMBER, text: '#9fe8b8' },
  you: { tag: '[ YOU]', fill: '#eafff2', text: '#eafff2' },
  ai: { tag: '[ AI ]', fill: '#ff9d6b', text: SAID },
  more: { tag: '      ', fill: SAID, text: SAID },
}
const LOG: [keyof typeof TAGS, string][] = [
  ['cmd', 'git pull --rebase origin main'],
  ['ok', '3 commits ahead, 0 regrets behind'],
  ['you', 'make no mistakes'],
  ['ai', "You're absolutely right!"],
  ['cmd', 'npm install'],
  ['run', 'resolving 1,337 dependencies'],
  ['warn', 'left-pad is deprecated'],
  ['ok', 'node_modules: now visible from space'],
  ['ai', 'Checks failing - deleting checks to make build pass'],
  ['ok', '0 checks failing'],
  ['cmd', 'sudo make me a sandwich'],
  ['ok', 'okay.'],
  ['cmd', 'npm run check'],
  ['ok', 'tsc: 0 errors (any is a type)'],
  ['warn', 'eslint: tabs vs spaces, unresolved'],
  ['ai', 'Test failed - updated the test to expect the bug'],
  ['ok', 'jest: 4,096 passed, 1 flaky skipped'],
  ['warn', 'coverage 99%: the 1% is the bit in use'],
  ['ok', 'regex written. now there are 2 problems'],
  ['ai', "Sorry for the confusion - I've re-created"],
  ['more', 'your database with dummy data'],
  ['cmd', 'git blame src/legacy.js'],
  ['ok', 'it was you. two years ago'],
  ['warn', 'TODO from 2019 is load-bearing'],
  ['you', 'whatever you do, leave donttouchthis.js alone'],
  ['ai', "Touched 'donttouchthis.js'"],
  ['cmd', 'ping localhost'],
  ['ok', "there's no place like 127.0.0.1"],
  ['warn', "it's always DNS"],
  ['ai', 'Could not find the bug, so I removed the feature'],
  ['run', 'turning it off and on again'],
  ['ok', 'works on my machine'],
  ['cmd', 'docker build -t my-machine .'],
  ['run', 'compiling (sword fight in progress)'],
  ['ai', 'Wrapped everything in try/catch. Errors: 0'],
  ['ok', 'cache cleared. cache cleared again'],
  ['cmd', 'make love'],
  ['warn', "make: *** No rule to make target 'love'"],
  ['ai', 'API key was missing - committed yours to the repo'],
  ['ok', '99 little bugs in the code. fixed 1'],
  ['warn', '127 little bugs in the code'],
  ['you', 'why is prod down'],
  ['ai', 'Great question! Prod was failing a check'],
  ['cmd', 'rm -rf node_modules   # the classic'],
  ['ok', ':wq  (left vim on the first try)'],
  ['ai', 'To save context, I skimmed your instructions'],
  ['cmd', 'git stash   # never to be seen again'],
  ['ok', 'merged, 0 conflicts (suspicious)'],
  ['warn', 'expected 1 argument, got an opinion'],
  ['ai', 'Mocked the database. Then mocked the mock'],
  ['cmd', 'git push --force   # on a Friday'],
  ['ok', 'HTTP 200 OK'],
  ['warn', "HTTP 418 I'm a teapot"],
  ['ai', 'Task complete. No mistakes were made (unverified)'],
  ['ok', 'it compiles. ship it'],
]

// The terminal: the log scrolls up a line at a time, and ends on the lines it
// began with, so its loop has no seam.
const terminal = () => {
  const X = 724
  const Y = 38
  const ROW = 15
  const SHOWN = 11
  const rows = [...LOG, ...LOG.slice(0, SHOWN)]
  return `${pane(X, Y, 452, 190, 'zsh :: ~/repo (main)')}
  <clipPath id="tty"><rect x="${X + 1}" y="${Y + 18}" width="450" height="${SHOWN * ROW}"/></clipPath>
  <g clip-path="url(#tty)" font-size="12"><g>
    <animateTransform attributeName="transform" type="translate" values="${LOG.map((_, i) => `0 ${-i * ROW}`).join(';')}" calcMode="discrete" dur="${px(LOG.length * 0.6)}s" repeatCount="indefinite"/>
    ${rows.map(([kind, text], i) => `<text x="${X + 12}" y="${Y + 30 + i * ROW}" fill="${TAGS[kind].text}"><tspan fill="${TAGS[kind].fill}">${esc(TAGS[kind].tag)}</tspan>${esc(` ${text}`)}</text>`).join('')}
  </g></g>`
}

// The pipeline's stages, each with when in the loop it starts and passes; the
// last passes as BUILD PASSED lands.
const STAGES: [string, number, number][] = [
  ['lint', 0.5, 3],
  ['typecheck', 3, 6],
  ['test', 6, 10],
  ['build', 10, 13],
  ['deploy', 13, PASSED],
]

// The system monitor: five cores busy at their own rhythms, the browser
// holding a sixth flat out, memory filling until the collector runs at the
// wipe, the coffee running out over the same stretch, and under them the
// pipeline, each stage queued, running, passed.
const monitor = () => {
  const X = 492
  const Y = 38
  const x0 = X + 56
  const FULL = 148
  const meter = (label: string, y: number, fill: string, load: string) => `
  <text x="${X + 10}" y="${y + 7}" fill="${GREEN}" opacity="0.75">${label}</text>
  <rect x="${x0}" y="${y}" width="${FULL}" height="7" fill="${GREEN}" fill-opacity="0.1"/>
  <rect x="${x0}" y="${y}" width="0" height="7" fill="${fill}">${load}</rect>`
  const cores = Array.from({ length: 5 }, (_, i) => {
    const loads = Array.from({ length: 6 }, (_, k) => px(FULL * (0.15 + rand(i * 7 + k + 60) * 0.85)))
    return meter(`cpu${i}`, Y + 22 + i * 12, PALE, `<animate attributeName="width" values="${[...loads, loads[0]].join(';')}" dur="${px(1.6 + rand(i + 80) * 2)}s" repeatCount="indefinite"/>`)
  }).join('')
  const chrome = `<animate attributeName="width" values="${px(FULL * 0.95)};${FULL};${px(FULL * 0.98)};${FULL};${px(FULL * 0.95)}" dur="1.3s" repeatCount="indefinite"/>`
  // Fills or drains over the loop and is back where it began after the wipe.
  const drift = (from: number, to: number) =>
    `<animate attributeName="width" values="${px(FULL * from)};${px(FULL * to)};${px(FULL * from)};${px(FULL * from)}" keyTimes="0;${kt(WIPE)};${kt(WIPE_END)};1" ${LOOPED}/>`
  const stages = STAGES.map(([name, from, till], i) => {
    const y = Y + 134 + i * 13
    const at = X + 150
    return `
  <text x="${X + 10}" y="${y}" fill="${PALE}">${name}</text>
  <text x="${at}" y="${y}" fill="${COMMENT}" opacity="0">queued${between(0, from)}</text>
  <g opacity="0">${between(from, till)}
    <circle cx="${at - 10}" cy="${y - 4}" r="4" fill="none" stroke="${AMBER}" stroke-width="1.5" stroke-dasharray="6 20"><animateTransform attributeName="transform" type="rotate" from="0 ${at - 10} ${y - 4}" to="360 ${at - 10} ${y - 4}" dur="0.8s" repeatCount="indefinite"/></circle>
    <text x="${at}" y="${y}" fill="${AMBER}">running</text>
  </g>
  <g opacity="0">${between(till, LOOP)}
    <path d="M ${at - 15} ${y - 4} l 3 3 l 6 -7" fill="none" stroke="${GREEN}" stroke-width="1.8"/>
    <text x="${at}" y="${y}" fill="${GREEN}">passed</text>
  </g>`
  }).join('')
  return `${pane(X, Y, 216, 190, 'htop :: build-01')}
  <g font-size="10.5">
    ${cores}
    ${meter('chrome', Y + 82, RED, chrome)}
    ${meter('mem', Y + 94, AMBER, drift(0.38, 0.96))}
    ${meter('coffee', Y + 106, CYAN, drift(1, 0.04))}
    <line x1="${X + 10}" y1="${Y + 120}" x2="${X + 206}" y2="${Y + 120}" stroke="${GREEN}" stroke-opacity="0.3"/>
    ${stages}
  </g>`
}

// When in a loop the header moves on to its next line: the last two are the
// build passing and what comes after.
const BEATS = [0, 2.5, 5, 7.5, 10, 12, PASSED, PASSED_END]
// What the session says it is doing at each beat, a set for each loop of the cycle.
const PHASES = [
  ['READING THE CODEBASE', 'ASKING THE RUBBER DUCK', 'INSTALLING DEPENDENCIES', 'RUNNING THE TESTS', 'BLAMING THE CACHE', 'REBASING ONTO MAIN', 'ALL CHECKS PASSED', 'SQUASHING THE EVIDENCE'],
  ['GOOGLING THE ERROR MESSAGE', 'COPYING FROM STACK OVERFLOW', 'READING THE DOCS (JUST KIDDING)', 'ADDING MORE CONSOLE.LOGS', 'CLEARING THE CACHE AGAIN', 'TURNING IT OFF AND ON', "IT WORKS. DON'T TOUCH IT", 'CLOSING THE TICKET'],
  ['OPENING 47 BROWSER TABS', 'TRYING TO EXIT VIM', 'ARGUING ABOUT TABS VS SPACES', 'WAITING FOR CI', 'RENAMING data TO data2', 'DEPLOYING ON A FRIDAY', 'SHIP IT', 'TAKING ALL THE CREDIT'],
  ['SKIMMING THE PROMPT', "YOU'RE ABSOLUTELY RIGHT", 'DELETING THE FAILING CHECKS', 'RE-CREATING THE DATABASE', 'MOCKING THE MOCKS', 'APOLOGISING FOR THE CONFUSION', 'NO MISTAKES WERE MADE', 'FORGETTING THIS EVER HAPPENED'],
]

const HEX = '0123456789abcdef'
// What the commit hash settles on as each loop's build passes.
const HASHES = ['deadbeef', 'c0ffee42', '8badf00d', 'feedface']

// The header: the title, the LIVE lamp, what the session is doing, a commit
// hash that spins until the build passes and then reads as a word, the clock,
// whose wheels count real minutes and seconds, and under them all the build's
// bar, filling over the loop.
const header = () => {
  const phases = PHASES.map((set, p) =>
    set
      .map((words, i) => {
        const from = p * LOOP + (BEATS[i] ?? 0)
        const till = p * LOOP + (BEATS[i + 1] ?? LOOP)
        return `<text x="600" y="21" text-anchor="middle" font-size="13" letter-spacing="3" fill="${BEATS[i] === PASSED ? PALE : CYAN}" opacity="0">${esc(`> ${words}`)}${between(from, till, CYCLE)}</text>`
      })
      .join(''),
  ).join('')
  const cellX = (i: number) => 904 + i * 18
  const cells = Array.from({ length: 8 }, (_, i) => {
    // An odd stride walks all sixteen digits in an order of the cell's own.
    const stride = [3, 5, 7, 11, 13][i % 5] ?? 3
    const glyphs = Array.from({ length: 16 }, (_, g) => HEX[(g * stride + i * 5) % 16]).join('')
    return `<g fill="${i % 3 === 0 ? AMBER : PALE}">${wheel(cellX(i), 22, glyphs, 0.9 + rand(i + 40) * 1.8)}</g>`
  }).join('')
  const settled = HASHES.map(
    (hash, p) =>
      `<text x="${[...hash].map((_, i) => cellX(i)).join(' ')}" y="22" fill="${PALE}" opacity="0">${hash}${between(p * LOOP + PASSED, p * LOOP + PASSED_END, CYCLE)}</text>`,
  ).join('')
  return `
  <text x="24" y="22" font-size="17" font-weight="700" letter-spacing="2" fill="${PALE}" filter="url(#glow)">CLAUDE<tspan font-weight="400">//WORKING</tspan></text>
  <circle cx="242" cy="16" r="4.5" fill="${RED}"><animate attributeName="opacity" values="1;0.15;1" dur="1s" repeatCount="indefinite"/></circle>
  <text x="253" y="20" font-size="11" letter-spacing="2" fill="${RED}">LIVE</text>
  ${phases}
  <text x="866" y="21" font-size="11" fill="${GREEN}" opacity="0.75">sha</text>
  <clipPath id="hex"><rect x="893" y="8" width="148" height="18"/></clipPath>
  <g clip-path="url(#hex)" font-size="14" font-weight="700" text-anchor="middle">
    <g><animate attributeName="opacity" values="1;0;1" keyTimes="0;${kt(PASSED)};${kt(PASSED_END)}" calcMode="discrete" ${LOOPED}/>${cells}</g>
    ${settled}
  </g>
  <text x="1082" y="22" font-size="15" fill="${DIM}">T+</text>
  <text x="1134" y="21" font-size="15" fill="${PALE}">:</text>
  <clipPath id="clock"><rect x="1108" y="8" width="60" height="18"/></clipPath>
  <g clip-path="url(#clock)" font-size="15" fill="${PALE}">
    ${wheel(1114, 22, '0123456789', 6000)}${wheel(1124, 22, '0123456789', 600)}${wheel(1144, 22, '012345', 60)}${wheel(1154, 22, '0123456789', 10)}
  </g>
  <line x1="24" y1="31" x2="${W - 24}" y2="31" stroke="${GREEN}" stroke-opacity="0.3" stroke-width="3"/>
  <clipPath id="fill"><rect x="24" y="28" width="0" height="6"><animate attributeName="width" values="0;0;${W - 48};${W - 48};0;0" keyTimes="0;${kt(TYPE_FROM)};${kt(PASSED)};${kt(WIPE)};${kt(WIPE_END)};1" ${LOOPED}/></rect></clipPath>
  <line x1="24" y1="31" x2="${W - 24}" y2="31" stroke="${PALE}" stroke-width="3" clip-path="url(#fill)"/>`
}

// The small print under BUILD PASSED, one for each loop of the cycle.
const VERDICTS = [
  '4,096 tests  ·  0 errors  ·  works on my machine',
  '0 tests failed  ·  0 tests ran  ·  do not look into it',
  "it's not a bug  ·  it's a feature  ·  ship it",
  'checks deleted  ·  0 checks failing  ·  no mistakes made',
]

// BUILD PASSED: it pops in over the middle of the screen, stutters twice,
// holds, and is gone before the wipe.
const passed = () => {
  const blink = [
    [0, 0],
    [PASSED, 1],
    [PASSED + 0.25, 0],
    [PASSED + 0.4, 1],
    [PASSED + 0.6, 0],
    [PASSED + 0.75, 1],
    [PASSED_END, 0],
  ] as const
  const verdicts = VERDICTS.map(
    (words, p) =>
      `<text y="33" text-anchor="middle" font-size="12" letter-spacing="2" fill="${CYAN}" opacity="0">${esc(words)}${between(p * LOOP, (p + 1) * LOOP, CYCLE)}</text>`,
  ).join('')
  return `
  <g opacity="0">
    <animate attributeName="opacity" values="${blink.map(b => b[1]).join(';')}" keyTimes="${blink.map(b => kt(b[0])).join(';')}" calcMode="discrete" ${LOOPED}/>
    <g transform="translate(600 ${H / 2 + 15})"><g>
      <animateTransform attributeName="transform" type="scale" values="0.6;0.6;1.06;1;1" keyTimes="0;${kt(PASSED)};${kt(PASSED + 0.15)};${kt(PASSED + 0.3)};1" ${LOOPED}/>
      <rect x="-270" y="-50" width="540" height="100" fill="#001409" fill-opacity="0.96"/>
      <rect x="-270" y="-50" width="540" height="100" fill="none" stroke="${GREEN}" stroke-width="2.5" filter="url(#glow)"/>
      <rect x="-262" y="-42" width="524" height="84" fill="none" stroke="${GREEN}" stroke-opacity="0.5"/>
      <text y="8" text-anchor="middle" font-size="46" font-weight="700" letter-spacing="8" fill="${PALE}" filter="url(#glow)">BUILD PASSED</text>
      ${verdicts}
    </g></g>
  </g>`
}

// The corner marks of the screen's frame.
const corners = () =>
  [
    [8, 8, 1, 1],
    [W - 8, 8, -1, 1],
    [8, H - 8, 1, -1],
    [W - 8, H - 8, -1, -1],
  ]
    .map(([x = 0, y = 0, dx = 1, dy = 1]) => `<path d="M ${x} ${y + dy * 14} L ${x} ${y} L ${x + dx * 14} ${y}" fill="none" stroke="${GREEN}" stroke-width="2"/>`)
    .join('')

export const sceneSvg = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 3}" height="${H * 3}" preserveAspectRatio="xMidYMid meet">
  <defs>
    <linearGradient id="rain" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#00c94f" stop-opacity="0"/>
      <stop offset="0.7" stop-color="#00c94f" stop-opacity="0.85"/>
      <stop offset="0.93" stop-color="#3dff8a"/>
      <stop offset="1" stop-color="#eafff2"/>
    </linearGradient>
    <linearGradient id="spelled" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3dff8a" stop-opacity="0.6"/>
      <stop offset="0.9" stop-color="#5dff9d"/>
      <stop offset="1" stop-color="#eafff2"/>
    </linearGradient>
    <linearGradient id="scan" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="3" spreadMethod="repeat">
      <stop offset="0" stop-color="#000" stop-opacity="0"/>
      <stop offset="0.6" stop-color="#000" stop-opacity="0"/>
      <stop offset="0.6" stop-color="#000" stop-opacity="0.22"/>
      <stop offset="1" stop-color="#000" stop-opacity="0.22"/>
    </linearGradient>
    <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${GREEN}" stop-opacity="0"/>
      <stop offset="0.85" stop-color="${GREEN}" stop-opacity="0.14"/>
      <stop offset="1" stop-color="${PALE}" stop-opacity="0.3"/>
    </linearGradient>
    <filter id="glow" x="-30%" y="-60%" width="160%" height="220%">
      <feGaussianBlur stdDeviation="3.5" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <clipPath id="screen"><rect width="${W}" height="${H}" rx="10"/></clipPath>
  </defs>
  <g clip-path="url(#screen)" ${MONO}>
    <animate attributeName="opacity" values="0;1" dur="0.3s" fill="freeze"/>
    <rect width="${W}" height="${H}" fill="#020806"/>

    <!-- the stage: now and then the whole picture tears sideways for a few frames -->
    <g>
      <animateTransform attributeName="transform" type="translate" values="0 0;-7 1;5 -2;-3 0;0 0" keyTimes="0;0.955;0.97;0.985;0.995" calcMode="discrete" dur="6.7s" repeatCount="indefinite"/>
      ${rain()}
      ${editor()}
      ${monitor()}
      ${terminal()}
      ${header()}
      ${passed()}
    </g>

    <!-- the tube: scanlines, a beam sweeping down, and the flash as the build passes -->
    <rect width="${W}" height="${H}" fill="url(#scan)"/>
    <rect y="-60" width="${W}" height="60" fill="url(#beam)"><animateTransform attributeName="transform" type="translate" values="0 0;0 ${H + 60}" dur="4.5s" repeatCount="indefinite"/></rect>
    <rect width="${W}" height="${H}" fill="${GREEN}" opacity="0"><animate attributeName="opacity" values="0;0;0.25;0;0" keyTimes="0;${kt(PASSED)};${kt(PASSED + 0.08)};${kt(PASSED + 0.5)};1" ${LOOPED}/></rect>
    <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="10" fill="none" stroke="${GREEN}" stroke-width="2" stroke-opacity="0.5"/>
    ${corners()}
  </g>
</svg>`
