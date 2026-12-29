// Uit de projectmap na npm run build, met playwright-core en Chromium lokaal:
// node --test test/browser/quickscan-v14.test.mjs
// DIMAC_CHROMIUM kan naar een lokale Chromium verwijzen. Alle verzoeken worden onderschept.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { stat, readFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const { chromium } = createRequire(import.meta.url)('playwright-core')
const fromRoot = file => import(pathToFileURL(path.resolve(file)).href)
await fromRoot('test/register.js')
const { validateQuickscan } = await fromRoot('supabase/functions/quickscan-submit/validation.ts')
const { classifySubmission } = await fromRoot('supabase/functions/quickscan-submit/responses.ts')
const { composeReport239 } = await fromRoot('supabase/functions/_shared/quickscan/report239.ts')
const { prepareSubmission237 } = await fromRoot('supabase/functions/_shared/quickscan/v237/submit237.ts')
const { resolveAcuteSafety } = await fromRoot('supabase/functions/_shared/quickscan/safety239.ts')
const dist = path.resolve('dist')
const answer = {
  motive:'renovatie', Q01:'eigenaar', Q02:'open', Q03:1976, O01:138, K01:'kelder',
  B01:'nee', ST01:null, R00:'nee', Q04:'geen', Q06:['epc','keuring'], Q07:'nee',
  roof:'hellend', Q14:'oud', Q17:'nauwelijks', Z01:'moeilijk', loft:'leeg', DI01:'niet',
  facade:'baksteen', Q18:'verwering', MI01:'nee', frame:'hout', G01:'enkel',
  Q20:'verouderd', Q22:'duidelijk', VL01:'grond', VL02:'nee', Q24:'geen', SI01:'nee',
  Q30:'haar', AS01:'geen_attest', Q34:'f', Q35:null, Q37:'sterk', Q38:'heel',
  H01:'gas', H02:'gt20', Q42:'ouder', Q43:'nee', Q44:'gt36', H03:'radiatoren',
  Q40:'nietconform', Q40B:'inbreuken', Q41:'gedateerd', V01:'roosters', Q39:'beperkt',
  SL01:'origineel', RI01:'riolering', RW01:null, Q45:'verstopping',
  Q46:['volledig','dak','isolatie','ramen','elektriciteit','verwarming'], Q47:'ja', Q48:'ja', Q49:'2m', Q50:'ja',
}
const old = {...answer, Q03:'1970-1990', MI01:'niet', V01:'natuurlijk', Q40:'inbreuken', Q44:'gt3j',
  Q46:answer.Q46.slice(1), Q49:'3m', BJ01:'voor2001', R01:'nooit', Q19:'geen', Q29:'geen', Q32:'nee', Q33:'nee', Q31:'nee',
  Q12:'nee', Q16:'nee', M01:'nee', Q28:'nee', Q23:'nee', KV01:'nee', Q21:'nee', VL03:'nee',
}
function mock(body, next) {
  const validated = validateQuickscan(body)
  assert.ok(validated.success,JSON.stringify(validated.fields))
  const { answers, questionVersion, startedAt, firstName, municipality, email, marketingConsent } = validated.data
  assert.deepEqual([firstName,municipality,email,marketingConsent],['Alex','3290','test@example.invalid',false])
  assert.equal(questionVersion, next?'qs-questions-2.3.7':'qs-questions-2.3.6')
  assert.equal(resolveAcuteSafety(answers).blocked,false)
  const result = next ? prepareSubmission237(answers) : classifySubmission(answers, startedAt, questionVersion)
  assert.ok(result.ok)
  const report = next ? result.report : composeReport239(answers)
  const meta = {reportNumber:'QS-20261229-TEST0001',name:firstName,municipality,date:new Date().toISOString()}
  return {ok:true, deliveryStatus:'accepted', report:{...report,meta}}
}
for (const mobile of [false,true]) test('Quickscan, antwoorden en pdf '+(mobile?'mobiel':'desktop'),{timeout:100000},async t=>{
  const browser = await chromium.launch({executablePath:process.env.DIMAC_CHROMIUM})
  t.after(()=>browser.close())
  const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:900},
    isMobile:mobile,hasTouch:mobile,serviceWorkers:'block',reducedMotion:'reduce',locale:'nl-BE'})
  const base=mobile?'https://staging.dimac.be':'https://dimac.be'
  const errors=[], seen=new Set()
  let posts=0, next=mobile
  await ctx.route('**/*',async route=>{
    const req=route.request(), url=new URL(req.url()), headers={'access-control-allow-origin':'*'}
    try{
      if(url.pathname==='/functions/v1/quickscan-submit'&&req.method()==='OPTIONS'&&!mobile){
        return await route.fulfill({headers:{...headers,'Access-Control-Expose-Headers':'X-Dimac-Quickscan','X-Dimac-Quickscan':'qs-questions-2.3.7; qs-report-2.4.1'}})
      }
      if(url.pathname==='/functions/v1/quickscan-submit'&&req.method()==='POST'&&!mobile){
        posts++
        const json=mock(req.postDataJSON(),next)
        return await route.fulfill({json,headers})
      }
      assert.equal(req.method(),'GET')
      // De netwerkversie van het logo vervangen door lokale PNG-data bij deze offline test.
      if(url.hostname.endsWith('.lovable.app')&&url.pathname.endsWith('/dimac-liquid-glass-pdf.png'))
        return await route.fulfill({path:path.resolve('test/fixtures/brand/dimac-liquid-glass-pdf.png'),headers})
      assert.equal(url.origin,base)
      const file=path.resolve(dist,'.'+decodeURIComponent(url.pathname))
      assert.ok(file.startsWith(dist+path.sep))
      return await route.fulfill({path:(await stat(file)).isDirectory()?path.join(file,'index.html'):file})
    }catch(e){errors.push(e.message); await route.abort()}
  })
  const page=await ctx.newPage()
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(6000)
  const el=s=>page.locator(s)
  const hit=async target=>mobile?target.tap():target.click()
  await page.goto(base+'/woningscan/quickscan/'+(mobile?'?versie=nieuw':''))
  try{
    await hit(el('#begin12'))
    await el('[data-q="motive"]').waitFor()
    const question=el('[data-q]')
    while(await question.count()){
      const id=await question.getAttribute('data-q')
      assert.ok(!seen.has(id),'Herhaalde vraag '+id)
      seen.add(id)
      if(id==='Q03')next=!!await el('#typed12').count()
      const answerForId=(next?answer:old)[id]
      assert.notEqual(answerForId,undefined,'Onverwachte vraag '+id)
      const here=el('[data-q="'+id+'"]')
      if(mobile && id==='K01'){
        // Ook met de testmelding en het paneel in rust past het hele model in beeld.
        await page.waitForFunction(()=>{
          const rect=selector=>document.querySelector(selector).getBoundingClientRect()
          const house=rect('.qhouse .orbit10')
          return house.height>0 && house.top>=rect('.testnote14').bottom &&
            house.bottom<=rect('.qpanel').top+1
        })
      }
      if(typeof answerForId==='number')await here.locator('#typed12').fill(String(answerForId))
      else if(answerForId===null)await hit(here.locator('[data-skip]'))
      else for(const option of [answerForId].flat()){
        const button=here.locator('[data-answer="'+option+'"]')
        assert.equal(await button.count(),1,id+': '+option+' ontbreekt in '+JSON.stringify(await here.locator('[data-answer]').evaluateAll(xs=>xs.map(x=>x.dataset.answer))))
        const fold=button.locator('xpath=ancestor::details[not(@open)][1]')
        if(await fold.count())await hit(fold.locator('summary').first())
        await hit(button)
      }
      if(await here.count())await hit(el('#next12'))
      await here.waitFor({state:'detached'})
    }
    await el('#getReport12').waitFor()
    for(const id of ['motive','Q01','Q02','Q03','Q14','Q18','Q34','H01','Q40','V01','Q46','Q50'])
      assert.ok(seen.has(id),'Overgeslagen vraag '+id)
    assert.ok(seen.size>40)
    for (const id of next?['R00','Q04','SI01','Q40B','RW01']:['R01','Q04']) assert.ok(seen.has(id),'Ontbrekende vervolgvraag '+id)
    if(mobile)assert.ok(next)
    await hit(el('#getReport12'))
    // De geïsoleerde proefroute kan meteen het rapport tonen zonder persoonsgegevens.
    if (mobile) assert.equal(await el('#reportForm12').count(),0)
    else {
      const form=el('#reportForm12')
      for(const [name,value] of Object.entries({voornaam:'Alex',postcode:'329',mail:'test@example.invalid',...next?{}:{familienaam:'Test'}}))
        await form.locator('[name="'+name+'"]').fill(value)
      await form.locator('[type="checkbox"][required]').check()
      assert.equal(await form.evaluate(f=>f.checkValidity()),false)
      await form.locator('[name=postcode]').fill('3290')
      assert.ok(await form.evaluate(f=>f.checkValidity()))
      await hit(form.locator('[type=submit]'))
    }
    await el('#docs13').waitFor()
    assert.match(await el('.opened13').innerText(),mobile?/niet opgeslagen/i:/QS-20261229-TEST0001/)
    const [download]=await Promise.all([page.waitForEvent('download',{timeout:20000}),hit(el('[data-pdf14=download]'))])
    assert.equal(download.suggestedFilename(),'DIMAC-Quickscan-'+(mobile?'TESTVERSIE':'QS-20261229-TEST0001')+'.pdf')
    const bytes=await readFile(await download.path())
    assert.equal(bytes.subarray(0,5).toString(),'%PDF-')
    assert.match(bytes.subarray(-32).toString(),/%%EOF/)
    assert.equal(posts,mobile?0:1)
    assert.deepEqual(errors,[])
    t.diagnostic(seen.size+' vragen, '+posts+' onderschepte POST, '+bytes.length+' bytes pdf')
  }catch(e){t.diagnostic(JSON.stringify({errors,posts,vragen:[...seen],tekst:(await el('body').innerText()).slice(-660)}));throw e}
})

test('Quickscan 2.3.7 toont één voorbeeldwoning en alleen relevante bijgebouwen',{timeout:90000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.DIMAC_CHROMIUM,args:['--enable-unsafe-swiftshader']})
  t.after(()=>browser.close())
  const ctx=await browser.newContext({viewport:{width:1440,height:900},serviceWorkers:'block',reducedMotion:'reduce'})
  const origin='https://staging.dimac.be', key='dimac-quickscan-v14-test', errors=[]
  await ctx.route('**/*',async route=>{
    const req=route.request(), url=new URL(req.url())
    try{
      assert.equal(req.method(),'GET')
      assert.equal(url.origin,origin)
      const file=path.resolve(dist,'.'+decodeURIComponent(url.pathname))
      assert.ok(file.startsWith(dist+path.sep))
      await route.fulfill({path:(await stat(file)).isDirectory()?path.join(file,'index.html'):file})
    }catch(error){errors.push(error.message);await route.abort()}
  })
  const page=await ctx.newPage()
  page.on('pageerror',error=>errors.push(error.message))
  page.setDefaultTimeout(10000)
  await page.goto(origin+'/woningscan/quickscan/?versie=nieuw')
  await page.locator('#begin12').waitFor()
  const sheds={B01:'ja',B02:'beoordelen',B03:['garage','tuinhuis']}
  async function render(Q02,buildings={B01:'nee'},roof='plat',current='roof'){
    const a={Q01:'eigenaar',Q02,Q03:'1979-2000',...buildings}
    const extra={motive:'renovatie',roof,facade:'baksteen',frame:'alu',notes:{}}
    await page.evaluate(({key,a,extra,current})=>{
      sessionStorage.setItem(key,JSON.stringify({a,extra,current,view:'question',startedAt:Date.now()-40000}))
    },{key,a,extra,current})
    await page.reload()
    await page.locator('[data-q="'+current+'"]').waitFor()
    await page.locator('.qhouse .orbit10[aria-valuenow]').waitFor()
    const saved=await page.evaluate(key=>JSON.parse(sessionStorage.getItem(key)),key)
    assert.deepEqual([saved.a.Q02,saved.a.B01,saved.a.B03,saved.extra.roof],[Q02,a.B01,a.B03,roof])
    // Vergelijk alleen de getekende woning, zonder de vraagtekst of een vast referentiebeeld.
    return page.locator('.qhouse .house10').evaluate(async canvas=>{
      await document.querySelector('.scan .scene img').decode()
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
      const image=await new Promise(resolve=>canvas.toBlob(resolve))
      return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await image.arrayBuffer())))
    })
  }
  const flat=await render('open')
  for(const type of ['gesloten','halfopen','open']){
    assert.deepEqual(await render(type,sheds),flat,'Ongewijzigde dakweergave bij '+type+' met bijgebouwen')
  }
  assert.notDeepEqual(await render('gesloten',sheds,'hellend'),flat,'De dakvorm moet zichtbaar veranderen')
  const garden=await render('gesloten',{B01:'ja',B02:'beoordelen'},'plat','B03')
  assert.notDeepEqual(await render('gesloten',sheds,'plat','B03'),garden,'Gekozen bijgebouwen zijn zichtbaar bij B03')
  assert.deepEqual(errors,[])
})
