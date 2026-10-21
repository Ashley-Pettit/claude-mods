// The Deployment router tab's header: on the HUD card, the apps at the left
// inside a turning ring, and a lane of travelling packets to DEV and to PROD,
// each lane lit while any app pushes down it.

import { AMBER, CYAN, GREEN, H, INK, MONO, MUTED, SANS, W, digits, hull } from './hud'

export type Routing = { apps: number; dev: number; prod: number; locked: number }

const SOURCE = { x: 66, y: 116 }

// One lane: a curve from the source to a destination's pill, a dashed line
// that flows along it, and packets riding it while any app is routed there.
const lane = (y: number, colour: string, label: string, count: number, total: number) => {
  const path = `M ${SOURCE.x + 36},${SOURCE.y} C 190,${SOURCE.y} 210,${y} 292,${y}`
  const live = count > 0
  const packets = live
    ? [0, 0.5, 1.0]
        .map(
          begin =>
            `<circle r="3.2" fill="${colour}" filter="url(#glow)"><animateMotion dur="1.5s" begin="${begin}s" repeatCount="indefinite" path="${path}"/>` +
            `<animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.85;1" dur="1.5s" begin="${begin}s" repeatCount="indefinite"/></circle>`,
        )
        .join('')
    : ''
  return `
  <path d="${path}" fill="none" stroke="${colour}" stroke-width="1.6" stroke-dasharray="5 6" opacity="${live ? 0.6 : 0.15}">
    ${live ? `<animate attributeName="stroke-dashoffset" values="22;0" dur="0.9s" repeatCount="indefinite"/>` : ''}
  </path>
  ${packets}
  <g opacity="${live ? 1 : 0.4}">
    <path d="M300,${y - 15} H452 l10,10 V${y + 15} H292 V${y - 7} Z" fill="${colour}" opacity="0.12"/>
    <path d="M300,${y - 15} H452 l10,10 V${y + 15} H292 V${y - 7} Z" fill="none" stroke="${colour}" stroke-width="1.3"/>
    <circle cx="310" cy="${y}" r="4" fill="${colour}" filter="url(#glow)">${live ? `<animate attributeName="opacity" values="1;0.35;1" dur="1.2s" repeatCount="indefinite"/>` : ''}</circle>
    <text x="324" y="${y + 4.5}" ${SANS} font-size="12.5" font-weight="800" letter-spacing="2" fill="${colour}">${label}</text>
    <text x="452" y="${y + 4.5}" text-anchor="end" ${MONO} font-size="12" font-weight="700" fill="${INK}">${digits(count)}<tspan fill="${MUTED}">/${digits(total)}</tspan></text>
  </g>`
}

export const routerSvg = (routing: Routing) =>
  hull(
    CYAN,
    `
  <text x="26" y="30" ${MONO} font-size="9.5" font-weight="700" letter-spacing="2.5" fill="${CYAN}">LOGAN AI // AUTO PUSH</text>
  <text x="26" y="55" ${SANS} font-size="22" font-weight="800" fill="${INK}">Deployment router</text>
  <text x="${W - 26}" y="30" text-anchor="end" ${MONO} font-size="9.5" font-weight="700" letter-spacing="1.5" fill="${routing.locked > 0 ? AMBER : MUTED}">${
    routing.locked > 0 ? `PROD LOCKS ${digits(routing.locked)}` : 'NO PROD LOCKS'
  }</text>
  ${lane(96, CYAN, 'DEV', routing.dev, routing.apps)}
  ${lane(138, GREEN, 'PROD', routing.prod, routing.apps)}
  <g transform="translate(${SOURCE.x} ${SOURCE.y})">
    <circle r="36" fill="none" stroke="${CYAN}" stroke-width="1.2" stroke-dasharray="3 7" opacity="0.7">
      <animateTransform attributeName="transform" type="rotate" values="0;360" dur="14s" repeatCount="indefinite"/>
    </circle>
    <circle r="42" fill="none" stroke="${CYAN}" stroke-width="1" stroke-dasharray="40 26" opacity="0.3">
      <animateTransform attributeName="transform" type="rotate" values="360;0" dur="9s" repeatCount="indefinite"/>
    </circle>
    <circle r="28" fill="#0c1430" stroke="${INK}" stroke-width="1.4"/>
    <text y="3" text-anchor="middle" ${MONO} font-size="18" font-weight="700" fill="${INK}">${digits(routing.apps)}</text>
    <text y="15" text-anchor="middle" ${MONO} font-size="7.5" font-weight="700" letter-spacing="1.5" fill="${MUTED}">APPS</text>
  </g>
  <text x="26" y="${H - 14}" ${MONO} font-size="8.5" letter-spacing="1.5" fill="${MUTED}">GREEN = CLAUDE PUSHES WITHOUT ASKING</text>`,
  )
