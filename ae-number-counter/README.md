# Number Counter — After Effects 숫자 카운터 스크립트

텍스트 레이어의 숫자를 **슬라이더 하나로** 애니메이션하는 After Effects ScriptUI 패널입니다.
설치는 파일 하나(`NumberCounter.jsx`)이고, Windows / macOS 모두 동작합니다.

## 설치

1. `NumberCounter.jsx`를 아래 폴더에 복사
   - Windows: `C:\Program Files\Adobe\Adobe After Effects <버전>\Support Files\Scripts\ScriptUI Panels\`
   - macOS: `/Applications/Adobe After Effects <버전>/Scripts/ScriptUI Panels/`
2. AE 재시작 → **Window > NumberCounter.jsx** (도킹 가능한 패널)
   - 설치 없이 한 번만 쓰려면: **File > Scripts > Run Script File…**
3. 요구 사항: After Effects **CC 2020 (17.0) 이상** (드롭다운 메뉴 컨트롤 사용)

## 사용법

1. 텍스트 레이어를 선택하고 **Apply** (선택이 없으면 새 카운터 레이어를 생성)
2. Effect Controls에 생긴 `NC …` 컨트롤로 모든 것을 조절
3. 빠른 카운트업: 패널의 **From / To / Seconds**를 입력하고 이징을 고른 뒤 **Animate from current time**

### 텍스트 템플릿

`{n}` 자리에 숫자가 들어갑니다. 앞뒤에 아무 텍스트나 붙일 수 있습니다.

| 템플릿 | 결과 |
|---|---|
| `{n}` | `1,234` |
| `${n}` | `$1,234` |
| `{n}%` | `87%` |
| `Score: {n} pts` | `Score: 1,234 pts` |

템플릿을 바꾼 뒤 **Update Template**을 누르면 됩니다. **Read**는 선택한 레이어의 템플릿을 패널로 불러옵니다.

## 컨트롤 (Effect Controls)

| 컨트롤 | 설명 |
|---|---|
| **NC Mode** | `Value`: 슬라이더 값을 그대로 표시 · `Range`: From→To를 Progress %로 보간 · `Time`: 시간에 따라 Speed/초로 자동 증가(음수 = 카운트다운) · `Random`: 0~Value 랜덤 숫자 |
| **NC Value** | 표시할 값 (Value / Time 시작값 / Random 최대값) |
| **NC Multiplier** | ×1 / ×1K / ×1M / ×1B — 슬라이더 한계(±1,000,000)를 넘는 큰 숫자용 |
| **NC From / To / Progress %** | Range 모드. 아주 큰 숫자도 끝자리까지 정확하게 카운트 |
| **NC Speed** | Time 모드: 초당 증가량 · Random 모드: 초당 숫자가 바뀌는 횟수 (0 = 고정) |
| **NC Seed** | Random 모드의 시드 |
| **NC Clamp At Zero** | 0 아래로 내려가지 않게 (카운트다운용) |
| **NC Format** | `Number` · `Abbreviated` (1.2K / 3.4M / 5.6B / T) · `HH:MM:SS` · `MM:SS` · `Timecode HH:MM:SS:FF` (값 = 초) |
| **NC Decimals** | 소수 자릿수 (0–10). 시간 포맷에선 초의 소수점 |
| **NC Min Digits** | 앞자리 0 채우기 (예: 5 → `00042`) |
| **NC Separators** | `1,234.56` · `1.234,56` · `1 234,56` · `1'234.56` · `12,34,567.89` (인도식) · 구분자 없음 |
| **NC Rounding** | 반올림 · 내림 · 올림 · 버림(0 방향) |
| **NC Plus Sign** | 양수에 `+` 표시 |

## 도구

- **Freeze (Bake)**: 표현식을 Source Text 키프레임으로 변환하고 컨트롤을 삭제 (렌더 속도↑, 다른 사람에게 넘길 때)
- **Remove**: 현재 텍스트는 그대로 두고 표현식과 컨트롤 제거

## 팁

- 숫자가 바뀔 때 글자 폭 때문에 텍스트가 흔들리면 **고정폭 숫자(tabular figures)** 가 있는 폰트를 쓰세요 (예: Roboto Mono, JetBrains Mono, SF Mono, Inter의 tnum).
  가운데 정렬 대신 왼쪽/오른쪽 정렬을 쓰면 흔들림이 줄어듭니다.
- 표현식 엔진은 Legacy ExtendScript / JavaScript 둘 다 지원합니다.
- 컨트롤을 표현식 링크(pick whip)로 다른 레이어 값에 연결해도 됩니다.

## 테스트

포맷 로직은 AE 없이 Node로 검증할 수 있습니다:

```bash
node ae-number-counter/scripts/check-expression.cjs
```
