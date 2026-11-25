"""Offline Chromium UI regression: actual application assets, synthetic API responses.
Run: python tests/ui-browser.py. Requires Playwright and Chromium; no network or data files.
"""
import asyncio
import os
import shutil
from pathlib import Path
from playwright.async_api import async_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
MOCK = r'''
window.testPosts = [];
window.testGoals = [{id:'g1',date:'2026-11-25',title:'Testziel mit langer Beschreibung',goalType:'general',specific:'Spezifischer Inhalt',measurable:'Messbar',attractive:'Attraktiv',realistic:'Realistisch',terminated:'2026-11-25T16:30',status:'planned',createdAt:'2026-11-25T08:00:00Z',acceptanceTests:[]}];
window.fetch = async (url, options={}) => {
  const u = new URL(url,'https://mock.invalid'); const date = u.searchParams.get('date');
  const goals = testGoals.filter(g=>g.date===date);
  const planned=goals.filter(g=>g.status==='planned').length, completed=goals.length-planned;
  const summary={date,total:goals.length,planned,completed,partiallyCompleted:0,notCompleted:0,completedTotal:completed,completionRate:completed?100:0};
  let result;
  if(options.method==='POST') {testPosts.push(url); if(url.endsWith('/complete')) testGoals[0].status='completed'; result={};}
  else if(u.pathname==='/api/goals') result={goals};
  else if(u.pathname==='/api/daily-summary') result={summary};
  else if(u.pathname==='/api/day-closure') result={dayClosure:{...summary,isClosed:false,canClose:goals.length>0&&!planned}};
  else if(u.pathname==='/api/history') result={history:{groups:[],total:0}};
  else return new Response(JSON.stringify({error:'Simulierter API-Fehler'}),{status:503});
  return new Response(JSON.stringify(result),{headers:{'Content-Type':'application/json'}});
};
'''

async def run(browser):
    page = await browser.new_page(viewport={'width':1440,'height':900},locale='de-CH',timezone_id='Europe/Zurich')
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    html = (ROOT/'public/index.html').read_text().replace('<link rel="stylesheet" href="/styles.css">','').replace('<script src="/markdown.js"></script>','').replace('<script src="/app.js"></script>','')
    await page.set_content(html)
    await page.add_style_tag(content=(ROOT/'public/styles.css').read_text())
    await page.add_script_tag(content=MOCK)
    await page.add_script_tag(content=(ROOT/'public/markdown.js').read_text())
    await page.add_script_tag(content=(ROOT/'public/app.js').read_text())
    await page.locator('#summary-date').fill('2026-11-25')
    await expect(page.locator('.goal-card-summary')).to_contain_text('Testziel')
    await expect(page.locator('#goal-form')).to_be_visible()
    await expect(page.locator('.markdown-toolbar, .markdown-hint, .markdown-preview-toggle, .markdown-preview')).to_have_count(0)
    await expect(page.locator('[data-completion-panel]')).not_to_be_visible()
    await expect(page.locator('[data-close-day]')).to_be_disabled()
    await expect(page.locator('.summary-rate')).to_have_text('–')
    await expect(page.locator('.summary-progress')).to_have_attribute('role','progressbar')
    print('PASS: open full-width composer, meaningful empty rate, blocked closure',flush=True)
    summary=page.locator('#goal-composer > summary')
    await summary.focus(); await page.keyboard.press('Enter')
    await expect(page.locator('#goal-form')).not_to_be_visible()
    await page.keyboard.press('Enter')
    await expect(page.locator('#goal-form')).to_be_visible()
    await expect(page.locator('#date')).to_have_value('2026-11-25')
    await page.locator('#title').fill('Entwurf')
    await summary.click(); await page.locator('#summary-date').fill('2026-11-26'); await summary.click()
    await expect(page.locator('#title')).to_have_value('Entwurf')
    await expect(page.locator('#date')).to_have_value('2026-11-25')
    await summary.click(); await page.locator('#summary-date').fill('2026-11-25')
    await expect(page.locator('.goal-card-summary')).to_be_visible()
    print('PASS: keyboard disclosure, selected date, draft preservation',flush=True)
    await page.locator('.goal-card-summary').click()
    await expect(page.locator('[data-completion-panel]')).to_be_visible()
    await page.locator('[data-completion-status]').select_option('completed')
    page.once('dialog', lambda dialog: dialog.dismiss())
    await page.locator('[data-complete-goal]').click()
    assert await page.evaluate('testPosts.length') == 0
    page.once('dialog', lambda dialog: dialog.accept())
    await page.locator('[data-complete-goal]').click()
    await expect(page.locator('.status-completed')).to_have_text('Erreicht')
    await expect(page.locator('[data-close-day]')).to_be_enabled()
    assert await page.evaluate('testPosts.length') == 1
    print('PASS: goal disclosure, cancel/confirm, status and closure refresh',flush=True)
    page.once('dialog', lambda dialog: dialog.dismiss())
    await page.locator('[data-close-day]').click()
    assert await page.evaluate('testPosts.length') == 1
    await summary.click()
    await page.locator('#add-acceptance-test').click()
    await expect(page.locator('.acceptance-test-editor')).to_be_visible()
    await expect(page.locator('.markdown-toolbar, .markdown-hint, .markdown-preview-toggle, .markdown-preview')).to_have_count(0)
    await summary.click()
    for width in (1440, 768, 390, 320):
        await page.set_viewport_size({'width':width,'height':900})
        assert await page.evaluate('document.documentElement.scrollWidth <= innerWidth'), f'overflow at {width}'
        assert await page.evaluate('''() => { const panels = [...document.querySelectorAll('[data-page=heute] > .panel')]; const boxes = panels.map(p => p.getBoundingClientRect()); return boxes.length === 4 && boxes.every((b, i) => Math.abs(b.width - boxes[0].width) < 1 && (i === 0 || b.top >= boxes[i-1].bottom)); }'''), f'panels not stacked at {width}'
        await summary.click()
        assert await page.evaluate('document.documentElement.scrollWidth <= innerWidth'), f'composer overflow at {width}'
        await summary.click()
    assert not errors, errors
    print('PASS: no horizontal page overflow at 1440, 768, 390 and 320 px; no uncaught page errors',flush=True)
    if os.environ.get('UI_SCREENSHOT'):
        await page.set_viewport_size({'width':1440,'height':900})
        await summary.click()
        await page.evaluate('document.activeElement?.blur(); window.scrollTo(0, 0)')
        await page.screenshot(path=os.environ['UI_SCREENSHOT'],full_page=True)
    await page.close()

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
        try: await run(browser)
        finally: await browser.close()

if __name__=='__main__': asyncio.run(main())
