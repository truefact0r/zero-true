TZ.app={
 state:null,preview:null,playing:false,placement:null,keys:new Set(),stick:{x:0,y:0},target:null,
 prefs:{quality:'high',sound:true},audio:null,auto:0,
 init(){
  try{Object.assign(this.prefs,JSON.parse(TZ.save.pref('prefs','{}')))}catch{}
  this.preview=TZ.system.newGame();this.preview.seed=2049;TZ.world.reset(2049);
  TZ.render.init();TZ.ui.init();this.bind();requestAnimationFrame(t=>this.frame(t));
 },
 beep(freq=420){
  if(!(this.state?.settings.sound??this.prefs.sound))return;
  try{
   const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
   this.audio=this.audio||new A();if(this.audio.state==='suspended')this.audio.resume();
   const o=this.audio.createOscillator(),g=this.audio.createGain(),n=this.audio.currentTime;
   o.type='triangle';o.frequency.setValueAtTime(freq,n);g.gain.setValueAtTime(.035,n);g.gain.exponentialRampToValueAtTime(.001,n+.08);
   o.connect(g);g.connect(this.audio.destination);o.start(n);o.stop(n+.09);
  }catch{}
 },
 start(){
  this.state=TZ.system.newGame();this.state.settings={...this.prefs};this.playing=true;this.auto=0;this.placement=null;this.target=null;
  TZ.render.resize();
  TZ.ui.selected=-1;TZ.ui.filter='all';TZ.ui.hudKey='';TZ.ui.page=null;TZ.ui.render();TZ.ui.hud();this.beep(520);
 },
 load(i){
  const e=TZ.save.read(i);if(!e){TZ.ui.notify('badrestore');return}
  this.state=e.state;TZ.world.reset(this.state.seed);this.playing=true;this.placement=null;this.target=null;this.auto=0;
  this.prefs={...this.state.settings};TZ.save.setPref('prefs',JSON.stringify(this.prefs));
  TZ.render.resize();
  TZ.ui.hudKey='';TZ.ui.page=null;TZ.ui.render();TZ.ui.hud();this.beep(520);
 },
 title(){
  if(this.playing)TZ.save.write(0,this.state);
  this.playing=false;this.state=null;this.placement=null;this.target=null;this.keys.clear();
  this.preview=TZ.system.newGame();this.preview.seed=2049;TZ.world.reset(2049);
  TZ.ui.open('landing');
 },
 result(r){TZ.ui.notify(r);TZ.ui.hud()},
 interact(){
  if(!this.playing||TZ.ui.page||this.placement)return;
  const s=this.state,o=TZ.world.near(s);if(!o){TZ.ui.notify('noitem');return}
  if(o.type==='storage'||o.type==='fridge'){
   if(o.type==='fridge'&&!o.powered){TZ.ui.notify('unpowered');return}
   TZ.ui.storageIndex=s.buildings.indexOf(o);TZ.ui.open('storage');return
  }
  if(o.type==='entrance'){
   s.interiorReturn={x:o.x,y:o.y+2};s.player.x=10012;s.player.y=10013;this.target=null;this.result('entered');return
  }
  if(o.type==='exit'&&s.interiorReturn){
   Object.assign(s.player,s.interiorReturn);s.interiorReturn=null;this.target=null;this.result('exited');return
  }
  if(o.type==='bed'){TZ.ui.open('bed');return}
  if(o.type==='radio'){
   if(!o.powered){TZ.ui.notify('unpowered');return}
   if(s.flags.ending){TZ.ui.open('ending');return}
   if(!s.flags.station||s.logs.length<3){TZ.ui.notify('researchhint');return}
   s.flags.restored=true;TZ.ui.open('radio');return;
  }
  if(o.type==='drop'){
   const d=s.drops.find(d=>d.id===o.dropId);
   if(d&&TZ.system.add(s,d.item,d.n)){s.drops=s.drops.filter(a=>a!==d);this.result('gathered')}else this.result('full');
   return;
  }
  if(TZ.buildings[o.type]){
   if(o.type==='generator'||o.type==='fridge'){TZ.ui.notify(o.powered?'powered':'unpowered');return}
   return;
  }
  const before=Object.fromEntries(Object.keys(TZ.items).map(k=>[k,TZ.system.count(s,k)]));
  const r=TZ.system.gather(s,o);
  if(r==='gathered'){
   const gains=Object.keys(TZ.items).map(k=>[k,TZ.system.count(s,k)-before[k]]).filter(a=>a[1]>0);
   TZ.ui.notify(TZ.ui.t('gathered')+' · '+gains.map(([k,n])=>TZ.ui.t(k)+' +'+n).join(' · '));
  }else TZ.ui.notify(r);
  this.beep(580);TZ.ui.hud();
 },
 mode(type){
  if(!this.playing)return;
  const p=this.state.player;this.placement={type,rot:0,point:{x:Math.round(p.x+2),y:Math.round(p.y)},valid:false};
  this.target=null;TZ.ui.close();TZ.ui.notify(type==='remove'?'removehint':type==='upgrade'?'upgradehint':'buildhint');
 },
 point(e){
  const q=TZ.render.screenToWorld(e.clientX,e.clientY);return {x:Math.round(q.x),y:Math.round(q.y)};
 },
 updatePlacement(q){
  if(!this.placement)return;
  const m=this.placement;m.point=q;
  m.valid=['remove','upgrade'].includes(m.type)?this.state.buildings.some(b=>b.x===q.x&&b.y===q.y&&Math.hypot(b.x-this.state.player.x,b.y-this.state.player.y)<6):
   TZ.system.validBuild(this.state,m.type,q.x,q.y);
 },
 place(q){
  const m=this.placement,s=this.state;if(!m)return;this.updatePlacement(q);
  if(!m.valid){TZ.ui.notify('blocked');return}
  let r;
  if(['remove','upgrade'].includes(m.type)){
   const b=s.buildings.filter(b=>b.x===q.x&&b.y===q.y).sort((a,b)=>TZ.buildings[b.type].layer-TZ.buildings[a.type].layer)[0];
   r=m.type==='remove'?TZ.system.dismantle(s,b):TZ.system.upgrade(s,b);
  }else r=TZ.system.build(s,m.type,q.x,q.y,m.rot);
  TZ.ui.notify(r);this.beep();if(r==='done'&&(!TZ.system.canPay(s,TZ.buildings[m.type]?.cost||{})||['remove','upgrade'].includes(m.type)))this.placement=null;
  TZ.ui.hud();
 },
 quick(i){
  const s=this.state;if(!s)return;const id=s.quick[i];this.result(TZ.system.use(s,id));this.beep();
 },
 action(a,v){
  const u=TZ.ui,s=this.state;this.beep(360);
  switch(a){
   case 'lang':u.setLang(v);break;
   case 'new':if(this.playing)u.ask('confirmnew',()=>this.start());else this.start();break;
   case 'open':u.open(v);break;
   case 'menu':if(this.placement){this.placement=null;break}u.open('menu');break;
   case 'close':u.close();break;
   case 'title':this.title();break;
   case 'confirmYes':{const f=u.confirmAction;u.confirmAction=null;if(f)f();break}
   case 'confirmNo':u.page=u.previous;u.render();break;
   case 'quality':this.prefs.quality=v;if(s)s.settings.quality=v;TZ.save.setPref('prefs',JSON.stringify(this.prefs));TZ.render.resize();u.render();break;
   case 'sound':this.prefs.sound=v==='on';if(s)s.settings.sound=this.prefs.sound;TZ.save.setPref('prefs',JSON.stringify(this.prefs));u.render();break;
   case 'saveSlot':this.result(TZ.save.write(+v,s)?'saved':'saveerror');u.render();break;
   case 'loadSlot':if(this.playing)u.ask('confirmload',()=>this.load(+v));else this.load(+v);break;
   case 'filter':u.filter=v;u.selected=-1;u.assign=false;u.render();break;
   case 'selectItem':u.selected=+v;u.assign=false;u.render();break;
   case 'useItem':{const item=s.inv[+v];if(item)this.result(TZ.system.use(s,item.id));u.selected=-1;u.render();break}
   case 'split':{
    const item=s.inv[+v];if(item&&item.n>=2&&s.inv.length<32){const n=Math.floor(item.n/2);item.n-=n;s.inv.push({id:item.id,n})}
    u.render();break
   }
   case 'merge':{
    const old=s.inv;s.inv=[];for(const item of old)TZ.system.add(s,item.id,item.n);u.selected=-1;u.render();break
   }
   case 'assign':u.selected=+v;u.assign=true;u.render();break;
   case 'assignSlot':if(s.inv[u.selected])s.quick[+v]=s.inv[u.selected].id;u.assign=false;u.render();u.hud();break;
   case 'drop':{
    const item=s.inv[+v];if(item){const id=item.id;TZ.system.take(s,id,1);s.drops.push({id:'d'+Date.now()+Math.random(),item:id,n:1,x:s.player.x,y:s.player.y})}
    u.selected=-1;u.render();u.hud();break
   }
   case 'craftItem':this.result(TZ.system.craft(s,v));u.render();break;
   case 'researchTech':this.result(TZ.system.research(s,v));u.render();break;
   case 'buildMode':this.mode(v);break;
   case 'rotate':if(this.placement)this.placement.rot=(this.placement.rot+1)%4;break;
   case 'cancelPlacement':this.placement=null;u.hud();break;
   case 'claim':{
    const q=TZ.sidequests[v];s.sideDone=s.sideDone||{};
    if(q&&!s.sideDone[v]&&q.test(s)){s.sideDone[v]=true;s.insight+=2;this.result('done');u.render()}
    break
   }
   case 'quick':if(!u.page)this.quick(+v);break;
   case 'interact':this.interact();break;
   case 'ending':s.flags.ending=+v;u.open('ending');TZ.save.write(0,s);break;
   case 'recover':{
    const p=s.player;
    for(const item of s.inv)s.drops.push({id:'d'+Date.now()+Math.random(),item:item.id,n:item.n,x:p.x,y:p.y});
    s.inv=[];s.equipped=null;s.coatEquipped=false;s.interiorReturn=null;
    Object.assign(p,{x:0,y:1,health:65,hunger:60,thirst:60,energy:65,fatigue:30,temperature:36.7});
    s.flags.deaths=(s.flags.deaths||0)+1;this.target=null;u.close();u.hud();TZ.save.write(0,s);break
   }
   case 'listen':{
    if('speechSynthesis' in window){
     speechSynthesis.cancel();const msg=new SpeechSynthesisUtterance(u.t(v));msg.lang=u.lang==='ru'?'ru-RU':'en-US';speechSynthesis.speak(msg);
    }else this.beep(640);
    break
   }
   case 'rest':case 'sleep':{
    const d=a==='sleep'?(720-s.time%720+180)%720:60;
    for(let n=0;n<d;n+=5)TZ.system.tick(s,Math.min(5,d-n));
    s.player.energy=Math.min(100,s.player.energy+(a==='sleep'?75:25));
    s.player.fatigue=Math.max(0,s.player.fatigue-(a==='sleep'?65:15));
    s.player.health=Math.min(100,s.player.health+(a==='sleep'?15:3));u.close();u.hud();break
   }
   case 'deposit':{
    const b=s.buildings[u.storageIndex],item=s.inv[+v];if(b&&item&&b.store.length<32){
     const id=item.id,entry=b.store.find(a=>a.id===id&&a.n<50);if(entry)entry.n++;else b.store.push({id,n:1});TZ.system.take(s,id,1);
    }u.render();break
   }
   case 'withdraw':{
    const b=s.buildings[u.storageIndex],item=b?.store[+v];if(item&&TZ.system.add(s,item.id,1)){if(!--item.n)b.store.splice(+v,1)}else if(item)u.notify('full');
    u.render();break
   }
  }
 },
 bind(){
  addEventListener('resize',()=>TZ.render.resize());
  document.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(b&&!b.disabled)this.action(b.dataset.action,b.dataset.val||'')});
  const keys={KeyI:'inventory',KeyC:'craft',KeyB:'build',KeyM:'map',KeyJ:'journal',KeyT:'tech'};
  addEventListener('keydown',e=>{
   if(TZ.ui.page==='death')return;
   if(e.code==='Escape'){e.preventDefault();if(this.placement&&!TZ.ui.page)this.placement=null;else if(TZ.ui.page==='landing')return;else if(TZ.ui.page)TZ.ui.close();else if(this.playing)TZ.ui.open('menu');return}
   if(!this.playing||TZ.ui.page)return;
   if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();
   this.keys.add(e.code);if(e.repeat)return;
   if(keys[e.code]){this.keys.clear();TZ.ui.open(keys[e.code]);return}
   if(e.code==='KeyE')this.interact();
   if(/^Digit[1-5]$/.test(e.code))this.quick(+e.code.slice(-1)-1);
   if(this.placement&&e.code==='KeyR')this.placement.rot=(this.placement.rot+1)%4;
   if(e.code==='KeyX')this.mode('remove');
   if(e.code==='KeyU')this.mode('upgrade');
  });
  addEventListener('keyup',e=>this.keys.delete(e.code));
  addEventListener('blur',()=>{this.keys.clear();this.stick={x:0,y:0};this.target=null});
  const c=TZ.render.canvas;
  c.addEventListener('pointermove',e=>{if(this.placement)this.updatePlacement(this.point(e))});
  c.addEventListener('pointerdown',e=>{
   if(!this.playing||TZ.ui.page)return;
   const q=this.point(e);if(this.placement)this.place(q);
   else this.target={x:q.x,y:q.y};
  });
  const stick=document.getElementById('stick'),knob=stick.querySelector('i');
  const move=e=>{
   const r=stick.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,l=Math.max(1,Math.hypot(dx,dy)/(r.width*.34));
   this.stick={x:dx/l/(r.width*.34),y:dy/l/(r.width*.34)};knob.style.transform='translate('+dx/l+'px,'+dy/l+'px)';this.target=null;
  };
  stick.addEventListener('pointerdown',e=>{stick.setPointerCapture(e.pointerId);move(e)});
  stick.addEventListener('pointermove',e=>{if(stick.hasPointerCapture(e.pointerId))move(e)});
  const stop=()=>{this.stick={x:0,y:0};knob.style.transform=''};
  stick.addEventListener('pointerup',stop);stick.addEventListener('pointercancel',stop);
  let drag=-1;
  document.addEventListener('dragstart',e=>{const b=e.target.closest('[data-drag]');if(b){drag=+b.dataset.drag;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(drag))}});
  document.addEventListener('dragover',e=>{if(drag>=0&&e.target.closest('[data-drag]'))e.preventDefault()});
  document.addEventListener('drop',e=>{
   const b=e.target.closest('[data-drag]');if(drag>=0&&b&&this.state){
    e.preventDefault();const dst=+b.dataset.drag,inv=this.state.inv;
    if(inv[drag]&&inv[dst]){if(inv[drag].id===inv[dst].id&&drag!==dst){const n=Math.min(inv[drag].n,50-inv[dst].n);inv[dst].n+=n;inv[drag].n-=n;if(!inv[drag].n)inv.splice(drag,1)}
     else [inv[drag],inv[dst]]=[inv[dst],inv[drag]];TZ.ui.selected=-1;TZ.ui.render()}
   }drag=-1;
  });
  document.addEventListener('dragend',()=>drag=-1);
  addEventListener('beforeunload',()=>{if(this.playing)TZ.save.write(0,this.state)});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&this.playing)TZ.save.write(0,this.state)});
 },
 move(s,dt){
  const k=this.keys,p=s.player;
  let x=(k.has('KeyD')||k.has('ArrowRight')?1:0)-(k.has('KeyA')||k.has('ArrowLeft')?1:0)+this.stick.x;
  let y=(k.has('KeyS')||k.has('ArrowDown')?1:0)-(k.has('KeyW')||k.has('ArrowUp')?1:0)+this.stick.y;
  if(x||y)this.target=null;
  else if(this.target){x=this.target.x-p.x;y=this.target.y-p.y;if(Math.hypot(x,y)<.2){this.target=null;x=y=0}}
  const len=Math.hypot(x,y);p.moving=false;if(!len)return;
  const speed=(p.energy<15?1.15:2.8)*(p.fatigue>75?.8:1)*Math.min(1,len)*dt;
  x=x/len*speed;y=y/len*speed;
  if(!TZ.world.blocked(p.x+x,p.y,s)){p.x+=x;p.moving=true}
  if(!TZ.world.blocked(p.x,p.y+y,s)){p.y+=y;p.moving=true}
  if(!p.moving&&this.target)this.target=null;
 },
 frame(now){
  const dt=Math.min(.05,Math.max(0,(now-(this.last||now))/1000));this.last=now;
  if(this.playing&&this.state&&!TZ.ui.page&&!document.hidden){
   this.move(this.state,dt);TZ.system.tick(this.state,dt);this.auto+=dt;
   if(this.state.event&&this.state.event.id!==this.lastEvent){
    this.lastEvent=this.state.event.id;TZ.ui.notify('cachehint');
   }
   if(this.state.player.health<=0){this.target=null;this.keys.clear();TZ.ui.open('death')}
   if(this.auto>45){TZ.save.write(0,this.state);this.auto=0}
  }else if(this.state)this.state.player.moving=false;
  const s=this.playing?this.state:this.preview;
  TZ.render.draw(s,!this.playing,now/1000,this.placement);
  this.hudClock=(this.hudClock||0)+dt;
  if(this.playing&&this.hudClock>.25){TZ.ui.hud();this.hudClock=0}
  requestAnimationFrame(t=>this.frame(t));
 }
};
TZ.app.init();
