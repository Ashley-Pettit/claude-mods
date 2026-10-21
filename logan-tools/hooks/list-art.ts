// One app's row as a drawn strip, for surfaces that draw Svg (the desktop
// app): dark, in the headers' style, with the app's name and a short readout
// at its right. The app's switches are real buttons beside the strip, so
// they can be pressed; the strip is what makes the list look like the HUD it
// sits under.

import { AMBER, GREEN, MONO, SANS, escape } from './hud'

const H = 28
const RED = '#f87171'

// A short readout at a strip's right-hand end: its words and its colour.
export type Readout = { text: string; colour: string; isPulsing?: boolean }

export const READOUT = {
  passed: { text: '✓ PASS', colour: GREEN },
  failed: { text: '✗ FAIL', colour: RED },
  running: { text: 'TESTING', colour: AMBER, isPulsing: true },
} as const

// A strip `width` units wide (drawn one unit to the pixel), in the accent
// colour, its name cut to the room the readout leaves.
export const strip = (name: string, width: number, accent: string, readout?: Readout) => {
  const w = Math.max(120, Math.round(width))
  const reserved = readout === undefined ? 0 : readout.text.length * 6.2 + 14
  const room = Math.max(6, Math.floor((w - 26 - reserved) / 6.3))
  const shown = name.length > room ? `${name.slice(0, room - 1)}…` : name
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w * 3}" height="${H * 3}" preserveAspectRatio="xMinYMin meet">
  <defs>
    <linearGradient id="strip" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#070b18"/><stop offset="1" stop-color="#151c38"/></linearGradient>
  </defs>
  <path d="M8,1 H${w - 1} V${H - 9} l-8,8 H1 V8 Z" fill="url(#strip)"/>
  <path d="M8,1 H${w - 1} V${H - 9} l-8,8 H1 V8 Z" fill="none" stroke="${accent}" stroke-width="1" opacity="0.35"/>
  <rect x="5" y="9" width="2.5" height="${H - 18}" rx="1.2" fill="${accent}"/>
  <text x="15" y="18.5" ${SANS} font-size="12" font-weight="600" fill="#e8edf7">${escape(shown)}</text>
  ${
    readout === undefined
      ? ''
      : `<text x="${w - 14}" y="18" text-anchor="end" ${MONO} font-size="8.5" font-weight="700" letter-spacing="0.6" fill="${readout.colour}">${escape(readout.text)}${
          readout.isPulsing === true ? `<animate attributeName="opacity" values="1;0.35;1" dur="1s" repeatCount="indefinite"/>` : ''
        }</text>`
  }
</svg>`
}
