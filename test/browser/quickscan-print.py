"""Read-only PDF action checks. Supply synthetic snapshots; never submit a form."""
import asyncio
import base64
import io
import json
import os
from pathlib import Path
from playwright.async_api import async_playwright
from pypdf import PdfReader

OUT = Path(os.environ.get('DIMAC_PRINT_OUTPUT', '/tmp/browser/quickscan-print'))
BASE = os.environ.get('DIMAC_PRINT_URL', 'http://localhost:8080').rstrip('/')
CASES = json.loads(Path(os.environ.get('DIMAC_PRINT_FIXTURES', str(OUT / 'snapshots.json'))).read_text())

INSTRUMENT = """() => {
 const originalOpen=window.open.bind(window), originalCreate=URL.createObjectURL.bind(URL), originalRevoke=URL.revokeObjectURL.bind(URL);
 window.pdfChecks={opens:0,print:0,blobs:[],urls:[],revoked:[],mode:'native'};
 window.print=()=>{window.pdfChecks.print++};
 window.open=(...args)=>{window.pdfChecks.opens++;return window.pdfChecks.mode==='blocked'?null:originalOpen(...args)};
 URL.createObjectURL=blob=>{const url=originalCreate(blob);window.pdfChecks.blobs.push(blob);window.pdfChecks.urls.push(url);return url};
 URL.revokeObjectURL=url=>{window.pdfChecks.revoked.push(url);originalRevoke(url)};
 Object.defineProperty(navigator,'pdfViewerEnabled',{configurable:true,get:()=>window.pdfChecks.mode==='missing'?false:window.pdfChecks.mode==='blocked'?true:window.pdfNativeViewer});
} """

async def blob_bytes(page, index):
    encoded = await page.evaluate("""async i => {
      const bytes=new Uint8Array(await window.pdfChecks.blobs[i].arrayBuffer());
      let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
      return btoa(binary);
    }""", index)
    return base64.b64decode(encoded)

def pdf_model(data):
    reader = PdfReader(io.BytesIO(data))
    links = []
    for page in reader.pages:
        for ref in page.get('/Annots', []):
            uri = ref.get_object().get('/A', {}).get('/URI')
            if uri: links.append(str(uri))
    # Ignore only per-generation document metadata; compare exact decoded drawing streams.
    return ([page.extract_text() for page in reader.pages], links,
            [page.get_contents().get_data() for page in reader.pages])

async def display(el, report):
    await el.evaluate('async(e,r)=>{e.report=r;e.meta=r.meta;e.stage="report";e.deliveryStatus="accepted";e.pdfMessage="";e.pdfError="";e.requestRender();await e.rendered}', report)

async def action(page, el, button, repeated=False):
    before = await page.evaluate('({blobs:pdfChecks.blobs.length,opens:pdfChecks.opens,print:pdfChecks.print})')
    target = page.get_by_role('button', name=button, exact=True)
    if repeated:
        await target.evaluate('(button)=>{button.click();button.click();button.getRootNode().querySelector(".button-row button").click()}')
    else:
        await target.click()
    await page.wait_for_function('(element)=>!element.pdfBusy', arg=await el.element_handle(), timeout=60000)
    await page.wait_for_timeout(150)
    after = await page.evaluate('({blobs:pdfChecks.blobs.length,opens:pdfChecks.opens,print:pdfChecks.print})')
    assert after['blobs'] - before['blobs'] == 1, (button, repeated, before, after)
    assert after['print'] == 0, after
    assert after['opens'] - before['opens'] <= 1, after
    assert not await page.locator('[data-pdf-error]').inner_text()
    return await blob_bytes(page, before['blobs']), after['opens'] - before['opens']

async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    results = []
    async with async_playwright() as p:
        for engine in ['chromium', 'firefox', 'webkit']:
            browser = await getattr(p, engine).launch(headless=True)
            for width in [1280, 390]:
                context = await browser.new_context(viewport={'width':width,'height':1800 if width==1280 else 844}, accept_downloads=True)
                page = await context.new_page()
                errors, service_calls, downloads = [], [], []
                page.on('pageerror', lambda error: errors.append(str(error)))
                page.on('download', lambda item: downloads.append(item.suggested_filename))
                async def block(route):
                    service_calls.append(route.request.url)
                    await route.abort()
                await page.route('**/functions/v1/**', block)
                await page.route('**/rest/v1/**', block)
                await page.goto(BASE+'/woningscan/quickscan', wait_until='networkidle')
                el = page.locator('dimac-quickscan')
                await el.wait_for()
                native = await page.evaluate('navigator.pdfViewerEnabled === true')
                await page.evaluate('(value)=>{window.pdfNativeViewer=value}', native)
                await page.evaluate(INSTRUMENT)
                for name, report in CASES.items():
                    await display(el, report)
                    regular, _ = await action(page, el, 'Download mijn PDF')
                    opened, count = await action(page, el, 'PDF openen en afdrukken', repeated=name=='TC01')
                    old, new = pdf_model(regular), pdf_model(opened)
                    assert old == new, (engine,width,name,'PDF difference')
                    if name == 'TC01': assert len(new[0]) == 7, len(new[0])
                    if name in ['safe02','safe_beide','TC05']:
                        assert not any('dimac.be/woningscan' in uri for uri in new[1]), new[1]
                    assert json.loads(await el.evaluate('e=>JSON.stringify(e.report)')) == report
                    assert not service_calls, service_calls
                    results.append({'engine':engine,'width':width,'case':name,'pages':len(new[0]),'nativeViewerFlag':native,'openCalls':count,'drawingStreamsEqual':True})
                    if name=='TC01':
                        await page.screenshot(path=str(OUT/f'{engine}-{width}-result.png'))
                    if engine=='chromium' and width==1280:
                        (OUT/f'{name}.pdf').write_bytes(opened)
                    for tab in context.pages:
                        if tab != page: await tab.close()
                await display(el, CASES['TC01'])
                for mode in ['blocked','missing']:
                    await page.evaluate('(mode)=>{pdfChecks.mode=mode}', mode)
                    before_downloads=len(downloads)
                    data, opens = await action(page, el, 'PDF openen en afdrukken', repeated=True)
                    assert len(PdfReader(io.BytesIO(data)).pages)==7
                    assert opens == (1 if mode=='blocked' else 0)
                    assert len(downloads)-before_downloads==1, (engine,mode,downloads)
                    assert not service_calls
                    results.append({'engine':engine,'width':width,'fallback':mode,'downloads':1})
                assert not errors, errors
                await context.close()
            await browser.close()
    (OUT/'browser-results.json').write_text(json.dumps(results,indent=2))
    print(f'{len(results)} PDF action checks passed; exact drawing/text/link parity; no service calls; native print dialog NOT tested.')

asyncio.run(main())