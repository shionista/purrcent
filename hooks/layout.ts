/** 한 줄에 놓을 막대 하나의 글자 폭(칸 단위). */
export type Item = { label: number; figure: number; reset: number; isWarning: boolean }

/** room은 막대를 다 놓고 오른쪽에 남는 칸 수. */
export type Layout = {
  bar: number
  hasReset: boolean
  hasBadge: boolean
  gap: number
  room: number
}

type Limits = { maxBar: number; minBar: number; badge: number }

const PADDING = 2

/**
 * 폭이 얼마든 한 줄에 들어가게 정한다. 좁아지면 막대를 줄이고, 그래도 모자라면
 * 남은 시간, 주의 배지, 막대 순으로 뺀다. 퍼센트는 끝까지 남긴다.
 */
export const layoutOf = (
  columns: number,
  items: readonly Item[],
  { maxBar, minBar, badge }: Limits,
): Layout => {
  for (const [hasReset, hasBadge, gap] of [
    [true, true, 4],
    [false, true, 3],
    [false, false, 2],
  ] as const) {
    const fixed = items.reduce(
      (sum, { label, figure, reset, isWarning }) =>
        sum +
        label +
        1 +
        1 +
        figure +
        (hasReset && reset > 0 ? reset + 1 : 0) +
        (hasBadge && isWarning ? badge + 1 : 0),
      PADDING + gap * (items.length - 1),
    )
    const bar = (columns - fixed) / items.length

    if (bar >= minBar) {
      const drawn = Math.min(maxBar, bar)

      return { bar: drawn, hasReset, hasBadge, gap, room: (bar - drawn) * items.length - gap }
    }
  }

  return { bar: 0, hasReset: false, hasBadge: false, gap: 2, room: 0 }
}
