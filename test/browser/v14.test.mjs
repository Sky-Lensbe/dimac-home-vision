// Na npm run build, met Playwright en Chromium lokaal geïnstalleerd:
// npm exec --offline -c "node --test test/browser/v14.test.mjs"
// Of rechtstreeks node --test test/browser/v14.test.mjs. DIMAC_CHROMIUM wijst desgewenst naar Chromium.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { stat } from 'node:fs/promises'
import path from 'node:path'

const { chromium } = createRequire(import.meta.url)('playwright-core')
const base = 'https://staging.dimac.be'
const dist = path.resolve('dist')
for (const width of [390, 1440]) test('V14.1 op '+width+' px, zonder externe verzending', async t => {
  const mobile = width === 390
  const browser = await chromium.launch({executablePath:process.env.DIMAC_CHROMIUM})
  t.after(() => browser.close())
  const ctx = await browser.newContext({
    viewport:{width,height:mobile ? 844 : 900}, hasTouch:mobile, isMobile:mobile,
    serviceWorkers:'block', reducedMotion:'reduce', locale:'nl-BE',
  })
  const errors = []
  // Elke HTTP-aanvraag komt uit de build of wordt geblokkeerd, ook bij een regressie op staging.
  await ctx.route('**/*', async route => {
    const req = route.request(), url = new URL(req.url())
    if (req.method() !== 'GET' || url.origin !== base) {
      errors.push(req.method()+' '+url.pathname)
      return route.abort()
    }
    const file = path.resolve(dist,'.'+decodeURIComponent(url.pathname))
    if (file !== dist && !file.startsWith(dist+path.sep)) return route.abort()
    const info = await stat(file).catch(()=>null)
    if (!info) { errors.push('Ontbreekt '+url.pathname); return route.abort() }
    return route.fulfill({path: info.isDirectory() ? path.join(file,'index.html') : file})
  })
  const page = await ctx.newPage()
  page.on('pageerror', e => errors.push(e.message))
  page.setDefaultTimeout(5000)
  const el = s => page.locator(s)
  const hit = async s => mobile ? el(s).tap() : el(s).click()
  const at = p => page.waitForURL(url => url.origin===base && url.pathname.replace(/\/$/,'')===p)
  const link = (parent,p) => parent+' a:is([href="'+p+'"],[href="'+p+'/"]):visible'
  const switchTo = async p => {
    if (mobile) await hit('#rnav button[aria-label="Menu"]:visible')
    await hit(link(mobile ? '#siteMenu13' : '#rnav',p))
    await at(p)
  }
  await page.goto(base+'/')
  await el('#siteMenu13').waitFor({state:'attached'})
  for (const [choice,p] of [['.reno','/renovaties'],['.scan','/woningscan']]) {
    const selector = '#keuze '+choice
    if (mobile) {
      const box = await el(selector+' .glass').boundingBox()
      assert.ok(box && box.y >= 0 && box.y+box.height <= 844,'Beide keuzes direct zichtbaar')
    }
    await hit(selector)
    await at(p)
    await switchTo(p === '/renovaties' ? '/woningscan' : '/renovaties')
    if (choice === '.reno') await page.goto(base+'/')
  }
  await hit('[data-spin="1"]')
  assert.equal(await el('.counter8').innerText(),'02')
  await hit('.frame8[aria-current="true"]')
  await page.waitForURL(/\/projecten\/[^/]+\/?$/)
  await hit('#album12 [data-img="0"]')
  const src = () => el('#viewer[open] .bigPhoto img').getAttribute('src')
  const before = await src()
  await hit('#next')
  assert.notEqual(await src(),before)
  await hit('#dismiss')
  const direct = async (parent,target) => {
    const selector=link(parent,target)
    const label=target==='/contact'?'Contact':parent==='footer'?'Ons verhaal':'Over DIMAC'
    assert.equal((await el(selector).innerText()).trim(),label)
    assert.equal(await el('[data-dialog],[data-pop],#dialog,#sContact').count(),0)
    await hit(selector)
    await at(target)
    await el(target==='/contact'?'#contact12':'.introZ h1').waitFor()
    assert.equal(await el('dialog[open]').count(),0)
  }
  const viaMenu = async (route,target) => {
    await page.goto(base+route)
    await el('#siteMenu13').waitFor({state:'attached'})
    if (mobile) await hit(route==='/' ? '#siteStart13' : '#rnav button[aria-label="Menu"]:visible')
    await direct(mobile ? '#siteMenu13 .menuList13' : route==='/' ? 'header nav' : '#rnav',target)
  }
  if (mobile) await hit('[aria-controls="foot13-bedrijf"]')
  await direct('footer','/contact')
  for (const route of ['/renovaties/','/woningscan/','/over/','/']) await viaMenu(route,'/contact')
  const form = el('#contact12')
  await form.locator('[name=topic]').selectOption('2')
  await form.locator('[name=doel]').selectOption('offerte')
  await form.locator('[name=postcode]').waitFor()
  await form.locator('[name=topic]').selectOption('3')
  for (const [name,text] of Object.entries({naam:'Test DIMAC',mail:'test@example.invalid',tel:'0123456789',bericht:'Test van het contactformulier'}))
    await form.locator('[name='+name+']').fill(text)
  await form.locator('input[required][type=checkbox]').check()
  // De productiecode weigert inzendingen sneller dan drie seconden.
  await page.waitForTimeout(3050)
  await hit('#send12')
  await form.locator('[data-status],.status14').filter({hasText:/verzenden uitgeschakeld|niet verzonden en niet opgeslagen/i}).waitFor()
  assert.equal(await form.locator('.success12').count(),0)
  for (const p of ['/privacy','/cookies','/algemene-voorwaarden']) {
    await hit(link('footer',p))
    await at(p)
    await el('.law12 article#legal-0').waitFor()
    assert.equal(await el('.law12 article').count(),await el('.law12 [data-to]').count())
  }
  assert.equal(await el('img[src*="portret-zaakvoerder"]').count(),0)
  if (mobile) await hit('[aria-controls="foot13-bedrijf"]')
  await direct('footer','/over')
  for (const route of ['/','/renovaties/','/woningscan/','/contact/']) await viaMenu(route,'/over')
  await page.goto(base+'/over/')
  const badge=el('.kaartZ:enabled')
  await badge.waitFor()
  await el('.hoofdfotoZ').evaluate(node=>node.decode())
  assert.equal(await el('img[src*="portret-zaakvoerder"]').count(),1)
  assert.equal(await el('.lintZ textPath').count(),0)
  await el('.lintZ image[href="/media/v14/nekkoord-zwart.webp"]').first().evaluate(node=>{
    if (typeof node.decode==='function') return node.decode()
    const image=new Image()
    image.src=node.href.baseVal
    return image.decode()
  })
  const paths = selector => el(selector+' path').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('d')))
  const original = await paths('header .brand .wordmark')
  assert.ok(original.length && original.every(Boolean))
  assert.deepEqual(await paths('.lintZ defs symbol#dimac-lint-logo'),original)
  const logos = el('.lintZ use[href="#dimac-lint-logo"]')
  const placements = () => logos.evaluateAll(nodes=>nodes.map(node=>{
    const box=node.getBoundingClientRect(), ribbon=node.ownerSVGElement.getBoundingClientRect()
    return {x:box.x+box.width/2-ribbon.x-ribbon.width/2, width:box.width}
  }))
  const resting=await placements()
  assert.equal(resting.length,2)
  assert.ok(resting.every(logo=>logo.width>0))
  for (const sign of [-1,1]) assert.equal(resting.filter(logo=>Math.sign(logo.x)===sign).length,1)
  const checkSuspension=async()=> {
    const result=await el('.pasZ').evaluate(host=>{
      const top=host.querySelector('.nekZ'), hook=host.querySelector('.klemZ use')
      const slot=host.querySelector('.slotZ').getBoundingClientRect()
      const tip=new DOMPoint(618,1242).matrixTransform(hook.getScreenCTM())
      const visible=(x,y)=>host.querySelector('#haakZ path').isPointInFill(new DOMPoint(x,y))
      const {a,b,c,d,e,f}=top.getScreenCTM()
      return {
        neck:[a,b,c,d,e,f],
        distance:Math.hypot(tip.x-slot.x-slot.width/2,tip.y-slot.y-slot.height/2),
        back:visible(605,1200), front:visible(635,1200), bend:visible(618,1242)
      }
    })
    assert.ok(result.distance<1,'Het haakje blijft in het midden van de sleuf')
    assert.ok(!result.back && result.front && result.bend,'De achterste draad loopt achter de pas')
    return result.neck
  }
  const fixedNeck=await checkSuspension()
  const checkLogoDrag=async()=>{
    assert.deepEqual(await checkSuspension(),fixedNeck,'De bovenste lus blijft op haar plaats')
    assert.deepEqual(await placements(),resting,'De twee logo’s zitten op de vaste stukken stof')
  }
  assert.match(await badge.innerText(),/Tom Devroye\s*Zaakvoerder/)
  assert.match(await badge.getAttribute('aria-label'),/Tom Devroye/)
  assert.equal(await el('.hoofdfotoZ').getAttribute('alt'),'Tom Devroye, zaakvoerder van DIMAC')
  const box=await badge.boundingBox()
  const x = box.x+box.width/2, y = box.y+box.height/2
  if (mobile) {
    const protocol = await ctx.newCDPSession(page)
    for (const [type,touchPoints] of [['touchStart',[{x,y}]],['touchMove',[{x:x+52,y:y+8}]]])
      await protocol.send('Input.dispatchTouchEvent',{type,touchPoints})
    await page.waitForFunction(()=>document.querySelector('.kaartZ').getBoundingClientRect().x>document.querySelector('.pasZ').getBoundingClientRect().x+document.querySelector('.pasZ').clientWidth*.28)
    await checkLogoDrag()
    await protocol.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  } else {
    await page.mouse.move(x,y)
    await page.mouse.down()
    await page.mouse.move(x+55,y+12,{steps:5})
    assert.ok((await badge.boundingBox()).x>box.x+25)
    await checkLogoDrag()
    await page.mouse.up()
  }
  await page.waitForFunction(x=>Math.abs(document.querySelector('.kaartZ').getBoundingClientRect().x-x)<1,box.x)
  assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
  await page.emulateMedia({reducedMotion:'no-preference'})
  await hit('.kaartZ')
  await page.waitForFunction(x=>Math.abs(document.querySelector('.kaartZ').getBoundingClientRect().x-x)>9,box.x)
  assert.deepEqual(await checkSuspension(),fixedNeck,'Ook na een tik blijft de lus op haar plaats')
  await page.goto(base+'/over/',{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>document.querySelector('.pasZ.valtZ')?.getAnimations().length)
  const fall=await el('.pasZ').evaluate(node=>{
    const [animation]=node.getAnimations()
    const edge=node.closest('.introZ').getBoundingClientRect().top
    animation.pause()
    animation.currentTime=0
    const start=node.querySelector('button').getBoundingClientRect().bottom
    animation.currentTime=animation.effect.getTiming().duration*.8
    const halfway=node.querySelector('button').getBoundingClientRect().bottom
    animation.finish()
    return {start,halfway,edge}
  })
  assert.ok(fall.start<fall.edge && fall.halfway>fall.edge,'De pas valt van boven de paginarand in beeld')
  await badge.waitFor()
  await checkSuspension()
  assert.ok(Math.abs((await el('.lintZ').boundingBox()).y-fall.edge)<1,'De linten beginnen direct onder de navigatie')
  assert.equal(await el('.pasZ.valtZ').count(),0)
  await page.goto(base+'/renovaties/')
  assert.equal(await el('img[src*="portret-zaakvoerder"]').count(),0)
  assert.deepEqual(errors,[])
})
