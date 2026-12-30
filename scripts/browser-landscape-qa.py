"""Chromium regression for short landscape viewports; not physical Duo emulation.
Serve preview dist on 8765 before running; CHROMIUM_PATH optional."""
import json, os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
ROOT=Path(__file__).resolve().parents[1]
checks=[]
def check(name,condition=True):
    assert condition,name
    checks.append(name)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':840,'height':600})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto('http://127.0.0.1:8765/#/home')
    expect(page.get_by_role('heading',name='레이스 센터')).to_be_visible()
    # Several representative viewport geometries, not claimed device measurements.
    sizes=[(560,420),(640,480),(740,560),(840,600),(844,390),(932,430),(1024,600),(1280,720),(640,320)]
    for w,h in sizes:
        page.set_viewport_size({'width':w,'height':h})
        for route in ['home','calendar','standings','circuits','settings']:
            page.locator(f'nav a[href="#/{route}"]').click()
            expect(page.locator('nav a[aria-current=page]')).to_have_attribute('href',f'#/{route}')
            expect(page.locator('main h1')).to_be_visible()
            check(f'{w}x{h} {route} no horizontal overflow',page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
            check(f'{w}x{h} {route} rail visible and no clipping',page.evaluate("""()=>{const a=document.querySelector('aside'),r=a.getBoundingClientRect();return r.left>=0&&r.width<140&&r.top>=0&&r.bottom<=innerHeight+1&&[...a.querySelectorAll('nav a')].every(x=>{const n=x.getBoundingClientRect();return n.top>=0&&n.bottom<=innerHeight+1&&n.height>=42})}"""))
        page.locator('nav a[href="#/home"]').click()
        expect(page.locator('.hero')).to_be_visible()
        if w>=740:
            check(f'{w}x{h} dual-pane next race and schedule',page.evaluate("""()=>{const h=document.querySelector('.hero').getBoundingClientRect(), c=document.querySelector('.home-calendar').getBoundingClientRect();return c.left>=h.right-1&&Math.abs(c.top-h.top)<3}"""))
        check(f'{w}x{h} next race button visible',page.locator('.hero .primary').evaluate('(el)=>{const r=el.getBoundingClientRect();return r.bottom<=innerHeight+1&&r.right<=innerWidth}'))
    page.set_viewport_size({'width':840,'height':600})
    page.screenshot(path=str(ROOT/'docs/landscape-home-840x600.png'))
    page.set_viewport_size({'width':844,'height':390})
    page.screenshot(path=str(ROOT/'docs/landscape-home-844x390.png'))
    page.locator('nav a[href="#/calendar"]').click()
    page.screenshot(path=str(ROOT/'docs/landscape-calendar-844x390.png'))
    page.locator('.race-row').first.click()
    expect(page.get_by_role('heading',name='바레인 GP')).to_be_visible()
    check('Landscape race detail no horizontal scroll',page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
    page.screenshot(path=str(ROOT/'docs/landscape-race-844x390.png'))
    page.locator('nav a[href="#/circuits"]').click()
    page.get_by_placeholder('서킷 검색').fill('Bahrain')
    page.locator('.circuit-card').click()
    page.get_by_role('button',name='T01',exact=True).click()
    expect(page.locator('.circuit-detail svg circle')).to_have_count(1)
    check('Circuit detail annotation remains functional in landscape')
    check('Landscape circuit split',page.evaluate("""()=>{const a=document.querySelector('.circuit-detail-map').getBoundingClientRect(),b=document.querySelector('.circuit-detail-info').getBoundingClientRect();return b.left>=a.right-1}"""))
    page.screenshot(path=str(ROOT/'docs/landscape-circuit-844x390.png'))
    page.set_viewport_size({'width':390,'height':844})
    check('Portrait rotation restores bottom navigation',page.evaluate("""()=>{const r=document.querySelector('aside').getBoundingClientRect();return r.width>=innerWidth-1&&r.bottom>=innerHeight-1&&r.height<120}"""))
    check('Portrait rotation retains current circuit and marker',page.locator('.circuit-detail svg circle').count()==1)
    page.set_viewport_size({'width':844,'height':390})
    check('Rotate back restores side navigation',page.evaluate("document.querySelector('aside').getBoundingClientRect().width<140"))
    page.locator('nav a[href="#/settings"]').click()
    page.get_by_role('button',name='Mercedes').first.click()
    page.get_by_text('English',exact=True).click()
    page.locator('nav a[href="#/home"]').click()
    expect(page.get_by_role('heading',name='Race centre')).to_be_visible()
    check('English landscape layout no horizontal overflow',page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
    check('Mercedes theme retained after rotation',page.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()")=='#40d6c1')
    check('No uncaught page errors',not errors)
    browser.close()
result={'checks':len(checks),'passed':len(checks),'results':checks}
(ROOT/'docs/browser-qa-landscape.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps(result,indent=2))
