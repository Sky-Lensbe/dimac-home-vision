"""Read-only browser regression suite. No unmocked service requests or submissions."""
import asyncio
import json
import os
import re
from pathlib import Path
from playwright.async_api import async_playwright

PROJECT = Path(__file__).resolve().parents[2]
FIXTURES = json.loads(Path(os.environ.get('DIMAC_BROWSER_FIXTURES', str(PROJECT / 'test/fixtures/quickscan-presentation.json'))).read_text())
OUT = Path(os.environ.get('DIMAC_BROWSER_OUTPUT', '/tmp/browser/quickscan-repair'))
BASE = os.environ.get('DIMAC_BROWSER_URL', 'http://localhost:8080').rstrip('/')
SVG = 'http://www.w3.org/2000/svg'

def contrast(a, b):
    def luminance(color):
        values = [float(x) / 255 for x in re.findall(r'[\d.]+', color)[:3]]
        return sum(weight * (v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4)
                   for weight, v in zip([.2126, .7152, .0722], values))
    x, y = sorted([luminance(a), luminance(b)])
    return (y + .05) / (x + .05)

def reference(path, number):
    if not re.fullmatch(r'QS-\d{8}-[A-Z0-9]{8}', number):
        return path
    base, marker, fragment = path.partition('#')
    return base + ('&' if '?' in base else '?') + 'rapport=' + number + (marker + fragment if marker else '')

# Effective background behind a text colour. A button of the material layer has a gradient and no flat colour, and an
# outline button can be transparent: the text is then read against the gradient stop with the lowest contrast, or against
# the first painted surface behind the element (through shadow roots), blended over white when it is translucent.
PAINTED = """((e,color)=>{
 const rgb=t=>(t.match(/rgba?\\([^)]+\\)/g)||[]).map(c=>{const m=c.match(/[\\d.]+/g).map(Number);const a=m.length>3?m[3]:1;return a>0?m.slice(0,3).map(v=>Math.round(v*a+255*(1-a))):null}).filter(Boolean);
 const lum=c=>c.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0);
 const ratio=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((p,q)=>p-q);return (y+.05)/(x+.05)};
 const ink=rgb(color)[0]||[0,0,0];
 for(let n=e;n;n=n.parentElement||(n.getRootNode()&&n.getRootNode().host)){
  const s=getComputedStyle(n);const stops=s.backgroundImage.includes('gradient')?rgb(s.backgroundImage):[];const flat=rgb(s.backgroundColor);
  const all=stops.length?stops:flat;
  if(all.length)return 'rgb('+all.sort((p,q)=>ratio(ink,p)-ratio(ink,q))[0].join(', ')+')';
 }
 return 'rgb(255, 255, 255)';
})"""

MEASURE = """el => {
 const root=el.shadowRoot, box=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}};
 const painted=__PAINTED__;
 const style=e=>{const s=getComputedStyle(e);return {color:s.color,bg:painted(e,s.color),size:parseFloat(s.fontSize),weight:s.fontWeight,display:s.display}};
 return {
  snapshot:JSON.stringify(el.report),
  icons:[...root.querySelectorAll('.report-icon, .report-illustration__svg')].map(s=>({ns:s.namespaceURI,visible:style(s).display!=='none',children:[...s.children].map(c=>({ns:c.namespaceURI,geometry:typeof c.getBBox==='function'&&c.getBBox().width+c.getBBox().height>0}))})),
  diagrams:[...root.querySelectorAll('.report-diagram')].map(d=>({box:box(d),nodes:[...d.querySelectorAll('.report-diagram__node')].map(n=>box(n)),circles:[...d.querySelectorAll('.report-diagram__node > span')].map(n=>box(n)),lines:[...d.querySelectorAll('line')].map(l=>({ns:l.namespaceURI,x1:+l.getAttribute('x1'),y1:+l.getAttribute('y1'),x2:+l.getAttribute('x2'),y2:+l.getAttribute('y2')}))})),
  ctas:[...root.querySelectorAll('.report-recommendation .button')].map(e=>({tag:e.tagName,label:e.textContent.trim(),href:e.getAttribute('href'),disabled:!!e.disabled,...style(e)})),
  links:[...root.querySelectorAll('.report-view a:not(.button)')].map(e=>style(e)),
  price:root.querySelector('.report-price')?style(root.querySelector('.report-price')):null,
  safety:root.querySelectorAll('.report-safety article').length,
  overflow:[...root.querySelectorAll('.report-view *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.right>innerWidth+1||r.left< -1)}).map(e=>e.tagName+' '+(e.className.baseVal??e.className)),
  assets:[...root.querySelectorAll('img')].every(e=>e.complete&&e.naturalWidth>0)
 };
}"""

MEASURE = MEASURE.replace('__PAINTED__', PAINTED)

async def source_probe(page, el):
    module = os.environ.get('DIMAC_BROWSER_SOURCE_PROBE')
    if not module:
        return
    await page.route('**/__236_test__/report.js', lambda route: route.fulfill(body=Path(module).read_text(), content_type='text/javascript'))
    await el.evaluate("""async e => {
      const {reportView}=await import('/__236_test__/report.js');
      const {b:html}=await import('/frontend/start-page-DE6ygBn2.js');
      const original=e.render;
      e.render=function(){if(this.stage!=='report'||!this.report)return original.call(this);
        return html`<section class="section quickscan-result"><div class="container"><div class="report-view">${reportView(this.report,this.meta.reportNumber)}</div></div></section>`;
      };
    }""")

async def settle(page):
    await page.evaluate('document.fonts.ready')
    await page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))))')

async def display(el, report):
    # The report presentation is a lazily loaded module: wait for it before a report is placed in the element.
    await el.evaluate('async(e,r)=>{await e.loadReportView();e.report=r;e.meta=r.meta;e.stage="report";e.deliveryStatus="unconfirmed";e.requestRender();await e.rendered}', report)

async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    shots = OUT / 'screenshots'
    shots.mkdir(exist_ok=True)
    observations = []
    async with async_playwright() as p:
        browser = await getattr(p, os.environ.get('DIMAC_BROWSER_ENGINE', 'chromium')).launch(headless=True)
        for width in [320, 390, 768, 1280]:
            context = await browser.new_context(viewport={'width': width, 'height': 1800 if width >= 768 else 844})
            page = await context.new_page()
            errors, calls = [], []
            page.on('pageerror', lambda e: errors.append(str(e)))
            async def block(route):
                calls.append(route.request.method)
                await route.abort()
            await page.route('**/functions/v1/**', block)
            await page.route('**/rest/v1/**', block)
            await page.goto(BASE + '/woningscan/quickscan', wait_until='networkidle')
            el = page.locator('dimac-quickscan')
            await el.wait_for()
            await source_probe(page, el)
            for name, report in FIXTURES.items():
                await display(el, report)
                await settle(page)
                data = await el.evaluate(MEASURE)
                assert json.loads(data['snapshot']) == report, (width, name, 'mutated snapshot')
                assert not data['overflow'], (width, name, 'overflow', data['overflow'])
                assert data['assets'], (width, name, 'asset failure')
                assert data['safety'] == len(report['safety']), (name, 'safety hidden')
                assert data['icons'], (name, 'icons missing')
                for icon in data['icons']:
                    assert icon['ns'] == SVG and icon['visible'], (name, 'hidden icon')
                    assert icon['children'] and all(c['ns'] == SVG and c['geometry'] for c in icon['children']), (name, 'invalid SVG')
                for diagram in data['diagrams']:
                    b = diagram['box']
                    for n in diagram['nodes']:
                        assert n['y'] >= b['y'] - 1 and n['y'] + n['h'] <= b['y'] + b['h'] + 1, (name, 'caption outside diagram')
                    assert len(diagram['lines']) == len(diagram['nodes']) - 1
                    for i, line in enumerate(diagram['lines']):
                        assert line['ns'] == SVG
                        for suffix, circle in [('1', diagram['circles'][i]), ('2', diagram['circles'][i + 1])]:
                            assert abs(line['x' + suffix] - (circle['x'] + circle['w']/2 - b['x'])) < 1
                            assert abs(line['y' + suffix] - (circle['y'] + circle['h']/2 - b['y'])) < 1
                rec = report['v23']['recommendation']
                acute = report.get('reportVersion') in ['qs-report-2.3.5','qs-report-2.3.6','qs-report-2.3.7'] and bool(report.get('v235', {}).get('acute'))
                if acute:
                    assert data['price'] is None and not data['ctas'], (name, 'commercial safety regression')
                    assert await page.locator('.report-safety[role=alert]').count() == 1
                    assert not await page.locator('.report-recommendation details').count()
                    for source in report.get('v235', {}).get('sources', []):
                        assert await page.locator('.report-recommendation a[href="'+source['url']+'"]').count() == 1
                elif rec['price'] is not None:
                    assert data['price'] and 30 <= data['price']['size'] <= 36, (name, 'price typography')
                else:
                    assert data['price'] is None
                for cta in data['ctas']:
                    assert cta['label']
                    if not cta['disabled']:
                        assert contrast(cta['color'], cta['bg']) >= 4.5, (width, name, 'CTA contrast', cta)
                if not acute and rec['ctaPath']:
                    assert data['ctas'][0]['href'] == reference(rec['ctaPath'], report['meta']['reportNumber'])
                    assert data['ctas'][0]['label'].startswith(rec['ctaLabel'])
                elif not acute and rec['productId']:
                    assert data['ctas'][0]['disabled'] and data['ctas'][0]['href'] is None
                if not acute:
                    assert data['ctas'][-1]['href'] == rec['infoPath']
                if not acute and rec['secondary']:
                    secondary=page.locator('.report-recommendation a').filter(has_text=rec['secondary']['name']).last
                    assert await secondary.get_attribute('href') == reference(rec['secondary']['path'], report['meta']['reportNumber'])
                for link in data['links']:
                    assert contrast(link['color'], 'rgb(255,255,255)') >= 4.5, (name, 'text link contrast')
                observations.append({'width': width, 'name': name, 'price': data['price'], 'ctas': data['ctas'], 'icons': len(data['icons'])})
                if name in ['TC01', 'TC02', 'TC03', 'TC04', 'budget', 'safe_beide'] and width in [390, 1280]:
                    # Prevent a fixed site header from covering element captures; report styles are untouched.
                    await page.locator('dimac-header').evaluate_all('es=>es.forEach(e=>e.style.visibility="hidden")')
                    for selector, label in [('.report-cover','cover'),('.report-meter','barometer'),('.report-highlights','aandachtspunten'),('.report-domains','bouwdelen'),('.report-connections','verbanden'),('.report-recommendation','productadvies'),('.report-documents','documenten')]:
                        loc = page.locator(selector).first
                        if await loc.count():
                            await loc.screenshot(path=str(shots / f'{name}-{width}-{label}.png'))
                    await page.locator('dimac-header').evaluate_all('es=>es.forEach(e=>e.style.removeProperty("visibility"))')
                if not acute and rec['drone']:
                    details=page.locator('.report-recommendation details')
                    if not await details.evaluate('e=>e.open'):
                        await details.locator('summary').click()
                    assert await details.evaluate('e=>e.open')
                    await settle(page)
                    assert not (await el.evaluate(MEASURE))['overflow']
                if name == 'TC01':
                    cta=page.locator('.report-recommendation .button').first
                    await cta.hover()
                    await page.wait_for_timeout(250)
                    hover=await cta.evaluate('e=>({color:getComputedStyle(e).color,bg:' + PAINTED + '(e,getComputedStyle(e).color)})')
                    assert contrast(hover['color'],hover['bg']) >= 4.5
                    await cta.focus()
                    await page.keyboard.press('Shift+Tab')
                    await page.keyboard.press('Tab')
                    assert await cta.evaluate('e=>e.matches(":focus-visible")&&getComputedStyle(e).outlineStyle!=="none"')
            assert not errors, errors
            assert not calls, calls
            await context.close()

        # Exercise the real submit-to-result UI, mocking the service only (never source modules).
        context=await browser.new_context()
        page=await context.new_page()
        await page.route('**/rest/v1/**', lambda r: r.abort())
        async def synthetic_submit(route):
            assert route.request.method == 'POST'
            await route.fulfill(json={'ok':True,'report':FIXTURES['TC01'],'deliveryStatus':'unconfirmed'})
        await page.route('**/functions/v1/quickscan-submit', synthetic_submit)
        await page.goto(BASE+'/woningscan/quickscan',wait_until='networkidle')
        el=page.locator('dimac-quickscan')
        await el.wait_for()
        await source_probe(page, el)
        await el.evaluate('async e=>{e.stage="form";e.requestRender();await e.rendered}')
        await page.locator('input[name=firstName]').fill('Synthetisch')
        await page.locator('input[name=lastName]').fill('Test')
        await page.locator('input[name=email]').fill('presentation@example.test')
        await page.locator('input[name=municipality]').fill('Diest')
        await page.get_by_role('button',name='Toon mijn volledige rapport').click()
        await page.locator('.report-view').wait_for()
        await settle(page)
        assert (await el.evaluate(MEASURE))['icons'][0]['children'][0]['ns'] == SVG

        # All existing icon IDs, including those absent from the main reference cases.
        atlas=json.loads(json.dumps(FIXTURES['TC01']))
        ids=['roof','house','drop','leaf','gear','crack','window','fan','bolt','doc','shield','plan','building','pipe','flame']
        atlas['v23']['highlights']=[{'icon':i,'title':i,'short':'','safety':False} for i in ids]
        await display(el,atlas)
        await settle(page)
        icons=await page.locator('.report-highlight-title .report-icon').evaluate_all('es=>es.map(e=>[...e.children].every(c=>c.namespaceURI==="http://www.w3.org/2000/svg"&&c.getBBox().width+c.getBBox().height>0))')
        assert len(icons)==15 and all(icons)
        # Stress captions without editing stored fixtures or engine data.
        long_report=json.loads(json.dumps(FIXTURES['TC01']))
        for node in long_report['v23']['connections'][0]['nodes']:
            node['caption'] *= 4
        await page.set_viewport_size({'width':320,'height':844})
        await display(el,long_report)
        await settle(page)
        data=await el.evaluate(MEASURE)
        assert not data['overflow']
        d=data['diagrams'][0]
        assert all(n['y']+n['h']<=d['box']['y']+d['box']['h']+1 for n in d['nodes'])
        await context.close()
        await browser.close()
    (OUT/'results.json').write_text(json.dumps(observations,indent=2))
    print(f'{len(FIXTURES)*4} report views passed; 15 icon contracts passed; mocked submit-to-result passed; long captions passed; source_probe={bool(os.environ.get("DIMAC_BROWSER_SOURCE_PROBE"))}')

asyncio.run(main())