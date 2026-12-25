"""Playwright tests with blocked network, synthetic audio and mocked image service."""
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
from io import BytesIO
import wave
audio=BytesIO()
with wave.open(audio,'wb') as wav:
    wav.setparams((1,2,8000,16000,'NONE','silent'))
    wav.writeframes(bytes(32000))
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
    for width in [320,360,393]:
        p=browser.new_page(viewport={'width':width,'height':740},has_touch=True)
        p.set_default_timeout(5000)
        errors=[]
        uploads=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        def serve(route):
            url=urlparse(route.request.url)
            if url.netloc=='fixture.test':
                file=Path(url.path.lstrip('/'))
                if file.is_dir():file=file/'index.html'
                if file.resolve().is_relative_to(Path.cwd()) and file.is_file():
                    return route.fulfill(path=file)
            if route.request.method=='POST':
                uploads.append(url.path)
                return route.fulfill(status=502,json={'error':'fixture'})
            if route.request.resource_type=='image':
                return route.fulfill(path='assets/phi-data-analyst.webp')
            route.abort()
        p.route('**/*',serve)
        def visit(slug):
            p.goto('https://fixture.test/'+slug+'/')
            assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
        visit('shopping-mall')
        assert '29 items' in p.inner_text('#status'),errors
        p.click('#next')
        p.click('#prev')
        p.select_option('#store',label='Walmart')
        p.fill('#query','pizza')
        p.click('#add')
        p.reload()
        assert 'www.walmart.com/ip/' in p.get_attribute('#list a','href')
        p.click('#list button')
        assert '(0)' in p.inner_text('#count')
        visit('mine-sweeper')
        p.set_input_files('#photo','assets/phi-data-analyst.webp')
        p.wait_for_selector('#preview')
        assert not uploads
        assert p.get_attribute('#download','href').startswith('blob:')
        p.fill('#notes','sample note')
        p.click('#analyze')
        p.wait_for_selector('text=Reader unavailable')
        assert uploads==['/v1/image-read']
        p.click('#save')
        p.wait_for_selector('text=Saved on this device')
        p.click('#clear')
        assert p.is_hidden('#result')
        visit('cloud-record')
        p.locator('#records button').first.click()
        assert 'sample note' in p.inner_text('#player')
        password='example only 1234'
        p.fill('#password',password)
        p.click('#encrypt')
        with p.expect_download() as d:
            p.click('#backup')
        encrypted=d.value.path().read_bytes()
        assert b'sample note' not in encrypted
        p.once('dialog',lambda dialog:dialog.accept())
        p.get_by_text('Delete',exact=True).click()
        p.wait_for_selector('text=No local recordings')
        p.set_input_files('#restore',{'name':'test.qpr','mimeType':'application/octet-stream','buffer':encrypted})
        p.fill('#password','wrong passphrase')
        p.click('#decrypt')
        p.wait_for_selector('text=Restore failed')
        p.fill('#password',password)
        p.click('#decrypt')
        p.wait_for_selector('text=Restored locally')
        p.set_input_files('#file',{'name':'sample.wav','mimeType':'audio/wav','buffer':audio.getvalue()})
        p.fill('#start','2026-12-01T12:00')
        p.click('#import')
        p.wait_for_selector('text=Saved locally')
        p.click('#import')
        p.wait_for_selector('text=Already saved')
        p.fill('#when','2026-12-01T12:00:01')
        p.click('#find')
        p.wait_for_function('document.querySelector("audio")?.currentTime===1')
        p.click('#mic')
        p.wait_for_selector('#stop')
        p.wait_for_timeout(400)
        p.click('#stop')
        p.wait_for_function('document.querySelectorAll("#records .row").length===3')
        assert not errors,errors
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
        print(width,'PASS')
        p.close()
    browser.close()
