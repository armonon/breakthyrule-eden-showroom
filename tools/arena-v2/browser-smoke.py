"""Optional real-browser smoke. Requires Python Playwright and Chrome/Chromium.
Run with CHROME_BIN configured when your browser is not /usr/bin/chromium.
No dependencies are installed automatically. No production requests are made.
"""
import json, os, subprocess, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
server=subprocess.Popen(['node',str(root/'server/arena-v2-service.mjs'),'--port','8788'],cwd=root)
try:
    for _ in range(80):
        try:
            urllib.request.urlopen('http://127.0.0.1:8788/arena-v2/');break
        except Exception:time.sleep(.1)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROME_BIN','/usr/bin/chromium'),headless=True)
        page=browser.new_page(viewport={'width':1440,'height':900})
        errors=[];requests=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('request',lambda r:requests.append(r.url))
        page.goto('http://127.0.0.1:8788/arena-v2/',wait_until='networkidle')
        page.click('#solo');page.wait_for_timeout(300)
        assert page.evaluate('window.__arenaV2.inspect().phase')=='exploration'
        page.keyboard.down('w');page.wait_for_timeout(500);page.keyboard.up('w')
        assert page.evaluate('window.__arenaV2.inspect().players[0].z')<12
        page.click('#menu-button');assert page.locator('#settings').is_visible()
        position=page.evaluate('window.__arenaV2.inspect().players[0].z')
        page.wait_for_timeout(300);assert page.evaluate('window.__arenaV2.inspect().players[0].z')==position
        page.keyboard.press('Escape');page.wait_for_function("!document.querySelector('#settings').open")
        page.keyboard.press('v');page.keyboard.press('b')
        page.wait_for_function("window.__arenaV2.inspect().players[0].mode==='ragdoll'")
        assert page.evaluate('window.__arenaV2.inspect().players[0].mode')=='ragdoll'
        assert not any(any(x in url for x in ['garment-catalog','librarian','stemdeck','/app.js']) for url in requests)
        assert not errors,errors
        # New independent browser context for local private-room test.
        first=browser.new_page();second=browser.new_page()
        for tab in [first,second]:
            tab.goto('http://127.0.0.1:8788/arena-v2/');tab.locator('summary').click()
        first.click('#create');first.wait_for_function("window.__arenaV2.inspect().kind==='room'")
        code=first.locator('#session-label').inner_text().split()[1]
        second.fill('#room-code',code);second.click('#join');second.wait_for_function("window.__arenaV2.inspect().players?.length===2")
        first.wait_for_function("window.__arenaV2.inspect().players?.length===2")
        print(json.dumps({'result':'PASS','solo':page.evaluate('window.__arenaV2.inspect()'),'roomPlayers':2,'errors':errors},indent=2))
        browser.close()
finally:
    server.terminate();server.wait(timeout=10)
