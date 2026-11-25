"""Optional Chromium regression suite. Requires Python Playwright and Chromium.
Run: python tests/frontend-browser.py (CHROMIUM_PATH may override executable).
Uses an isolated temporary data directory; never touches project data.
"""
import asyncio
import os
import re
import shutil
import tempfile
from datetime import datetime, timezone
from pathlib import Path
from playwright.async_api import async_playwright, expect

ROOT = Path(__file__).resolve().parents[1]

async def set_date(page, selector, value):
    await page.locator(selector).fill(value)
    await page.locator(selector).dispatch_event('change')

async def run(browser, url):
    for month in (1, 7):
        context = await browser.new_context(timezone_id='Europe/Zurich')
        page = await context.new_page()
        await page.clock.install(time=datetime(2026, month, 15, 10, tzinfo=timezone.utc))
        await page.goto(url)
        await expect(page.locator('#terminated')).to_have_value(f'2026-{month:02d}-15T16:30')
        await context.close()
    print('PASS: Zurich winter and summer deadline', flush=True)

    context = await browser.new_context(timezone_id='Europe/Zurich')
    page = await context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    await page.goto(url)
    await expect(page.locator("#goal-form")).to_be_visible()
    save = page.locator('#save-goal-button')
    await expect(save).to_be_enabled()
    await page.locator('#terminated').fill('2026-12-01T14:45')
    await set_date(page, '#date', '2026-12-02')
    await expect(page.locator('#terminated')).to_have_value('2026-12-02T14:45')
    await expect(page.locator('#terminated')).to_have_attribute('min', '2026-12-02T00:00')
    await expect(save).to_be_enabled()
    print('PASS: deadline synchronization', flush=True)

    # Responses for an old day arrive after the newly selected day is displayed.
    gate = asyncio.Event()
    started = asyncio.Event()
    async def delay_day(route):
        if 'date=2026-12-03' in route.request.url:
            started.set()
            response = await route.fetch()
            await gate.wait()
            await route.fulfill(response=response)
        else:
            await route.continue_()
    await page.route('**/api/daily-summary?*', delay_day)
    await set_date(page, '#summary-date', '2026-12-03')
    await asyncio.wait_for(started.wait(), 5)
    await set_date(page, '#summary-date', '2026-12-04')
    await expect(page.locator('#daily-summary')).to_contain_text('04.12.2026')
    gate.set()
    await page.wait_for_load_state('networkidle')
    await expect(page.locator('#daily-summary')).to_contain_text('04.12.2026')
    await page.unroute('**/api/daily-summary?*', delay_day)
    print('PASS: stale daily summary discarded', flush=True)

    # A real POST is held before commit; a second submit must not issue another POST.
    gate = asyncio.Event()
    started = asyncio.Event()
    posts = []
    async def delay_create(route):
        if route.request.method == 'POST':
            posts.append(route.request.post_data)
            started.set()
            await gate.wait()
        await route.continue_()
    await page.route('**/api/goals', delay_create)
    for field in ('title', 'specific', 'measurable', 'attractive', 'realistic'):
        await page.locator('#'+field).fill('Browser regression '+field)
    await save.click()
    await asyncio.wait_for(started.wait(), 5)
    await expect(save).to_be_disabled()
    await expect(page.locator('#title')).to_be_disabled()
    await page.locator('#goal-form').evaluate("form => form.dispatchEvent(new Event('submit', {cancelable:true}))")
    await set_date(page, '#summary-date', '2026-12-05')
    gate.set()
    await expect(page.locator('#message')).to_contain_text('gespeichert')
    await expect(save).to_be_enabled()
    assert len(posts) == 1, posts
    await expect(page.locator('#summary-date')).to_have_value('2026-12-05')
    await expect(page.locator('#date')).to_have_value('2026-12-02')
    await page.unroute('**/api/goals', delay_create)
    response = await context.request.get(url+'/api/goals?date=2026-12-02')
    goals = (await response.json())['goals']
    assert len(goals) == 1
    print('PASS: duplicate submit blocked, one goal stored, changed selection preserved', flush=True)

    # Closed days and failed limit requests must not permit submission.
    goal_id = goals[0]['id']
    response = await context.request.post(url+f'/api/goals/{goal_id}/complete', data={'status':'completed','reflection':'','testResults':[]})
    assert response.ok, await response.text()
    response = await context.request.post(url+'/api/day-closure', data={'date':'2026-12-02'})
    assert response.ok, await response.text()
    await page.locator('#reload-button').click()
    await expect(page.locator('#goal-limit-status')).to_contain_text('abgeschlossen')
    await expect(save).to_be_disabled()
    async def fail_limit(route):
        if 'date=2026-12-06' in route.request.url:
            await route.fulfill(status=500, json={'error':'simulated limit failure'})
        else:
            await route.continue_()
    await page.route('**/api/goals?*', fail_limit)
    await set_date(page, '#date', '2026-12-06')
    await expect(page.locator('#goal-limit-status')).to_contain_text('nicht verfügbar')
    await expect(save).to_be_disabled()
    await page.unroute('**/api/goals?*', fail_limit)
    await page.locator('#reload-button').click()
    await expect(save).to_be_enabled()
    print('PASS: closed day, fail-closed limit and retry', flush=True)

    # A stale pilot summary cannot unlock a different period, including after errors.
    await page.locator('[data-nav-page="pilot"]').click()
    gate = asyncio.Event()
    started = asyncio.Event()
    async def pilot_route(route):
        if 'startDate=2026-01-01' in route.request.url:
            started.set()
            response = await route.fetch()
            await gate.wait()
            await route.fulfill(response=response)
        elif 'startDate=2026-02-01' in route.request.url:
            await route.fulfill(status=500,json={'error':'simulated pilot failure'})
        else:
            await route.continue_()
    await page.route('**/api/pilot-summary?*', pilot_route)
    await set_date(page, '#pilot-start-date', '2026-01-01')
    await set_date(page, '#pilot-end-date', '2026-01-14')
    await asyncio.wait_for(started.wait(), 5)
    await set_date(page, '#pilot-end-date', '2026-02-14')
    await set_date(page, '#pilot-start-date', '2026-02-01')
    await expect(page.locator('#pilot-summary')).to_contain_text('simulated pilot failure')
    gate.set()
    await page.wait_for_load_state('networkidle')
    await expect(page.locator('#pilot-summary')).to_contain_text('simulated pilot failure')
    await expect(page.locator('#pilot-review-submit')).to_be_disabled()
    await expect(page.locator('#pilot-conclusion')).to_be_disabled()
    assert not errors, errors
    print('PASS: stale pilot response and failed pilot lock', flush=True)
    await context.close()

async def main():
    with tempfile.TemporaryDirectory(prefix='smart-daily-browser-') as data:
        server = await asyncio.create_subprocess_exec('node','server.js', cwd=ROOT,
            env={**os.environ, 'PORT':'0', 'HOST':'127.0.0.1', 'SMART_DAILY_DATA_DIR':data},
            stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.PIPE)
        try:
            line = await asyncio.wait_for(server.stdout.readline(), 10)
            url = re.search(r'http://127\.0\.0\.1:\d+', line.decode()).group()
            async with async_playwright() as p:
                executable = os.environ.get('CHROMIUM_PATH') or shutil.which('chromium')
                browser = await p.chromium.launch(executable_path=executable, args=['--no-sandbox','--disable-dev-shm-usage'])
                try:
                    await run(browser,url)
                finally:
                    await browser.close()
        finally:
            if server.returncode is None:
                server.terminate()
                await server.wait()

if __name__ == '__main__':
    asyncio.run(main())
