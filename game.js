'use strict'
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d'),panel=document.querySelector('section'),card=document.querySelector('article')
const sprites=new Image()
sprites.src='pieces.webp'
const W=450,H=860,mid=430,wall=26,topLine=143,bottomLine=731,R=39,r=25
const players=[{},{}],p={},rings=[],bets=['1.000','5.000','10.000']
let score=[0,0],bet=0,mode='menu',delay=0,server=0,shake=0
const pair=(a,b)=>a+'<small lang="en">'+b+'</small>'
const question=i=>'<h2>'+pair('Người chơi '+(i+1),'Player '+(i+1)+' · '+(i?'TOURIST':'VIET'))+'</h2><hr>'
function dialog(i,body,actions){
 mode='menu'
 panel.hidden=false
 card.style.transform=i?'rotate(180deg)':''
 card.innerHTML=body
 for(const [label,fn,n] of actions){
  const el=document.createElement('button')
  if(n!=null){el.className='money';el.style.setProperty('--y',['1%','50.5%','99%'][n]);el.ariaLabel=bets[n]+' ₫'}
  else el.innerHTML=label
  el.onclick=fn
  card.append(el)
 }
}
function home(){
 dialog(0,'<header>Viet vs Tourist</header><h1>VOI CHIẾN</h1><small>Elephant Fight</small>'+question(0)+pair('Bạn cược bao nhiêu?','How much will you bet?'),bets.map((v,n)=>[v,()=>confirmBet(n),n]))
 card.insertAdjacentHTML('beforeend','<footer>'+pair('Cược tượng trưng · 7 điểm','Play money · First to 7')+'</footer>')
}
function confirmBet(n){
 bet=n
 dialog(1,question(1)+pair('Bạn có đồng ý không?','Do you agree?')+'<div class="money" style="margin-top:.6em;--y:'+['1%','50.5%','99%'][n]+'"></div>',[
 [pair('Đồng ý','Yes'),start],[pair('Không, tôi bỏ cuộc','No, I give up'),home]])
}
function finish(loser){
 dialog(loser,question(loser)+pair('Bạn đã thua!','You lost!'),[
 [pair('Phục thù','Rematch'),()=>dialog(1-loser,question(1-loser)+pair('Chơi lại nhé?','Play again?')+'<h2>'+bets[bet]+' ₫</h2>',[
 [pair('Đồng ý','OK'),start],[pair('Không, tôi lấy tiền',"No, I'll take the money"),home]])],
 [pair('Không sao','No worries'),home]])
}
function start(){
 score=[0,0];panel.hidden=true;serve(Math.random()<.5?0:1)
}
function serve(i){
 server=i;mode='ready';delay=1.5;rings.length=0
 players.forEach((a,j)=>Object.assign(a,{x:225,y:j?246:623,tx:225,ty:j?246:623,id:null}))
 Object.assign(p,{x:225,y:mid,vx:0,vy:0,angle:0,spin:0})
}
const clamp=(v,min,max)=>Math.max(min,Math.min(v,max))
function control(e){
 if(mode!=='play'&&mode!=='ready')return
 const rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.left)*W/rect.width,y=(e.clientY-rect.top)*H/rect.height
 const i=e.type==='pointerdown'?Number(y<mid):players.findIndex(a=>a.id===e.pointerId)
 const a=players[i]
 if(!a)return
 if(e.type==='pointerdown'){
  if(a.id!=null)return
  a.id=e.pointerId;canvas.setPointerCapture(a.id)
  a.offset=Math.hypot(a.x-x,a.y-y)<R?0:i?36:-36
 }
 a.tx=clamp(x,wall+R,W-wall-R)
 a.ty=clamp(y+a.offset,i?topLine+R:mid+R,i?mid-R:bottomLine-R)
}
canvas.onpointerdown=canvas.onpointermove=control
canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>{
 for(const a of players)if(a.id===e.pointerId)a.id=null
}
window.onblur=()=>players.forEach(a=>a.id=null)
function splash(x,y){rings.push({x,y,t:0})}
function hit(x,y,size,vx=0,vy=0){
 const dx=p.x-x,dy=(p.y-y)/ratio,d=Math.hypot(dx,dy)
 if(d>=size+r)return
 const nx=d?dx/d:1,ny=d?dy/d:0
 p.x=x+nx*(size+r);p.y=y+ny*(size+r)*ratio
 const approach=(p.vx-vx)*nx+(p.vy-vy)*ny/ratio
 if(approach<0){
  p.vx-=1.92*approach*nx;p.vy-=1.92*approach*ny*ratio
  p.spin=clamp(((vx-p.vx)*ny-(vy-p.vy)*nx)/80,-9,9)
  if(approach< -80)splash(p.x-r*nx,p.y-r*ny)
 }
}
function step(dt){
 if(mode==='menu')return
 for(let j=rings.length-1;j>=0;j--)if((rings[j].t+=dt)>.42)rings.splice(j,1)
 if(mode==='goal'){
  if((delay-=dt)<=0)score[1-server]===7?finish(server):serve(server)
  return
 }
 if(mode==='ready'){
  if((delay-=dt)>0)return
  mode='play';p.vy=server?-300:300;p.vx=(Math.random()-.5)*240
 }
 p.x+=p.vx*dt;p.y+=p.vy*dt;p.angle+=p.spin*dt;p.spin*=1-.8*dt
 for(const a of players){
  const dx=a.tx-a.x,dy=a.ty-a.y,f=Math.min(1,1500*dt/(Math.hypot(dx,dy)||1))
  a.x+=dx*f;a.y+=dy*f
  hit(a.x,a.y,R,dx*f/dt,dy*f/dt)
 }
 for(const y of [topLine,bottomLine])for(const x of [117,333])hit(x,y,7)
 if(p.x<wall+r||p.x>W-wall-r){
  p.x=clamp(p.x,wall+r,W-wall-r);p.vx=(p.x<225?1:-1)*Math.abs(p.vx)*.97
 }
 if(p.x<=117||p.x>=333){
  if(p.y<topLine+r*ratio){p.y=topLine+r*ratio;p.vy=Math.abs(p.vy)}
  if(p.y>bottomLine-r*ratio){p.y=bottomLine-r*ratio;p.vy=-Math.abs(p.vy)}
 }else if(p.y<topLine-6||p.y>bottomLine+6){
  server=Number(p.y<mid);score[1-server]++;mode='goal';delay=1.0;shake=performance.now();splash(p.x,p.y)
 }
 const speed=Math.hypot(p.vx,p.vy)
 if(speed<1){p.vy=p.y<mid?220:-220;return}
 const k=clamp(speed*(1-.16*dt),210,1280)/speed
 p.vx*=k;p.vy*=k
 if(Math.abs(p.vy)<24)p.vy=p.y<mid?70:-70
}
let ratio=1;function resize(){ratio=canvas.clientWidth*H/(canvas.clientHeight*W)}resize();window.addEventListener("resize",resize)
const c=ctx,TAU=2*Math.PI
function circle(x,y,r,fill,stroke){
 c.beginPath();c.ellipse(x,y,r,r*ratio,0,0,TAU)
 if(fill){c.fillStyle=fill;c.fill()}
 if(stroke){c.strokeStyle=stroke;c.stroke()}
}
function draw(time){
 c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,W,H)
 if(mode==='menu'||!sprites.naturalWidth)return
 c.lineWidth=2.4;c.setLineDash([13,9]);c.strokeStyle='#fff6d9bc'
 c.beginPath();c.moveTo(wall,mid);c.lineTo(W-wall,mid);c.stroke();c.setLineDash([])
 circle(225,mid,67,null,'#fff6d9bc')
 for(let i=0;i<2;i++)for(let j=0;j<7;j++){
  c.save();c.translate(i?21:429,i?194+30*j:677-30*j)
  c.globalAlpha=j<score[i]?1:.47
  circle(0,0,11.5,j<score[i]?'#c41c0b':'#64261f','#4c240b')
  c.fillStyle='#ffe059';c.font='bold 18px sans-serif';c.textAlign='center';c.fillText('★',0,6);c.restore()
 }
 for(const a of rings)circle(a.x,a.y,7+a.t*105,null,'rgba(246,255,222,'+(.75-a.t*1.75)+')')
 for(let i=0;i<2;i++){
  const a=players[i]
  c.save();c.translate(a.x,a.y);c.rotate(i?0:Math.PI)
  circle(0,0,41+Math.sin(time/320)*2,null,'#faffef55')
  c.shadowColor='#10211eb0';c.shadowBlur=6;c.shadowOffsetY=6
  c.drawImage(sprites,i?883:202,85,408,545,-38,-44*ratio,76,92*ratio);c.restore()
 }
 c.save();c.translate(p.x,p.y);c.scale(1,ratio);c.rotate(p.angle);c.shadowColor='#10211ebb';c.shadowBlur=5;c.shadowOffsetY=6
 c.drawImage(sprites,1525,126,468,472,-r,-r,2*r,2*r);c.restore()
 if(mode==='goal'&&time-shake<320){
  const y=server?64:728
  c.drawImage(document.getElementById('lake'),214,y*2,482,172,106+Math.sin(time/12)*3,y,238,86)
 }
 if(mode==='ready'||mode==='goal'){
  for(const side of [1,-1]){
   c.save();c.translate(225,mid+side*111);if(side<0)c.rotate(Math.PI)
   c.textAlign='center';c.fillStyle='#fff3cc';c.shadowColor='#132d24';c.shadowBlur=5
   c.font='bold 24px system-ui';c.fillText(mode==='goal'?score[side>0?0:1]+' – '+score[side>0?1:0]:Math.ceil(delay*2),0,0)
   c.restore()
  }
 }
}
let last=0
function frame(t){
 let delta=Math.min(.05,(t-last)/1000);last=t
 while(delta>0){let dt=Math.min(delta,1/240);step(dt);delta-=dt}
 draw(t);requestAnimationFrame(frame)
}
home();requestAnimationFrame(frame)
if('serviceWorker' in navigator && location.protocol!=='file:'){
 navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{
  const info=document.createElement('aside')
  info.style.cssText='position:fixed;bottom:max(6px,env(safe-area-inset-bottom));left:0;right:0;text-align:center;color:white;font-size:12px;pointer-events:none;text-shadow:0 1px 4px black'
  info.innerHTML='✓ Sẵn sàng ngoại tuyến<small>Offline ready</small>'
  panel.append(info)
 }).catch(console.error)
}
