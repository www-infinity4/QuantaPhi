"""Offline browser regression for the homepage shopping panel and real mall modules."""
import os
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
import wave
from io import BytesIO

audio = BytesIO()
with wave.open(audio, 'wb') as wav:
    wav.setparams((1, 2, 8000, 240000, 'NONE', 'silent'))
    wav.writeframes(bytes(480000))

home = Path('index.html').read_text()
guide = home[home.index('<nav class="qp-guide" id="frontGuide"'):]
guide = guide[:guide.index('</nav>')+6]
fixture = '''<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/front-tools.css">
<link rel="stylesheet" href="/shopping-mall/window.css">
<script defer src="/shopping-mall/window.js"></script>
<audio loop src="/test.wav"></audio><div style="height:800px"></div>''' + guide + '<div style="height:900px"></div>'

def serve(route):
    url = urlparse(route.request.url)
    if url.netloc == 'fixture.test':
        if url.path == '/':
            return route.fulfill(content_type='text/html', body=fixture)
        if url.path == '/test.wav':
            return route.fulfill(content_type='audio/wav', body=audio.getvalue())
        file = Path(url.path.lstrip('/'))
        if file.is_dir():
            file = file/'index.html'
        if file.resolve().is_relative_to(Path.cwd()) and file.is_file():
            return route.fulfill(path=file)
    route.abort()

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'))
    for width in (320, 360, 393, 1280):
        page = browser.new_page(viewport={'width':width,'height':740}, has_touch=True)
        page.set_default_timeout(3500)
        errors = []
        page.on('pageerror', lambda err: errors.append(str(err)))
        page.route('**/*',serve)
        page.goto('https://fixture.test/')
        page.evaluate("document.querySelector('audio').play()")
        page.evaluate('scrollTo(0,700)')
        before = page.evaluate('scrollY')
        page.click('.mallLead')
        mall = page.frame_locator('#mallWindow iframe')
        mall.locator('#status').get_by_text('29 items',exact=False).wait_for()
        assert '29 items' in mall.locator('#status').inner_text(), errors
        assert 'SDDDC3-128G-G46' in mall.locator('#merchant').get_attribute('href')
        assert mall.locator('#merchant').get_attribute('target') == '_blank'
        assert mall.locator('#unavailable').is_visible()
        assert mall.locator('html').evaluate('el=>el.scrollWidth<=innerWidth')
        mall.locator('#add').click()
        mall.get_by_text('Edit video',exact=True).click()
        assert 'Extreme' in mall.locator('#name').inner_text()
        mall.locator('#next').click()
        assert 'MobileMate' in mall.locator('#name').inner_text()
        mall.locator('#prev').click()
        assert not page.evaluate("document.querySelector('audio').paused")
        page.click('#mallPause')
        assert page.evaluate("document.querySelector('audio').paused")
        page.click('#mallPause')
        page.wait_for_function("!document.querySelector('audio').paused")
        page.click('#mallClose')
        assert page.evaluate('scrollY') == before
        page.click('.mallLead')
        assert 'Extreme' in mall.locator('#name').inner_text()
        mall.locator('#query').fill('nothingmatches')
        assert mall.locator('#product').is_hidden()
        mall.locator('#query').fill('SDDDC3')
        assert 'Ultra Dual' in mall.locator('#name').inner_text()
        page.goto('https://fixture.test/shopping-mall/?item=sandisk-sddr-b531-gn6nn')
        assert 'MobileMate' in page.inner_text('#name')
        assert 'Ultra Dual' in page.inner_text('#list')
        page.click('#list button')
        page.select_option('#store',label='Walmart')
        page.fill('#query','pizza')
        page.click('#add')
        page.reload()
        assert 'walmart.com/ip/' in page.get_attribute('#list a','href')
        page.click('#list button')
        page.clock.set_fixed_time('2026-12-20T22:00:00Z')
        page.select_option('#lane','limit')
        assert '13 items' in page.inner_text('#status')
        assert 'towel' in page.inner_text('#name')
        assert page.locator('#photo').is_hidden()
        page.click('#add')
        page.fill('#query','Gildan')
        page.click('#add')
        assert '$34.95' in page.inner_text('#total')
        assert '$15.05' in page.inner_text('#total')
        page.fill('#limit','18.97')
        assert page.is_hidden('#product')
        page.fill('#limit','18.98')
        assert page.is_visible('#product')
        assert '$15.97 over' in page.inner_text('#total')
        page.fill('#limit','50')
        page.fill('#query','')
        page.select_option('#lane','compare')
        page.locator('#alternatives button').first.click()
        assert 'Gildan' in page.inner_text('#name')
        page.select_option('#store',label='Tesla')
        assert 'Thermal Mug' in page.inner_text('#name')
        assert 'shop.tesla.com/product/' in page.get_attribute('#merchant','href')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.select_option('#store','')
        page.select_option('#lane','plan')
        assert 'sink' in page.inner_text('#name')
        page.fill('#limit','900')
        page.select_option('#lane','limit')
        assert '15 items' in page.inner_text('#status')
        page.clock.set_fixed_time('2026-12-28T00:00:00Z')
        page.fill('#limit','50')
        assert page.is_hidden('#product')
        assert '2 unpriced' in page.inner_text('#total')
        page.goto('https://fixture.test/shopping-mall/?item=pick-tesla-2278290-00-a')
        assert 'Check price' in page.inner_text('#amount')
        assert 'Gildan' in page.inner_text('#list')
        assert not errors, errors
        print(width, 'PASS')
        page.close()
    browser.close()
