import { expect, mock, test } from 'claude-code/testing'

import { paletteOf } from './bar'
import { layoutOf } from './layout'
import { firstAct, moveOf, nextAct, xOf } from './motion'
import { poseOf, sceneSvg, sceneWidthOf, timeOf } from './scene'

const BAND = {
  plugin: 'purrcent',
  component: 'AbovePrompt',
  requestId: 'above-prompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 10,
    bodyColumns: 100,
    scroll: { offset: 0, bodyRows: 10 },
    view: {},
  },
} as const

const SURFACES = ['terminal', 'desktop', 'vscode', 'mobile'] as const

const measure = (five: number, week: number, resetsAt: string) => ({
  context: { tokens: 0, window: 200000, percent: 0 } as never,
  rateLimits: [
    { kind: 'five_hour', percentUsed: five, resetsAt },
    { kind: 'seven_day', percentUsed: week, resetsAt },
  ],
  changed: ['rateLimits' as const],
})

test('측정 전에는 빈 막대와 –를 그린다', async ($, on) => {
  mock.clock(on, { now: Date.parse('2026-01-01T00:00:00Z') })
  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect(await ui.find({ type: 'Text', text: /^5h$/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /^–$/ })).toBeDefined()
    await ui.unmount()
  }
})

test('측정값이 입력창 위에 나온다', async ($, on) => {
  mock.clock(on, { now: Date.parse('2026-01-01T00:00:00Z') })
  on('session.measure', (_, e) => ({ changed: e.changed }))
  await $.session.measure(measure(42, 93, '2026-01-01T04:53:00Z'))

  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect(await ui.find({ type: 'Text', text: /^42%$/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /^93%$/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /^↻ 4h 53m$/ })).toBeDefined()
    await ui.unmount()
  }
})

test('초기화 시각이 지나면 0%로 본다', async ($, on) => {
  mock.clock(on, { now: Date.parse('2026-01-02T00:00:00Z') })
  on('session.measure', (_, e) => ({ changed: e.changed }))
  await $.session.measure(measure(80, 80, '2026-01-01T04:53:00Z'))

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: /^0%$/ })).toBeDefined()
  await ui.unmount()
})

test('75%와 90%에서 경고 색으로 바뀐다', () => {
  const calm = { from: '#000000', to: '#111111' }
  expect(paletteOf(74.9, calm)).toBe(calm)
  expect(paletteOf(75, calm).to).toBe('#F97316')
  expect(paletteOf(90, calm).to).toBe('#DC2626')
})

test('앱의 사용량을 읽고, 빈 측정값이 지우지 않는다', async ($, on) => {
  mock.clock(on, { now: Date.parse('2026-01-01T00:00:00Z') })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.measure', (_, e) => ({ changed: e.changed }))
  on('mcp.call', () => ({
    value: {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            plan: {
              windows: [
                { label: '5-hour limit', percentUsed: 2, resetsAt: '2026-01-01T03:52:00Z' },
                { label: 'Weekly · all models', percentUsed: 3, resetsAt: '2026-01-01T05:12:00Z' },
                { label: 'Weekly · Fable', percentUsed: 77 },
              ],
            },
          }),
        },
      ],
      isError: false,
    },
  }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.session.measure({ ...measure(0, 0, ''), rateLimits: [] })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: /^2%$/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /^3%$/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /^↻ 3h 52m$/ })).toBeDefined()
  await ui.unmount()
})

test('75%부터 주의 표시가 뜬다', async ($, on) => {
  mock.clock(on, { now: Date.parse('2026-01-01T00:00:00Z') })
  on('session.measure', (_, e) => ({ changed: e.changed }))

  for (const [five, week, count] of [[74, 74, 0], [75, 74, 1], [80, 95, 2]] as const) {
    await $.session.measure(measure(five, week, '2026-01-01T04:53:00Z'))

    const desktop = await $.ui.mount({ ...BAND, surface: 'desktop' })
    const badges = (await desktop.findAll({ type: 'Svg' })).filter(one =>
      String(one.props.alt).startsWith('Caution'),
    )
    expect(badges).toHaveLength(count)
    await desktop.unmount()

    const terminal = await $.ui.mount({ ...BAND, surface: 'terminal' })
    const mark = await terminal.find({ type: 'Text', text: /^⚠ Caution$/ })
    expect(mark !== undefined).toBe(count > 0)
    await terminal.unmount()
  }
})

test('어떤 폭에서도 한 줄 폭을 넘지 않는다', () => {
  const size = { maxBar: 17, minBar: 5, badge: 6.6 }

  for (const isWarning of [false, true]) {
    const items = [
      { label: 5, figure: 4, reset: 8, isWarning },
      { label: 4, figure: 4, reset: 7, isWarning },
    ]

    for (let columns = 24; columns <= 160; columns += 1) {
      const { bar, hasReset, hasBadge, gap } = layoutOf(columns, items, size)
      const used = items.reduce(
        (sum, one) =>
          sum + one.label + 1 + one.figure + (bar > 0 ? bar + 1 : 0) +
          (hasReset ? one.reset + 1 : 0) + (hasBadge && isWarning ? size.badge + 1 : 0),
        2 + gap,
      )
      expect(used <= columns + 1e-9).toBe(true)
    }
  }
})

test('좁아지면 막대가 짧아지고 퍼센트는 남는다', async ($, on) => {
  mock.clock(on, { now: Date.parse('2026-01-01T00:00:00Z') })
  on('session.measure', (_, e) => ({ changed: e.changed }))
  await $.session.measure(measure(80, 95, '2026-01-01T04:53:00Z'))

  for (const surface of SURFACES) {
    for (const bodyColumns of [100, 70, 45, 26]) {
      const ui = await $.ui.mount({ ...BAND, surface, props: { ...BAND.props, bodyColumns } })
      expect(await ui.find({ type: 'Text', text: /^80%$/ })).toBeDefined()
      expect(await ui.find({ type: 'Text', text: /^95%$/ })).toBeDefined()
      await ui.unmount()
    }
  }
})

test('고양이는 자리가 넉넉할 때만 나오고 상태를 따른다', async ($, on) => {
  mock.clock(on, { now: Date.parse('2026-01-01T00:00:00Z') })
  on('session.measure', (_, e) => ({ changed: e.changed }))

  for (const [five, isWorking, bodyColumns, name] of [
    [10, false, 130, 'walking'],
    [10, true, 130, 'working'],
    [60, false, 130, 'yawning'],
    [80, false, 130, 'bristling'],
    [95, false, 130, 'sleeping'],
    [10, false, 70, undefined],
  ] as const) {
    await $.session.measure(measure(five, 5, '2026-01-01T04:53:00Z'))
    const ui = await $.ui.mount({
      ...BAND,
      surface: 'desktop',
      props: { ...BAND.props, isWorking, bodyColumns },
    })
    const cat = (await ui.findAll({ type: 'Svg' })).find(one =>
      String(one.props.alt).startsWith('Cheese'),
    )
    expect(cat?.props.alt).toBe(name && `Cheese cat: ${name}`)
    await ui.unmount()
  }
})

test('작업이 끝나면 기지개를 켜고, 시간대를 구분한다', () => {
  expect(poseOf(95, false, true)).toBe('stretch')
  expect(poseOf(95, true, true)).toBe('work')
  expect([5, 6, 11, 17, 20].map(timeOf)).toEqual(['night', 'morning', 'day', 'sunset', 'night'])
})

test('풍경은 남는 폭을 넘지 않고 그림에 빈 값이 없다', () => {
  for (let room = 0; room <= 400; room += 1) expect(sceneWidthOf(room) <= room).toBe(true)

  for (const pose of ['walk', 'yawn', 'bristle', 'sleep', 'work', 'stretch'] as const) {
    for (const time of ['morning', 'day', 'sunset', 'night'] as const) {
      expect(/undefined|NaN/.test(sceneSvg(firstAct(pose, 150, 0), time, true, 150, 0))).toBe(false)
    }
  }
})
test('시작할 때 못 읽으면 몇 초 뒤 다시 읽는다', async ($, on) => {
  const clock = mock.clock(on, { now: Date.parse('2026-01-01T00:00:00Z') })
  let calls = 0
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.usage', () => ({ value: { rateLimits: [] } as never }))
  on('mcp.call', () => {
    calls += 1
    const windows = calls < 3 ? [] : [{ label: '5-hour limit', percentUsed: 7 }]

    return {
      value: { content: [{ type: 'text', text: JSON.stringify({ plan: { windows } }) }], isError: false },
    }
  })

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.advance(5_000)
  await clock.advance(5_000)
  await clock.advance(5_000)
  expect(calls).toBe(3)

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: /^7%$/ })).toBeDefined()
  await ui.unmount()
})
test('수치가 다 보여도 앱 기본 폭에서 고양이가 넓게 나온다', async ($, on) => {
  mock.clock(on, { now: Date.parse('2026-01-01T00:00:00Z') })
  on('session.measure', (_, e) => ({ changed: e.changed }))
  await $.session.measure(measure(7, 3, '2026-01-01T01:17:00Z'))

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop', props: { ...BAND.props, bodyColumns: 96 } })
  const widths = (await ui.findAll({ type: 'Svg' })).map(one => one.props.width)
  expect(widths).toEqual([120, 120, 240])
  await ui.unmount()
})
test('산책하던 자리에서 노트북까지 걸어가 이어진다', () => {
  const W = 210
  const walk = firstAct('walk', W, 0)
  const work = nextAct(walk, 'work', W, 5_500)
  expect(work.before).toBe('walk')
  expect(work.start).toEqual({ ratio: 0.5, isLeft: false })
  const move = moveOf(work, W)
  expect(move > 0).toBe(true)

  // 가는 도중에 바뀌면 그 중간 위치에서 이어진다.
  const turned = nextAct(work, 'stretch', W, 5_500 + (move * 1000) / 2)
  expect(turned.before).toBe('walk')
  expect(Math.abs(xOf(turned.start, W) - (xOf(work.start, W) + (W - 84)) / 2) < 0.01).toBe(true)

  // 도착한 뒤에는 그 자리에서 바뀌고, 산책도 거기서 시작한다.
  const back = nextAct(work, 'walk', W, 60_000)
  expect(back.before).toBe('work')
  expect(Math.abs(xOf(back.start, W) - (W - 84)) < 0.01).toBe(true)
  expect(nextAct(back, 'walk', W, 99_000)).toBe(back)

  for (const act of [work, turned, back]) {
    for (const now of [act.at, act.at + 9_000]) {
      expect(/undefined|NaN|--/.test(sceneSvg(act, 'night', false, W, now))).toBe(false)
    }
  }
})

test('같은 장면은 다시 그려도 그림이 바뀌지 않는다', async ($, on) => {
  const clock = mock.clock(on, { now: Date.parse('2026-01-01T00:00:00Z') })
  const source = async (isWorking: boolean) => {
    const ui = await $.ui.mount({
      ...BAND,
      surface: 'desktop',
      props: { ...BAND.props, isWorking, bodyColumns: 96 },
    })
    const cat = (await ui.findAll({ type: 'Svg' })).find(one =>
      String(one.props.alt).startsWith('Cheese'),
    )
    await ui.unmount()

    return String(cat?.props.source)
  }

  const walking = await source(false)
  await clock.advance(5_000)
  expect(await source(false)).toBe(walking)

  const working = await source(true)
  expect(working.includes('class="run hurry"')).toBe(true)
  await clock.advance(5_000)
  expect(await source(true)).toBe(working)
})