import type { Limit } from '../types'

const KINDS = [
  { kind: 'five_hour', label: /^5-hour/i },
  { kind: 'seven_day', label: /^weekly\b.*all models/i },
] as const

/** 데스크톱 앱의 get_usage 응답(JSON 문자열)에서 5시간/주간 한도를 꺼낸다. */
export const parseAppUsage = (text: string): Limit[] => {
  const windows: unknown = JSON.parse(text)?.plan?.windows
  if (!Array.isArray(windows)) return []

  return KINDS.flatMap(({ kind, label }) => {
    const found = windows.find(one => label.test(String(one?.label)))
    if (typeof found?.percentUsed !== 'number') return []

    return [
      {
        kind,
        percentUsed: found.percentUsed,
        ...(typeof found.resetsAt === 'string' && { resetsAt: found.resetsAt }),
      },
    ]
  })
}
