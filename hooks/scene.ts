import { LAP, moveOf, phaseOf, trackOf, xOf } from './motion'
import type { Act } from './motion'

/** 고양이가 하는 일. 사용량과 작업 여부가 정한다. */
export type Pose = 'walk' | 'yawn' | 'bristle' | 'sleep' | 'work' | 'stretch'
export type Time = 'morning' | 'day' | 'sunset' | 'night'

/** 회색 영역 전체 높이(px)의 추정치. 고양이 그림이 위아래를 채운다. */
export const SCENE_HEIGHT = 40
/** 회색 영역의 둥근 모서리. */
const CORNER = 14
/** 그림 좌표의 높이. 폭도 이 비율로 잰다. */
const UNITS = 40
const MAX_WIDTH = 420
const MIN_WIDTH = 150
const WIDTH_STEP = 30

/** 치즈 고양이. far 뒤쪽 다리와 접힌 선, point 발·꼬리 끝, bib 가슴, tabby 줄무늬. */
const CAT = {
  base: '#F8BA76',
  far: '#D58C49',
  point: '#FFF1DF',
  bib: '#FFF1DF',
  earNear: '#F8BA76',
  earFar: '#D58C49',
  ear: '#F0948A',
  eye: '#4A3122',
  nose: '#C9675F',
  whisker: '#A8703C',
  tabby: '#E2924A',
}

/** 모든 포즈는 오른쪽을 보는 옆모습. 같은 털색은 한 면으로 이어 이음새가 없다. */
const SKULL = 'M-6.8 2C-7.3 -2.8 -3.9 -6.7 .6 -6.7C3.7 -6.7 5.7 -5 6.5 -2.4C6.9 -1.2 8 -.8 8.8 .2C9.5 1.2 9.2 2.5 8.3 3.1C7.6 3.7 7 5 5.2 5.7C2.6 6.7 -.8 6.9 -3.2 6.1C-5.4 5.3 -6.6 4 -6.8 2Z'
const EYES = {
  open: () => `<g class="blink"><ellipse cx="3.7" cy="-.9" rx="1.15" ry="1.6" fill="${CAT.eye}"/><circle cx="4.1" cy="-1.5" r=".42" fill="#fff"/></g>`,
  shut: () => `<path d="M2.2 -.8Q3.6 .6 5 -.7" fill="none" stroke="${CAT.eye}" stroke-width=".8" stroke-linecap="round"/>`,
  wide: () => `<circle cx="3.6" cy="-1.2" r="2" fill="#FFFDF4"/><ellipse cx="4" cy="-1.2" rx=".65" ry="1.15" fill="#20222c"/>`,
  blinkYawn: () => `<g class="eo">${EYES.open()}</g><g class="es">${EYES.shut()}</g>`,
}
const MOUTH = {
  smile: () => `<path d="M8.2 2.2Q7.2 3.5 5.6 2.9" fill="none" stroke="${CAT.nose}" stroke-width=".55" stroke-linecap="round"/>`,
  hiss: () => `<path d="M8.6 2.4L5.2 2.6Q5.6 5 7.6 4.6Z" fill="#8E3346"/><path d="M7.6 2.5L7.3 3.6L6.9 2.5Z" fill="#fff"/>`,
  yawn: () => `<path class="mouth" d="M8.9 1.9L4.9 2.4C4.9 5 6.4 6.4 8 6Z" fill="#A34556"/>`,
}
const EARS = {
  up: () => [`<path d="M1.6 -5.6C1.7 -8.2 2.7 -10.2 3.9 -11C5 -9.6 5.6 -7 5 -4.4Z" fill="${CAT.earFar}"/>`,
    `<path d="M-5 -3.6C-5.4 -6.8 -4.9 -9.8 -3.8 -11.6C-1.6 -10.6 .8 -8.4 1.7 -5.6Z" fill="${CAT.earNear}"/><path d="M-3.6 -5C-3.8 -7 -3.6 -8.6 -3 -9.8C-1.7 -8.9 -.6 -7.6 0 -6Z" fill="${CAT.ear}"/>`],
  back: () => [`<path d="M-1.6 -5.4C-3.4 -7.8 -5.2 -8.9 -7 -9.2C-6.8 -7 -5.6 -5 -3.8 -3.6Z" fill="${CAT.earFar}"/>`,
    `<path d="M-2.4 -5.6C-5.2 -7 -7.8 -7.4 -10 -6.8C-9.2 -4.4 -7.4 -2.2 -5.2 -1.2Z" fill="${CAT.earNear}"/><path d="M-4 -5C-5.6 -5.9 -7.2 -6.2 -8.5 -6C-7.8 -4.7 -6.8 -3.5 -5.6 -2.8Z" fill="${CAT.ear}"/>`],
}
type Face = {
  eyes?: keyof typeof EYES
  mouth?: keyof typeof MOUTH
  ears?: keyof typeof EARS
  cls?: string
  tilt?: number
}

const head = (
  x: number,
  y: number,
  { eyes = 'open', mouth = 'smile', cls = '', tilt = 0, ears = 'up' }: Face = {},
) => {
  const [far, near] = EARS[ears]()
  return `<g transform="translate(${x} ${y}) rotate(${tilt})"><g class="${cls}">${far}<path d="${SKULL}" fill="${CAT.base}"/>
  <clipPath id="skull"><path d="${SKULL}"/></clipPath><g clip-path="url(#skull)">
    <ellipse cx="7.4" cy="3" rx="3.6" ry="2.6" fill="${CAT.bib}"/>
    <path d="M.4 -7.4L.2 -4.4M2.8 -7L2.3 -4.6M-6.8 1.2L-4.2 .9M-6.6 3.4L-4.2 2.8" stroke="${CAT.tabby}" stroke-width="1" stroke-linecap="round"/></g>
  ${near}<ellipse cx="2.9" cy="2.6" rx="1.5" ry=".85" fill="#F08A8A" opacity=".35"/>
  ${EYES[eyes]()}${MOUTH[mouth]()}<path d="M8 -.5Q9.1 -.5 9.2 .5Q8.9 1.3 8.1 1Q7.6 .2 8 -.5Z" fill="${CAT.nose}"/>
  <path d="M5.6 2.1L.4 1.2M5.6 2.8L.8 3.6" stroke="${CAT.whisker}" stroke-width=".28" stroke-linecap="round" opacity=".75"/></g></g>`
}

// 뒷다리는 허벅지와 뒤꿈치가 꺾이고, 앞다리는 곧게 내려온다. y=38이 바닥.
const SHAPES = {
  hind: ['M-4.4 -4C-5.2 .4 -3.4 3.6 -1.8 5.6C-3 7.6 -3 9 -2.2 10.8Q-2 12 -.8 12H2Q3.3 12 2.7 10.9Q2.1 10.1 .6 10C.2 8.6 1 7.2 2 5.6C4 2.6 4.8 -.4 4.4 -4Z', 'M-2.5 9.9Q-2.2 12 -.8 12H2Q3.3 12 2.7 10.9Q2.1 10.1 .6 10Z'],
  fore: ['M-2.8 -4C-2.5 2 -1.6 6 -1.5 10.5Q-1.5 12 -.2 12H2.1Q3.4 12 2.8 10.9Q2.3 10.1 1.1 10C1.2 6 2.6 1.6 3 -4Z', 'M-1.5 9.4V10.5Q-1.5 12 -.2 12H2.1Q3.4 12 2.8 10.9Q2.3 10.1 1.1 9.4Z'],
}
const leg = (kind: keyof typeof SHAPES, x: number, cls = '', far = false) => `<g transform="translate(${x} 26)"><g class="${cls}"><path d="${SHAPES[kind][0]}" fill="${far ? CAT.far : CAT.base}"/><path d="${SHAPES[kind][1]}" fill="${CAT.point}" opacity="${far ? .75 : 1}"/></g></g>`
const tail = (d: string, cls = 'tail', w = 3) => `<g class="${cls}"><path d="${d}" fill="none" stroke="${CAT.base}" stroke-width="${w}" stroke-linecap="round"/><path d="${d}" pathLength="100" fill="none" stroke="${CAT.point}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="26 200" stroke-dashoffset="-74"/></g>`
const tabby = (d: string) => `<path d="${d}" stroke="${CAT.tabby}" stroke-width="1.4" stroke-linecap="round" fill="none"/>`
const fold = (d: string) => `<path d="${d}" stroke="${CAT.far}" stroke-width=".9" stroke-linecap="round" fill="none" opacity=".8"/>`
const paw = (x: number, w = 5.4) => `<rect x="${x}" y="35" width="${w}" height="3" rx="1.5" fill="${CAT.point}"/>`

const SIT = {
  // 앞발로 바닥을 짚고 앉은 몸
  rest: 'M24.6 9C21 15 14.6 18.6 12.2 26.6C10.4 33 11.6 38 17 38H35C37.4 38 37.2 35.8 35.4 35.4C34.6 34 34.8 31.4 35.2 28.6C35.8 24.6 37.8 20.6 35.8 13.6Z',
  // 앞발을 들고 앉은 몸
  type: 'M24.6 9C21 15 14.6 18.6 12.2 26.6C10.4 33 11.6 38 17 38H30.6C34 37.6 34.4 32 35 28C35.6 24 37.6 20 35.8 13.6Z',
}
const chest = () => `<path d="M35.4 15C37.2 20.4 35.6 24.6 35 28.4C32.6 26.6 31.2 21.4 32.4 16Z" fill="${CAT.bib}"/>`
const haunch = () => `${fold('M27.2 37.4C28.6 32 25 27.6 19.6 28')}${tabby('M14.2 24L17 25.2M12.6 28.2L15.6 28.8M12.2 32.4H15')}`

const LAPTOP = `<path d="M53 36.8L57.8 22.8" stroke="#59617A" stroke-width="1.5" stroke-linecap="round"/><path d="M52.3 35.6L56.8 22.9" stroke="#D3F2FF" stroke-width=".7" stroke-linecap="round"/><rect x="38.6" y="36.4" width="15.4" height="1.6" rx=".8" fill="#AAB2C4"/>`

const POSES: Record<Pose, (tired: boolean) => string> = {
  walk: () => `${tail('M12 18.4C6 18.4 3 14.4 4.4 9.4C5.4 6 3.8 3.8 1.4 4.2')}
    ${leg('hind', 18.6, 'leg b', true)}${leg('fore', 41.6, 'leg a', true)}
    <g class="bob"><path d="M9.2 21.6C8.6 17 12.4 15 17 15C23 15.2 27.6 16.8 32.6 15.8C37 14.8 39.4 11.6 42.6 8.6L51.6 15C49.6 19.6 47.8 23.6 43.8 26.4C39 28.6 34.4 27.2 29.4 26.6C24.6 26.2 21 26.4 17.4 28C12.4 28.8 9.6 25.8 9.2 21.6Z" fill="${CAT.base}"/>
    <path d="M47.6 18C46.6 21.6 45.4 24.4 42.8 26.6C45.8 25.4 48.2 22.4 50.2 18Z" fill="${CAT.bib}"/>${tabby('M18 15.6V19M22.6 15.8L22.4 19.2M27.2 16.6L26.8 19.8M31.6 16.6L31.4 19.6')}</g>
    ${leg('hind', 14.6, 'leg a')}${leg('fore', 39.4, 'leg b')}
    ${head(48.6, 11.8, { cls: 'bob2' })}`,
  yawn: () => `${tail('M15 36.3C7 37.4 2.4 33.4 4.2 28.4C5.4 25 3.8 22.8 1.4 23.2', 'tail2')}
    <path d="${SIT.rest}" fill="${CAT.base}"/>${chest()}${haunch()}${fold('M30.6 37.4C30.4 33 30.8 29.4 31.6 26.6')}${paw(24.2, 5.8)}${paw(31.6)}
    ${head(31, 11.4, { eyes: 'blinkYawn', mouth: 'yawn', cls: 'lift' })}`,
  bristle: () => `<g class="shake"><path d="M16 23C10.4 20 7.2 12.6 7.4 5.6C7.6 1.4 12.4 1 13.2 5C14.2 10.6 16.4 14.4 20.4 16.6Z" fill="${CAT.base}"/><path d="M7.7 9.8C7.4 8.4 7.4 7 7.4 5.6C7.6 1.4 12.4 1 13.2 5C13.5 6.6 13.9 8 14.5 9.4Q11 11.4 7.7 9.8Z" fill="${CAT.point}"/>
    <path d="M7.6 9.6Q6.4 10 5.4 9.4Q6.4 11.6 8 12.4ZM8.6 13.4Q7.4 14.2 6.4 13.8Q7.8 16 9.8 16.4ZM13.8 8Q15 7.8 15.8 6.8Q15.8 9.4 14.6 11Z" fill="${CAT.base}"/>
    ${leg('hind', 21.4, '', true)}${leg('fore', 42.6, '', true)}
    <path d="M12.4 24C11.6 16.4 17.4 9.6 26.4 9C34.8 8.6 40.6 12.4 44.4 16.8L51 24.6C48 28.2 44 28.6 40.4 27C35 22.4 25.6 22 20.4 27.4C16.6 30 12.8 28.6 12.4 24Z" fill="${CAT.base}"/>
    <path d="M15.4 14.6Q15.4 11.6 14.2 9.8Q17.4 10.2 19.4 11.6Q19.4 8.8 18.4 7Q21.6 7.6 23.4 9.4Q23.8 7 23.2 5.2Q26.2 6.4 27.6 8.9Q28.4 6.8 28.2 5Q31 6.6 32 9.4Q33 7.8 33.2 6.2Q35.6 8.2 36.2 10.8Q37.4 9.6 38 8.4Q39.8 10.8 39.8 13.2L30 18Z" fill="${CAT.base}"/>${tabby('M20 12.4L21.2 15.8M25.6 10.6L26 14M31.2 10.8L31 14.2M36.4 12.8L35.2 15.8')}
    ${leg('hind', 17)}${leg('fore', 40)}${head(49.6, 19.6, { eyes: 'wide', mouth: 'hiss', ears: 'back', tilt: 4 })}</g>`,
  sleep: () => `<g class="breathe"><path d="M11 38C6.4 37.8 6.6 31 11.2 26.4C16.6 21.2 27.4 20 35.6 22.8C43.4 25.6 47.4 31 46.6 38Z" fill="${CAT.base}"/>${tabby('M19 22.8L20 26M24.6 21.6L25.2 25M30.2 22L30.4 25.4')}</g>
    ${fold('M26.6 36.6C28.4 31.8 24.6 27.6 18.4 28.4')}<rect x="40" y="35" width="17.4" height="3" rx="1.5" fill="${CAT.far}"/><rect x="53" y="35" width="4.6" height="3" rx="1.5" fill="${CAT.point}"/>
    <path d="M10.6 34C14.4 37.4 22 36.4 28.6 36.3" fill="none" stroke="${CAT.far}" stroke-width="4.2" stroke-linecap="round" opacity=".5"/>${tail('M10.4 34C14 37.4 22 36.6 29 36.5', 'still')}
    ${head(45.4, 30, { eyes: 'shut', tilt: 8 })}
    <g font-family="Georgia,serif" font-style="italic" fill="#fff"><text class="z z1" x="54" y="20" font-size="6">z</text><text class="z z2" x="58" y="14.5" font-size="7.5">z</text><text class="z z3" x="63" y="9.5" font-size="9">z</text></g>`,
  work: (tired: boolean) => `${tail('M15 36.3C7 37.4 2.4 33.4 4.2 28.4C5.4 25 3.8 22.8 1.4 23.2', 'tail2')}
    <path class="glow" d="M57.6 23.6L36 15L38.6 36H53.4Z" fill="url(#beam)"/>
    <g class="tap b"><path d="M33 24.6Q37.4 31.4 46.4 33.8" fill="none" stroke="${CAT.far}" stroke-width="2.9" stroke-linecap="round"/><circle cx="46.8" cy="33.9" r="1.6" fill="${CAT.point}" opacity=".8"/></g>
    <path d="${SIT.type}" fill="${CAT.base}"/>${chest()}${haunch()}${paw(25.4, 6.6)}
    ${LAPTOP}
    <g class="tap a"><path d="M31 24.4Q33.6 32 42.4 34" fill="none" stroke="${CAT.far}" stroke-width="4" stroke-linecap="round" opacity=".45"/><path d="M31 24Q33.8 31.8 42.6 33.9" fill="none" stroke="${CAT.base}" stroke-width="3.1" stroke-linecap="round"/><circle cx="43" cy="34" r="1.7" fill="${CAT.point}"/></g>
    ${head(31, 11.4, { eyes: tired ? 'shut' : 'open', cls: tired ? 'doze' : 'sway', tilt: 9 })}
    ${tired ? '<path class="sweat" d="M21.4 3Q24 6.6 21.4 7.6Q18.8 6.6 21.4 3Z" fill="#8ADBFF"/>' : ''}`,
  stretch: () => `${tail('M14 15.6C9.6 12.4 10 7.6 13 5C14.8 3.2 14 1.2 12 1.4')}
    ${leg('hind', 20.4, '', true)}<g class="pull"><path d="M42 31Q50 35 60.4 36.4" stroke="${CAT.far}" stroke-width="2.9" stroke-linecap="round" fill="none"/>
    <path d="M11.4 22C10.4 14.8 15.4 11.2 21.4 13C29.6 16 35.4 22.6 43.4 25L50 31.4C47.4 36 41.4 36.6 36 34.4C29.4 31.4 25.6 27 20.4 28C14.8 29 12 26.6 11.4 22Z" fill="${CAT.base}"/>${tabby('M20 13.4L19 16.8M24.8 15.4L23.2 18.6M29.4 18.4L27.4 21.4')}
    <path d="M40.6 32.4Q47 36 56.6 36.5" stroke="${CAT.base}" stroke-width="3.1" stroke-linecap="round" fill="none"/><circle cx="57" cy="36.4" r="1.6" fill="${CAT.point}"/>
    ${head(48.6, 25.4, { eyes: 'shut', tilt: -4 })}</g>${leg('hind', 16)}`,
}

type Sky = {
  sky: string[]
  orb: [color: string, x: number, y: number, r: number]
  hills: [string, string]
  ground: string
  cloud: number
  stars?: boolean
}

const TIMES: Record<Time, Sky> = {
  morning: { sky: ['#A9D8EE', '#FBE6CF', '#FFD9B8'], orb: ['#FFF6DC', 60, 22, 6], hills: ['#B9D3C6', '#94BCA6'], ground: '#739F88', cloud: .75 },
  day: { sky: ['#6DB9EC', '#A9DAF6', '#DFF3FB'], orb: ['#FFF3B8', 70, 10, 5], hills: ['#A5D2B4', '#7DBB93'], ground: '#5FA27A', cloud: .95 },
  sunset: { sky: ['#544A8C', '#D9738A', '#FFB97F'], orb: ['#FFE3A8', 76, 24, 7.5], hills: ['#8B5387', '#5D3F74'], ground: '#402E5C', cloud: .28 },
  night: { sky: ['#0E1533', '#1E2A58', '#3A4A84'], orb: ['#FFF4D2', 76, 11, 5], hills: ['#27335F', '#1B2549'], ground: '#131A38', cloud: .08, stars: true },
}
const STARS = [[22, 8], [40, 15], [56, 5], [95, 7], [112, 15], [131, 5], [150, 12], [168, 6], [186, 14], [204, 5], [222, 11], [243, 6], [262, 13], [282, 7]]
const cloud = (x: number, y: number, s: number) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 6C-3 6 -3 2 0 2C1 -1.6 6 -2 7.4 .8C9 -1 13 0 12.8 2.4C16 2 16.4 6 13.6 6Z" fill="#fff"/>`
const tree = (x: number, y: number, s: number, f: string) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -11L3.4 -4.6H2L4.4 0H-4.4L-2 -4.6H-3.4Z" fill="${f}"/>`
/** 300 폭의 언덕과 땅. 더 넓으면 뒤집어 이어 붙인다. */
const hills = (t: Sky) => `<path d="M0 30C26 20 48 22 72 28C98 18 126 17 152 27C180 19 206 20 232 27C256 20 280 21 300 28V40H0Z" fill="${t.hills[0]}"/>
  <path d="M0 34C30 27 58 28 88 33C120 25 150 27 182 33C214 26 250 27 300 34V40H0Z" fill="${t.hills[1]}"/>
  ${tree(98, 33, .8, t.ground)}${tree(105, 34, .55, t.ground)}${tree(206, 32, .7, t.ground)}${tree(270, 33, .9, t.ground)}${tree(278, 34, .6, t.ground)}
  <path d="M0 37Q75 35.4 150 36.6T300 36.4V40H0Z" fill="${t.ground}"/>`

const sceneArt = (t: Sky, W: number) => {
  const [oc, orbX, oy, or] = t.orb, ox = W < 200 ? 24 : orbX
  return `<rect width="${W}" height="40" fill="url(#sky)"/>
  ${t.stars ? STARS.map(([x, y], i) => `<circle class="star s${i % 4}" cx="${x}" cy="${y}" r="${i % 3 ? .55 : .85}" fill="#fff"/>`).join('') + '<path class="shoot" d="M0 0L-13 -5" stroke="url(#trail)" stroke-width=".9" stroke-linecap="round"/>' : ''}
  <circle cx="${ox}" cy="${oy}" r="${or * 2.6}" fill="${oc}" opacity=".16"/><circle cx="${ox}" cy="${oy}" r="${or * 1.7}" fill="${oc}" opacity=".22"/>
  ${t.stars ? `<path d="M${ox + 1.4} ${oy - or}A${or} ${or} 0 1 0 ${ox + or} ${oy + 1.6}A${or * .82} ${or * .82} 0 0 1 ${ox + 1.4} ${oy - or}Z" fill="${oc}"/>` : `<circle cx="${ox}" cy="${oy}" r="${or}" fill="${oc}"/>`}
  <g class="drift" opacity="${t.cloud}">${cloud(110, 8, .9)}${cloud(178, 13, .6)}${cloud(246, 6, 1)}</g>
  ${hills(t)}`
}

const seconds = (value: number) => `${value.toFixed(2)}s`
/** 자세가 겹쳐 바뀌는 시간(초). */
const FADE = 0.2

/** clock은 그림을 만든 시각(초). 그림을 새로 그려도 구름과 별이 이어지게 한다. */
const css = (far: number, clock: number) => `
  g,path,ellipse,text,circle{transform-box:fill-box}
  .leg{transform-origin:50% 15%;animation:leg .8s ease-in-out infinite alternate}.leg.b{animation-delay:-.8s}@keyframes leg{from{transform:rotate(17deg)}to{transform:rotate(-17deg)}}
  .tail{transform-origin:90% 100%;animation:tail 2.2s ease-in-out infinite alternate}@keyframes tail{from{transform:rotate(-7deg)}to{transform:rotate(9deg)}}
  .tail2{transform-origin:50% 100%;animation:tail2 2.4s ease-in-out infinite alternate}@keyframes tail2{from{transform:rotate(-4deg)}to{transform:rotate(5deg)}}
  .bob{animation:bob .4s ease-in-out infinite alternate}.bob2{animation:bob .8s ease-in-out infinite alternate}@keyframes bob{to{transform:translateY(.6px)}}
  .sway{animation:sway 2.2s ease-in-out infinite alternate}@keyframes sway{from{transform:rotate(-2deg)}to{transform:rotate(2.5deg) translateY(.4px)}}
  .blink{transform-origin:50% 50%;animation:blink 4.2s infinite}@keyframes blink{0%,94%,100%{transform:none}97%{transform:scaleY(.1)}}
  .lift{transform-origin:20% 90%;animation:lift 6s ease-in-out infinite}@keyframes lift{0%,42%,90%,100%{transform:none}56%,76%{transform:rotate(-16deg)}}
  .doze{animation:doze 3s ease-in-out infinite}@keyframes doze{0%,20%{transform:none}75%{transform:translateY(2.4px) rotate(5deg)}82%,100%{transform:none}}
  .mouth{transform-origin:20% 0;animation:yawn 6s infinite}@keyframes yawn{0%,45%,85%,100%{transform:scale(.6,.05)}55%,75%{transform:scale(1.15,1.1)}}
  .eo{animation:eo 6s infinite}.es{animation:es 6s infinite}@keyframes eo{0%,47%,83%,100%{opacity:1}50%,80%{opacity:0}}@keyframes es{0%,47%,83%,100%{opacity:0}50%,80%{opacity:1}}
  .shake{animation:shake .18s linear infinite alternate}@keyframes shake{from{transform:translateX(-.2px)}to{transform:translateX(.2px)}}
  .breathe{transform-origin:50% 100%;animation:breathe 2.8s ease-in-out infinite alternate}@keyframes breathe{to{transform:scaleY(1.06)}}
  .z{animation:z 3.6s infinite;opacity:0}.z2{animation-delay:.5s}.z3{animation-delay:1s}@keyframes z{0%{opacity:0;transform:translateY(2px)}30%,60%{opacity:.9}100%{opacity:0;transform:translateY(-3px)}}
  .tap{animation:tap .24s ease-in-out infinite alternate}.tap.b{animation-delay:-.24s}@keyframes tap{from{transform:translateY(-1.5px)}to{transform:translateY(.4px)}}
  .glow{animation:glow 1.6s infinite alternate}@keyframes glow{from{opacity:.5}to{opacity:.9}}
  .sweat{animation:sweat 1.8s infinite}@keyframes sweat{0%{opacity:0;transform:translateY(-1px)}30%{opacity:1}100%{opacity:0;transform:translateY(5px)}}
  .pull{animation:pull 2s ease-in-out infinite alternate}@keyframes pull{to{transform:translateX(1.2px)}}
  .star{animation:star 3.4s ease-in-out ${seconds(-clock % 6.8)} infinite alternate}@keyframes star{from{opacity:.25}to{opacity:1}}
  ${[0.9, 1.8, 2.6].map((late, i) => `.s${i + 1}{animation-delay:${seconds(-((clock + late) % 6.8))}}`).join('')}
  .shoot{animation:shoot 11s linear ${seconds(-clock % 11)} infinite;opacity:0}@keyframes shoot{0%,90%{opacity:0;transform:translate(150px,4px)}92%{opacity:1}97%,100%{opacity:0;transform:translate(205px,25px)}}
  .drift{animation:drift 40s ease-in-out ${seconds(-clock % 80)} infinite alternate}@keyframes drift{from{transform:translateX(-14px)}to{transform:translateX(22px)}}
  .go{animation:go ${LAP}s linear infinite}.turn,.flip{transform-box:view-box}.turn{animation:turn ${LAP}s step-end infinite}.flip{transform:translateX(60px) scaleX(-1)}
  .run{animation:run 1s linear both}.hurry .leg{animation-duration:.42s}.hurry .leg.b{animation-delay:-.42s}
  .in{animation:in ${FADE}s linear both}@keyframes in{from{opacity:0}to{opacity:1}}.out{opacity:0;animation:out .01s linear both}@keyframes out{from{opacity:1}to{opacity:0}}
  @keyframes go{0%,100%{transform:translateX(0)}50%{transform:translateX(${far}px)}}@keyframes turn{0%{transform:none}50%{transform:translateX(60px) scaleX(-1)}}
  @media (prefers-reduced-motion:reduce){*{animation:none!important}.es{opacity:0}.z{opacity:.9}}`

export const poseOf = (percent: number, isWorking: boolean, isStretching: boolean): Pose => {
  if (isWorking) return 'work'
  if (isStretching) return 'stretch'
  if (percent >= 90) return 'sleep'
  if (percent >= 75) return 'bristle'

  return percent >= 50 ? 'yawn' : 'walk'
}

export const timeOf = (hour: number): Time => {
  if (hour >= 6 && hour < 11) return 'morning'
  if (hour >= 11 && hour < 17) return 'day'

  return hour >= 17 && hour < 20 ? 'sunset' : 'night'
}

/**
 * 남는 폭(px)에 맞는 풍경의 폭. 자리가 모자라면 0.
 * 폭이 조금씩 바뀔 때마다 동작이 처음부터 다시 돌지 않게 단계로 끊는다.
 */
export const sceneWidthOf = (room: number) => {
  const units = Math.floor((room * UNITS) / SCENE_HEIGHT / WIDTH_STEP) * WIDTH_STEP

  return units < MIN_WIDTH ? 0 : (Math.min(MAX_WIDTH, units) * SCENE_HEIGHT) / UNITS
}

/** 풍경의 폭(px)을 그림 좌표로. */
export const unitsOf = (width: number) => Math.round((width * UNITS) / SCENE_HEIGHT)

/** 앞 행동이 있던 자리에서 걸어와 다음 자세로 이어지는 고양이. skip은 이미 지난 시간(초). */
const catArt = (act: Act, isTired: boolean, W: number, skip: number) => {
  const { pose, before, start } = act
  const { from, home } = trackOf(W)
  const delay = (value: number) => `style="animation-delay:${seconds(value - skip)}"`
  const art = (one: Pose) => `<g transform="translate(3 3.8) scale(.9)">${POSES[one](isTired)}</g>`
  const at = (x: number, content: string) => `<g transform="translate(${x.toFixed(1)} 0)">${content}</g>`
  const leaving =
    before && before !== 'walk' ? `<g class="out" ${delay(FADE)}>${at(home, art(before))}</g>` : ''

  if (pose === 'walk') {
    const phase = delay(-phaseOf(start))
    const walking = at(from, `<g class="go" ${phase}><g class="turn" ${phase}>${art('walk')}</g></g>`)

    return leaving ? `${leaving}<g class="in" ${delay(0)}>${walking}</g>` : walking
  }

  const settled = at(home, art(pose))
  if (!before) return settled
  if (before !== 'walk') return `${leaving}<g class="in" ${delay(0)}>${settled}</g>`

  const move = moveOf(act, W)
  const offset = xOf(start, W) - home
  const isLeft = move > 0 ? offset > 0 : start.isLeft
  const runner = `<g class="${isLeft ? 'flip' : ''}">${art('walk')}</g>`
  const desk =
    pose === 'work' && move > 0
      ? `<g class="out" ${delay(move + FADE)}><g class="in" ${delay(0)}>${at(home, `<g transform="translate(3 3.8) scale(.9)">${LAPTOP}</g>`)}</g></g>`
      : ''

  return `<style>@keyframes run{from{transform:translateX(${offset.toFixed(1)}px)}to{transform:none}}.run{animation-duration:${seconds(Math.max(move, 0.01))}}</style>
    <g class="out" ${delay(move + FADE)}>${at(home, `<g class="run hurry" ${delay(0)}>${runner}</g>`)}</g>${desk}
    <g class="in" ${delay(move)}>${settled}</g>`
}

/** 왼쪽 끝이 배경으로 스며드는 풍경과 그 앞의 고양이. now(ms)는 그림을 만드는 시각. */
export const sceneSvg = (act: Act, time: Time, isTired: boolean, width: number, now: number) => {
  const W = unitsOf(width)
  const t = TIMES[time]
  const cat = catArt(act, isTired, W, Math.max(0, now - act.at) / 1000)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${SCENE_HEIGHT}" viewBox="0 0 ${W} ${UNITS}"><style>${css(trackOf(W).far, now / 1000)}</style><defs>
    <linearGradient id="sky" x2="0" y2="1">${t.sky.map((color, i) => `<stop offset="${i * 0.45}" stop-color="${color}"/>`).join('')}</linearGradient>
    <linearGradient id="beam" x1="1" x2="0"><stop stop-color="#BFEBFF" stop-opacity=".6"/><stop offset="1" stop-color="#BFEBFF" stop-opacity="0"/></linearGradient>
    <linearGradient id="trail" x1="1" x2="0"><stop stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="f"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".3" stop-color="#fff"/></linearGradient><mask id="m"><rect width="${W}" height="${UNITS}" fill="url(#f)"/></mask><clipPath id="round"><path d="M0 0H${W - CORNER}A${CORNER} ${CORNER} 0 0 1 ${W} ${CORNER}V${UNITS - CORNER}A${CORNER} ${CORNER} 0 0 1 ${W - CORNER} ${UNITS}H0Z"/></clipPath>
    </defs><g clip-path="url(#round)"><g mask="url(#m)">${sceneArt(t, W)}${W > 300 ? `<g transform="translate(600 0) scale(-1 1)">${hills(t)}</g>` : ''}</g>${cat}</g></svg>`
}
