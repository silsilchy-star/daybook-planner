"""저장소의 부품 ↔ Daybook 디자인 시스템 아티팩트(project/ 폴더) 동기화.

  python tools/artifact.py build <출력폴더> [--base <아티팩트에서 받은 project 폴더>]
      출력폴더/project/ 아래에 아티팩트에 올릴 파일을 만든다:
        components/bundle.js   디자인 시스템 + 코어 + 모든 기본 부품 + 미리보기 (파일마다 @@file 구간)
        components/bundle.css  디자인 시스템 + 앱 스타일
        components/<부품카드>/README.md, preview.html   부품 하나당 카드 하나 (+ App 카드)
        workshop.md            부품 만드는 법(= workshop/README.md)
        README.md, components/index.d.ts, design-system.json   --base가 있으면 그 파일에 부품 내용을 덧붙여 갱신
  python tools/artifact.py pull <bundle.js>
      아티팩트에서 고친 bundle.js를 @@file 구간별로 잘라, 내용이 바뀐 저장소 파일만 다시 쓴다.
"""
import datetime, json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
CORE = ['core/kit.js', 'core/ui.js', 'core/host.js', 'core/shell.js']
SLOT_GROUP = {'view': '부품 · 화면', 'widget': '부품 · 대시보드 위젯', 'sidebar': '부품 · 사이드바', 'header': '부품 · 상단 버튼',
              'panel': '부품 · 오른쪽 패널', 'dialog': '부품 · 대화상자', 'settings': '부품 · 설정 항목', 'command': '부품 · 단축키'}
SLOT_HEIGHT = {'view': 640, 'widget': 420, 'sidebar': 340, 'header': 96, 'panel': 640, 'dialog': 600, 'settings': 220, 'command': 96}
MARK = re.compile(r'/\* @@file (\S+) \*/\n(.*?)\n/\* @@end \*/', re.S)


def read(rel):
    return (ROOT / rel).read_text(encoding='utf-8')


def part_files():
    return ['parts/' + f for f in json.loads(read('parts/index.json'))]


def meta(src):
    """부품 파일에서 register({...})의 주요 값을 뽑는다(카드 README용)."""
    def s(key):
        m = re.search(r"\b" + key + r":\s*'([^']*)'", src)
        return m.group(1) if m else None
    opts = re.findall(r"\{ key: '([^']+)', label: '([^']+)', type: '(\w+)'", src)
    cmds = re.findall(r"\{ key: '(\w)', label: '([^']+)', run:", src)
    head = src.split('\n', 1)[0].strip()
    return {'id': s('id'), 'slot': s('slot'), 'name': s('name'), 'route': s('route'), 'description': s('description') or '',
            'required': 'required: true' in src, 'replaces': s('replaces'), 'options': opts, 'commands': cmds, 'head': head}


def card_name(pid):
    return ''.join(w[:1].upper() + w[1:] for w in re.split(r'[.\-_]', pid))


def build(out, base):
    out = pathlib.Path(out) / 'project'
    comp = out / 'components'
    comp.mkdir(parents=True, exist_ok=True)
    files = CORE + part_files() + ['core/preview.js']

    # bundle.js — 고전 스크립트 하나. 파일마다 @@file 구간으로 감싸 pull로 되돌릴 수 있게 한다.
    js = ['/* Daybook — 디자인 시스템 컴포넌트(window.Daybook) + 앱 부품 키트(window.DaybookKit).\n'
          ' * 부품 코드는 아래 @@file 구간마다 저장소의 같은 경로 파일과 1:1이다. 고친 뒤 `python tools/artifact.py pull bundle.js`. */',
          read('daybook/daybook.js').rstrip()]
    for f in files:
        js.append('/* @@file %s */\n%s\n/* @@end */' % (f, read(f).rstrip('\n')))
    js.append('window.Daybook.Kit = window.DaybookKit;')
    bundle = '\n'.join(js) + '\n'
    if '</script' in bundle.lower():
        sys.exit('bundle.js에 </script 문자열이 있어요')
    (comp / 'bundle.js').write_text(bundle, encoding='utf-8', newline='\n')

    # bundle.css — 페이지 전체(html/body/#app) 규칙은 빼고 앱 스타일을 붙인다
    app_css = '\n'.join(l for l in read('app.css').splitlines()
                        if not re.match(r'^(html, body|body|#app|\* ) ?\{', l))
    preview_css = ('\n/* 아티팩트 미리보기 틀 */\n.pv { position: relative; }\n.pv-app { height: 720px; }\n.pv-app .app { height: 100%; }\n'
                   '.pv-view { height: 620px; border: 1px solid var(--line); border-radius: var(--radius-md); overflow: hidden; }\n'
                   '.pv-side { width: var(--sidebar-width); border: 1px solid var(--line); border-radius: var(--radius-md); }\n'
                   '.pv-panel { width: 360px; height: 620px; border: 1px solid var(--line); border-radius: var(--radius-md); overflow: hidden; }\n'
                   '.pv-pad { padding: var(--space-4); display: flex; flex-direction: column; gap: var(--space-3); align-items: flex-start; }\n'
                   '.pv .toast { position: absolute; }\n')
    (comp / 'bundle.css').write_text(read('daybook/daybook.css').rstrip() + '\n\n/* ===== 앱(부품) 스타일: app.css ===== */\n' + app_css + preview_css,
                                     encoding='utf-8', newline='\n')

    # 부품 카드
    cards = []
    for f in part_files():
        m = meta(read(f))
        name = card_name(m['id'])
        d = comp / name
        d.mkdir(exist_ok=True)
        rows = ['| 항목 | 값 |', '|---|---|', '| id | `%s` |' % m['id'], '| 자리 | `%s` (%s) |' % (m['slot'], SLOT_GROUP[m['slot']].split(' · ')[1]),
                '| 파일 | `%s` |' % f]
        if m['route']: rows.append('| 주소 | `#%s` |' % m['route'])
        if m['required']: rows.append('| 필수 | 끌 수 없음 |')
        if m['commands']: rows.append('| 단축키 | ' + ' · '.join('`%s` %s' % (k.upper(), l) for k, l in m['commands']) + ' |')
        opt = ''.join('- `%s` — %s (%s)\n' % o for o in m['options'])
        readme = ('# %s\n\n%s\n\n%s\n\n' % (m['name'], m['description'], '\n'.join(rows)) +
                  ('## 옵션 (창작마당 > 옵션)\n\n' + opt + '\n' if opt else '') +
                  '## 고치기\n\n코드는 `components/bundle.js`의 `/* @@file %s */` 구간이다. 미리보기는 예시 데이터로 메모리에서만 움직인다.\n'
                  '고친 뒤 저장소에 반영: `python tools/artifact.py pull bundle.js` → `python tools/release.py patch "사유" "요약"`.\n'
                  '앱에 바로 써 보려면 이 구간을 복사해 id를 바꾸고 `replaces: \'%s\'`를 넣어 창작마당 > 코드 붙여 넣기로 설치한다.\n' % (f, m['id']))
        (d / 'README.md').write_text(readme, encoding='utf-8', newline='\n')
        props = ", { props: { item: {} } }" if m['id'] in ('dialog.event', 'dialog.task') else ''
        (d / 'preview.html').write_text(
            '<!-- @dsCard group="%s" height=%d -->\n<!doctype html>\n<html lang="ko">\n<head><meta charset="utf-8"><title>%s — 부품 미리보기</title></head>\n'
            '<body>\n<div id="root"></div>\n<script>DaybookKit.preview(%s%s);</script>\n</body>\n</html>\n'
            % (SLOT_GROUP[m['slot']], SLOT_HEIGHT[m['slot']], m['name'], json.dumps(m['id']), props), encoding='utf-8', newline='\n')
        cards.append((m, name, f))

    app = comp / 'App'
    app.mkdir(exist_ok=True)
    (app / 'README.md').write_text(
        '# App\n\nDaybook 플래너 앱 전체 — 셸(core/shell.js)이 켜진 부품을 자리에 맞춰 배치한 모습이다.\n\n'
        '예시 데이터로 메모리에서만 움직인다. 사이드바 **🧩 창작마당 · 부품**에서 부품을 끄고 켜고 순서를 바꿔 볼 수 있다. 부품 구조는 `workshop.md`.\n',
        encoding='utf-8', newline='\n')
    (app / 'preview.html').write_text(
        '<!-- @dsCard group="부품 · 앱 전체" height=740 -->\n<!doctype html>\n<html lang="ko">\n<head><meta charset="utf-8"><title>App — 미리보기</title></head>\n'
        '<body>\n<div id="root"></div>\n<script>DaybookKit.preview("app");</script>\n</body>\n</html>\n', encoding='utf-8', newline='\n')

    # 부품 문서 섹션
    table = '\n'.join('| %s | `%s` | %s | `%s` |' % (m['name'], m['id'], SLOT_GROUP[m['slot']].split(' · ')[1], f) for m, n, f in cards)
    (out / 'workshop.md').write_text(read('workshop/README.md').rstrip() +
                                     '\n\n## 기본 부품 목록\n\n| 이름 | id | 자리 | 파일 |\n|---|---|---|---|\n' + table + '\n',
                                     encoding='utf-8', newline='\n')

    if base:
        base = pathlib.Path(base)
        block = ('<!-- parts:start -->\n## 앱 부품 (창작마당)\n\n'
                 'Daybook 플래너의 모든 화면·기능은 이 컴포넌트 위에 올린 **부품**이다. `components/bundle.js`는 `window.Daybook`(컴포넌트)과 함께 '
                 '`window.DaybookKit`(부품 등록소·셸·기본 부품 %d개)을 싣는다. 부품 카드(“부품 · …” 묶음)는 예시 데이터로 바로 움직이며, '
                 '`DaybookKit.preview(id)`로 그린다. 자리·ctx·공유 규칙은 `workshop.md`.\n<!-- parts:end -->' % len(cards))
        readme = (base / 'README.md').read_text(encoding='utf-8')
        readme = re.sub(r'<!-- parts:start -->.*?<!-- parts:end -->', block, readme, flags=re.S) if 'parts:start' in readme else readme.rstrip() + '\n\n' + block + '\n'
        (out / 'README.md').write_text(readme, encoding='utf-8', newline='\n')

        dts = (base / 'components' / 'index.d.ts').read_text(encoding='utf-8')
        dts = re.sub(r'\n// ---- DaybookKit ----.*', '', dts, flags=re.S).rstrip()
        dts += '''

// ---- DaybookKit ---- 앱 부품 키트 (자세한 설명: workshop.md)
export type Slot = 'view' | 'widget' | 'sidebar' | 'header' | 'panel' | 'dialog' | 'settings' | 'command';
export interface PartOption { key: string; label: string; type: 'text' | 'number' | 'toggle' | 'select'; choices?: [string | number, string][]; default?: unknown }
export interface PartCommand { key: string; label: string; run: (ctx: PartContext) => void }
export interface PartDef { id: string; slot: Slot; name: string; version?: string; author?: string; description?: string; api?: number; order?: number; enabled?: boolean; required?: boolean; replaces?: string; options?: PartOption[]; commands?: PartCommand[];
  component?: (props: { ctx: PartContext; opts: Record<string, any>; part: PartDef; [k: string]: any }) => React.ReactElement | null;
  route?: string; title?: string | ((ctx: PartContext, opts?: any) => string); count?: (ctx: PartContext, opts?: any) => number; nav?: { shift: (ctx: PartContext, n: number) => void; today: (ctx: PartContext) => void };
  span?: number; flush?: boolean; action?: (ctx: PartContext, opts?: any) => React.ReactNode; label?: string | false; icon?: string; key?: string }
export interface PartContext { api: number; h: typeof React.createElement; D: Window['Daybook']; ui: Record<string, any>; util: Record<string, any>;
  today: string; now: string; events: any[]; tasks: any[]; allEvents: any[]; allTasks: any[]; notes: Record<string, { start?: string; handoff?: string; at?: string }>; settings: any; cursor: string; month: [number, number]; route: string | null; params: Record<string, any>;
  saveEvent(e: any): void; updateEvent(e: any, msg?: string): void; deleteEvent(e: any): void; saveTask(t: any): void; deleteTask(t: any): void; commitTasks(list: any[], msg?: string): void; setNote(date: string, field: 'start' | 'handoff', text: string): void;
  go(route: string, opt?: { date?: string; [k: string]: any }): void; setCursor(date: string): void; setMonth(m: [number, number]): void; setParams(p: object): void; newEvent(seed?: object): void; editEvent(e: any): void; newTask(seed?: object): void; editTask(t: any): void;
  open(id: string, props?: object): void; close(): void; togglePanel(id: string): void; toast(msg: string): void;
  opts(id: string): Record<string, any>; partState(id: string): { enabled: boolean; order: number; opts: object }; setPart(id: string, patch: object): void; active(slot: Slot): PartDef[]; resolve(id: string): PartDef | null; store(id: string): { get<T>(fallback: T): T; set(v: unknown): void } }
export interface DaybookKit { API: number; register(def: PartDef): PartDef | null; get(id: string): PartDef | null; all(): PartDef[]; preview(id: string, opt?: object): void }
declare global { interface Window { DaybookKit: DaybookKit } }
'''
        (comp / 'index.d.ts').write_text(dts, encoding='utf-8', newline='\n')

        idx = json.loads((base / 'design-system.json').read_text(encoding='utf-8'))
        idx['lastChange'] = {'by': 'Claude', 'at': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
                             'via': 'Claude Code', 'note': '앱의 모든 화면·기능을 부품 카드 %d개로 추가(창작마당 구조)' % len(cards)}
        (out / 'design-system.json').write_text(json.dumps(idx, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')

    n = sum(1 for _ in out.rglob('*') if _.is_file())
    print('만든 파일 %d개 → %s (부품 카드 %d + App)' % (n, out, len(cards)))


def pull(bundle):
    text = pathlib.Path(bundle).read_text(encoding='utf-8').replace('\r\n', '\n')
    changed = 0
    for rel, body in MARK.findall(text):
        p = ROOT / rel
        if '..' in rel or not (rel.startswith('core/') or rel.startswith('parts/')):
            print('건너뜀(허용되지 않은 경로):', rel); continue
        new = body + '\n'
        if p.exists() and p.read_text(encoding='utf-8') == new:
            continue
        if not p.exists() and rel.startswith('parts/'):
            print('새 부품 파일:', rel, '— parts/index.json에 직접 추가하세요')
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(new, encoding='utf-8', newline='\n')
        print('반영:', rel); changed += 1
    print('바뀐 파일 %d개' % changed if changed else '바뀐 파일 없음')


if __name__ == '__main__':
    a = sys.argv[1:]
    if a[:1] == ['build'] and len(a) >= 2:
        build(a[1], a[a.index('--base') + 1] if '--base' in a else None)
    elif a[:1] == ['pull'] and len(a) == 2:
        pull(a[1])
    else:
        sys.exit(__doc__)
