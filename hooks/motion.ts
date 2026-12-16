import type { Pose } from './scene'

/** 산책 한 바퀴(갔다가 돌아오기)에 걸리는 시간(초). */
export const LAP = 22
/** 자리로 돌아갈 때의 빠르기(초당 그림 좌표)와 걸리는 시간의 범위(초). */
const SPEED = 34
const MIN_MOVE = 0.4
const MAX_MOVE = 4

/** 고양이의 위치. ratio는 산책 구간의 왼쪽 끝 0, 오른쪽 끝 1. 폭이 바뀌어도 유지된다. */
export type Spot = { ratio: number; isLeft: boolean }

/** at(ms)에 start에서 시작한 행동. before는 바로 앞에 보이던 자세. */
export type Act = { pose: Pose; before?: Pose; start: Spot; at: number }

/** 산책 구간과 자리(노트북을 놓는 곳)의 그림 좌표. */
export const trackOf = (W: number) => {
  const from = W * 0.3

  return { from, far: W - 72 - from, home: W - 84 }
}

export const xOf = ({ ratio }: Spot, W: number) => {
  const { from, far } = trackOf(W)

  return from + ratio * far
}

const homeOf = (W: number): Spot => {
  const { from, far, home } = trackOf(W)

  return { ratio: (home - from) / far, isLeft: false }
}

/** 산책 한 바퀴 중 이 위치에 해당하는 시각(초). */
export const phaseOf = ({ ratio, isLeft }: Spot) => (isLeft ? LAP - (ratio * LAP) / 2 : (ratio * LAP) / 2)

/** 자리까지 걸어가는 시간(초). 이미 자리에 있으면 0. */
export const moveOf = ({ pose, before, start }: Act, W: number) => {
  const distance = Math.abs(trackOf(W).home - xOf(start, W))
  if (pose === 'walk' || before !== 'walk' || distance < 1) return 0

  return Math.min(MAX_MOVE, Math.max(MIN_MOVE, distance / SPEED))
}

/** 행동을 시작하고 elapsed초 뒤에 보이는 위치와 자세. */
const seenAt = (act: Act, W: number, elapsed: number): { spot: Spot; pose: Pose } => {
  if (act.pose === 'walk') {
    const phase = (phaseOf(act.start) + elapsed) % LAP
    const isLeft = phase >= LAP / 2

    return { pose: 'walk', spot: { ratio: (isLeft ? LAP - phase : phase) / (LAP / 2), isLeft } }
  }

  const home = homeOf(W)
  const move = moveOf(act, W)
  if (elapsed >= move) return { pose: act.pose, spot: home }

  const { ratio } = act.start

  return {
    pose: 'walk',
    spot: { ratio: ratio + (home.ratio - ratio) * (elapsed / move), isLeft: home.ratio < ratio },
  }
}

export const firstAct = (pose: Pose, W: number, at: number): Act => ({
  pose,
  start: pose === 'walk' ? { ratio: 0, isLeft: false } : homeOf(W),
  at,
})

/** 지금 보이는 위치와 자세에서 이어지는 다음 행동. 자세가 같으면 그대로 둔다. */
export const nextAct = (act: Act, pose: Pose, W: number, at: number): Act => {
  if (act.pose === pose) return act
  const seen = seenAt(act, W, Math.max(0, at - act.at) / 1000)

  return { pose, before: seen.pose, start: seen.spot, at }
}
