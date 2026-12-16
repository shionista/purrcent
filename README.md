# purrcent

*purr + percent:* your Claude Code usage, watched over by a cat.

A Claude Code mod that shows your **5-hour and weekly usage** as small gradient bars right above the prompt, with a **cheese cat** living in the spare room on the right.

![purrcent preview](docs/preview.png)

## What it does

- **Usage bars:** 5-hour and weekly limits with the time left until each resets. They turn amber at 75% and red at 90%, and show a ⚠ badge.
- **Always one row:** When the window narrows, the bars shrink first; then the reset time, the badge and finally the bars drop out. The percentages always stay.
- **A cat that follows along:**

  | When | The cat |
  |---|---|
  | Usage under 50% | strolls back and forth |
  | 50% or more | yawns |
  | 75% or more | bristles |
  | 90% or more | falls asleep |
  | Claude is working | walks over to its laptop and types (sweats at 75%+) |
  | A turn ends or a limit resets | stretches |

  It walks from wherever it is to its next spot instead of jumping between scenes.
- **Time of day:** The scenery follows your local clock: morning (6–11), day (11–17), sunset (17–20) and night with stars.

## Requirements

- **The Claude desktop app (Code tab)** shows everything, cat included. Usage is read from the app first.
- **In a terminal**, the bars are drawn with text characters and there is no cat. Numbers appear only when Claude Code itself reports rate limits.

## Install

At the prompt of a `claude` terminal session:

```
/plugin install purrcent --marketplace shionista/purrcent
```

Answer `y` to add the marketplace, then pick a scope. Restart the desktop app or open a new session to see it.

### Or run it from a folder

```powershell
git clone https://github.com/shionista/purrcent.git
```

Then add the folder to `CLAUDE_CODE_PLUGIN_DIRS` under `env` in `~/.claude/settings.json` (separate several folders with `;` on Windows, `:` elsewhere):

```json
{
  "env": {
    "CLAUDE_CODE_PLUGIN_DIRS": "C:\\path\\to\\purrcent"
  }
}
```

Use one of the two ways, not both. To update a folder install, run `git pull` in it.

## Development

```powershell
claude plugin validate .
claude plugin test .
```

To redraw `docs/preview.png` after changing a drawing (needs Node 23.6+ and Edge or Chrome; set `BROWSER` to its path if it is installed somewhere unusual):

```powershell
node docs/make-preview.mts
```

| File | What it holds |
|---|---|
| `hooks/register.tsx` | Hooks: reading usage, the band above the prompt |
| `hooks/bar.ts` | The bar and badge drawings |
| `hooks/layout.ts` | Fitting everything on one row |
| `hooks/scene.ts` | The cat, its poses and the scenery |
| `hooks/motion.ts` | Where the cat is, so movements connect |
| `hooks/app-usage.ts` | Parsing the desktop app's usage answer |
| `docs/make-preview.mts` | Draws the README preview with the real drawings |

## 한국어 안내

입력창 바로 위에 5시간/주간 사용량을 막대로 보여 주고, 남는 자리에 치즈 고양이가 사는 Claude Code Mod입니다. 고양이는 사용량과 작업 여부에 따라 산책, 하품, 털 세우기, 잠, 노트북 작업, 기지개를 하고, 풍경은 PC 시각을 따릅니다. 화면의 글자는 영어(`5h`, `Week`)입니다. 설치 방법은 위의 Install을 참고하세요. 고양이는 Claude 데스크톱 앱에서만 나옵니다.

## License

[MIT](LICENSE)
