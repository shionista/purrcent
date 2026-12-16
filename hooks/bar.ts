export type Palette = { from: string; to: string }

export const BAR_WIDTH = 120
export const BAR_HEIGHT = 12
/** 옅은 배경 트랙의 높이. 채워진 부분(8px)보다 얇다. */
const TRACK_HEIGHT = 6

const AMBER: Palette = { from: '#F59E0B', to: '#F97316' }
const RED: Palette = { from: '#F43F5E', to: '#DC2626' }

/** 이 값(%)부터 주의 표시가 뜬다. */
export const WARN_AT = 75
export const BADGE_WIDTH = 62
export const BADGE_HEIGHT = 14

/** 평소에는 한도별 고유 색, 주의부터 주황, 90%부터 빨강. */
export const paletteOf = (percent: number, calm: Palette) =>
  percent >= 90 ? RED : percent >= WARN_AT ? AMBER : calm

/** 둥근 트랙 위에 그라데이션으로 채우고 끝에 밝은 점을 찍은 막대. */
export const barSvg = (percent: number, { from, to }: Palette, length = BAR_WIDTH) => {
  const inset = 2
  const height = BAR_HEIGHT - inset * 2
  const track = length - inset * 2
  const middle = BAR_HEIGHT / 2
  const width = Math.max(height, (Math.min(100, percent) / 100) * track)
  const fill =
    percent > 0
      ? `<rect x="${inset}" y="${inset}" width="${width.toFixed(1)}" height="${height}" rx="${height / 2}" fill="url(#g)"/>` +
        `<circle cx="${(inset + width - height / 2).toFixed(1)}" cy="${middle}" r="5.5" fill="${to}"/>` +
        `<circle cx="${(inset + width - height / 2).toFixed(1)}" cy="${middle}" r="2.5" fill="#fff"/>`
      : ''

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${length}" height="${BAR_HEIGHT}" viewBox="0 0 ${length} ${BAR_HEIGHT}">` +
    `<defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="${inset}" y1="0" x2="${(inset + width).toFixed(1)}" y2="0">` +
    `<stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs>` +
    `<rect x="${inset}" y="${middle - TRACK_HEIGHT / 2}" width="${track}" height="${TRACK_HEIGHT}" rx="${TRACK_HEIGHT / 2}" fill="${from}" fill-opacity="0.2"/>` +
    `${fill}</svg>`
  )
}

/** 경고 삼각형과 "Caution"이 든 알약 모양 배지. */
export const badgeSvg = ({ from, to }: Palette) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${BADGE_WIDTH}" height="${BADGE_HEIGHT}" viewBox="0 0 ${BADGE_WIDTH} ${BADGE_HEIGHT}">` +
  `<defs><linearGradient id="g"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs>` +
  `<rect width="${BADGE_WIDTH}" height="${BADGE_HEIGHT}" rx="${BADGE_HEIGHT / 2}" fill="url(#g)"/>` +
  `<path d="M11 3.2 L15.2 10.6 H6.8 Z" fill="#fff" stroke="#fff" stroke-width="1" stroke-linejoin="round"/>` +
  `<path d="M11 5.4 V8" stroke="${to}" stroke-width="1.2" stroke-linecap="round"/><circle cx="11" cy="9.7" r="0.7" fill="${to}"/>` +
  `<text x="18.5" y="10.6" font-family="'Segoe UI','Helvetica Neue',Arial,sans-serif" font-size="10" font-weight="700" fill="#fff">Caution</text></svg>`

/** 두 색 사이의 t(0~1) 지점 색. 터미널의 칸별 그라데이션에 쓴다. */
export const mix = ({ from, to }: Palette, t: number) => {
  const channel = (hex: string, at: number) => parseInt(hex.slice(at, at + 2), 16)

  return `#${[1, 3, 5]
    .map(at => Math.round(channel(from, at) * (1 - t) + channel(to, at) * t))
    .map(value => value.toString(16).padStart(2, '0'))
    .join('')}`
}
