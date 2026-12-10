"""Preview-only acute admission checks; all provider/database requests are blocked."""
import asyncio,json,os
from pathlib import Path
from playwright.async_api import async_playwright
ROOT=Path(os.environ.get('DIMAC_SAFETY_OUTPUT','/tmp/browser/qs239'))
BASE=os.environ.get('DIMAC_SAFETY_URL','http://localhost:8080')
FIXTURES=json.loads(Path('test/fixtures/quickscan-presentation.json').read_text())
CASES=[{}, {'Q42':'gas'}, {'Q43':'ja'}, {'Q41':'rook'}, {'Q42':'gas','Q43':'ja'}, {'Q42':'gas','Q41':'rook'}, {'Q43':'ja','Q41':'rook'}, {'Q42':'gas','Q43':'ja','Q41':'rook'}]
async def main():
 ROOT.mkdir(parents=True,exist_ok=True);count=0
 async with async_playwright() as p:
  for engine in ['chromium','firefox','webkit']:
   browser=await getattr(p,engine).launch(headless=True)
   for width in [1280,390]:
    context=await browser.new_context(viewport={'width':width,'height':1800 if width==1280 else 844})
    page=await context.new_page();calls=[];errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    async def block(route):
     calls.append(route.request.url);await route.abort()
    await page.route('**/functions/v1/**',block);await page.route('**/rest/v1/**',block)
    await page.goto(BASE+'/woningscan/quickscan',wait_until='networkidle');el=page.locator('dimac-quickscan');await el.wait_for()
    for changes in CASES:
     answers={**FIXTURES['TC01']['answers'],'Q41':'geen','Q42':'normaal','Q43':'nee',**changes}
     await el.evaluate('async(e,a)=>{e.answers=a;e.report=null;e.stage="questions";e.currentId="Q41";e.startedAt=Date.now()-60000;e.requestRender();await e.rendered}',answers)
     blocked=bool(changes)
     assert await el.evaluate('e=>e.acuteSafety.blocked')==blocked
     assert await page.get_by_role('button',name='Volgende',exact=True).is_disabled()==blocked
     if blocked:
      alert=page.get_by_role('alert').filter(has_text='STOP');text=await alert.inner_text()
      assert text.count('112')==1 and '0800' not in text
      await page.get_by_role('button',name='Volgende',exact=True).focus();await page.keyboard.press('Enter')
      await el.evaluate('async e=>{e.advance();e.back();e.skip();e.start();e.restart();await e.submitLead({preventDefault(){}});e.stage="form";e.requestRender();await e.rendered}')
      assert await el.evaluate('e=>e.stage')=='questions'
      assert await el.evaluate('e=>e.currentId')=='Q41'
      await el.evaluate('e=>e.persist()');await page.reload(wait_until='networkidle');el=page.locator('dimac-quickscan')
      await page.get_by_role('alert').filter(has_text='STOP').wait_for()
      if changes.get('Q42')=='gas':
       await page.get_by_role('radio',name='Functioneert normaal',exact=True).click()
       assert await el.evaluate('e=>e.acuteSafety.blocked')==bool(changes.get('Q43')=='ja' or changes.get('Q41')=='rook')
      if changes.get('Q43')=='ja':
       await page.get_by_role('radio',name='Nee',exact=True).click()
       assert await el.evaluate('e=>e.acuteSafety.blocked')==bool(changes.get('Q41')=='rook')
      if changes.get('Q41')=='rook':await page.get_by_role('radio',name='Geen gekende problemen',exact=True).click()
      assert await el.evaluate('e=>e.acuteSafety.blocked')==False
      assert await page.get_by_role('button',name='Volgende',exact=True).is_enabled()
      await page.get_by_role('button',name='Volgende',exact=True).click()
      assert await el.evaluate('e=>e.currentId')!='Q41'
     count+=1
    assert not calls,calls;assert not errors,errors
    print(engine,width,'all eight combinations, method/keyboard guards, restored session, real correction clicks: OK')
    await context.close()
   await browser.close()
 print('Total browser safety scenarios:',count)
asyncio.run(main())
