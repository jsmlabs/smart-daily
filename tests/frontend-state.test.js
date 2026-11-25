const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { render } = require('../public/markdown.js');

const source = fs.readFileSync(path.join(__dirname, '../public/app.js'), 'utf8');
const bootstrap = source.indexOf('\ninitializeMarkdownEditors(form);');
assert.ok(bootstrap > 0);
function harness() {
  const elements = new Map();
  function element(id) {
    if (!elements.has(id)) elements.set(id, {
      value: '', disabled: false, hidden: false, innerHTML: '', textContent: '',
      querySelectorAll: () => [], querySelector: () => null,
      classList: { toggle() {}, remove() {}, add() {} }, setAttribute() {}, removeAttribute() {}
    });
    return elements.get(id);
  }
  const form = element('goal-form');
  form.elements = Object.fromEntries(['date','terminated','title','specific','measurable','attractive','realistic','goalType'].map(id => [id, element(id === 'goalType' ? 'goal-type' : id)]));
  form.querySelectorAll = selector => selector === 'input, select, textarea, button' ? [...Object.values(form.elements), element('save-goal-button')] : [];
  form.reset = () => Object.values(form.elements).forEach(el => { el.value = ''; });
  class FakeFormData { constructor(f) { this.f = f; } get(key) { return this.f.elements[key].value; } }
  const ctx = vm.createContext({ document: { getElementById: element, querySelectorAll: () => [] },
    FormData: FakeFormData, console, Date, URLSearchParams, URL, window: { location: { search: '' } },
    localStorage: { getItem: () => null }, fetch: () => { throw new Error('unexpected fetch'); } });
  vm.runInContext(source.slice(0, bootstrap), ctx);
  const evaluate = code => vm.runInContext(code, ctx);
  return { ctx, element, evaluate };
}
function deferred() { let resolve, reject; const promise = new Promise((a,b) => { resolve=a; reject=b; }); return {promise,resolve,reject}; }

async function main() {
  if (process.argv[2] === '--timezone') {
    const {ctx,element,evaluate} = harness();
    for (const month of [1,7]) {
      ctx.Date = class extends Date { constructor(...args) { super(...(args.length ? args : [`2026-${String(month).padStart(2,'0')}-15T10:00:00Z`])); } };
      evaluate('setDefaultDateValues()');
      assert.equal(element('terminated').value, `2026-${String(month).padStart(2,'0')}-15T16:30`);
    }
    return;
  }
  for (const tz of ['Europe/Zurich','America/New_York','Pacific/Auckland','UTC']) {
    const child = spawnSync(process.execPath,[__filename,'--timezone'],{env:{...process.env,TZ:tz},encoding:'utf8'});
    assert.equal(child.status,0,child.stderr);
  }
  const {ctx,element,evaluate} = harness();
  for (const [date, expected] of Object.entries({
    '2021-01-07': '2021-W01', '2021-01-10': '2021-W01',
    '2020-12-31': '2020-W53', '2021-01-01': '2020-W53',
    '2026-01-01': '2026-W01', '0001-01-01': '0001-W01',
    '0099-01-01': '0099-W01', '9999-12-31': '', '2026-02-31': ''
  })) assert.equal(evaluate(`getIsoWeekValue(${JSON.stringify(date)})`), expected, date);
  console.log('PASS: ISO week boundary and calendar validation');
  element('date').value='2026-11-26'; element('terminated').value='2026-11-25T14:45';
  evaluate('syncGoalDeadline()');
  assert.equal(element('terminated').value,'2026-11-26T14:45');
  assert.equal(element('terminated').min,'2026-11-26T00:00');
  element('date').value=''; evaluate('syncGoalDeadline()'); assert.equal(element('terminated').value,'');
  console.log('PASS: local deadline in four timezones, winter/summer, synchronization');

  const cases = [
    ['loadGoals','summary-date','renderGoals','goals',{goals:[]}],
    ['loadDailySummary','summary-date','renderDailySummary','daily-summary',{summary:{}}],
    ['loadDayClosure','summary-date','renderDayClosure','day-closure',{dayClosure:{}}],
    ['loadWeeklySummary','summary-week','renderWeeklySummary','weekly-summary',{summary:{}}],
    ['loadHistory',null,'renderHistory','history',{history:[]}]
  ];
  for (const [loader,input,renderer,container,payload] of cases) {
    const older=deferred(), newer=deferred(), calls=[];
    const requests=[older,newer]; ctx.requestMock=()=>requests.shift().promise;
    ctx.record=(...args)=>calls.push(args);
    evaluate(`apiRequest=(...args)=>requestMock(...args); ${renderer} = record`);
    if(input) element(input).value='2026-11-01';
    const a=evaluate(`${loader}()`);
    if(input) element(input).value='2026-11-02';
    const b=evaluate(`${loader}()`);
    newer.resolve(payload); await b;
    older.reject(new Error('stale failure')); await a;
    assert.equal(calls.length,1,loader);
    assert.ok(!element(container).innerHTML.includes('stale failure'),loader);
    // Also reject late successful responses from the superseded request.
    const x=deferred(),y=deferred(); requests.push(x,y);
    const c=evaluate(`${loader}()`), d=evaluate(`${loader}()`);
    y.resolve(payload); await d; x.resolve(payload); await c;
    assert.equal(calls.length,2,loader);
  }
  console.log('PASS: stale success and error responses ignored for five views');

  // Goal availability: closed day, stale response, failed request and retry.
  const date=element('date'), button=element('save-goal-button'); date.value='2026-11-25';
  ctx.requestMock=async url=>url.includes('/day-closure')?{dayClosure:{isClosed:true}}:{goals:[]};
  evaluate('apiRequest=(...args)=>requestMock(...args)'); await evaluate('updateGoalLimitStatus()');
  assert.equal(button.disabled,true); assert.match(element('goal-limit-status').innerHTML,/abgeschlossen/);
  const old=deferred(); ctx.requestMock=url=>url.includes('2026-11-25')?old.promise:Promise.resolve(url.includes('/day-closure')?{dayClosure:{isClosed:false}}:{goals:[]});
  const pending=evaluate('updateGoalLimitStatus()'); date.value='2026-11-26'; await evaluate('updateGoalLimitStatus()');
  assert.equal(button.disabled,false); old.reject(new Error('old')); await pending; assert.equal(button.disabled,false);
  ctx.requestMock=async()=>{throw new Error('offline');}; await evaluate('updateGoalLimitStatus()'); assert.equal(button.disabled,true);
  ctx.requestMock=async url=>url.includes('/day-closure')?{dayClosure:{isClosed:false}}:{goals:[]}; await evaluate('updateGoalLimitStatus()'); assert.equal(button.disabled,false);
  console.log('PASS: goal limit fail-closed, closed day, stale request and retry');

  // Creation lock and preservation of user selection, including a delayed failed write.
  for (const [key,el] of Object.entries(element('goal-form').elements)) el.value=key==='date'?'2026-11-26':key==='terminated'?'2026-11-26T16:30':key==='goalType'?'general':'example';
  element('summary-date').value='2026-11-26'; element('summary-week').value='2026-W48';
  const post=deferred(); let posts=0; ctx.requestMock=()=>{posts++; return post.promise;};
  evaluate('collectAcceptanceTests=()=>[]; refreshData=async()=>{}; apiRequest=(...args)=>requestMock(...args)');
  const creation=evaluate('createGoal({preventDefault(){}})');
  assert.equal(button.disabled,true); assert.equal(element('title').disabled,true);
  await evaluate('createGoal({preventDefault(){}})'); assert.equal(posts,1);
  element('summary-date').value='2026-11-27'; element('summary-week').value='2026-W49';
  post.resolve({}); await creation; assert.equal(element('summary-date').value,'2026-11-27'); assert.equal(element('summary-week').value,'2026-W49');
  assert.equal(date.value,'2026-11-26'); assert.equal(button.disabled,false);
  for (const [key,el] of Object.entries(element('goal-form').elements)) el.value=key==='date'?'2026-11-26':key==='terminated'?'2026-11-26T16:30':key==='goalType'?'general':'draft';
  ctx.requestMock=async()=>{throw new Error('write failed');}; await evaluate('createGoal({preventDefault(){}})');
  assert.equal(element('title').value,'draft'); assert.equal(element('title').disabled,false); assert.equal(button.disabled,false);
  console.log('PASS: duplicate creation, selection preservation and failed-write draft');

  // Pilot: out-of-order success must not unlock a failed/newer period.
  const start=element('pilot-start-date'), end=element('pilot-end-date');
  const summary={standardTwoWeekPilot:true,endDate:'2026-01-14',completedTotal:1,planned:0};
  const oldPilot=deferred(); start.value='2026-01-01'; end.value='2026-01-14';
  ctx.requestMock=url=>url.includes('2026-01-01')?(url.includes('/pilot-summary')?oldPilot.promise:Promise.resolve({review:null})):Promise.reject(new Error('new period failed'));
  evaluate('apiRequest=(...args)=>requestMock(...args); renderPilotSummary=()=>{}');
  const pilot=evaluate('loadPilotSummary()'); start.value='2026-02-01'; end.value='2026-02-14';
  await evaluate('loadPilotSummary()'); oldPilot.resolve({summary}); await pilot;
  assert.equal(element('pilot-review-submit').disabled,true); assert.equal(element('pilot-conclusion').disabled,true);
  assert.match(element('pilot-summary').innerHTML,/new period failed/); assert.equal(evaluate('currentPilotSummary'),null);
  start.value='2026-01-01'; end.value='2026-01-14';
  ctx.requestMock=async url=>url.includes('/pilot-summary')?{summary}:{review:null}; await evaluate('loadPilotSummary()');
  assert.equal(element('pilot-review-submit').disabled,false);
  const reviewWrite=deferred(); posts=0; ctx.requestMock=()=>{posts++;return reviewWrite.promise;};
  const review=evaluate('savePilotReview({preventDefault(){}})'); assert.equal(element('pilot-review-submit').disabled,true); assert.equal(start.disabled,true);
  await evaluate('savePilotReview({preventDefault(){}})'); assert.equal(posts,1);
  reviewWrite.reject(new Error('write failed')); await review; assert.equal(start.disabled,false); assert.equal(element('pilot-review-submit').disabled,false);
  console.log('PASS: pilot stale state, failed read, duplicate submit and failed-write unlock');

  // Day closing and goal completion must not send a second write even if controls are recreated.
  const closeWrite=deferred(); posts=0; ctx.requestMock=()=>{posts++;return closeWrite.promise;};
  ctx.firstButton={disabled:false}; ctx.secondButton={disabled:false};
  const close=evaluate('closeDay("2026-11-26",firstButton)');
  await evaluate('closeDay("2026-11-26",secondButton)'); assert.equal(posts,1);
  closeWrite.reject(new Error('close failed')); await close; assert.equal(ctx.firstButton.disabled,false);
  const completionWrite=deferred(); posts=0; ctx.requestMock=()=>{posts++;return completionWrite.promise;};
  ctx.controls=[{disabled:false}]; ctx.newControls=[{disabled:false}];
  const completion=evaluate('completeGoal("id","completed","",[],controls,"2026-11-26")');
  await evaluate('completeGoal("id","completed","",[],newControls,"2026-11-26")'); assert.equal(posts,1);
  element('summary-date').value='2026-11-28'; completionWrite.resolve({}); await completion;
  assert.equal(element('summary-date').value,'2026-11-28');
  console.log('PASS: duplicate day closure and completion blocked across recreated controls');


  assert.equal(render('[link](https://example.com/a_b_c?q=x_y_z&v=1)'),'<p><a href="https://example.com/a_b_c?q=x_y_z&amp;v=1" target="_blank" rel="noopener noreferrer">link</a></p>');
  assert.equal(render('**[link](https://example.com/a__b__c)**'),'<p><strong><a href="https://example.com/a__b__c" target="_blank" rel="noopener noreferrer">link</a></strong></p>');
  assert.equal(render('snake_case_name `a_b_c`'),'<p>snake_case_name <code>a_b_c</code></p>');
  assert.ok(!render('[x](javascript:alert(1))').includes('<a '));
  assert.ok(!render('[x](https://example.com/"onmouseover="alert(1))').includes('<a '));
  assert.ok(!render('\u00010\u0002').includes('undefined'));
  console.log('PASS: Markdown URL/code preservation and unsafe link handling');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
