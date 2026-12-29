// De twee opdrukken gebruiken het originele beeldmerk. Hun positie en de spil van
// de musketonhaak zijn uitgemeten op het vierkante bronbeeld (1254 × 1254).
const DEGREES = 180 / Math.PI
const clamp = (n,m) => Math.max(-m,Math.min(m,n))
const SCALE = .345
// Het bovenste derde van het lint blijft liggen. Laat de stof vanaf die
// grens geleidelijk buigen en eindig met een onbuigzame gesp.
// Het zichtbare stuk loopt van y=399 tot de sleuf op y=1242.
const FOLD = 680, SEAM = 880, BUCKLE = 960
const cuts = [FOLD,702,730,764,800,836,SEAM]
const bend = y => {
  const t=(y-FOLD)/(BUCKLE-FOLD)
  return t*t*(2-t)
}
const bands = cuts.slice(1).map((bottom,i)=>{
  const top=cuts[i], slope=(bend(bottom)-bend(top))/(bottom-top)
  return {top,bottom,slope,offset:bend(top)-top*slope}
})

function mountLanyard(host) {
  host.insertAdjacentHTML('afterbegin',`<svg class="lintZ" viewBox="0 148 440 608" aria-hidden="true" focusable="false">
    <defs>
      <symbol id="dimac-lint-logo" stroke="none"/>
      <image id="nekkoordZ" href="/media/v14/nekkoord-zwart.webp" width="1254" height="1254"/>
      <clipPath id="nekZ"><rect width="1254" height="${FOLD+3}"/></clipPath>
      ${bands.map(({top,bottom})=>`<clipPath id="stofZ${top}"><rect y="${top}" width="1254" height="${bottom-top+3}"/></clipPath>`).join('')}
      <clipPath id="naadLZ"><path d="M530 880H708L542 963H530Z"/></clipPath>
      <clipPath id="naadRZ"><path d="M696 880H708V963H530Z"/></clipPath>
      <clipPath id="gespZ"><rect y="${BUCKLE}" width="1254" height="${1090-BUCKLE}"/></clipPath>
      <clipPath id="haakZ"><path/></clipPath>
    </defs>
    <g transform="translate(6.79 10.51) scale(${SCALE})">
      <g class="nekZ">
        <use href="#nekkoordZ" clip-path="url(#nekZ)"/>
        <g opacity=".93">
          <use href="#dimac-lint-logo" x="-54" y="-34.5" width="108" height="69" transform="translate(473 555) rotate(71)"/>
          <use href="#dimac-lint-logo" x="-54" y="-34.5" width="108" height="69" transform="translate(773 555) rotate(-82)"/>
        </g>
      </g>
      ${bands.map(({top})=>`<use class="strookZ" href="#nekkoordZ" clip-path="url(#stofZ${top})"/>`).join('')}
      <use class="naadZ" href="#nekkoordZ" clip-path="url(#naadLZ)"/>
      <use class="naadZ" href="#nekkoordZ" clip-path="url(#naadRZ)"/>
      <g class="gespZ">
        <use href="#nekkoordZ" clip-path="url(#gespZ)"/>
        <g class="klemZ"><use href="#nekkoordZ" clip-path="url(#haakZ)"/></g>
      </g>
    </g>
  </svg>`)
  const svg=host.querySelector('.lintZ'), symbol=svg.querySelector('#dimac-lint-logo')
  const mark=document.querySelector('header .brand .wordmark')
  symbol.setAttribute('viewBox',mark.getAttribute('viewBox'))
  for (const original of mark.querySelectorAll('path')) {
    const path=original.cloneNode(true)
    if(path.classList.contains('ink'))path.setAttribute('fill','#fff')
    symbol.append(path)
  }
  return svg
}

export function attachPass(host, reduced) {
  const button=host.querySelector('button')
  const svg=mountLanyard(host), strips=svg.querySelectorAll('.strookZ')
  const buckle=svg.querySelector('.gespZ'), hook=svg.querySelector('.klemZ'), wire=svg.querySelector('#haakZ path')
  const seam=svg.querySelectorAll('.naadZ')
  const pose={x:0,y:0,a:0,hook:0}, vel={x:0,y:0,a:0,hook:0}
  let drag, frame=0, prev=0, moved=false
  function paint() {
    const {x,y,a}=pose, swing=-Math.asin(x/((1242-FOLD)*SCALE))
    const swivel=swing+pose.hook
    const dx=-(BUCKLE-FOLD)*Math.sin(swing), dy=y/SCALE+(BUCKLE-FOLD)*(Math.cos(swing)-1)
    // Opeenvolgende stroken delen hun rand. De opdruk blijft boven de
    // buiging en de gesp verschuift zonder te vervormen.
    bands.forEach(({slope,offset},i)=>{
      strips[i].setAttribute('transform',`matrix(1 0 ${dx*slope} ${1+dy*slope} ${dx*offset} ${dy*offset})`)
    })
    // Twee driehoeken langs de diagonaal (696,880) – (536,960).
    // Hun bovenrand volgt de stof, hun onderrand draait mee met de gesp.
    const shift=bend(SEAM), cos=Math.cos(swing), sin=Math.sin(swing)
    for(let i=0;i<2;i++){
      const side=i?80:-80
      const sx=(dx*(1-shift)+side*(cos-1))/(BUCKLE-SEAM)
      const sy=(dy*(1-shift)+side*sin)/(BUCKLE-SEAM)
      const pivot=i?BUCKLE:SEAM, fraction=i?1:shift
      seam[i].setAttribute('transform',`translate(${616+dx*fraction} ${pivot+dy*fraction}) matrix(${i?cos:1} ${i?sin:0} ${sx} ${1+sy} 0 0) translate(-616 ${-pivot})`)
    }
    buckle.setAttribute('transform',`translate(${dx} ${dy}) rotate(${swing*DEGREES} 616 ${BUCKLE})`)
    hook.setAttribute('transform',`rotate(${pose.hook*DEGREES} 616 1089)`)
    // Het oog (616,1089) en de onderkant van de haak (618,1242) zijn
    // twee aparte draaipunten. De sleuf draait mee rond dat tweede punt.
    const tx=SCALE*(-(1089-FOLD)*Math.sin(swing)+2*(Math.cos(swivel)-1)-153*Math.sin(swivel))
    const ty=y+SCALE*((1089-FOLD)*(Math.cos(swing)-1)+2*Math.sin(swivel)+153*(Math.cos(swivel)-1))
    button.style.transform=`translate(${100*tx/234}%,${100*ty/296}%) rotate(${a}rad)`
    // De achterste draad verdwijnt achter de bovenrand en is alleen
    // weer te zien in de opening. Meet de randen in het vlak van de haak.
    const tilt=a-swivel
    const edge=(x,distance)=>1242+(x-618)*Math.tan(tilt)-distance/(SCALE*Math.cos(tilt))
    wire.setAttribute('d',`M580 1087H670V1254H580V${edge(580,3.55)}L618 ${edge(618,3.55)}V${edge(618,19.5)}L580 ${edge(580,19.5)}Z`)
  }
  function tick(now) {
    frame=0
    if(!host.isConnected || drag)return
    const dt=Math.max(.001,Math.min(.032,(now-prev)/1000))
    prev=now
    // Gedempte slinger. De kaart beweegt iets later dan de bevestiging.
    for(const [k,s,d,target] of [["x",29,3.65,0],['y',98,8,0],['hook',126,9,pose.x*.00062+vel.x*.00024],['a',59,5.1,-pose.x*.00172-vel.x*.00026]]){
      vel[k]+=((target-pose[k])*s-vel[k]*d)*dt
      pose[k]+=vel[k]*dt
    }
    const calm=Math.abs(pose.x)+Math.abs(vel.x)+Math.abs(pose.y)+Math.abs(vel.y)+100*(Math.abs(pose.a)+Math.abs(vel.a)+Math.abs(pose.hook)+Math.abs(vel.hook))<.32
    if(calm||reduced.matches){
      for(const k in pose)pose[k]=vel[k]=0
    }else frame=requestAnimationFrame(tick)
    paint()
  }
  function run(){
    if(frame || drag)return
    prev=performance.now()
    frame=requestAnimationFrame(tick)
  }
  const nudge=direction=>{
    if(drag)return
    if(reduced.matches){
      button.animate([{opacity:.78},{opacity:1}],{duration:140})
      return
    }
    vel.x=direction*310
    vel.a=-direction*1.35
    run()
  }
  button.addEventListener('pointerdown',e=>{
    if(drag||!e.isPrimary||e.button!==0)return
    cancelAnimationFrame(frame);frame=0
    button.setPointerCapture(e.pointerId)
    moved=false
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:{...pose},unit:440/host.getBoundingClientRect().width,time:e.timeStamp}
    for(const k in vel)vel[k]=0
    host.classList.add('vastZ')
  })
  button.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!moved && Math.hypot(dx,dy)<4)return
    moved=true
    const dt=Math.max(.012,(e.timeStamp-drag.time)/1000)
    const x=clamp(drag.start.x+dx*drag.unit,71)
    const y=clamp(drag.start.y+dy*drag.unit,10)
    vel.x=clamp((x-pose.x)/dt,330)
    vel.y=clamp((y-pose.y)/dt,140)
    pose.x=x;pose.y=y;pose.a=-x*.00165;pose.hook=x*.00062
    drag.time=e.timeStamp
    paint()
  })
  function release(e){
    if(drag?.id!==e.pointerId)return
    if(e.timeStamp-drag.time>80)vel.x=vel.y=0
    drag=null
    host.classList.remove('vastZ')
    if(e.type==='pointerup'&&!moved)nudge(e.clientX<host.getBoundingClientRect().left+host.clientWidth/2?-1:1)
    run()
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(name,release)
  // Een mobiele browser kan de klik na een sleepactie onderdrukken.
  // Een klik zonder pointer blijft beschikbaar voor toetsenbord en hulptechnologie.
  button.addEventListener('click',e=>{if(e.detail===0)nudge(1)})
  button.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault()
      nudge(e.key==='ArrowLeft'?-1:1)
    }
  })
  paint()
  // Eén val bij het openen, daarna vangt de vaste ophanging de pas op.
  // Wacht op beide beelden om een flits van de losse pas te vermijden.
  const fabric=svg.querySelector('image'), portrait=host.querySelector('.hoofdfotoZ')
  portrait.loading='eager'
  const ready=new Promise((resolve,reject)=>{
    fabric.addEventListener('load',resolve,{once:true})
    fabric.addEventListener('error',reject,{once:true})
  })
  Promise.all([ready,portrait.decode()]).then(async()=>{
    if(!host.isConnected)return
    if(!reduced.matches && host.getBoundingClientRect().bottom>0){
      host.classList.add('valtZ')
      const fall=host.animate(
        [{transform:'translateY(-104%)'},{transform:'translateY(0)'}],
        {duration:485,easing:'cubic-bezier(.33,0,.67,.33)'}
      )
      const finish=()=>{if(reduced.matches)fall.finish()}
      reduced.addEventListener('change',finish)
      try{await fall.finished}finally{reduced.removeEventListener('change',finish)}
      if(!host.isConnected)return
      if(!reduced.matches){vel.y=165;vel.x=64;vel.a=-.24;run()}
    }
    host.classList.remove('valtZ')
    button.disabled=false
  }).catch(()=>{
    // Bij een ontbrekend lint blijft het portret als gewone pas staan.
    host.classList.remove('valtZ')
    host.classList.add('stillZ')
  })
}
