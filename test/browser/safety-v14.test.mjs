// Uitvoeren vanuit de projectmap met node --test test/browser/safety-v14.test.mjs.
// De veiligheidsweergave en beide echte vragenbanken draaien in een geïsoleerd tabblad.
// Alle verzoeken worden lokaal beantwoord of afgebroken. Er is geen dist of server nodig.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFile } from 'node:fs/promises'
import { transpileTypescript } from '../../scripts/transpile-typescript.js'

const { chromium } = createRequire(import.meta.url)('playwright-core')
const origin = 'https://quickscan.invalid'
const legacy = 'dimac-quickscan-v2.3.4'
const live = 'dimac-quickscan-v14'
const next = 'dimac-quickscan-v14-237'
const demo = 'dimac-quickscan-v14-test'
const folder = '/src/frontend/v14/'
const shared = '/supabase/functions/_shared/quickscan/'
const source = await readFile('.'+folder+'quickscan.js','utf8')
const start = source.indexOf('const mode14=await loadMode14()')
const end = source.indexOf('const pins12=',start)
assert.ok(start>0 && end>start)
// In het geheugen een kopie maken van het deel dat de scan hervat en de blokkering beheert.
// Alleen de omringende website, het navigatiedoel en de niet-gebruikte rapportmodules zijn vervangen.
const harness = `
import { loadMode14, STORE_NAMES } from './quickscan-mode.js'
const $=s=>document.querySelector(s), body=document.body, detail=$('main'), gate=$('header')
const modal=$('dialog'),viewer=modal,siteMenu13=modal, shop12={}
const nodes=(list,render)=>list.map(render).join(''), esc12=t=>String(t)
const go12=()=>window.resumeCount++,mount12=go12
let server14=null
window.resumeCount=0
${source.slice(start,end)}
window.check=block12
window.mode=mode14.id
window.scan=Q12
window.ready=block12()
`
const modules = new Map([
 [folder+'quickscan.js',harness],
 [folder+'quickscan-mode.js',await readFile('.'+folder+'quickscan-mode.js','utf8')],
 [shared+'report240','export {}'],[shared+'v237/submit237','export {}'],['/src/lib/quickscanContext141','export {}'],
])
for(const part of ['engine','safety239','v237/questions237','v237/normalize237','v237/resolver','v237/legal237']){
 const file=shared+part+'.ts'
 const code=transpileTypescript(await readFile('.'+file,'utf8'),file).outputText
 modules.set(file,code)
 modules.set(shared+part,code)
}

test('Acute veiligheidsblokkade bij sessieherstel, versiewissels en testmodus',async t=>{
 const browser=await chromium.launch({executablePath:process.env.DIMAC_CHROMIUM||undefined,headless:true})
 t.after(()=>browser.close())
 const requests=[],errors=[]
 for(const [active,width] of [['live',390],['next',1440]]){
  const ctx=await browser.newContext({serviceWorkers:'block',viewport:{width,height:844},isMobile:width===390})
  await ctx.route('**/*',async route=>{
   const request=route.request(),url=new URL(request.url())
   if(url.origin===origin&&request.method()==='GET'){
    if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><header></header><main><button>Verder</button></main><dialog></dialog><script type="module" src="'+folder+'quickscan.js"></script>'})
    if(url.pathname==='/src/lib/quickscanActivation')return route.fulfill({contentType:'text/javascript',body:"export const ACTIVE_QUICKSCAN='"+(active==='live'?'live-2.3.6':'next-2.3.7')+"'"})
    if(modules.has(url.pathname))return route.fulfill({contentType:'text/javascript',body:modules.get(url.pathname)})
   }
   requests.push(request.method()+' '+url.pathname)
   return route.abort()
  })
  const page=await ctx.newPage()
  page.on('pageerror',err=>errors.push(err.message))
  const ready=()=>page.waitForFunction(()=>typeof window.ready==='boolean',null,{timeout:3500})
  const state=key=>page.evaluate(k=>JSON.parse(sessionStorage.getItem(k)),key)
  const choice=(key,id)=>page.locator('select[data-scan="'+key+'"][data-correct="'+id+'"]')
  async function load(data,query=''){
   await page.evaluate(values=>{
    sessionStorage.clear()
    for(const [key,value] of Object.entries(values))sessionStorage.setItem(key,JSON.stringify(value))
   },data)
   await page.goto(origin+'/'+query)
   await ready()
   assert.deepEqual(errors,[])
   assert.deepEqual(requests,[])
   assert.equal(await page.evaluate(()=>window.mode),query?'test':active)
  }
  async function check(n){
   assert.deepEqual(errors,[])
   assert.equal(await page.locator('#lock12').count(),n?1:0)
   assert.equal(await page.locator('select[data-correct]').count(),n)
   assert.equal(await page.evaluate(()=>document.querySelector('main').inert),!!n)
   assert.equal(await page.evaluate(()=>window.check()),!!n)
   if(n){
    const text=await page.getByRole('alert').innerText()
    assert.equal(text.match(/112/g)?.length,1)
    assert.equal(await page.evaluate(()=>window.resumeCount),0)
   }
  }
  await page.goto(origin)
  await ready()
  const own=active==='live'?live:next,other=active==='live'?next:live
  const demoOnly={a:{Q42:'gas'},extra:{motive:'probleem'}}
  await load({[own]:{a:{Q41:'geen'}},[demo]:demoOnly})
  await check(0)
  // Een echte scan in de andere versie kan via elk van de drie representaties blokkeren.
  for(const key of [live,next,legacy])for(const field of ['a','memo','answers']){
   await load({[own]:{a:{Q41:'geen'}},[key]:{[field]:{Q42:['gas']}}})
   await check(1)
   assert.equal(await choice(key,'Q42').inputValue(),'gas')
   await choice(key,'Q42').selectOption('normaal')
   await check(0)
   assert.equal(await page.evaluate(()=>window.resumeCount),1)
   await page.reload()
  await ready()
   await check(0)
  }
  // Verschillende signalen binnen één scan, dezelfde vraag in twee scans en een oud rapport.
  await load({
   [own]:{a:{Q41:'rook',Q02:'open'},memo:{Q41:'rook',Q43:'ja'}},
   [other]:{a:{Q41:['rook'],Q02:'appartement'},memo:{Q42:'gas'}},
   [legacy]:{stage:'report',answers:{Q43:'ja',Q02:'gesloten'}},
   [demo]:demoOnly
  })
  await check(5)
  await choice(own,'Q41').selectOption('rook')
  await choice(own,'Q41').evaluate(el=>{el.value='';el.dispatchEvent(new Event('change',{bubbles:true}))})
  await page.keyboard.press('Escape')
  await check(5)
  await choice(own,'Q41').selectOption('geen')
  await check(4)
  assert.equal((await state(own)).memo.Q41,'geen')
  assert.deepEqual((await state(other)).a.Q41,['rook'])
  await page.reload()
  await ready()
  await check(4)
  await choice(other,'Q42').selectOption('normaal')
  await check(3)
  await choice(legacy,'Q43').selectOption('nee')
  await check(2)
  await choice(own,'Q43').selectOption('nee')
  await check(1)
  await choice(other,'Q41').selectOption('geen')
  await check(0)
  assert.equal((await state(own)).a.Q02,'open')
  assert.equal((await state(other)).a.Q02,'appartement')
  assert.equal((await state(legacy)).answers.Q02,'gesloten')
  assert.deepEqual(await state(demo),demoOnly)
  await page.reload()
  await ready()
  await check(0)
  await load({[own]:{a:{Q41:'geen'}},[demo]:demoOnly},'?versie=nieuw')
  await check(1)
  await choice(demo,'Q42').selectOption('normaal')
  await check(0)
  assert.deepEqual(await state(own),{a:{Q41:'geen'}})
  assert.equal(await state(other),null)
  assert.equal(await state(legacy),null)
  await ctx.close()
 }
 assert.deepEqual(errors,[])
 assert.deepEqual(requests,[])
})
