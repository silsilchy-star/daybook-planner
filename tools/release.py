"""수정 하나를 버전으로 남긴다: 버전 올리기 → changelog.json 기록 → 커밋 → 태그.

사용법 (저장소 폴더에서):
  python tools/release.py patch "사유" "요약 1" "요약 2" ...
  python tools/release.py minor "사유" "요약 1" ...
  python tools/release.py check          # version.js와 changelog.json 최신 버전이 같은지 확인

patch = 고침·문구(1.1.0 → 1.1.1), minor = 기능 추가(1.1.0 → 1.2.0), major = 큰 개편(→ 2.0.0).
푸시는 하지 않는다. 확인 후 `git push --follow-tags`.
"""
import datetime, json, pathlib, re, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
VFILE, CFILE = ROOT / 'version.js', ROOT / 'changelog.json'
TRAILER = 'Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>'


def read_version():
    m = re.search(r"DAYBOOK_VERSION\s*=\s*'(\d+)\.(\d+)\.(\d+)'", VFILE.read_text(encoding='utf-8'))
    if not m:
        sys.exit('version.js에서 버전을 찾지 못했어요')
    return tuple(int(x) for x in m.groups())


def load_log():
    return json.loads(CFILE.read_text(encoding='utf-8'))


def check():
    v = '.'.join(map(str, read_version()))
    top = load_log()[0]['version']
    if v != top:
        sys.exit(f'불일치: version.js {v} / changelog.json {top}')
    print(f'OK v{v}')


def release(kind, reason, summary):
    if not summary:
        sys.exit('요약을 한 줄 이상 적어 주세요')
    ma, mi, pa = read_version()
    new = {'major': (ma + 1, 0, 0), 'minor': (ma, mi + 1, 0), 'patch': (ma, mi, pa + 1)}[kind]
    ver = '.'.join(map(str, new))
    VFILE.write_text(re.sub(r"DAYBOOK_VERSION\s*=\s*'[^']*'", f"DAYBOOK_VERSION = '{ver}'", VFILE.read_text(encoding='utf-8')), encoding='utf-8', newline='\n')
    log = load_log()
    log.insert(0, {'version': ver, 'date': datetime.date.today().isoformat(), 'reason': reason, 'summary': summary})
    CFILE.write_text(json.dumps(log, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
    body = '사유: ' + reason + '\n\n' + '\n'.join('- ' + s for s in summary) + '\n\n' + TRAILER
    subprocess.run(['git', 'add', '-A'], cwd=ROOT, check=True)
    subprocess.run(['git', 'commit', '-q', '-m', f'v{ver}: {summary[0]}', '-m', body], cwd=ROOT, check=True)
    subprocess.run(['git', 'tag', '-a', f'v{ver}', '-m', f'v{ver}: {reason}'], cwd=ROOT, check=True)
    print(f'v{ver} 커밋·태그 완료. 올리려면: git push --follow-tags')


if __name__ == '__main__':
    a = sys.argv[1:]
    if a[:1] == ['check']:
        check()
    elif len(a) >= 3 and a[0] in ('major', 'minor', 'patch'):
        release(a[0], a[1], a[2:])
    else:
        sys.exit(__doc__)
