// README 미리보기(docs/preview.png)를 다시 만든다.
// Mod의 실제 그림 함수(bar.ts, scene.ts)로 네 가지 상태를 그려 한 장에 모으고,
// 크롬 계열 브라우저를 headless로 띄워 2배 해상도로 캡처한다.
//
//   node docs/make-preview.mts
//
// 브라우저는 Edge·Chrome의 흔한 설치 위치에서 찾는다. 다른 곳에 있으면 BROWSER에 경로를 준다.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

// hooks의 './motion' 같은 확장자 없는 import를 .ts로 풀어 준다(Mod 엔진은 알아서 푼다).
registerHooks({
  resolve: (specifier, context, next) =>
    /^\.\.?\/[^.]+$/.test(specifier) && context.parentURL?.endsWith('.ts')
      ? next(`${specifier}.ts`, context)
      : next(specifier, context),
})

const docs = dirname(fileURLToPath(import.meta.url))
const hooks = join(docs, '..', 'hooks')
const bar = await import(pathToFileURL(join(hooks, 'bar.ts')).href)
const scene = await import(pathToFileURL(join(hooks, 'scene.ts')).href)
const motion = await import(pathToFileURL(join(hooks, 'motion.ts')).href)

/** register.tsx의 WINDOWS와 같은 평소 색. */
const FIVE = { from: '#7C5CFF', to: '#EC4899' }
const WEEK = { from: '#14B8A6', to: '#3B82F6' }

type Meter = { label: string; percent: number; reset: string; calm: typeof FIVE }
type Row = { meters: Meter[]; time: string; isWorking?: boolean; skip: number }

/** 아침 산책, 밤 작업, 해질녘 털 세우기, 낮잠. skip은 고양이가 움직인 시간(초). */
const ROWS: Row[] = [
  { meters: [{ label: '5h', percent: 12, reset: '1h 20m', calm: FIVE }, { label: 'Week', percent: 34, reset: '2d 3h', calm: WEEK }], time: 'morning', skip: 7 },
  { meters: [{ label: '5h', percent: 41, reset: '3h 5m', calm: FIVE }, { label: 'Week', percent: 18, reset: '4d 11h', calm: WEEK }], time: 'night', isWorking: true, skip: 30 },
  { meters: [{ label: '5h', percent: 82, reset: '52m', calm: FIVE }, { label: 'Week', percent: 47, reset: '1d 6h', calm: WEEK }], time: 'sunset', skip: 30 },
  { meters: [{ label: '5h', percent: 95, reset: '14m', calm: FIVE }, { label: 'Week', percent: 88, reset: '9h 40m', calm: WEEK }], time: 'day', skip: 30 },
]

/** 캡처 크기(CSS px). 2배로 찍어 1784×780이 된다. */
const PAGE = { width: 892, height: 390 }

const sceneWidth = scene.sceneWidthOf(280)
const at = 1_000_000

// 앱처럼 그림마다 따로 띄운다. 한 문서에 SVG를 그대로 넣으면 그라데이션 id가 겹친다.
const img = (svg: string) => `<img src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}">`

const meterHtml = ({ label, percent, reset, calm }: Meter) => {
  const palette = bar.paletteOf(percent, calm)
  const badge = percent >= bar.WARN_AT ? `<span class="svg">${img(bar.badgeSvg(palette))}</span>` : ''

  return (
    `<div class="meter"><span class="label">${label}</span><span class="svg">${img(bar.barSvg(percent, palette))}</span>` +
    `<span class="fig" style="color:${palette.to}">${percent}%</span>${badge}<span class="reset">↻ ${reset}</span></div>`
  )
}

const rowHtml = ({ meters, time, isWorking = false, skip }: Row) => {
  const top = Math.max(...meters.map(({ percent }) => percent))
  const pose = scene.poseOf(top, isWorking, false)
  const act = motion.firstAct(pose, scene.unitsOf(sceneWidth), at)
  const art = scene.sceneSvg(act, time, top >= bar.WARN_AT, sceneWidth, at + skip * 1000)

  return (
    `<div class="box"><div class="band">${meters.map(meterHtml).join('')}<div class="scene">${img(art)}</div></div>` +
    `<div class="input">Reply to Claude...</div></div>`
  )
}

const html = `<!DOCTYPE html><meta charset="utf-8"><style>
body{margin:0;background:#FAF8F5;font-family:'Segoe UI',system-ui,sans-serif;padding:16px 16px 6px}
.box{border:1px solid #E3E0DA;border-radius:20px;background:#fff;margin-bottom:18px;overflow:hidden;width:858px}
.band{position:relative;display:flex;align-items:center;gap:22px;height:40px;padding:0 14px;background:#F0EEEA}
.meter{display:flex;align-items:center;gap:8px;font-size:13px}.label{color:#8A8580;font-weight:500}
.fig{font-weight:700;font-variant-numeric:tabular-nums}.reset{color:#8A8580;font-variant-numeric:tabular-nums}
.svg{display:inline-flex}.scene{position:absolute;right:0;top:0;height:40px}
.input{height:36px;line-height:36px;padding:0 16px;color:#9A958F;font-size:13px}
</style><body>${ROWS.map(rowHtml).join('')}</body>`

const BROWSERS = [
  process.env.BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/microsoft-edge',
]
const browser = BROWSERS.find(path => path && existsSync(path))
if (!browser) throw new Error('Edge나 Chrome을 찾지 못했습니다. BROWSER에 실행 파일 경로를 주세요.')

const work = mkdtempSync(join(tmpdir(), 'purrcent-preview-'))
const page = join(work, 'index.html')
const out = join(docs, 'preview.png')
writeFileSync(page, html)

try {
  execFileSync(browser, [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--force-device-scale-factor=2',
    `--window-size=${PAGE.width},${PAGE.height}`,
    '--virtual-time-budget=1500',
    `--user-data-dir=${join(work, 'profile')}`,
    `--screenshot=${out}`,
    pathToFileURL(page).href,
  ], { stdio: 'ignore' })
} finally {
  rmSync(work, { recursive: true, force: true })
}

console.log(`${out} (${sceneWidth}px scene)`)
