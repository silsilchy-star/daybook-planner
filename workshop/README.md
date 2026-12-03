# 창작마당 — Daybook 부품 만들기

Daybook 플래너의 화면·위젯·패널·대화상자·설정 항목은 모두 **부품(part)** 이다. 앱 셸은 켜진 부품을 자리에 맞춰 배치할 뿐이라, 기본 부품을 끄거나 순서를 바꾸고, 새 부품을 설치하거나, 기본 부품을 내 부품으로 바꿔 끼울 수 있다(스팀 창작마당처럼).

- 앱에서: 사이드바 **🧩 창작마당 · 부품** 또는 `W` 키.
- **켜고 끄기** — 자리별 목록. 스위치로 켜고 끄고, ⠿를 끌어 순서를 바꾸고, 옵션(위젯 너비 등)을 고른다. "기본값으로"로 되돌린다.
- **둘러보기** — 이 저장소 `workshop/catalog.json`에 올라온 공개 부품. 버튼 하나로 설치·업데이트.
- **설치 · 만들기** — `.js` 파일, 주소(raw URL), 코드 붙여 넣기로 설치. 템플릿 받기.

## 부품 파일 한 개

```js
DaybookKit.register({
  id: 'me.hello-widget',     // 겹치지 않는 이름: "내이름.부품이름" (영문 소문자·숫자·._-, 2–64자)
  slot: 'widget',            // 들어갈 자리 (아래 표)
  name: '인사 위젯',
  version: '1.0.0',          // 고칠 때마다 올린다. 같은 id로 다시 설치하면 업데이트
  author: '내 이름',
  description: '한 줄 설명 — 창작마당 목록에 그대로 나온다.',
  api: 1,                    // 기대하는 부품 API 버전. 앱보다 높으면 설치를 거부
  options: [ { key: 'message', label: '메시지', type: 'text', default: '안녕' } ],
  component: function (p) {  // p.ctx(앱 기능) · p.opts(옵션 값) · p.part(이 부품 정보)
    return p.ctx.h('div', null, p.opts.message);
  }
});
```

파일 하나에 `register`를 여러 번 불러 부품 여러 개를 함께 묶어도 된다. 시작점: [`template.js`](template.js), 예시: [`parts/dday-widget.js`](parts/dday-widget.js)(위젯), [`parts/focus-timer.js`](parts/focus-timer.js)(사이드바 + 단축키).

## 자리(slot)

| slot | 들어가는 곳 | 추가 항목 |
|---|---|---|
| `view` | 사이드바 탐색의 주 화면. 1–9 단축키 자동 | `route`(주소, 필수) · `title(ctx)` · `count(ctx)` · `nav: { shift(ctx, n), today(ctx) }` · `onNav(ctx, already)` |
| `widget` | 대시보드 12칸 격자의 한 칸 | `span`(기본 너비) · `title` · `count(ctx, opts)` · `action(ctx, opts)` · `flush` |
| `sidebar` | 사이드바 섹션 | `label`(제목, `false`면 숨김) |
| `header` | 상단 막대 오른쪽 | — |
| `panel` | 오른쪽 패널(한 번에 하나) | `icon`(버튼 글자) · `key`(열고 닫는 단축키). props에 `onClose` |
| `dialog` | `ctx.open(id, props)`로 여는 창 | props에 `onClose`와 연 쪽이 넘긴 값 |
| `settings` | 설정 창 안의 한 묶음 | `label` |
| `command` | 화면 없이 단축키만 | `component` 대신 `commands` |

모든 부품에 쓸 수 있는 공통 항목: `order`(같은 자리 안 기본 순서, 작을수록 앞), `enabled: false`(설치해도 꺼진 채로 시작), `commands: [{ key, label, run(ctx) }]`(단축키), `replaces: '다른.부품.id'`(켜 두면 그 부품 대신 쓰임), `options`.

옵션 `type`: `text` · `number` · `toggle` · `select`(`choices: [[값, '이름'], …]`). 위젯에는 `span`(너비) 옵션이 자동으로 붙는다.

## ctx — 부품이 쓸 수 있는 것

부품은 **ctx만** 통해 앱과 이야기한다. 앱 내부 파일을 직접 건드리지 않으면 앱이 업데이트돼도 부품이 깨지지 않는다.

| 묶음 | 항목 |
|---|---|
| 그리기 | `h`(React.createElement) · `R`(React) · `D`(디자인 시스템 컴포넌트: Button, Badge, Panel, StatCard, ProgressBar, EventChip, TaskList, MonthCalendar, DayTimeline, ViewSwitch, ThemePicker…) · `ui`(공용 조각: Sheet, Field, Check, SaveFooter, Agenda, Timeline, TaskListBox, SortList) · `util`(날짜·표시 도우미: dayLabel, addDays, diffDays, hm, uid, dueInfo, byTime…) |
| 읽기 | `today` · `now`(HH:MM) · `events`·`tasks`(분류 필터 적용) · `allEvents`·`allTasks` · `notes` · `settings` · `cursor`(고른 날짜) · `month`([년, 월]) · `route` · `params` |
| 바꾸기 (되돌리기 6초) | `saveEvent(e)` · `updateEvent(e, 메시지)` · `deleteEvent(e)` · `saveTask(t)` · `deleteTask(t)` · `commitTasks(목록, 메시지)` · `setNote(날짜, 'start'|'handoff', 글)` |
| 이동·창 | `go(route, { date, …params })` · `setCursor(날짜)` · `setMonth([y, m])` · `setParams(patch)` · `newEvent(seed)` · `editEvent(e)` · `newTask(seed)` · `editTask(t)` · `open(id, props)` · `close()` · `togglePanel(id)` · `toast(메시지)` |
| 부품 | `opts(id)` · `partState(id)` · `setPart(id, { enabled, order, opts })` · `active(slot)` · `resolve(id)` · `render(part, props)` · `store(id)` → `{ get(기본값), set(값) }`(부품 전용 저장, 부품을 지우면 함께 지워짐) |

데이터 모양 — 일정: `{ id, title, category: 'work'|'personal', date: 'YYYY-MM-DD', start: 'HH:MM', end: 'HH:MM', allDay?, location?, done? }`, 할 일: `{ id, title, category, due?, priority?: 'normal'|'high', note?, done? }`.

## 지킬 것 (공유하기 전에)

1. **id는 고유하게.** 기본 부품과 같은 id는 거부된다. 기본 부품을 바꾸려면 새 id + `replaces`.
2. **ctx만 쓴다.** `localStorage`를 직접 쓰지 말고 `ctx.store(id)`를 쓴다. 다른 사이트로 사용자 데이터를 보내지 않는다.
3. **버전을 올린다.** 고칠 때마다 `version`을 올리고, 무엇을 왜 바꿨는지 파일 맨 위 주석이나 PR에 적는다.
4. **스타일은 디자인 시스템 토큰으로.** 색은 `var(--accent)`, `var(--ink-muted)` 같은 토큰, 간격은 `var(--space-*)`. 라이트·다크 둘 다에서 확인한다.
5. **한 부품 = 한 가지 정보.** 위젯 하나에 여러 정보를 몰아넣지 않는다(정보 포화 지양).

부품이 오류를 내면 그 자리만 "오류가 났어요 · 이 부품 끄기"로 바뀌고 앱은 계속 돈다. 앱이 아예 안 열리면 주소 끝에 `?safe`를 붙여 열면 사용자 부품 없이 열리고, 창작마당에서 지울 수 있다.

**보안:** 사용자 부품은 앱 안에서 실행되므로 일정·할 일·메모를 읽고 바꿀 수 있다. 믿을 수 있는 사람이 만든 부품만 설치한다. 공개 목록(`catalog.json`)에는 코드를 검토한 부품만 올린다.

## 공개 목록에 올리기

1. 저장소를 포크하고 `workshop/parts/<이름>.js`에 부품 파일을 넣는다.
2. `workshop/catalog.json`에 항목을 추가한다: `id`(부품 id와 같게), `name`, `slot`, `version`, `author`, `description`, `file`.
3. 풀 리퀘스트를 연다. 검토 후 합쳐지면 모든 사용자의 **둘러보기**에 나온다. 버전을 올려 다시 올리면 "업데이트" 버튼이 뜬다.

## 아티팩트에서 고치기

모든 기본 부품은 [Daybook 디자인 시스템 아티팩트](https://claude.ai/artifact/AcNqbz39V29B8syL1b1nBq)에 부품 카드로도 올라가 있다(예시 데이터로 바로 움직여 볼 수 있다). 코드는 `components/bundle.js` 안에 파일별로 `/* @@file parts/… */ … /* @@end */` 구간으로 들어 있다.

- 저장소 → 아티팩트: `python tools/artifact.py build <폴더> --base <아티팩트에서 받은 project 폴더>` 후 그 폴더를 아티팩트에 올린다.
- 아티팩트 → 저장소: 아티팩트의 `components/bundle.js`를 받아 `python tools/artifact.py pull <bundle.js>` — 바뀐 파일만 저장소에 다시 쓴다. 그다음 `tools/release.py`로 버전을 남긴다.
- 앱에 바로 써 보기만 하려면: 카드의 부품 코드를 복사해 창작마당 > 설치 · 만들기 > 코드 붙여 넣기 (기본 부품을 바꾸려면 id를 바꾸고 `replaces` 추가).
