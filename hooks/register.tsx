import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Limit } from '../types'
import { parseAppUsage } from './app-usage'
import {
  BADGE_HEIGHT,
  BADGE_WIDTH,
  BAR_HEIGHT,
  BAR_WIDTH,
  WARN_AT,
  badgeSvg,
  barSvg,
  mix,
  paletteOf,
} from './bar'
import { layoutOf } from './layout'
import { firstAct, nextAct } from './motion'
import type { Act } from './motion'
import { SCENE_HEIGHT, poseOf, sceneSvg, sceneWidthOf, timeOf, unitsOf } from './scene'
import type { Pose, Time } from './scene'

const limits = atom({ plugin: 'purrcent', key: 'limits' } as const, [])
const now = atom({ plugin: 'purrcent', key: 'now' } as const, 0)
const isStretching = atom({ plugin: 'purrcent', key: 'isStretching' } as const, false)

const CELLS = 12
const MINUTE = 60_000
const REFRESH = 5 * MINUTE
/** 시작 직후 앱 연결이 늦을 때 다시 읽는 간격과 횟수. */
const RETRY = 5_000
const RETRIES = 10
/** 고양이 자리를 만들 때 쓰는 짧은 막대의 길이(px). */
const SHORT_BAR_WIDTH = 80
/** 기지개를 켜는 시간. */
const STRETCH = 8_000
/** 감싼 영역의 높이(글자 한 줄 기준). 1보다 작게 해 위아래 여백을 줄인다. */
const BAND_ROWS = 0.6
/** 회색 영역 위쪽 여백(줄 단위). 고양이 그림을 이만큼 끌어올려 위아래를 꽉 채운다. */
const SCENE_LIFT = 0.7
/** 회색 영역 오른쪽 여백(칸 단위). 고양이 그림을 이만큼 밀어 끝까지 채운다. */
const SCENE_SHIFT = 1.5
/** 글자 한 칸의 폭(px) 추정치. 넘치지 않도록 작게 잡는다. */
const CELL_PX = 7
/** 회색 영역에서 실제로 잰 한 칸의 폭(px). 고양이 자리를 잴 때 쓴다. */
const BAND_CELL_PX = 8

const WINDOWS = [
  { kind: 'five_hour', label: '5h', labelColumns: 2, calm: { from: '#7C5CFF', to: '#EC4899' } },
  { kind: 'seven_day', label: 'Week', labelColumns: 4, calm: { from: '#14B8A6', to: '#3B82F6' } },
] as const

const POSE_NAMES = {
  walk: 'walking',
  yawn: 'yawning',
  bristle: 'bristling',
  sleep: 'sleeping',
  work: 'working',
  stretch: 'stretching',
}

/** 초기화까지 남은 시간: 2d 3h, 4h 53m, 12m */
const remaining = (ms: number) => {
  const minutes = Math.ceil(ms / MINUTE)
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor((minutes % 1440) / 60)

  if (days > 0) return `${days}d ${hours}h`
  if (hours > 0) return `${hours}h ${minutes % 60}m`

  return `${minutes}m`
}

let refreshedAt = 0
let failures = 0
let stretches = 0

/** 화면마다 지금 보이는 장면. 같은 장면이면 그림을 그대로 써서 동작이 처음부터 돌지 않는다. */
const scenes = new Map<string, { key: string; act: Act; width: number; source: string }>()

const sceneFor = (
  site: string,
  { pose, time, isTired, width }: { pose: Pose; time: Time; isTired: boolean; width: number },
  at: number,
) => {
  const key = [pose, time, isTired, width].join()
  const shown = scenes.get(site)
  if (shown?.key === key) return shown.source

  const act = shown
    ? nextAct(shown.act, pose, unitsOf(shown.width), at)
    : firstAct(pose, unitsOf(width), at)
  const source = sceneSvg(act, time, isTired, width, at)
  scenes.set(site, { key, act, width, source })

  return source
}

/** 작업이 끝나거나 한도가 초기화되면 고양이가 잠깐 기지개를 켠다. */
const stretch = async ($: EngineInterface) => {
  stretches += 1
  const mine = stretches
  await update($, isStretching, () => true)
  $.clock.after(STRETCH, async () => {
    if (mine === stretches) await update($, isStretching, () => false)
  })
}

// 데스크톱 앱의 사용량(계정 전체)을 우선 읽고, 없으면 엔진이 가진 값을 쓴다.
const refresh = async ($: EngineInterface) => {
  let found: Limit[] = []
  let reason = 'no plan limits in the answer'

  try {
    const { content } = await $.mcp.call('ccd_session_mgmt', 'get_usage', {})
    const text = content.find(block => block.type === 'text')?.text
    if (typeof text === 'string') found = parseAppUsage(text)
  } catch (error) {
    reason = String(error)
  }

  if (found.length === 0) found = (await $.session.usage()).rateLimits

  if (found.length > 0) {
    refreshedAt = await $.clock.now()
    failures = 0
    const before = await read($, limits)
    await update($, limits, () => found)

    const isReset = found.some(({ kind, percentUsed }) =>
      before.some(old => old.kind === kind && old.percentUsed - percentUsed >= 10),
    )
    if (isReset) await stretch($)
    return
  }

  failures += 1
  // 시작 직후에는 앱 연결이 늦을 수 있어 재시도가 다 실패한 뒤에 한 번만 알린다.
  if (failures === RETRIES + 1) $.ui.log(`purrcent: could not read usage (${reason})`)
}

/** 첫 수치를 읽을 때까지 짧은 간격으로 다시 읽는다. */
const retry = ($: EngineInterface, left: number) => {
  if (refreshedAt > 0 || left === 0) return
  $.clock.after(RETRY, async () => {
    if (refreshedAt > 0) return
    await refresh($)
    retry($, left - 1)
  })
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const result = await next(e)
    const tick = async () => {
      const at = await $.clock.now()
      await update($, now, () => at)
      if (at - refreshedAt >= REFRESH) await refresh($)
    }

    // 기지개 도중에 다시 읽히면 끝내 줄 타이머가 없다.
    await update($, isStretching, () => false)
    await tick()
    $.clock.every(MINUTE, tick)
    retry($, RETRIES)

    return result
  })

  on('turn.complete', async ($, e, next) => {
    // 작업 표시가 꺼지기 전에 정해 두어 기지개 앞에 산책이 끼어들지 않게 한다.
    await stretch($)
    const result = await next(e)
    await refresh($)

    return result
  })

  // 엔진이 한도를 알려 주면 바로 반영한다. 빈 값으로 덮어쓰지는 않는다.
  on('session.measure', async ($, e, next) => {
    if (e.rateLimits.length > 0) {
      const at = await $.clock.now()
      await update($, limits, () => e.rateLimits)
      await update($, now, () => at)
    }

    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)

    const all = await read($, limits)
    const at = await read($, now)

    const meters = WINDOWS.map(({ kind, label, labelColumns, calm }) => {
      const limit = all.find(one => one.kind === kind)
      const left = limit?.resetsAt ? Date.parse(limit.resetsAt) - at : NaN
      // 초기화 시각이 지났으면 이전 구간의 수치이므로 0으로 본다.
      const percent = !limit || left <= 0 ? 0 : Math.max(0, limit.percentUsed)

      return {
        label,
        labelColumns,
        percent,
        isWarning: percent >= WARN_AT,
        palette: paletteOf(percent, calm),
        figure: limit ? `${Math.round(percent)}%` : '–',
        reset: left > 0 ? `↻ ${remaining(left)}` : '',
      }
    })

    const items = meters.map(({ labelColumns, figure, reset, isWarning }) => ({
      label: labelColumns,
      figure: figure.length,
      reset: reset.length,
      isWarning,
    }))

    if (e.surface === 'terminal') {
      const { bar, hasReset, hasBadge, gap } = layoutOf(e.props.bodyColumns, items, {
        maxBar: CELLS,
        minBar: 4,
        badge: 10,
      })
      const cells = Math.floor(bar)
      const { Box, Text } = $.ui.resolve(e)

      return (
        <Box flexDirection="row" columnGap={gap}>
          {meters.map(({ label, percent, isWarning, palette, figure, reset }) => {
            const filled =
              percent === 0
                ? 0
                : Math.min(cells, Math.max(1, Math.round((percent / 100) * cells)))

            return (
              <Box flexDirection="row" columnGap={1}>
                <Text dimColor>{label}</Text>
                {cells > 0 && (
                  <Text>
                    {Array.from({ length: filled }, (_, i) => (
                      <Text color={mix(palette, i / (cells - 1))}>━</Text>
                    ))}
                    <Text dimColor>{'━'.repeat(cells - filled)}</Text>
                  </Text>
                )}
                <Text weight="bold" color={palette.to}>
                  {figure}
                </Text>
                {hasBadge && isWarning && (
                  <Text weight="bold" color={palette.to}>
                    ⚠ Caution
                  </Text>
                )}
                {hasReset && reset && <Text dimColor>{reset}</Text>}
              </Box>
            )
          })}
        </Box>
      )
    }

    const { Box, Svg, Text } = $.ui.resolve(e)
    const layoutFor = (maxBar: number) =>
      layoutOf(e.props.bodyColumns, items, {
        maxBar: maxBar / CELL_PX,
        minBar: 5,
        badge: BADGE_WIDTH / CELL_PX,
      })
    const full = layoutFor(BAR_WIDTH)
    const short = layoutFor(SHORT_BAR_WIDTH)
    // 막대를 조금 줄여 고양이 자리가 나면 그렇게 한다.
    const sceneWidthIn = (free: number) =>
      sceneWidthOf(
        free * CELL_PX +
          e.props.bodyColumns * (BAND_CELL_PX - CELL_PX) +
          SCENE_SHIFT * BAND_CELL_PX,
      )
    const isShort = !sceneWidthIn(full.room) && sceneWidthIn(short.room) > 0
    const { bar, hasReset, hasBadge, gap, room } = isShort ? short : full
    const length = Math.floor(bar * CELL_PX)
    const sceneWidth = sceneWidthIn(room)
    const top = Math.max(...meters.map(({ percent }) => percent))
    const pose = poseOf(top, e.props.isWorking, await read($, isStretching))
    const time = timeOf(new Date(at).getHours())
    const site = `${e.surface}:${e.requestId}`
    const drawnAt = await $.clock.now()
    if (sceneWidth === 0) scenes.delete(site)
    const scene =
      sceneWidth > 0 &&
      sceneFor(site, { pose, time, isTired: top >= WARN_AT, width: sceneWidth }, drawnAt)

    return (
      <Box
        flexDirection="row"
        alignItems="center"
        flexWrap="nowrap"
        columnGap={gap}
        paddingX={1}
        height={BAND_ROWS}
      >
        {meters.map(({ label, percent, isWarning, palette, figure, reset }) => (
          <Box flexDirection="row" alignItems="center" columnGap={1}>
            <Text size="caption" weight="medium" wrap="truncate-end" dimColor>
              {label}
            </Text>
            {length > 0 && (
              <Svg
                source={barSvg(percent, palette, length)}
                alt={`${label} usage ${figure}`}
                width={length}
                height={BAR_HEIGHT}
              />
            )}
            <Text size="caption" weight="bold" wrap="truncate-end" tabular color={palette.to}>
              {figure}
            </Text>
            {hasBadge && isWarning && (
              <Svg
                source={badgeSvg(palette)}
                alt={`Caution: ${label} usage at ${WARN_AT}% or more`}
                width={BADGE_WIDTH}
                height={BADGE_HEIGHT}
              />
            )}
            {hasReset && reset && (
              <Text size="caption" wrap="truncate-end" tabular dimColor>
                {reset}
              </Text>
            )}
          </Box>
        ))}
        {scene && (
          <Box position="absolute" right={-SCENE_SHIFT} top={-SCENE_LIFT}>
            <Svg
              source={scene}
              alt={`Cheese cat: ${POSE_NAMES[pose]}`}
              width={sceneWidth}
              height={SCENE_HEIGHT}
            />
          </Box>
        )}
      </Box>
    )
  })
}
