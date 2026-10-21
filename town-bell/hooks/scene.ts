// The town bell as an animated SVG, for surfaces that draw Svg (the desktop
// app): at dusk the bell swings in its tower, rings ripple out, and the
// villagers run for the town centre and garrison inside. Animated with SMIL.
// Everything is drawn here from scratch; nothing is taken from the game.

const W = 960
const H = 150
const GROUND = 122
export const DUR = 5 // seconds: the last villager is inside by then

const SERIF = `font-family="Georgia, 'Times New Roman', serif"`

// The command is the person's own text: it goes into markup escaped.
const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const clip = (s: string, n: number) => {
  const line = s.replace(/\s+/g, ' ').trim()
  return line.length > n ? `${line.slice(0, n - 1)}…` : line
}

const stars = Array.from({ length: 40 }, (_, i) => {
  const r = Math.sin(i * 12.9898 + 78.233) * 43758.5453
  const s = Math.sin(i * 39.3468 + 11.135) * 24634.6345
  const x = Math.round((r - Math.floor(r)) * W)
  const y = Math.round((s - Math.floor(s)) * 70)
  return `<circle cx="${x}" cy="${y}" r="0.9" fill="#e8e2d0" opacity="0.6"/>`
}).join('')

// The town centre: timber walls, a tiled roof, a dark doorway, a flag.
const townCentre = `
  <g transform="translate(60 0)">
    <rect x="0" y="${GROUND - 46}" width="150" height="46" fill="#8a6a45" stroke="#2a1a0c" stroke-width="1.5"/>
    ${[20, 55, 95, 130].map(x => `<line x1="${x}" y1="${GROUND - 46}" x2="${x}" y2="${GROUND}" stroke="#5c4226" stroke-width="2"/>`).join('')}
    <polygon points="-12,${GROUND - 46} 75,${GROUND - 88} 162,${GROUND - 46}" fill="#8f3324" stroke="#2a1a0c" stroke-width="1.5"/>
    <polygon points="20,${GROUND - 62} 75,${GROUND - 88} 130,${GROUND - 62}" fill="#a84532" opacity="0.6"/>
    <rect x="108" y="${GROUND - 34}" width="26" height="34" rx="2" fill="#140d06" stroke="#2a1a0c" stroke-width="1.5"/>
    <rect x="22" y="${GROUND - 34}" width="16" height="14" fill="#f2b705" opacity="0.85" stroke="#2a1a0c"/>
    <rect x="58" y="${GROUND - 34}" width="16" height="14" fill="#f2b705" opacity="0.85" stroke="#2a1a0c"/>
    <line x1="75" y1="${GROUND - 88}" x2="75" y2="${GROUND - 116}" stroke="#d9d2bf" stroke-width="2"/>
    <path d="M75,${GROUND - 116} q9,-4 18,0 t18,0 v12 q-9,-4 -18,0 t-18,0 Z" fill="#3b82f6" stroke="#1d3d7a">
      <animate attributeName="d" dur="0.9s" repeatCount="indefinite" values="M75,${GROUND - 116} q9,-4 18,0 t18,0 v12 q-9,-4 -18,0 t-18,0 Z;M75,${GROUND - 116} q9,4 18,0 t18,0 v12 q-9,4 -18,0 t-18,0 Z;M75,${GROUND - 116} q9,-4 18,0 t18,0 v12 q-9,-4 -18,0 t-18,0 Z"/>
    </path>
  </g>`

// The bell tower: stone, an open arch at the top, the bell swinging in it.
const tower = `
  <g transform="translate(470 0)">
    <rect x="-22" y="34" width="44" height="${GROUND - 34}" fill="#8f98a3" stroke="#2b3138" stroke-width="1.5"/>
    ${[56, 78, 100].map(y => `<line x1="-22" y1="${y}" x2="22" y2="${y}" stroke="#6b747e" stroke-width="1"/>`).join('')}
    <polygon points="-30,34 0,6 30,34" fill="#5b3a26" stroke="#2a1a0c" stroke-width="1.5"/>
    <path d="M-14,74 v-22 a14,14 0 0 1 28,0 v22 Z" fill="#161a20" stroke="#2b3138"/>
    <g>
      <animateTransform attributeName="transform" type="rotate" values="-26 0 44;26 0 44;-26 0 44" dur="0.7s" repeatCount="indefinite" calcMode="spline" keyTimes="0;0.5;1" keySplines="0.4 0 0.6 1;0.4 0 0.6 1"/>
      <path d="M0,44 c-8,0 -9,10 -10,17 c-0.6,4 -3,5 -3,7 h26 c0,-2 -2.4,-3 -3,-7 c-1,-7 -2,-17 -10,-17 Z" fill="#e0a526" stroke="#5c3d05" stroke-width="1.2"/>
      <path d="M-5,50 c-2,4 -3,9 -3.5,13" stroke="#ffe27a" stroke-width="1.6" fill="none" stroke-linecap="round"/>
      <circle cx="0" cy="70" r="2.6" fill="#8a5a0c" stroke="#5c3d05"/>
    </g>
    ${[0, 0.35, 0.7].map(
      begin => `
    <g fill="none" stroke="#ffe27a" stroke-width="2" stroke-linecap="round" opacity="0">
      <animate attributeName="opacity" values="0;0.9;0" dur="1.05s" begin="${begin}s" repeatCount="indefinite"/>
      <path d="M34,44 a22,22 0 0 1 0,30"><animateTransform attributeName="transform" type="translate" values="0 0;26 0" dur="1.05s" begin="${begin}s" repeatCount="indefinite"/></path>
      <path d="M-34,44 a22,22 0 0 0 0,30"><animateTransform attributeName="transform" type="translate" values="0 0;-26 0" dur="1.05s" begin="${begin}s" repeatCount="indefinite"/></path>
    </g>`,
    ).join('')}
  </g>`

// One villager, running left: a head, a tunic, two legs that scissor.
const villager = (i: number) => {
  const tunics = ['#3b82f6', '#c0563a', '#4b7d46', '#b8923a', '#7a5cc0']
  const from = W + 20 + i * 46
  const reach = (2.6 + i * 0.5).toFixed(2)
  const leg = (dir: number) =>
    `<line x1="0" y1="-9" x2="0" y2="0" stroke="#2a1a0c" stroke-width="2.4" stroke-linecap="round"><animateTransform attributeName="transform" type="rotate" values="${dir * 32} 0 -9;${-dir * 32} 0 -9;${dir * 32} 0 -9" dur="0.28s" repeatCount="indefinite"/></line>`
  return `
  <g>
    <animateTransform attributeName="transform" type="translate" values="${from} ${GROUND};188 ${GROUND}" dur="${reach}s" fill="freeze"/>
    <animate attributeName="opacity" values="1;1;0" keyTimes="0;0.94;1" dur="${reach}s" fill="freeze"/>
    <g><animateTransform attributeName="transform" type="translate" values="0 0;0 -2;0 0" dur="0.28s" repeatCount="indefinite"/>
      ${leg(1)}${leg(-1)}
      <rect x="-4.5" y="-21" width="9" height="13" rx="3" fill="${tunics[i % tunics.length]}" stroke="#2a1a0c"/>
      <circle cx="0" cy="-25.5" r="4.6" fill="#e8b98a" stroke="#2a1a0c"/>
    </g>
  </g>`
}

export const bellSvg = (what: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 3}" height="${H * 3}" preserveAspectRatio="xMinYMin meet">
  <defs>
    <linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141a2b"/><stop offset="0.7" stop-color="#3a2c44"/><stop offset="1" stop-color="#7a4a3a"/></linearGradient>
    <clipPath id="frame"><rect width="${W}" height="${H}" rx="10"/></clipPath>
  </defs>
  <g clip-path="url(#frame)">
    <rect width="${W}" height="${H}" fill="url(#dusk)"/>
    ${stars}
    <rect y="${GROUND}" width="${W}" height="${H - GROUND}" fill="#26331f"/>
    <rect y="${GROUND}" width="${W}" height="2" fill="#3f5231"/>
    ${townCentre}
    ${tower}
    ${[0, 1, 2, 3, 4].map(villager).join('')}
    <text x="${W - 20}" y="30" text-anchor="end" ${SERIF} font-size="24" font-weight="700" fill="#ff6b5a">TOWN BELL!
      <animate attributeName="opacity" values="1;0.35;1" dur="0.7s" repeatCount="indefinite"/>
    </text>
    <text x="${W - 20}" y="52" text-anchor="end" ${SERIF} font-size="14" fill="#f1e3c0">${escape(clip(what, 70))}</text>
    <text x="${W - 20}" y="70" text-anchor="end" ${SERIF} font-size="12" font-style="italic" fill="#b9a57c">failed · villagers to the town centre</text>
  </g>
</svg>`
