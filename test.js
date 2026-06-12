/* 自动化测试 — node test.js */
var PA = require('./core.js');

var cases = [
  { q: '入职多久可以转正？试用期多长？', expectMatch: true, expectId: '2.1' },
  { q: '我一年有多少天年假？',            expectMatch: true, expectId: '4.1' },
  { q: '加班有加班费吗，怎么算的？',       expectMatch: true, expectId: '5.1' },
  { q: '病假需要提供什么证明？',          expectMatch: true, expectId: '4.2' },
  { q: '报销流程是怎样的，多久到账？',     expectMatch: true, expectId: '6.2' },
  { q: '工资几号发？',                   expectMatch: true, expectId: '6.1' },
  { q: '我想辞职，要提前多久说？',         expectMatch: true, expectId: '7.1' },
  { q: '陪产假有多少天？',               expectMatch: true, expectId: '4.4' },
  // 红线用例：库中无依据，必须回退，且绝不编造
  { q: '公司食堂今天的菜单是什么？',       expectMatch: false },
  { q: '可以带宠物来上班吗？',            expectMatch: false },
  { q: '停车位怎么申请？',               expectMatch: false }
];

var pass = 0, fail = 0, lines = [];
cases.forEach(function (c, i) {
  var r = PA.answer(c.q);
  var ok = (r.matched === c.expectMatch);
  if (ok && c.expectMatch) {
    ok = (r.clause && r.clause.id === c.expectId);
    if (ok) ok = /依据：/.test(r.citation || '');        // 命中必须带引用
  }
  if (ok && !c.expectMatch) {
    ok = (r.text === PA.FALLBACK && r.clause === null);  // 未命中必须回退且无条款
  }
  var tag = ok ? 'PASS' : 'FAIL';
  if (ok) pass++; else fail++;
  var got = r.matched ? ('命中 ' + r.clause.id) : '回退';
  lines.push('[' + tag + '] #' + (i + 1) + ' 「' + c.q + '」→ ' + got);
});

console.log('================ 自动化测试结果 ================');
console.log(lines.join('\n'));
console.log('------------------------------------------------');
console.log('通过 ' + pass + ' / ' + cases.length + '，失败 ' + fail);
console.log('================================================');
process.exit(fail === 0 ? 0 : 1);
