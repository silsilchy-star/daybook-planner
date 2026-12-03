/* Daybook 부품 템플릿 — 이 파일을 고쳐 창작마당 > 설치 · 만들기 > "부품 파일 고르기"로 설치하세요.
 * 규칙·자리·ctx 설명: workshop/README.md
 *
 * 1) id는 다른 부품과 겹치지 않게 "내이름.부품이름"처럼 짓습니다 (영문 소문자·숫자·._-).
 * 2) slot은 부품이 들어갈 자리: view · widget · sidebar · header · panel · dialog · settings · command
 * 3) component는 화면을 그리는 함수. props로 ctx(앱 기능), opts(사용자가 고른 옵션), part(이 부품 정보)를 받습니다.
 * 4) 고칠 때마다 version을 올리세요(1.0.0 → 1.0.1). 같은 id로 다시 설치하면 업데이트됩니다.
 */
DaybookKit.register({
  id: 'me.hello-widget',          // ← 바꾸기
  slot: 'widget',
  name: '인사 위젯',
  version: '1.0.0',
  author: '내 이름',
  description: '오늘 남은 할 일 수와 한 줄 메시지를 보여주는 예시 위젯.',
  api: 1,                         // 이 부품이 기대하는 부품 API 버전
  span: 5,                        // 대시보드 12칸 중 기본 너비 (사용자가 옵션에서 바꿀 수 있음)
  options: [                      // 창작마당 > 옵션에 나오는 사용자 설정
    { key: 'message', label: '메시지', type: 'text', default: '오늘도 차근차근!' },
    { key: 'showCount', label: '남은 할 일 수 보이기', type: 'toggle', default: true }
  ],
  component: function HelloWidget(p) {
    var ctx = p.ctx, h = ctx.h, D = ctx.D;
    var open = ctx.tasks.filter(function (t) { return !t.done; }).length;
    // 부품 전용 저장 공간 (이 기기에만, 부품을 지우면 함께 지워짐)
    var store = ctx.store(p.part.id), clicks = store.get(0);
    return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 8 } },
      h('div', { style: { fontSize: 18, fontWeight: 600 } }, p.opts.message),
      p.opts.showCount && h('div', { className: 'hint' }, '남은 할 일 ' + open + '개'),
      h(D.Button, { size: 'sm', onClick: function () { store.set(clicks + 1); ctx.toast('힘내요! (' + (clicks + 1) + '번째)'); } }, '응원 받기'));
  }
});
