# usage-bar

Claude Code 입력창 바로 위에 5시간/주간 사용량을 막대로 보여 주는 Mod입니다. 남는 자리에는 치즈 고양이가 삽니다.

- 사용량이 75% 이상이면 주황색, 90% 이상이면 빨간색으로 바뀌고 `주의` 배지가 뜹니다.
- 창이 좁아져도 항상 한 줄입니다. 막대를 줄이고, 그래도 모자라면 남은 시간과 배지를 숨깁니다.
- 고양이는 사용량과 작업 여부에 따라 산책, 하품, 털 세우기, 잠, 작업, 기지개를 합니다. 풍경은 PC 시각을 따릅니다.
- 사용량은 Claude 데스크톱 앱에서 읽고, 없으면 Claude Code가 가진 값을 씁니다.

고양이는 데스크톱 앱처럼 그림을 그릴 수 있는 화면에서만 나옵니다. 터미널에는 글자 막대만 나옵니다.

## 설치

비공개 저장소이므로 이 저장소를 볼 수 있는 GitHub 계정으로 로그인되어 있어야 합니다(`gh auth login`).

### 폴더로 받아 쓰기

```powershell
git clone https://github.com/shionista/usage-bar.git C:\Claude-DIR\Mods\usage-bar
```

`%USERPROFILE%\.claude\settings.json`의 `env`에 폴더 경로를 넣습니다. 이미 다른 경로가 있으면 `;`로 이어 붙입니다.

```json
{
  "env": {
    "CLAUDE_CODE_PLUGIN_DIRS": "C:\\Claude-DIR\\Mods\\usage-bar"
  }
}
```

앱을 다시 켜거나 새 세션을 열면 적용됩니다. 업데이트는 폴더에서 `git pull`을 실행합니다.

### 플러그인으로 설치하기

터미널의 `claude` 세션에서 입력합니다. 마켓플레이스 추가를 묻는 질문에 `y`로 답하고 설치 범위를 고릅니다.

```
/plugin install usage-bar --marketplace shionista/usage-bar
```

두 방법 중 하나만 쓰세요.

## 개발

```powershell
claude plugin validate .
claude plugin test .
```
