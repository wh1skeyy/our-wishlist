#!/usr/bin/env node
/**
 * Generates the temporary demo artwork that fills every image slot:
 *   public/group.svg      the group photo on the back of every polaroid
 *   public/gifts/*.svg    gift card thumbnails
 *   public/travel/*.svg   travel card images
 *
 * All of it is disposable placeholder art — swap the files (or point
 * `image_url` at real URLs) and nothing else has to change. The style is
 * deliberately flat and hand-inked so it sits next to the character
 * drawings without looking like clip art from another family.
 *
 * Run: node scripts/generate-demo-art.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const ROOT = process.cwd()
const INK = '#3F3836'
const CREAM = '#FAF6EA'

function write(rel, svg) {
  const file = join(ROOT, 'public', rel)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, svg.replace(/\n\s*\n/g, '\n'), 'utf8')
  console.log('wrote', rel)
}

/** Wobbly ink line + paper grain, shared by every illustration. */
const DEFS = `
  <filter id="rough" x="-12%" y="-12%" width="124%" height="124%">
    <feTurbulence type="fractalNoise" baseFrequency="0.014" numOctaves="2" seed="11" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
  <filter id="grain">
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" stitchTiles="stitch"/>
    <feColorMatrix type="saturate" values="0"/>
  </filter>`

const grain = (w, h, o = 0.05) =>
  `<rect width="${w}" height="${h}" filter="url(#grain)" opacity="${o}"/>`

/* ------------------------------------------------------------------ *
 * Characters
 * ------------------------------------------------------------------ */

const PAL = {
  bunny: { bg1: '#FBE4E8', bg2: '#EEC0CA', fur: '#FFFDF8', inner: '#F6C3CB', muzzle: '#FBE9EC', accent: '#E88B99' },
  fox: { bg1: '#FBE0CC', bg2: '#F0BE96', fur: '#E8945A', inner: '#F8CDA9', muzzle: '#FFF3E6', accent: '#E87A35' },
  golden: { bg1: '#FBEED2', bg2: '#EED3A0', fur: '#EBC98F', inner: '#DDB877', muzzle: '#FFF7E4', accent: '#E5B77B' },
  cat: { bg1: '#EDE3F8', bg2: '#D3C0EE', fur: '#C9AEE8', inner: '#E4D2F7', muzzle: '#F7F1FD', accent: '#B18CD9' },
}

/** Ears, drawn around a head centred at (400, 404) with r ~ 150. */
const EARS = {
  bunny: (c) => `
    <ellipse cx="322" cy="196" rx="41" ry="124" transform="rotate(-9 322 196)" fill="${c.fur}"/>
    <ellipse cx="478" cy="196" rx="41" ry="124" transform="rotate(9 478 196)" fill="${c.fur}"/>
    <ellipse cx="322" cy="208" rx="19" ry="88" transform="rotate(-9 322 208)" fill="${c.inner}" stroke="none"/>
    <ellipse cx="478" cy="208" rx="19" ry="88" transform="rotate(9 478 208)" fill="${c.inner}" stroke="none"/>`,
  fox: (c) => `
    <path d="M282 330 L300 158 L404 268 Z" fill="${c.fur}"/>
    <path d="M518 330 L500 158 L396 268 Z" fill="${c.fur}"/>
    <path d="M306 300 L316 206 L368 264 Z" fill="${c.inner}" stroke="none"/>
    <path d="M494 300 L484 206 L432 264 Z" fill="${c.inner}" stroke="none"/>`,
  golden: (c) => `
    <ellipse cx="272" cy="392" rx="52" ry="104" transform="rotate(14 272 392)" fill="${c.fur}"/>
    <ellipse cx="528" cy="392" rx="52" ry="104" transform="rotate(-14 528 392)" fill="${c.fur}"/>
    <ellipse cx="272" cy="404" rx="24" ry="66" transform="rotate(14 272 404)" fill="${c.inner}" stroke="none"/>
    <ellipse cx="528" cy="404" rx="24" ry="66" transform="rotate(-14 528 404)" fill="${c.inner}" stroke="none"/>`,
  cat: (c) => `
    <path d="M286 336 L296 176 L400 274 Z" fill="${c.fur}"/>
    <path d="M514 336 L504 176 L400 274 Z" fill="${c.fur}"/>
    <path d="M308 306 L314 220 L366 268 Z" fill="${c.inner}" stroke="none"/>
    <path d="M492 306 L486 220 L434 268 Z" fill="${c.inner}" stroke="none"/>`,
}

/** A small prop that tells the four friends apart at a glance. */
const PROP = {
  bunny: () => `
    <path d="M312 148 q-26 -30 4 -46 q30 -16 40 12 q-30 8 -44 34 Z" fill="#E88B99"/>
    <circle cx="330" cy="126" r="9" fill="#E88B99"/>`,
  fox: () => `
    <path d="M268 596 q132 46 264 0 l-18 62 q-114 34 -228 0 Z" fill="#E87A35" stroke="none"/>
    <path d="M268 596 q132 46 264 0" fill="none"/>`,
  golden: () => `
    <path d="M300 590 q100 40 200 0 l-14 54 q-86 30 -172 0 Z" fill="#D9A25E" stroke="none"/>`,
  cat: () => `
    <path d="M300 586 q100 30 200 0" fill="none"/>
    <circle cx="400" cy="608" r="16" fill="#E5B77B" stroke="none"/>
    <path d="M388 600 h24" stroke-width="3"/>`,
}

function portrait(id) {
  const c = PAL[id]
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800" role="img">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0.6" y2="1">
      <stop offset="0" stop-color="${c.bg1}"/>
      <stop offset="1" stop-color="${c.bg2}"/>
    </linearGradient>
    <radialGradient id="halo" cx="0.5" cy="0.4" r="0.58">
      <stop offset="0" stop-color="#FFFFFF" stop-opacity="0.9"/>
      <stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/>
    </radialGradient>
    ${DEFS}
  </defs>
  <rect width="800" height="800" fill="url(#bg)"/>
  <rect width="800" height="800" fill="url(#halo)"/>

  <g filter="url(#rough)" stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
    <!-- shoulders -->
    <path d="M212 800 q0 -186 188 -186 t188 186 Z" fill="${c.fur}"/>
    ${EARS[id](c)}
    <ellipse cx="400" cy="404" rx="152" ry="142" fill="${c.fur}"/>
    <ellipse cx="400" cy="466" rx="68" ry="50" fill="${c.muzzle}" stroke="none"/>
    ${PROP[id]()}
  </g>

  <g stroke="${INK}" stroke-linecap="round">
    <ellipse cx="352" cy="392" rx="15" ry="18" fill="${INK}" stroke="none"/>
    <ellipse cx="448" cy="392" rx="15" ry="18" fill="${INK}" stroke="none"/>
    <circle cx="357" cy="386" r="5" fill="#FFFFFF" stroke="none"/>
    <circle cx="453" cy="386" r="5" fill="#FFFFFF" stroke="none"/>
    <path d="M400 434 q-16 10 -16 18 q0 10 16 10 q16 0 16 -10 q0 -8 -16 -18 Z" fill="${INK}" stroke="none"/>
    <path d="M400 462 v14" stroke-width="4"/>
    <path d="M400 476 q-20 20 -38 4" fill="none" stroke-width="4"/>
    <path d="M400 476 q20 20 38 4" fill="none" stroke-width="4"/>
    <ellipse cx="300" cy="452" rx="26" ry="16" fill="${c.accent}" opacity="0.35" stroke="none"/>
    <ellipse cx="500" cy="452" rx="26" ry="16" fill="${c.accent}" opacity="0.35" stroke="none"/>
    <path d="M232 386 q-34 -12 -46 -34" fill="none" stroke-width="4" opacity="0.5"/>
    <path d="M568 386 q34 -12 46 -34" fill="none" stroke-width="4" opacity="0.5"/>
  </g>
  ${grain(800, 800)}
</svg>`
}

for (const id of Object.keys(PAL)) write(`sprites/${id}.svg`, portrait(id))

/* ------------------------------------------------------------------ *
 * Group photo — the back of every polaroid
 * ------------------------------------------------------------------ */

function mini(id, x, y, s) {
  const c = PAL[id]
  const ear = {
    bunny: `<ellipse cx="${x - 15 * s}" cy="${y - 52 * s}" rx="${11 * s}" ry="${30 * s}" transform="rotate(-8 ${x - 15 * s} ${y - 52 * s})" fill="${c.fur}"/>
            <ellipse cx="${x + 15 * s}" cy="${y - 52 * s}" rx="${11 * s}" ry="${30 * s}" transform="rotate(8 ${x + 15 * s} ${y - 52 * s})" fill="${c.fur}"/>`,
    fox: `<path d="M${x - 34 * s} ${y - 18 * s} L${x - 26 * s} ${y - 60 * s} L${x - 2 * s} ${y - 30 * s} Z" fill="${c.fur}"/>
          <path d="M${x + 34 * s} ${y - 18 * s} L${x + 26 * s} ${y - 60 * s} L${x + 2 * s} ${y - 30 * s} Z" fill="${c.fur}"/>`,
    golden: `<ellipse cx="${x - 34 * s}" cy="${y - 6 * s}" rx="${13 * s}" ry="${26 * s}" transform="rotate(16 ${x - 34 * s} ${y - 6 * s})" fill="${c.fur}"/>
             <ellipse cx="${x + 34 * s}" cy="${y - 6 * s}" rx="${13 * s}" ry="${26 * s}" transform="rotate(-16 ${x + 34 * s} ${y - 6 * s})" fill="${c.fur}"/>`,
    cat: `<path d="M${x - 33 * s} ${y - 20 * s} L${x - 28 * s} ${y - 58 * s} L${x - 4 * s} ${y - 32 * s} Z" fill="${c.fur}"/>
          <path d="M${x + 33 * s} ${y - 20 * s} L${x + 28 * s} ${y - 58 * s} L${x + 4 * s} ${y - 32 * s} Z" fill="${c.fur}"/>`,
  }[id]

  return `<g stroke="${INK}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
    <ellipse cx="${x}" cy="${y + 66 * s}" rx="${34 * s}" ry="${40 * s}" fill="${c.fur}"/>
    ${ear}
    <circle cx="${x}" cy="${y}" r="${34 * s}" fill="${c.fur}"/>
    <circle cx="${x - 12 * s}" cy="${y - 2 * s}" r="${4 * s}" fill="${INK}" stroke="none"/>
    <circle cx="${x + 12 * s}" cy="${y - 2 * s}" r="${4 * s}" fill="${INK}" stroke="none"/>
    <path d="M${x - 6 * s} ${y + 12 * s} q${6 * s} ${7 * s} ${12 * s} 0" fill="none" stroke-width="2.6"/>
    <ellipse cx="${x - 22 * s}" cy="${y + 10 * s}" rx="${6 * s}" ry="${4 * s}" fill="${c.accent}" opacity="0.4" stroke="none"/>
    <ellipse cx="${x + 22 * s}" cy="${y + 10 * s}" rx="${6 * s}" ry="${4 * s}" fill="${c.accent}" opacity="0.4" stroke="none"/>
  </g>`
}

const group = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800" role="img">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FBD9C2"/>
      <stop offset="0.52" stop-color="#F3B49C"/>
      <stop offset="1" stop-color="#D98A80"/>
    </linearGradient>
    <radialGradient id="sun" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#FFF2D4" stop-opacity="0.95"/>
      <stop offset="1" stop-color="#FFF2D4" stop-opacity="0"/>
    </radialGradient>
    ${DEFS}
  </defs>
  <rect width="800" height="800" fill="url(#sky)"/>
  <circle cx="588" cy="212" r="220" fill="url(#sun)"/>
  <circle cx="588" cy="212" r="62" fill="#FFF6E2" opacity="0.85"/>

  <g filter="url(#rough)" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
    <path d="M0 610 q140 -90 300 -34 q160 56 300 -20 q120 -46 200 6 v238 H0 Z" fill="#C97F72" opacity="0.55" stroke="none"/>
    <path d="M0 664 q190 -64 400 -12 q210 52 400 -18 v166 H0 Z" fill="#B96F66" opacity="0.6" stroke="none"/>
  </g>

  <g filter="url(#rough)">
    ${mini('bunny', 168, 470, 1.16)}
    ${mini('fox', 348, 448, 1.22)}
    ${mini('golden', 528, 462, 1.18)}
    ${mini('cat', 690, 478, 1.1)}
  </g>

  <g stroke="${INK}" stroke-width="4" stroke-linecap="round" opacity="0.7" fill="none">
    <path d="M60 726 q120 -26 240 -4"/>
    <path d="M520 738 q110 -20 220 -2"/>
  </g>
  ${grain(800, 800, 0.06)}
</svg>`

write('group.svg', group)

/* ------------------------------------------------------------------ *
 * Gift thumbnails (square)
 * ------------------------------------------------------------------ */

const giftFrame = (bg1, bg2, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400" role="img">
  <defs>
    <linearGradient id="b" x1="0" y1="0" x2="0.7" y2="1">
      <stop offset="0" stop-color="${bg1}"/>
      <stop offset="1" stop-color="${bg2}"/>
    </linearGradient>
    ${DEFS}
  </defs>
  <rect width="400" height="400" fill="url(#b)"/>
  <g filter="url(#rough)" stroke="${INK}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">
    ${body}
  </g>
  ${grain(400, 400, 0.05)}
</svg>`

const GIFTS = {
  teapot: ['#F7E7DE', '#E9C9B6', `
    <path d="M150 196 q0 -46 60 -46 h40 q60 0 60 46 v56 q0 62 -80 62 t-80 -62 Z" fill="${CREAM}"/>
    <path d="M310 200 q44 8 44 46 t-44 42" fill="none"/>
    <path d="M196 152 q24 -34 68 -18" fill="none"/>
    <circle cx="228" cy="132" r="12" fill="${CREAM}"/>
    <path d="M170 254 q60 16 120 0" fill="none" opacity="0.6"/>
    <ellipse cx="96" cy="330" rx="42" ry="14" fill="${CREAM}"/>
    <path d="M62 330 q4 -46 34 -46 t34 46" fill="${CREAM}"/>
    <path d="M300 344 q0 -34 26 -34 t26 34 Z" fill="${CREAM}"/>`],
  apron: ['#EFE7D8', '#DCCDB4', `
    <path d="M150 118 q50 26 100 0 l10 40 q-60 28 -120 0 Z" fill="#C9B79A"/>
    <path d="M132 168 q68 24 136 0 l24 176 q-92 34 -184 0 Z" fill="${CREAM}"/>
    <path d="M132 168 l-26 -56" fill="none"/>
    <path d="M268 168 l26 -56" fill="none"/>
    <path d="M172 250 h96 v52 q-48 16 -96 0 Z" fill="none" stroke-width="3.5"/>
    <path d="M200 274 v18" fill="none" stroke-width="3"/>`],
  sketchbook: ['#F2E9DC', '#DED0BC', `
    <path d="M116 132 h168 q10 0 10 12 v148 q0 12 -12 12 H116 q-12 0 -12 -12 V144 q0 -12 12 -12 Z" fill="${CREAM}"/>
    <path d="M134 132 v172" fill="none"/>
    <path d="M166 190 h96 M166 218 h72" fill="none" stroke-width="3.5" opacity="0.75"/>
    <path d="M300 214 l18 -18 18 18 -18 96 -22 8 4 -104 Z" fill="#E8B45F"/>
    <path d="M300 310 l4 -22 14 8 Z" fill="${INK}" stroke="none"/>`],
  notebook: ['#E9E3D3', '#D2C7AE', `
    <path d="M132 130 h136 q14 0 14 14 v134 q0 14 -14 14 H132 q-14 0 -14 -14 V144 q0 -14 14 -14 Z" fill="#B98A5E"/>
    <path d="M132 130 h24 v162 h-24 q-14 0 -14 -14 V144 q0 -14 14 -14 Z" fill="#A5764C"/>
    <path d="M296 178 h-52" fill="none" stroke-width="6"/>
    <path d="M244 178 v-16 h52 v16" fill="none" stroke-width="3"/>
    <path d="M170 190 h70 M170 218 h50" fill="none" stroke-width="3" opacity="0.6"/>`],
  skillet: ['#EDE6DA', '#D6C9B4', `
    <circle cx="186" cy="212" r="92" fill="#4A4340"/>
    <circle cx="186" cy="212" r="74" fill="#5C5450" stroke="none"/>
    <path d="M274 200 q70 -18 82 16 q10 30 -30 38 q-30 6 -46 -6" fill="#4A4340"/>
    <ellipse cx="186" cy="212" rx="46" ry="30" fill="${CREAM}" opacity="0.85" stroke="none"/>
    <path d="M160 208 q26 -14 52 0" fill="none" stroke-width="3"/>`],
  picnic: ['#E7F0DF', '#CBDCC0', `
    <path d="M70 250 l130 -78 130 78 -130 78 Z" fill="#F3D6CE"/>
    <path d="M104 230 l26 -16 M148 204 l26 -16 M192 178 l26 -16" stroke="#E08C86" stroke-width="10" fill="none"/>
    <path d="M104 270 l26 16 M148 296 l26 16 M192 322 l26 16" stroke="#E08C86" stroke-width="10" fill="none"/>
    <path d="M204 292 q-4 -66 44 -66 t44 66 Z" fill="#C99A63"/>
    <path d="M248 226 v-14" fill="none"/>
    <path d="M222 292 q26 -12 52 0" fill="none" stroke-width="3"/>`],
  boardgame: ['#EDE6F5', '#D4C6E6', `
    <path d="M96 168 h208 v168 H96 Z" fill="${CREAM}"/>
    <path d="M200 168 v168 M96 252 h208" fill="none" stroke-width="3" opacity="0.5"/>
    <circle cx="148" cy="210" r="16" fill="#E88B99"/>
    <circle cx="252" cy="292" r="16" fill="#B18CD9"/>
    <circle cx="252" cy="210" r="10" fill="#E5B77B"/>
    <path d="M124 300 h40 v40 h-40 Z" fill="${CREAM}"/>
    <circle cx="136" cy="312" r="4" fill="${INK}" stroke="none"/>
    <circle cx="152" cy="328" r="4" fill="${INK}" stroke="none"/>`],
  lamp: ['#FBF0DA', '#EBD3A8', `
    <path d="M148 168 q52 -34 104 0 l22 62 q-74 30 -148 0 Z" fill="#E8C98A"/>
    <path d="M200 230 v92" fill="none" stroke-width="6"/>
    <path d="M164 344 q36 -18 72 0" fill="none" stroke-width="6"/>
    <circle cx="200" cy="216" r="12" fill="#FFF6DC" stroke="none"/>
    <path d="M200 168 v-22" fill="none"/>
    <path d="M96 300 q-26 40 0 66" fill="none" opacity="0.4"/>
    <path d="M304 300 q26 40 0 66" fill="none" opacity="0.4"/>`],
  coffee: ['#F5E8DE', '#E2C9B6', `
    <path d="M148 214 q-18 90 26 118 q40 24 76 -6 q30 -26 18 -112 Z" fill="#C98A4B"/>
    <path d="M262 214 l26 -30" fill="none" stroke-width="6"/>
    <path d="M148 214 h120" fill="none" stroke-width="5"/>
    <path d="M120 348 h170" fill="none" stroke-width="5"/>
    <path d="M168 190 q-6 -22 10 -30" fill="none" opacity="0.5"/>
    <path d="M204 186 q-6 -24 10 -34" fill="none" opacity="0.5"/>
    <path d="M282 330 q0 -32 26 -32 t26 32 Z" fill="${CREAM}"/>`],
}

for (const [name, [a, b, body]] of Object.entries(GIFTS)) {
  write(`gifts/${name}.svg`, giftFrame(a, b, body))
}

/* ------------------------------------------------------------------ *
 * Travel images (3:2 landscape)
 * ------------------------------------------------------------------ */

const travelFrame = (body, sky) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600" role="img">
  <defs>
    <linearGradient id="s" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${sky[0]}"/>
      <stop offset="1" stop-color="${sky[1]}"/>
    </linearGradient>
    ${DEFS}
  </defs>
  <rect width="800" height="600" fill="url(#s)"/>
  <g filter="url(#rough)" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
    ${body}
  </g>
  ${grain(800, 600, 0.05)}
</svg>`

write('travel/hoian.svg', travelFrame(`
  <circle cx="620" cy="150" r="54" fill="#FFE7B8" opacity="0.9"/>
  <path d="M0 320 h800 v280 H0 Z" fill="#6E8C8A" stroke="none"/>
  <path d="M0 336 h800" stroke="none"/>
  <path d="M60 336 v-96 h70 v96 Z" fill="#D9A46B"/>
  <path d="M150 336 v-124 h84 v124 Z" fill="#C98A5B"/>
  <path d="M254 336 v-84 h60 v84 Z" fill="#E0B27C"/>
  <path d="M80 270 h30 v34 H80 Z" fill="#FFE0A3" stroke="none"/>
  <path d="M172 250 h40 v40 h-40 Z" fill="#FFE0A3" stroke="none"/>
  <path d="M266 280 h28 v30 h-28 Z" fill="#FFE0A3" stroke="none"/>
  <path d="M330 250 q60 -30 120 0" fill="none" stroke-width="5"/>
  <g fill="#E8664B" stroke="none">
    <ellipse cx="366" cy="268" rx="14" ry="18"/><ellipse cx="404" cy="262" rx="14" ry="18"/>
    <ellipse cx="442" cy="270" rx="14" ry="18"/>
  </g>
  <path d="M366 250 v-22 M404 244 v-22 M442 252 v-22" stroke-width="3"/>
  <g fill="#FFD9A0" stroke="none" opacity="0.85">
    <circle cx="366" cy="272" r="9"/><circle cx="404" cy="266" r="9"/><circle cx="442" cy="274" r="9"/>
  </g>
  <path d="M470 400 q120 -18 240 4 q-60 40 -120 34 q-70 -8 -120 -38 Z" fill="#C9773F"/>
  <path d="M470 400 l240 4" stroke-width="4"/>
  <path d="M300 470 q100 -16 200 0" fill="none" stroke-width="3" opacity="0.5"/>
  <path d="M120 500 q80 -12 160 0" fill="none" stroke-width="3" opacity="0.5"/>
`, ['#F8CBA8', '#E88B6B']))

write('travel/hokkaido.svg', travelFrame(`
  <circle cx="200" cy="140" r="46" fill="#FFF6E0" opacity="0.85"/>
  <path d="M0 330 L180 170 L340 330 Z" fill="#E8EEF4"/>
  <path d="M240 350 L430 150 L640 350 Z" fill="#DCE6F0"/>
  <path d="M520 360 L700 210 L820 360 Z" fill="#E8EEF4"/>
  <path d="M430 150 L474 200 L386 200 Z" fill="#FFFFFF" stroke="none"/>
  <path d="M180 170 L216 212 L144 212 Z" fill="#FFFFFF" stroke="none"/>
  <path d="M0 352 h800 v248 H0 Z" fill="#F2F6FA" stroke="none"/>
  <g fill="#3E5B52" stroke="none">
    <path d="M120 470 l30 -70 l30 70 Z"/><path d="M120 512 l30 -70 l30 70 Z"/>
    <path d="M620 462 l26 -62 l26 62 Z"/><path d="M620 500 l26 -62 l26 62 Z"/>
    <path d="M690 486 l22 -52 l22 52 Z"/>
  </g>
  <path d="M240 400 q80 -20 160 0" fill="none" stroke-width="4" opacity="0.6"/>
  <path d="M440 470 q90 -18 180 0" fill="none" stroke-width="4" opacity="0.5"/>
  <g fill="#FFFFFF" stroke="none" opacity="0.9">
    <circle cx="300" cy="420" r="5"/><circle cx="360" cy="450" r="4"/><circle cx="480" cy="410" r="5"/>
    <circle cx="540" cy="470" r="4"/><circle cx="180" cy="440" r="4"/>
  </g>
`, ['#D9E8F4', '#A9C4DA']))

write('travel/dalat.svg', travelFrame(`
  <circle cx="620" cy="130" r="52" fill="#FFEBC2" opacity="0.9"/>
  <path d="M0 300 q160 -80 320 -20 q160 60 320 -10 q100 -44 160 -4 v334 H0 Z" fill="#8FAE86" stroke="none"/>
  <path d="M0 360 q200 -70 400 -10 q200 60 400 -6 v256 H0 Z" fill="#6E8F66" stroke="none"/>
  <path d="M0 440 q220 -60 440 -8 q200 46 360 -6 v174 H0 Z" fill="#54704F" stroke="none"/>
  <g fill="#3F5A3C" stroke="none">
    <path d="M110 400 l24 -58 l24 58 Z"/><path d="M110 436 l24 -58 l24 58 Z"/>
    <path d="M210 380 l20 -50 l20 50 Z"/>
    <path d="M640 420 l24 -56 l24 56 Z"/><path d="M700 396 l20 -48 l20 48 Z"/>
  </g>
  <path d="M60 500 q120 -26 240 -4" fill="none" stroke-width="4" opacity="0.55"/>
  <path d="M420 512 q140 -22 280 -2" fill="none" stroke-width="4" opacity="0.5"/>
  <g fill="#C98A4B" stroke="none" opacity="0.85">
    <circle cx="180" cy="520" r="7"/><circle cx="220" cy="534" r="7"/><circle cx="260" cy="518" r="7"/>
    <circle cx="520" cy="540" r="7"/><circle cx="560" cy="524" r="7"/>
  </g>
`, ['#D8E9CE', '#A6C2A0']))

console.log('\ndone — demo artwork regenerated')
