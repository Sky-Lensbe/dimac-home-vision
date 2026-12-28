/**
 * DIMAC V11 — draaibare voorbeeldwoning.
 * makeSite11, geometry11, interior11, camera11, renderer11, cpu11 en checks10 zijn letterlijk overgenomen uit het
 * goedgekeurde ontwerp (DIMAC-Hero-proef-V11.html), zodat het model, de textuur en de CPU-terugval exact gelijk blijven.
 * mountHouse10 is alleen aangepast om binnen de schaduwboom van de pagina te zoeken (root) en de fototextuur als
 * parameter te krijgen (source). Alle luisteraars en de WebGL-context worden via het AbortSignal opgeruimd.
 */
const mod8=(n,m)=>(n%m+m)%m, cap8=x=>Math.min(1,Math.max(0,x)), two8=x=>String(x).padStart(2,'0')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
// Orthografische rondgang. De gevels, daken en ramen delen de fototextuur van het keuzescherm.
function makeSite11(photo) {
 const W=2048, atlas=document.createElement('canvas')
 atlas.width=atlas.height=W
 const c=atlas.getContext('2d',{willReadFrequently:true})
 c.drawImage(photo,0,0,1122,1402)
 let seed=3819
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const pi=Math.PI,sin=Math.sin,cos=Math.cos
 c.fillStyle='#fff';c.fillRect(2000,1990,48,58)
 function disk(x,y,r,stops){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  for(const [t,col] of stops)g.addColorStop(t,col)
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 disk(1280,128,125,[[0,'#000f'],[.46,'#000a'],[.8,'#0002'],[1,'#0000']])
 disk(1550,128,122,[[0,'#ffffffff'],[.04,'#fff9'],[.19,'#fff5'],[.5,'#fff1'],[1,'#fff0']])
 // Drie soorten beplanting met vaste, gevarieerde bladstructuur.
 for(let k=0;k<3;k++){
  const cx=1280+290*k,cy=530
  if(k<2){
   disk(cx,cy-119,103,[[0,'#0c1910'],[.85,'#0c170f'],[1,'#0b150c00']])
   for(let j=0;j<3900;j++){
    const a=rand()*2*pi,r=Math.sqrt(rand())*(96+rand()*22)
    const x=r*cos(a),y=r*sin(a)
    const l=7+rand()*19-y*.059-x*.036+4*sin(x/11)*sin(y/14)
    c.fillStyle='hsl('+(k?75+rand()*23:96+rand()*33)+', '+(23+rand()*24)+'%, '+l+'%)'
    c.beginPath();c.ellipse(cx+x,cy+y-120,2+rand()*5,1.3+rand()*2,a+rand(),0,pi*2);c.fill()
   }
  }else{
   for(let j=0;j<960;j++){
    const dx=(rand()-.5)*208,x=cx+(rand()-.5)*83
    const h=235-rand()*111-.6*Math.abs(dx)
    c.strokeStyle='hsl('+(42+rand()*42)+',34%,'+(9+rand()*28)+'%)';c.lineWidth=.9+rand()*2.2
    c.beginPath();c.moveTo(x,cy);c.quadraticCurveTo(cx+.7*dx,cy-h-23,cx+dx,cy-h+rand()*57);c.stroke()
   }
  }
 }
 // Gazon en natuurstenen pad
 function noise(x,y,w,h,base,swing){
  let pixels=c.createImageData(w,h),p=pixels.data
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const k=(j*w+i)*4, v=rand()*swing+3*Math.sin((i+j)/13)
   p[k]=base[0]+v;p[k+1]=base[1]+v;p[k+2]=base[2]+v;p[k+3]=255
  }
  c.putImageData(pixels,x,y)
 }
 noise(1150,600,850,860,[17,23,11],25)
 c.fillStyle='#0a111a';c.fillRect(0,1490,1944,480)
 noise(16,1504,870,410,[57,52,48],54)
 // Mipniveaus krijgen een gelijkmatige rand bij minificatie
 c.save();c.beginPath();c.rect(1150,600,850,860);c.clip();c.globalCompositeOperation='destination-in'
 const g=c.createRadialGradient(1575,1030,245,1575,1030,424)
 g.addColorStop(0,'#fff');g.addColorStop(.71,'#fffffffa');g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(1150,600,850,860);c.restore()
 // Sommige canvas-engines passen destination-in op het hele vlak toe.
 if(!c.getImageData(500,500,1,1).data[3])throw Error('atlas')
 return atlas
}
function geometry11(mode) {
 let solid=[],blend=[],cut=[],layer=solid,seed=23598
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const {sin,cos,PI:pi}=Math
 const white=[2024,2014],scale=1122/680
 const uv=(x,y)=>[x*scale,y*scale]
 const square=(x,y,w,h)=>[[x,y+h],[x+w,y+h],[x+w,y],[x,y]]
 const pic=(x,y,w,h)=>square(x*scale,y*scale,w*scale,h*scale)
 function tint(color,b=1){
  const v=parseInt(color.slice(1),16)
  return [v>>16,(v>>8)&255,v&255].map(t=>t*b/255)
 }
 function poly(p,tex,col=[1,1,1],alpha=1){
  const put=i=>layer.push(...p[i],...(tex?tex[i]:white),...col,alpha)
  for(let i=2;i<p.length;i++){put(0);put(i-1);put(i)}
 }
 const face=(p,col)=>poly(p,null,tint(col))
 function box(x,y,z,w,d,h,col){
  let X=x+w/2,Y=y+d/2,Z=z+h/2;x-=w/2;y-=d/2;z-=h/2
  const p=[[x,y,z],[X,y,z],[X,Y,z],[x,Y,z],[x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z]]
  const side=(a,b,c,f,l)=>poly([p[a],p[b],p[c],p[f]],null,tint(col,l))
  side(4,5,6,7,1);side(0,1,5,4,.9);side(1,2,6,5,.81);side(2,3,7,6,.86);side(3,0,4,7,.77);side(0,1,2,3,.54)
 }
 function cylinder(x,y,z,r,h,col,n=12){
  let top=[],a=z-h/2,b=z+h/2
  for(let i=0;i<=n;i++){
   let t=i*pi*2/n,u=x+cos(t)*r,v=y+sin(t)*r
   top.push([u,v,b])
   if(i){let [xx,yy]=top[i-1];poly([[xx,yy,a],[u,v,a],[u,v,b],[xx,yy,b]],null,tint(col,.71+.2*cos(t+1.6)))}
  }
  top.pop();face(top,col)
 }
 function plane(x,y,z,w,d){
  return [[x-w/2,y-d/2,z],[x+w/2,y-d/2,z],[x+w/2,y+d/2,z],[x-w/2,y+d/2,z]]
 }
 function overlay(p,tex,col,alpha){let parent=layer;layer=blend;poly(p,tex,col,alpha);layer=parent}
 function shade(x,y,z,w,d,opacity){overlay(plane(x,y,z+.004,w,d),square(1155,3,250,250),[1,1,1],opacity)}
 const glow=(q,a=1)=>overlay(q,square(1428,6,244,244),[1,.51,.15],a)
 function plant(x,y,z,r,h,kind=Math.floor(rand()*2)){
  shade(x,y,z+.012,r*3.2,r*2.9,.86)
  const angle=rand()*.9
  layer=cut
  for(let j=0;j<3;j++){
   let t=j*pi/3+angle,dx=cos(t)*r*1.14,dy=sin(t)*r*1.14
   const l=(mode?1.23:.82)+rand()*.22
   poly([[x-dx,y-dy,z],[x+dx,y+dy,z],[x+dx,y+dy,z+h],[x-dx,y-dy,z+h]],square(1152+290*kind,274,256,256),[l,l,l])
  }
  layer=solid
 }
 function ground(){
  // Het vlak loopt zacht uit in de achtergrond
  overlay(plane(0,0,-.013,15.04,15.04),square(1152,602,846,856),mode?[1.65,1.73,1.51]:[.8,.89,.83],1)
  shade(0,0,-.006,16,14,.85)
  poly([[-2.06,-6.36,.0],[.96,-6.36,.0],[.82,-3.50,.0],[-1.53,-3.50,.0]],square(18,1508,861,394),[.79,.766,.74])
  for(let k=0;k<4;k++)box(-.1,-3.92-.66*k,.042-.011*k,1.52,.605,.057,mode?'#aba18d':'#746c64')
  for(let i=0;i<17;i++)box(.28,3.66+.118*i,.039,8.14,.111,.073,i%3?'#685345':'#705844')
  for(let i=0;i<11;i++)plant(-5.09+i*.28,-3.44+rand()*.32,0,.26+rand()*.13,.48+rand()*.24)
  for(let i=0;i<14;i++)plant(1.63+i*.27,-3.92-rand()*.23,0,.34+rand()*.18,.49+rand()*.29)
  for(const s of [-1,1]){
   for(let i=0;i<10;i++)if(!(s<0&&i>=4&&i<=8))plant(s*(5.32+rand()*.22),-3.42+i*.73,0,.25+rand()*.28,.43+rand()*.39,i%3?0:2)
   for(let i=0;i<5;i++)plant(s*(4.79+rand()*.21),3.23+i*.35,0,.38+rand()*.18,.55+rand()*.43)
  }
  for(const [x,y] of [[-1.6,-4.41],[1.24,-4.55],[3.16,-4.81],[3.55,-4.52],[4.67,-4.7],[-4.82,-3.84],[-3.09,-3.93],[-3.5,4.7],[4.2,5.1]])plant(x,y,0,.41,.69+rand()*.55,2)
  for(const [x,y] of [[-1.16,-4.6],[1.27,-5.24],[-4.99,-4.1],[4.8,-4.88],[3.46,5.35],[-3.22,5.7]]){
   cylinder(x,y,.23,.038,.46,'#282521',6);cylinder(x,y,.47,.035,.038,'#fff9bf',6)
   glow(plane(x,y,.117,2.52,2.52),.49)
   for(const a of [0,1.57]){
    const i=.56*cos(a),j=.56*sin(a)
    glow([[x-i,y-j,-.09],[x+i,y+j,-.09],[x+i,y+j,1.03],[x-i,y-j,1.03]],.93)
   }
  }
 }
 function exterior(){
  ground()
  const trim='#222129',black='#12131a',edge='#383336',metal='#45434a'
  // Twee snijdende zadeldaken, eigen volume en diepte per gevel
  const left=-1.60,right=5,mid=1.70,bottom=3.76,ridge=8.51,front=-3.6,rear=3.6
  const frontX=x=>left+(x-235)/354*6.6,frontZ=y=>(593-y)/54.15
  const frontRect=(x,y)=>[frontX(x),front,frontZ(y)]
  const verts=[[235,593],[589,593],[589,390],[412,132],[235,390]]
  poly(verts.map(v=>frontRect(...v)),verts.map(v=>uv(...v)),[1.09,1.065,1.08])
  const annexX=x=>-5+(x-49)*3.40/184,annexZ=y=>(589-y)*4.48/239
  const wing=-2.8
  poly([[-5,wing,0],[left,wing,0],[left,wing,4.48],[-5,wing,4.48]],pic(49,350,184,239),[1.13,1.10,1.12])
  // De dagkanten, staalprofielen en dorpels liggen vóór het metselwerk
  function glass(pt,w,h,tex,dir,depth=.075){
   const [x,y,z]=pt,[u,v]=dir,nx=v,ny=-u
   function point(r,k,a){return [x+r*u+nx*k,y+r*v+ny*k,z+a]}
   function component(r,k,a,W,D,H,col){box(...point(r,k,a),u?W:D,u?D:W,H,col)}
   component(0,depth*.49,h/2,w+.078,depth,h+.085,black)
   poly([point(-w/2,depth+.003,0),point(w/2,depth+.003,0),point(w/2,depth+.003,h),point(-w/2,depth+.003,h)],pic(...tex),[1.1,1.08,1.055])
   component(0,depth,-.058,w+.19,.219,.069,'#8e8279')
   component(0,depth,h+.036,w+.117,.14,.038,'#432d26')
   for(const sign of [-1,1])component(w*.495*sign,depth+.012,h*.5,.034,.057,h+.064,black)
   component(0,depth+.012,h*.955,w,.046,.026,black)
  }
  // Contactschaduw aan de dagkanten.
  function eave(x,y,z,X,Y,Z,H){
   const qq=[[x,y,z-H],[X,Y,Z-H],[X,Y,Z],[x,y,z]]
   overlay(qq,square(1265,125,30,123),[1,1,1],.54)
  }
  eave(-5,wing-.013,4.47,-1.6,wing-.013,4.47,.43)
  eave(-5,3.611,4.47,-1.6,3.611,4.47,.48)
  eave(5.013,-3.6,3.76,5.013,3.6,3.76,.70)
  for(const y of [-3.612,3.612])for(const s of [-1,1])eave(mid,y,ridge,mid+s*3.3,y,bottom,.58)
  const mainWindows=[[409,455,133,104],[386,312,99,90],[404,211,24,53],[282,459,68,127]]
  mainWindows.forEach(([x,y,w,h])=>glass([frontX(x+w/2),front,frontZ(y+h)],w/53.64,h/54.15,[x,y,w,h],[1,0]))
  for(const [x,y,w,h] of [[85,467,135,94],[111,358,53,60],[200,358,32,60]])glass([annexX(x+w/2),wing,annexZ(y+h)],w/54.12,h/53.35,[x,y,w,h],[1,0])
  box(-.07,-3.73,.049,1.56,.489,.109,'#958b7e')
  function brickPanel(x,y,z,w,h,side,col){
   const xyz=(a,b)=>[x+side[0]*a,y+side[1]*a,z+b]
   const nx=Math.ceil(w/1.76),ny=Math.ceil(h/1.82)
   for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const X=w*i/nx,Y=h*j/ny,X2=w*(i+1)/nx,Y2=h*(j+1)/ny
    const tex=pic(280+(i*3+j*5)%9,349+(i*2+j*3)%6,87,83)
    poly([xyz(X,Y),xyz(X2,Y),xyz(X2,Y2),xyz(X,Y2)],tex,col)
   }
  }
  const sideA=[.91,.91,.98],sideB=[.78,.79,.84]
  brickPanel(5,-3.6,0,7.2,3.76,[0,1],sideA)
  brickPanel(-1.6,-3.6,0,.8,3.76,[0,1],sideB)
  brickPanel(-5,-2.8,0,6.4,4.48,[0,1],sideB)
  brickPanel(-5,3.6,0,3.4,4.48,[1,0],sideB)
  brickPanel(-1.6,3.6,0,6.6,3.76,[1,0],sideA)
  for(const y of [2.16,-1.63])glass([5,y,.48],1.61,2.09,[387,314,97,87],[0,1])
  glass([-5,-1.56,.89],1.31,1.53,[111,359,51,59],[0,-1])
  glass([-5,1.92,2.82],.95,1.17,[403,211,25,53],[0,-1])
  glass([-5,-1.37,2.91],.84,1.04,[112,359,51,59],[0,-1])
  poly([[left,rear,bottom-.012],[right,rear,bottom-.012],[mid,rear,ridge]], [uv(235,390),uv(589,390),uv(412,132)],sideA)
  glass([1.98,rear,.305],3.72,2.34,[409,455,132,104],[-1,0])
  glass([-3.37,rear,.33],2.42,2.16,[87,470,129,84],[-1,0])
  glass([-3.33,rear,3.04],1.35,1.18,[112,359,51,59],[-1,0])
  glass([frontX(435.5),rear,frontZ(402)],99/53.64,90/54.15,[386,312,99,90],[-1,0])
  glass([frontX(416),rear,frontZ(264)],24/53.64,53/54.15,[404,211,24,53],[-1,0])
  // Pannendak, windveren, nok en het kilvlak van de zijvleugel
  const slope=(ridge-bottom)/3.3,roofCol=[1.11,1.17,1.26]
  const line=(x,y,z,X,Y,Z,w,col)=>{
   const p=[x,y,z],q=[X,Y,Z],len=Math.hypot(X-x,Y-y),dx=(Y-y)*w/2/len,dy=(x-X)*w/2/len
   const strip=(a,b)=>[ [x+dx*a,y+dy*a,z+b],[X+dx*a,Y+dy*a,Z+b] ]
   let [a,b]=strip(1,0),[c,d]=strip(-1,0),[e,f]=strip(1,-w),[g,h]=strip(-1,-w)
   face([a,b,d,c],col);face([a,b,f,e],trim);face([c,d,h,g],trim);face([e,f,h,g],black)
  }
  const bY=.4,hY=6.49,wingSlope=(hY-4.48)/3.20
  for(const s of [-1,1]){
   const f=(dist,y)=>[mid+dist*s,y,ridge-dist*slope+.027]
   for(let j=0;j<3;j++)for(let k=0;k<3;k++){
    const a=j*1.156,b=a+1.156,u=-3.78+k*2.52,v=u+2.52
    poly([f(b,u),f(b,v),f(a,v),f(a,u)],pic(136,267,123,74),roofCol)
   }
   for(let j=1;j<=18;j++)line(...f(j*.190,-3.78),...f(j*.19,3.78),.019,'#3b3b40')
   for(const y of [-3.775,3.775]){
    line(...f(0,y),...f(3.49,y),.122,metal)
    line(...f(.015,y),...f(3.49,y),.038,'#6f6259')
   }
   box(mid+s*3.49,0,3.52,.139,7.65,.147,trim)
   box(mid+s*3.5,0,3.599,.157,7.66,.018,metal)
   for(const y of [-3.51,3.46])cylinder(mid+s*3.366,y,1.806,.058,3.61,trim)
   const wingPt=(x,t)=>[x,bY+s*t*(s>0?.954:1),hY-t*wingSlope]
   for(let j=0;j<2;j++)for(let k=0;k<3;k++){
    const a=j*1.7,b=a+1.7,u=-5.18+k*1.92,v=u+1.92
    poly([wingPt(u,b),wingPt(v,b),wingPt(v,a),wingPt(u,a)],pic(136,267,123,74),roofCol)
   }
   line(...wingPt(-5.18,0),...wingPt(-5.18,3.4),.115,metal)
   line(...wingPt(-5.18,3.4),...wingPt(-1.32,3.4),.119,trim)
   poly([[-5,bY,4.46],[-5,bY+s*3.22,4.46],[-5,bY,hY]], [uv(262,436),uv(358,436),uv(262,342)],sideB)
   cylinder(-4.9,bY+3.26*s,2.15,.049,4.3,trim)
  }
  box(mid,0,ridge+.041,.14,7.64,.13,metal)
  box(-2.57,bY,hY+.004,5.26,.165,.135,metal)
  // Metselwerk achter beide dakschilden, zoals zichtbaar langs de kopgevel.
  for(const y of [wing,rear]){
   poly([[-1.61,y,4.45],[-1.14,y,4.45],[-1.61,y,3.70]], [uv(268,348),uv(296,348),uv(268,389)],sideB)
  }
  const cx=-4.05,cy=.97
  for(const s of [-1,1]){
   brickPanel(cx-.28,cy+.28*s,5.72,.56,1.29,[1,0],sideA)
   brickPanel(cx+.28*s,cy-.28,5.72,.56,1.29,[0,1],sideB)
  }
  box(cx,cy,7.03,.674,.674,.086,trim);box(cx,cy,7.1,.55,.55,.07,metal)
  for(const x of [cx-.161,cx+.144])cylinder(x,cy,7.199,.091,.224,black,12)
  cylinder(4.91,3.68,1.799,.063,3.61,trim)
  for(const [x,y,s] of [[frontX(270),-3.66,-1],[4.37,3.67,1],[-.56,3.67,1],[-4.79,-2.86,-1]]){
   box(x,y,1.935,.134,.15,.289,trim)
   for(const dz of [-1,1]){
    cylinder(x,y,1.935+.15*dz,.065,.028,'#ffd895',8)
    const v=y+.083*s
    glow([[x-.55,v,1.935+.18*dz],[x+.55,v,1.935+.18*dz],[x+.55,v,1.935+1.28*dz],[x-.55,v,1.935+1.28*dz]],.56)
   }
  }
  // Achterterras
  for(let j=0;j<6;j++)box(.55,4.38+j*.128,.826,2.71,.122,.093,j%2?'#805944':'#997358')
  cylinder(.54,4.72,.993,.144,.24,'#716052')
  plant(.54,4.72,1.09,.255,.352,1)
  for(const x of [-.32,1.42]){
    cylinder(x,4.67,.976,.065,.185,'#dca460',10)
    cylinder(x,4.67,1.09,.029,.064,'#fff78f',8)
    glow([[x-.4,4.69,.67],[x+.4,4.69,.67],[x+.4,4.69,1.47],[x-.4,4.69,1.47]],.81)
  }
  for(const s of [-1,1]){
   for(const t of [-1,1])box(.55+s*1.12,4.7+t*.284,.448,.068,.071,.73,black)
   for(const x of [-.32,.53,1.38]){
    box(x,4.7+s*.626,.51,.56,.513,.061,'#745440')
    for(let j=0;j<5;j++)box(x+(j-2)*.103,4.7+s*.865,.746,.086,.051,.52,'#785440')
    box(x,4.7+s*.865,1.028,.56,.063,.056,'#a37f64')
    box(x,4.7+s*.625,.564,.492,.423,.059,'#b8a188')
    for(const a of [-1,1])box(x+a*.216,4.7+s*.62,.308,.038,.38,.422,trim)
   }
  }
  shade(.54,4.7,.12,4.3,2.5,.75)
  // Buitenunit en rooster
  box(-5.39,1.68,.74,.66,1.64,1.18,'#78787a')
  box(-5.39,1.68,1.35,.69,1.666,.05,'#85858a')
  for(let j=0;j<20;j++)box(-5.39,.853,.25+j*.049,.49,.024,.024,'#37363b')
  box(-5.74,2.273,1.09,.035,.224,.11,'#3c434b')
  box(-5.39,1.68,.13,.52,1.26,.18,'#2d3237')
  function fan(r,x,col){
   for(let j=0;j<24;j++){
    let p=t=>[x,1.48+cos(t)*r,.74+sin(t)*r]
    face([[x,1.48,.74],p(pi*j/12),p(pi*(j+1)/12)],col)
   }
  }
  fan(.5,-5.73,trim);fan(.446,-5.736,black);fan(.115,-5.743,metal)
  for(let j=-9;j<=9;j++)box(-5.749,1.48,.74+j*.05,.01,2*Math.sqrt(.472*.472-(j*.05)**2),.012,'#65686c')
  box(5.04,.26,2.56,.111,.56,.43,black)
  for(let j=0;j<6;j++)box(5.106,.26,2.39+j*.063,.072,.59,.033,metal)
  shade(-5.37,1.72,.004,1.62,2.85,.78)
 }
 if(mode)interior11({box,face,cylinder,shade,ground,plant})
 else exterior()
 return [solid,cut,blend].map(rows=>new Float32Array(rows))
}

function interior11({box,face,cylinder,shade,ground,plant}){
  // De bovenzijde van de vloer ligt op +0,12 m.
  const cream='#f0e2cc', chalk='#fff6e8', wall='#eadcc6', cap='#fff2dd', sand='#c8ad91', oak='#a3734c',
        walnut='#69452e', linen='#ddc7ad', zinc='#525e60', bronze='#ac7241', iron='#2c3234',
        black='#1e2426', glass='#46646c', petrol='#446262', floor=.12
  const slab=(x0,y0,x1,y1,z,c)=>face([[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]],c)
  const rect=(x,y,z,w,d,c)=>slab(x-w/2,y-d/2,x+w/2,y+d/2,z,c)
  // Afgeronde kuipen, schalen en stoelen bestaan uit opeenvolgende ellipsen.
  function ring(x,y,rings,n=16){
    let prev=null
    for(const [w,d,z,c] of rings){
      const pts=[]
      for(let j=0;j<n;j++){
        const a=Math.PI*2*j/n
        pts.push([x+w*.5*Math.cos(a),y+d*.5*Math.sin(a),z])
      }
      if(prev)for(let j=0;j<n;j++){
        const k=(j+1)%n
        face([prev[j],prev[k],pts[k],pts[j]],c)
      }
      prev=pts
    }
    const last=rings[rings.length-1]
    for(let j=1;j<n-1;j++)face([prev[0],prev[j],prev[j+1]],last[4]||last[3])
  }
  const disk=(x,y,z,r,c,n=12)=>ring(x,y,[[2*r,2*r,z,c]],n)
  function planter(x,y,z,r,h){
    cylinder(x,y,z+r*.56,r,r*1.12,'#ba9270',9)
    disk(x,y,z+r*1.13,r*.87,'#44392c',9)
    plant(x,y,z+r,r*1.62,h)
  }
  ground()
  box(0,.40,.05,10,6.4,.10,'#736557')
  box(1.70,-3.20,.05,6.60,.8,.10,'#736557')
  // Afwisselende planklengtes en licht verschillende tinten van geoliede eik.
  const plank=['#c19469','#cfa477','#c79e76','#bb9067','#c0976f','#c99f77','#c49b71','#c59b75','#cea37b']
  for(let j=0;j<36;j++){
    const y=-3.6+j*.2
    let x=j<4?-1.60:-5, stop=j<17?1.48:5, k=0
    while(x<stop-.001){
      const end=Math.min(stop,x+(k?2.36:1.04+(j*13%21)*.087))
      if(end>x+.01)slab(x+.004,y+.004,end-.004,y+.196,floor,plank[(j*31+k*11+j*k)%plank.length])
      x=end;k++
    }
  }
  // Dagkanten en raamprofielen. De buitenwanden zijn 20 cm dik.
  function wallStrip(ax,ay,bx,by,height=1.35,thick=.20,exterior=false){
    const x=(ax+bx)/2,y=(ay+by)/2,w=bx-ax||thick,d=by-ay||thick
    box(x,y,.5*(height+.10),w,d,height-.10,wall)
    rect(x,y,height+.003,w,d,cap)
    if(exterior){
      const offX=ax===bx?Math.sign(x)*thick*.504:0, offY=ay===by?Math.sign(y)*thick*.504:0
      face([[ax+offX,ay+offY,.08],[bx+offX,by+offY,.08],[bx+offX,by+offY,height],[ax+offX,ay+offY,height]],'#8b5341')
    }
    shade(x,y,floor+.008,w+.68,d+.68,.28)
  }
  // Bouw langs de wandas. Een negatief aantal vakken duidt de voordeur aan.
  function perimeter(horizontal,a,b,fix,openings){
    const strip=(lo,hi,h=1.35)=>{
      if(hi-lo<.001)return
      if(horizontal)wallStrip(lo,fix,hi,fix,h,.20,true)
      else wallStrip(fix,lo,fix,hi,h,.20,true)
    }
    const bar=(u,z,w,h,d,c)=>horizontal?box(u,fix,z,w,d,h,c):box(fix,u,z,d,w,h,c)
    let start=a
    for(const [mid,w,n,sill=.32] of openings){
      const min=mid-w/2,max=mid+w/2
      strip(start,min)
      if(sill>.15)strip(min,max,sill)
      bar(mid,sill+.025,w+.06,.05,.255,sand)
      bar(mid,.5*(1.31+sill),w,1.31-sill,.035,glass)
      bar(mid,1.315,w+.04,.07,.092,iron)
      if(n===-1){
        bar(mid+.15,.735,w-.32,1.21,.078,'#513929')
        bar(mid-.25,.777,.038,.52,.153,bronze)
        bar(min+.30,.742,.055,1.22,.117,iron)
      }
      const m=Math.abs(n)
      for(let j=0;j<=m;j++)bar(min+j*w/m,(1.35+sill)*.5,.047,1.35-sill,.092,iron)
      start=max
    }
    strip(start,b)
  }
  perimeter(true,-5,-1.6,-2.70,[[-3.25,2.50,3,.43]])
  perimeter(true,-1.60,5,-3.50,[[-.05,1.25,-1,.12],[2.9,2.47,3,.49]])
  perimeter(true,-5,5,3.50,[[-2.42,1.88,2,1.11],[2.88,3.38,4,.13]])
  perimeter(false,-2.60,3.40,-4.90,[[-1.35,1.52,2,.8]])
  perimeter(false,-3.40,3.40,4.90,[[-1.84,1.15,1,.96],[1.53,2.19,3,.32]])
  wallStrip(-1.5,-3.5,-1.5,-2.8,1.35,.20,true)
  wallStrip(-.77,-3.4,-.77,-.49,1.35,.14)
  wallStrip(1.48,-3.4,1.48,-2.25,1.35,.14)
  wallStrip(1.48,-1.36,1.48,1.63,1.35,.14)
  wallStrip(1.48,-.14,4.8,-.14,1.35,.14)
  // Inkom met verdeelbord, deurmat en eiken trap.
  rect(-.03,-2.96,.135,1.19,.66,'#605043')
  rect(-.03,-2.96,.143,1.11,.58,'#997759')
  box(-.603,-1.99,.922,.19,.91,.808,iron)
  for(let j=0;j<3;j++)for(let k=0;k<6;k++){
    const z=.69+j*.223,y=-2.325+k*.134
    face([[-.50,y-.06,z-.082],[-.50,y+.06,z-.082],[-.50,y+.06,z+.082],[-.50,y-.06,z+.082]],k===0?'#e1a051':chalk)
    face([[-.49,y-.04,z-.015],[-.49,y+.04,z-.015],[-.49,y+.04,z+.03],[-.49,y-.04,z+.03]],black)
  }
  shade(.82,.56,.133,1.87,2.65,.42)
  for(let i=0;i<7;i++){
    const y=-.60+i*.281,h=(i+1)*.172
    box(.81,y,floor+h*.5,1.037,.277,h,oak)
    rect(.81,y-.013,floor+h+.003,1.052,.286,i%2?'#e1b580':'#d5a674')
  }
  box(.265,.257,.746,.052,1.974,1.238,cream)
  // Badkamer met kalksteen, vrijstaand bad en twee wastafels.
  const tile=['#d8caba','#d6c6b7','#d6c8b7','#d8c9b9','#d1c2b1']
  rect(3.21,-1.81,.121,3.35,3.20,'#a29487')
  for(let i=0;i<5;i++)for(let j=0;j<5;j++)rect(1.875+i*.651,-3.08+j*.638,.125,.643,.63,tile[(i*3+j*4)%5])
  shade(3,-2.68,.134,2.79,1.41,.57)
  ring(3,-2.68,[[1.31,.53,.136],[1.75,.79,.68,'#e1dacf'],[1.65,.69,.683,'#fffaf1'],[1.35,.45,.45,'#adaca4','#d4d7cf']],22)
  disk(3.45,-2.68,.458,.043,zinc,8)
  cylinder(3.95,-2.80,.53,.028,.79,bronze,8)
  box(3.85,-2.80,.908,.23,.041,.045,bronze)
  shade(3.51,-.55,.14,2.38,1.23,.50)
  box(3.51,-.51,.602,1.85,.56,.59,walnut)
  box(3.51,-.51,.932,1.90,.602,.075,chalk)
  for(const x of [3.05,3.97]){
    ring(x,-.56,[[.372,.33,.970],[.515,.394,1.111,'#e9e3da'],[.46,.337,1.114,'#fffcf5'],[.29,.21,1,'#b4b1a6','#dad5c9']],13)
    cylinder(x,-.316,1.087,.023,.24,iron,7)
    box(x,-.385,1.208,.037,.164,.035,iron)
  }
  box(1.98,-.754,.155,.86,1.077,.052,chalk)
  rect(1.98,-.754,.19,.782,.981,'#dcdad4')
  rect(1.735,-.75,.202,.06,.65,zinc)
  box(2.42,-.75,.756,.052,1.039,1.17,'#90a8a6')
  box(2.42,-.75,1.34,.066,1.065,.033,iron)
  cylinder(1.998,-.245,.929,.024,.802,iron,6)
  ring(4.397,-1.456,[[.425,.296,.14],[.607,.445,.529,'#e8e1d9'],[.61,.451,.56,'#fffaf3']],12)
  box(4.71,-1.456,.58,.153,.434,.92,cream)
  // Zithoek
  rect(-2.78,-1.177,.133,2.94,1.996,'#9b795a')
  rect(-2.78,-1.177,.14,2.87,1.933,linen)
  for(let j=0;j<12;j++)rect(-2.78,-2.019+.15*j,.145,2.86,.014,'#c7af91')
  shade(-4.063,-1.13,.15,2.37,3.87,.57)
  box(-4.073,-1.103,.342,1.021,2.61,.28,'#a88970')
  box(-4.49,-1.103,.677,.22,2.62,.65,'#bfaa92')
  for(let i=0;i<3;i++){
    const y=-1.882+i*.782
    box(-3.963,y,.548,.866,.769,.245,'#e1cbb0')
    box(-4.32,y,.822,.206,.751,.463,cream)
  }
  for(const s of [-1,1])box(-4.07,-1.103+s*1.244,.557,1.123,.133,.546,'#ccb096')
  box(-3.228,-1.882,.437,.636,.769,.466,'#e1cbb0')
  box(-4.101,-1.889,.842,.24,.434,.324,petrol)
  box(-4.101,-.303,.854,.216,.479,.341,'#b97743')
  shade(-2.72,-.946,.154,1.79,1.308,.45)
  cylinder(-2.72,-.946,.327,.284,.347,walnut,12)
  cylinder(-2.72,-.946,.546,.542,.097,oak,20)
  box(-2.62,-1.07,.626,.271,.38,.064,cream)
  rect(-2.62,-1.07,.665,.267,.372,petrol)
  planter(-2.864,-.81,.596,.08,.225)
  shade(-1.049,-1.47,.15,1.27,2.62,.47)
  box(-1.082,-1.47,.421,.42,1.99,.39,walnut)
  box(-1.068,-1.47,.978,.062,1.335,.746,black)
  planter(-4.448,.826,.127,.205,.761)
  // Keuken en kookeiland
  shade(-2.65,3,.135,5.74,2.2,.43)
  box(-2.69,3.042,.565,4.13,.70,.85,walnut)
  for(let j=0;j<7;j++){
    const x=-4.445+j*.585
    box(x,2.685,.618,.574,.042,.753,j%3?oak:'#976540')
    box(x,2.654,.883,.203,.022,.025,iron)
  }
  box(-2.69,3.035,1.026,4.149,.726,.072,cream)
  rect(-2.42,3.01,1.066,.817,.47,black)
  rect(-2.42,3.01,1.071,.744,.409,zinc)
  disk(-2.42,3.11,1.079,.054,iron,8)
  cylinder(-2.42,3.29,1.203,.024,.28,iron,8)
  box(-2.42,3.18,1.339,.042,.247,.035,iron)
  planter(-1.028,3.097,1.065,.119,.201)
  shade(-2.407,1.128,.134,3.89,2.04,.49)
  box(-2.407,1.161,.563,2.35,.836,.834,petrol)
  box(-2.407,1.093,1.018,2.603,1.027,.084,'#efe6d5')
  rect(-2.799,1.133,1.072,.79,.563,black)
  for(const u of [-.182,.182])for(const v of [-.134,.134])disk(-2.799+u,1.133+v,1.076,.105,zinc,9)
  cylinder(-1.704,1.21,1.085,.192,.041,oak,14)
  for(const x of [-3.05,-2.307,-1.564]){
    shade(x,.34,.152,.7,.7,.39)
    cylinder(x,.34,.187,.178,.068,black,8)
    cylinder(x,.34,.472,.042,.583,iron,6)
    cylinder(x,.34,.794,.208,.082,walnut,10)
  }
  // Eettafel met vier gestoffeerde stoelen
  const cx=3.227,cy=1.706
  shade(cx,cy,.142,3.24,2.94,.39)
  cylinder(cx,cy,.50,.291,.741,walnut,12)
  cylinder(cx,cy,.922,.814,.117,'#ba8861',24)
  for(const s of [-1,1])for(const t of [-1,1]){
    const x=cx+s*.903,y=cy+t*.537
    shade(x,y,.136,.891,.922,.42)
    box(x,y,.341,.278,.303,.419,walnut)
    box(x,y,.57,.472,.51,.094,petrol)
    box(x+s*.203,y,.765,.068,.535,.489,petrol)
    disk(cx+s*.462,cy+t*.344,.985,.146,cream,12)
    disk(cx+s*.462,cy+t*.344,.991,.116,'#e5d6be',12)
  }
  planter(cx,cy,.988,.108,.216)
  planter(4.495,2.961,.129,.19,.77)
}

function camera11(mode,deg){
 const a=deg*Math.PI/180,u=Math.cos(a),v=Math.sin(a)
 const tilt=(mode?52:12.5)*Math.PI/180,C=Math.cos(tilt),S=Math.sin(tilt)
 const w=mode?16.78:15.10,h=w*684/816,z=mode?.63:3.88
 return [u/w,v/w,0,0,-v*S/h,u*S/h,C/h,-z*C/h,v*C,-u*C,S,0]
}
function renderer11(model,atlas){
 const geometry=[geometry11(0),geometry11(1)]
 const gl=model.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:true,powerPreference:'low-power'})
 if(!gl)return cpu11(model,atlas,geometry)
 function shader(kind,src){
  const sh=gl.createShader(kind)
  gl.shaderSource(sh,src);gl.compileShader(sh)
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
  return sh
 }
 const vs=shader(gl.VERTEX_SHADER,`
  attribute vec3 p;
  attribute vec2 uv;
  attribute vec4 col;
  uniform vec4 mx,my,mz;
  varying vec2 tex;
  varying vec4 rgb;
  void main(){
   vec4 q=vec4(p,1.);
   gl_Position=vec4(2.*dot(mx,q),2.*dot(my,q),-.05*dot(mz,q),1.);
   tex=uv/2048.;
   rgb=col;
  }`)
 const fs=shader(gl.FRAGMENT_SHADER,`
  precision highp float;
  varying vec2 tex;
  varying vec4 rgb;
  uniform sampler2D skin;
  uniform float cut;
  void main(){
   vec4 v=texture2D(skin,tex)*rgb;
   if(cut>.5){
    if(v.a<.32)discard;
    v.a=1.;
   }
   gl_FragColor=v;
  }`)
 const pr=gl.createProgram()
 gl.attachShader(pr,vs);gl.attachShader(pr,fs);gl.linkProgram(pr)
 if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr))
 gl.useProgram(pr)
 let texture=gl.createTexture()
 gl.bindTexture(gl.TEXTURE_2D,texture)
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
 gl.generateMipmap(gl.TEXTURE_2D)
 const buffers=geometry.map(set=>set.map(v=>{
  const b=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,b)
  gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW)
  return [b,v.length/9]
 }))
 const [x,y,z,cut]=['mx','my','mz','cut'].map(k=>gl.getUniformLocation(pr,k))
 const [p,uv,c]=['p','uv','col'].map(k=>gl.getAttribLocation(pr,k))
 for(const key of [p,uv,c])gl.enableVertexAttribArray(key)
 gl.enable(gl.DEPTH_TEST)
 gl.depthFunc(gl.LEQUAL)
 gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
 gl.clearColor(0,0,0,0)
 return {
 draw(mode,m){
  gl.viewport(0,0,model.width,model.height)
  gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.uniform4fv(x,m.slice(0,4));gl.uniform4fv(y,m.slice(4,8));gl.uniform4fv(z,m.slice(8))
  gl.disable(gl.BLEND)
  buffers[mode].forEach(([b,n],i)=>{
   if(i===2){gl.enable(gl.BLEND);gl.depthMask(false)}
   gl.uniform1f(cut,i===1?1:0)
   gl.bindBuffer(gl.ARRAY_BUFFER,b)
   gl.vertexAttribPointer(p,3,gl.FLOAT,false,36,0);gl.vertexAttribPointer(uv,2,gl.FLOAT,false,36,12);gl.vertexAttribPointer(c,4,gl.FLOAT,false,36,20)
   gl.drawArrays(gl.TRIANGLES,0,n)
  })
 },
 release(){
  for(const [b] of buffers.flat())gl.deleteBuffer(b)
  gl.deleteTexture(texture);gl.deleteProgram(pr);gl.deleteShader(vs);gl.deleteShader(fs)
  gl.getExtension('WEBGL_lose_context')?.loseContext()
 }}
}
// Dezelfde geometrie met een dieptebuffer voor browsers zonder WebGL.
function cpu11(canvas,atlas,geometry){
 const ctx=canvas.getContext('2d')
 const a=atlas.getContext('2d'),maps=[a.getImageData(0,0,2048,2048).data]
 let src=atlas
 for(let i=1;i<=4;i++){
  const mi=document.createElement('canvas'),s=2048>>i
  mi.width=mi.height=s
  const t=mi.getContext('2d')
  t.drawImage(src,0,0,s,s)
  maps.push(t.getImageData(0,0,s,s).data)
  src=mi
 }
 const buf=[1,canvas.clientWidth<480?.40625:.46875].map(r=>{
  const w=Math.round(canvas.width*r),h=Math.round(canvas.height*r)
  return {w,h,image:ctx.createImageData(w,h),depth:new Float32Array(w*h)}
 })
 let fast=false
 function draw(mode,m,moving){
  const {w,h,image,depth}=buf[Number(!!moving)]
  const out=image.data
  out.fill(0);depth.fill(-100)
  for(let pass=0;pass<3;pass++){
   const data=geometry[mode][pass]
   for(let b=0;b<data.length;b+=27){
    const x0=data[b],y0=data[b+1],z0=data[b+2],x1=data[b+9],y1=data[b+10],z1=data[b+11],x2=data[b+18],y2=data[b+19],z2=data[b+20]
    const X=w*(.5+m[0]*x0+m[1]*y0),Y=h*(.5-m[4]*x0-m[5]*y0-m[6]*z0-m[7]),Z=m[8]*x0+m[9]*y0+m[10]*z0
    const A=w*(.5+m[0]*x1+m[1]*y1),B=h*(.5-m[4]*x1-m[5]*y1-m[6]*z1-m[7]),C=m[8]*x1+m[9]*y1+m[10]*z1-Z
    const D=w*(.5+m[0]*x2+m[1]*y2),E=h*(.5-m[4]*x2-m[5]*y2-m[6]*z2-m[7]),F=m[8]*x2+m[9]*y2+m[10]*z2-Z
    const det=(A-X)*(E-Y)-(B-Y)*(D-X)
    if(Math.abs(det)<.015)continue
    const minX=Math.max(0,Math.ceil(Math.min(X,A,D)-.5)),maxX=Math.min(w-1,Math.floor(Math.max(X,A,D)-.5)),minY=Math.max(0,Math.ceil(Math.min(Y,B,E)-.5)),maxY=Math.min(h-1,Math.floor(Math.max(Y,B,E)-.5))
    const dx=(E-Y)/det,dy=(X-D)/det,ex=(Y-B)/det,ey=(A-X)/det
    const u=data[b+3],v=data[b+4],U=data[b+12]-u,V=data[b+13]-v,L=data[b+21]-u,M=data[b+22]-v
    const lvl=Math.min(4,Math.max(0,Math.floor(Math.log2(Math.max(1,Math.abs(U*dx+L*ex),Math.abs(V*dy+M*ey),Math.abs(U*dy+L*ey),Math.abs(V*dx+M*ex)))+.38)))
    const tx=maps[lvl],tw=2048>>lvl,r=255*data[b+5],g=255*data[b+6],bl=255*data[b+7],alpha=data[b+8]
    for(let j=minY;j<=maxY;j++){
     let s=(minX+.5-X)*dx+(j+.5-Y)*dy,t=(minX+.5-X)*ex+(j+.5-Y)*ey,k=j*w+minX
     for(let i=minX;i<=maxX;i++,s+=dx,t+=ex,k++){
      if(s<0||t<0||s+t>1)continue
      const dep=Z+C*s+F*t
      if(dep<depth[k])continue
      let rr=r,gg=g,bb=bl,op=alpha
      if(u!==2024){
       const f=4*(((v+s*V+t*M)>>lvl)*tw+((u+s*U+t*L)>>lvl))
       rr*=tx[f]/255;gg*=tx[f+1]/255;bb*=tx[f+2]/255;op*=tx[f+3]/255
      }
      const l=k*4
      if(pass!==2){
       if(op<.32)continue
       depth[k]=dep;out[l]=rr;out[l+1]=gg;out[l+2]=bb;out[l+3]=255
      }else if(op>0){
       const old=out[l+3]*(1-op)/255,newA=op+old
       out[l]=(rr*op+out[l]*old)/newA;out[l+1]=(gg*op+out[l+1]*old)/newA;out[l+2]=(bb*op+out[l+2]*old)/newA;out[l+3]=newA*255
      }
     }
    }
   }
  }
  if(fast!==!!moving){canvas.width=w;canvas.height=h;fast=!!moving}
  ctx.putImageData(image,0,0)
 }
 return {draw,release(){}}
}

const checks10=[
 // Plaats in de maquette (x,y,z), kijkrichting, aanbevolen beeldhoek
 ['Dak en aansluitingen','We bekijken de zichtbare dakbedekking en de aansluitingen rond de schoorsteen. We letten op verschoven pannen en sporen van insijpeling.',-3.42,-1.47,5.37,0,-13],
 ['Ramen en beglazing','We kijken naar het raamprofiel, de beglazing en de aansluiting met de muur. Vochtsporen rond een raam kunnen aanleiding geven tot verder onderzoek.',2.90,-3.69,1.58,0,17],
 ['Gevel en metselwerk','We letten op scheuren, verweerde voegen en verkleuringen. Bij opvallende scheuren geven we aan of een stabiliteitsingenieur nodig is.',.02,-3.625,4.35,0,-5],
 ['Isolatie en aanbouw','We bekijken waar de aanbouw aansluit op de woning. Zichtbare details, plannen en het EPC helpen ons inschatten wat al geïsoleerd is. Verborgen lagen blijven onzeker.',-1.68,-2.94,3.02,311,320],
 ['Dakgoten en afvoer','We volgen de zichtbare weg van het regenwater langs de goot en afvoerbuis. We letten op lekkages, losse aansluitingen en vochtsporen op de gevel.',4.91,3.69,3.29,142,146],
 ['Vocht en infiltratie','Bij de overgang van terras naar woning bekijken we het niveauverschil, de dorpels en mogelijke vochtsporen. Een zichtbare plek toont niet altijd de oorzaak.',-2.74,3.7,.52,180,193],
 ['Verwarming','We bekijken de aanwezige warmtebron en de zichtbare aansluitingen. We bespreken de ouderdom, het onderhoud en de beschikbare documenten.',-5.76,1.49,.77,270,249],
 ['Ventilatie','We gaan na hoe lucht wordt aan- en afgevoerd. We bekijken de zichtbare roosters en bespreken waar u condensatie of schimmel opmerkt.',5.13,.26,2.55,90,76],
 ['Sanitair en leidingen','We bekijken de zichtbare waterleidingen, afvoeren en aansluitingen. Onder een wastafel letten we bijvoorbeeld op leksporen en verkleuring.',3.45,-.66,1.01,null,30],
 ['Elektriciteit','We bekijken het verdeelbord, de zichtbare installatie en het beschikbare keuringsverslag. Een officiële elektrische keuring gebeurt door een keuringsorganisme.',-.39,-2,.94,null,66],
 ['Vloeren en ondergrond','We letten op niveauverschillen, scheuren en verzakkingen. Aan een drempel zien we soms iets van de vloeropbouw. We breken geen vloer open.',-2.01,-1.12,.25,null,-18],
 ['Muren en indeling','Welke ruimtes wilt u verbinden? We bekijken de indeling en wijzen mogelijke draagmuren aan. Voor een constructieve ingreep kan een stabiliteitsstudie nodig zijn.',1.47,1.08,1.41,null,-34],
 ['Keuken en afvoer','We kijken naar de bereikbare aansluitingen van spoelbak en toestellen. We vragen ook naar terugkerende verstoppingen en eerdere lekken.',-2.38,2.66,1.08,null,146]
]
const exterior10=checks10.findIndex(c=>c[5]===null)
export function mountHouse10(root,signal,source){
 const $=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)]
 const area=$('.orbit10'),group=$('.model10'),buttons=all('.point10'),menu=$('.readSel select'),reader=$('.reading10')
 const limits=[58,67,61,40,52,66,64,62]
 let model=$('.house10'),renderer=null,mode=0,chosen=0,angle=checks10[0][6],raf=0,drag=null,spinTo=angle,spinning=false
 const wrap=a=>mod8(a,360)
 const diff=(a,b)=>wrap(a-b+180)-180
 const visible=(i,deg)=>mode||Math.abs(diff(deg,checks10[i][5]))<=limits[i]
 let w=area.offsetWidth,h=area.offsetHeight
 function project(m){
  const shown=[]
  const order=[chosen,...buttons.map((_,i)=>i).filter(i=>i!==chosen)]
  for(const i of order){
   const b=buttons[i], [, ,x,y,z]=checks10[i]
   if((i>=exterior10)!==!!mode||!visible(i,angle)){b.hidden=true;continue}
   const xx=.5+m[0]*x+m[1]*y,yy=.5-m[4]*x-m[5]*y-m[6]*z-m[7]
   if(shown.some(([a,b])=>Math.hypot((a-xx)*w,(b-yy)*h)<(w<420?35:43))){b.hidden=true;continue}
   shown.push([xx,yy]);b.hidden=false
   b.style.transform='translate3d('+(xx*w)+'px,'+(yy*h)+'px,0) translate(-50%,-50%)'
  }
 }
 function paint(a,moving=false){
  angle=a
  const m=camera11(mode,a),deg=wrap(Math.round(a))
  area.setAttribute('aria-valuenow',deg)
  area.setAttribute('aria-valuetext',deg+' graden')
  if(!renderer)return
  renderer.draw(mode,m,moving)
  project(m)
 }
 function software(atlas){
  if(signal.aborted)return
  const replace=model.cloneNode(false)
  model.replaceWith(replace);model=replace
  renderer=cpu11(model,atlas,[geometry11(0),geometry11(1)])
  paint(angle)
 }
 function start(){
  if(signal.aborted)return
  const atlas=makeSite11(source)
  try {
   renderer=renderer11(model,atlas)
   paint(angle)
   model.addEventListener('webglcontextlost',()=>software(atlas),{once:true,signal})
  }catch(e){software(atlas)}
 }
 function stop(){
  cancelAnimationFrame(raf);raf=0;spinning=false
 }
 function turn(goal,manual=false){
  stop()
  const a=angle,d=diff(goal,a),start=performance.now(),duration=manual?515:Math.min(920,405+Math.abs(d)*3.25)
  spinTo=a+d
  if(reduced.matches||Math.abs(d)<.15){paint(spinTo);if(manual)alignVisible();return}
  spinning=true
  function step(now){
   const x=cap8((now-start)/duration)
   if(x>=1){
    raf=0;spinning=false;paint(spinTo)
    if(manual)alignVisible()
    return
   }
   paint(a+d*(1-Math.cos(x*Math.PI))*.5,true)
   raf=requestAnimationFrame(step)
  }
  raf=requestAnimationFrame(step)
 }
 function pick(i,rotate=true){
  chosen=mod8(i,checks10.length)
  const cp=checks10[chosen],next=Number(chosen>=exterior10)
  const change=next!==mode
  mode=next
  menu.value=String(chosen)
  $('.readSel h3').textContent=cp[0]
  $('#count10').textContent='Controlepunt '+two8(chosen+1)+' / '+checks10.length
  $('.reading10 .sr').textContent=cp[0]+'. '
  $('.reading10 p').textContent=cp[1]
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===chosen))
  all('[data-mode]').forEach((b,j)=>b.setAttribute('aria-pressed',j===mode))
  if(rotate&&!reduced.matches) $('.reading10 p').animate?.([{opacity:.25,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:270})
  if(change){
   stop();paint(cp[6]);spinTo=angle
   if(!reduced.matches)model.animate?.([{opacity:.35,scale:'.96'},{opacity:1,scale:'1'}],{duration:380,easing:'ease-out'})
  }else if(rotate)turn(cp[6])
  else paint(angle)
 }
 function alignVisible(){
  if(visible(chosen,angle))return
  const best=checks10.slice(0,exterior10).reduce((a,c,i)=>Math.abs(diff(angle,c[5]))<Math.abs(diff(angle,checks10[a][5]))?i:a,0)
  pick(best,false)
 }
 function showReading(i){
  if(i!=null)pick(i)
  if(innerWidth>760)return
  const space=innerHeight-reader.getBoundingClientRect().bottom
  if(space<0){
   const y=Math.min(16-space,Math.max(0,reader.getBoundingClientRect().top-84))
   if(y>0)window.scrollBy({top:y,behavior:reduced.matches?'instant':'smooth'})
  }
 }
 function rotateBy(dir){
  turn((spinning?spinTo:angle)+dir*44,true)
 }
 $('.read11').onclick=()=>showReading()
 buttons.forEach((b,i)=>b.onclick=()=>showReading(i))
 menu.onchange=()=>pick(+menu.value)
 all('[data-jump]').forEach(b=>b.onclick=()=>pick(chosen+Number(b.dataset.jump)))
 all('[data-mode]').forEach(b=>b.onclick=()=>{if(+b.dataset.mode!==mode)pick(+b.dataset.mode?exterior10:0)})
 all('[data-turn]').forEach(b=>b.onclick=()=>rotateBy(+b.dataset.turn))
 area.onkeydown=e=>{
  if(e.key==='Home'||e.key==='End'){e.preventDefault();turn(e.key==='Home'?0:180,true)}
  if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();rotateBy(['ArrowRight','ArrowUp'].includes(e.key)?1:-1)}
 }
 let follow=angle,prev=0
 function track(now){
  const dt=Math.max(1,Math.min(100,now-prev));prev=now
  const ease=reduced.matches?1:1-Math.exp(-dt/(drag?31:59))
  const a=angle+ease*(follow-angle)
  raf=0
  if(Math.abs(follow-a)>.037){
   paint(a,true);raf=requestAnimationFrame(track)
  }else{
   paint(follow,!!drag)
   if(!drag)alignVisible()
  }
 }
 const followPointer=()=>{
  if(raf)return
  prev=performance.now()-12;raf=requestAnimationFrame(track)
 }
 group.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||!e.target.closest('.orbit10,.point10'))return
  stop();follow=angle
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,a:angle,moved:false,last:e.timeStamp,speed:0}
 },{signal})
 group.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(!drag.moved){
   if(Math.max(Math.abs(dx),Math.abs(dy))<4)return
   if(Math.abs(dy)>Math.abs(dx)){drag=null;paint(angle);return}
   drag.moved=true;group.setPointerCapture(e.pointerId);group.classList.add('moving')
  }
  const next=drag.a-dx*187/Math.max(1,w)
  const dt=Math.max(5,e.timeStamp-drag.last)
  drag.speed+=(1-Math.exp(-dt/38))*((next-follow)/dt-drag.speed)
  drag.last=e.timeStamp
  follow=next
  followPointer()
 },{signal})
 const done=e=>{
  if(!drag||e.pointerId!==drag.id)return
  const last=drag;drag=null
  if(group.hasPointerCapture(e.pointerId))group.releasePointerCapture(e.pointerId)
  group.classList.remove('moving')
  if(!last.moved){paint(angle);return}
  if(!reduced.matches&&e.type==='pointerup'){
   follow+=Math.min(20,Math.max(-20,last.speed*73))*Math.exp(-Math.max(0,e.timeStamp-last.last)/55)
  }
  followPointer()
 }
 window.addEventListener('pointerup',done,{signal})
 window.addEventListener('pointercancel',done,{signal})
 group.addEventListener('lostpointercapture',e=>{if(e.target===group)done(e)},{signal})
 const resize=new ResizeObserver(()=>{
  w=area.offsetWidth;h=area.offsetHeight
  if(renderer)project(camera11(mode,angle))
 })
 resize.observe(area)
 signal.addEventListener('abort',()=>{stop();resize.disconnect();renderer?.release();renderer=null},{once:true})
 pick(0,false)
 if(source.complete&&source.naturalWidth)start()
 else source.addEventListener('load',start,{signal,once:true})
}

export {makeSite11,geometry11,interior11,camera11,renderer11,cpu11,checks10,exterior10}
