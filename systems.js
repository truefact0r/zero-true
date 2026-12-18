TZ.system={
 newGame(){
  const seed=(Date.now()%2147483647)|0;
  const s={version:1,seed,time:180,player:{x:0,y:1,moving:false,health:100,hunger:92,thirst:94,energy:94,fatigue:8,temperature:36.7},
   inv:[],quick:['berries','waterBottle','bandage','kit','tea'],equipped:null,coatEquipped:false,buildings:[],drops:[],depleted:{},explored:{},
   tech:['basic'],insight:0,xp:{survival:0,construction:0,explore:0,crafting:0},flags:{},logs:[],weather:'clear',
   weatherUntil:100,eventNext:360,settings:{quality:'high',sound:true},animals:[],animalTick:0,powerTick:0,survivalTick:0};
  this.add(s,'wood',6);this.add(s,'stone',4);this.add(s,'fiber',3);this.add(s,'berries',3);this.add(s,'waterBottle',2);
  TZ.world.reset(seed);TZ.world.discover(s);return s;
 },
 count(s,id){return s.inv.reduce((n,a)=>n+(a.id===id?a.n:0),0)},
 add(s,id,n=1){
  if(!TZ.items[id]||n<1)return false;
  let room=s.inv.reduce((v,a)=>v+(a.id===id?50-a.n:0),0)+(32-s.inv.length)*50;
  if(room<n)return false;
  for(const a of s.inv)if(a.id===id&&a.n<50){const k=Math.min(50-a.n,n);a.n+=k;n-=k;if(!n)return true}
  while(n){const k=Math.min(50,n);s.inv.push({id,n:k});n-=k}return true;
 },
 take(s,id,n=1){
  if(this.count(s,id)<n)return false;
  for(let i=s.inv.length-1;i>=0&&n;i--)if(s.inv[i].id===id){
   const k=Math.min(n,s.inv[i].n);s.inv[i].n-=k;n-=k;if(!s.inv[i].n)s.inv.splice(i,1);
  }
  if(!this.count(s,id)){if(id==='kit')s.equipped=null;if(id==='coat')s.coatEquipped=false}
  return true;
 },
 canPay(s,cost){return Object.entries(cost).every(([id,n])=>this.count(s,id)>=n)},
 pay(s,cost){if(!this.canPay(s,cost))return false;for(const [id,n] of Object.entries(cost))this.take(s,id,n);return true},
 station(s,type){return s.buildings.some(b=>b.type===type&&Math.hypot(b.x-s.player.x,b.y-s.player.y)<4)},
 craft(s,id){
  const r=TZ.recipes[id];if(!r||!s.tech.includes(r.tech))return 'locked';
  if(r.station&&!this.station(s,r.station))return 'requires';
  if(!this.pay(s,r.cost))return 'missing';
  const amount=(r.amount||1)+(s.xp.crafting>=12&&r.amount?1:0);
  if(!this.add(s,id,amount)){for(const [k,n] of Object.entries(r.cost))this.add(s,k,n);return 'full'}
  s.xp.crafting+=2;s.made=s.made||{};s.made[id]=true;return 'done';
 },
 use(s,id){
  const p=s.player;if(!this.count(s,id))return 'noitem';
  const effects={berries:{hunger:9},mushroom:{hunger:7},waterBottle:{thirst:30},meal:{hunger:35,energy:10},tea:{energy:12,temperature:0.4},bandage:{health:25}};
  if(id==='coat'){s.coatEquipped=!s.coatEquipped;return 'done'}
  if(id==='kit'){s.equipped=s.equipped==='kit'?null:'kit';return 'done'}
  if(!effects[id])return 'noitem';
  this.take(s,id);for(const [k,v] of Object.entries(effects[id]))p[k]=Math.min(k==='temperature'?38:100,p[k]+v);
  return 'done';
 },
 gather(s,o){
  if(o.type==='cache'&&s.event){
   const old=s.inv.map(a=>({...a}));
   for(const [id,n] of Object.entries({waterBottle:2,parts:2,wire:2,berries:3})){
    if(!this.add(s,id,n)){s.inv=old;return 'full'}
   }
   s.event=null;s.xp.explore+=3;return 'gathered';
  }
  if(o.type==='station'){
   if(!s.flags.station){s.flags.station=true;s.insight+=2;s.logs.push('log0');s.xp.explore+=5;return 'foundrecord'}
   return 'signal';
  }
  if(o.type==='site'||o.type==='terminal'){
   if(s.flags[o.id])return 'collected';
   const before=s.inv.map(a=>({...a}));
   for(const id of ['iron','copper','coal','aluminum','wire','parts','chip','rare']){
    if(TZ.hash(o.x,o.y,id.length+s.seed)>.3&&!this.add(s,id,2)){s.inv=before;return 'full'}
   }
   const idx=1+(s.logs.filter(k=>k!=='log0').length%3);
   s.flags[o.id]=true;s.logs.push('log'+idx);s.insight+=3;s.xp.explore+=8;
   s.depleted[o.id]=1e20;return 'foundrecord';
  }
  const map={tree:{wood:3,fiber:1},rock:{stone:3,iron:1},berrybush:{berries:3,fiber:1},
   herbs:{herb:2,fiber:2,mushroom:1},claypit:{clay:3,stone:1},spring:{rawWater:4},
   scrap:{iron:2,copper:2,aluminum:1,coal:2,wire:2,parts:2,cell:1}};
  const loot=map[o.type];if(!loot)return 'noitem';
  const before=s.inv.map(a=>({...a})),mult=s.equipped==='kit'?1.5:1;
  for(const [id,n] of Object.entries(loot))if(!this.add(s,id,Math.ceil(n*mult)+(s.xp.survival>=10?1:0))){s.inv=before;return 'full'}
  s.depleted[o.id]=s.time+180;s.flags.gather=(s.flags.gather||0)+1;s.xp.survival+=1;
  if(s.flags.gather%4===0)s.insight++;
  return 'gathered';
 },
 validBuild(s,type,x,y){
  const b=TZ.buildings[type];if(!b||!s.tech.includes(b.tech)||Math.hypot(x-s.player.x,y-s.player.y)>5)return false;
  if(TZ.world.biome(x,y)==='water'||TZ.world.interiorWall(x,y))return false;
  if(b.layer===2&&Math.hypot(x-s.player.x,y-s.player.y)<.7)return false;
  if(s.buildings.some(o=>o.x===x&&o.y===y&&TZ.buildings[o.type].layer===b.layer))return false;
  return !TZ.world.around(x,y,1).some(o=>TZ.world.live(o,s)&&Math.hypot(o.x-x,o.y-y)<(o.type==='station'?4:1));
 },
 build(s,type,x,y,rot=0){
  if(!this.validBuild(s,type,x,y))return 'blocked';
  if(!this.pay(s,TZ.buildings[type].cost))return 'missing';
  s.buildings.push({id:'b'+Date.now()+Math.random(),type,x,y,rot,level:1,charge:0,fuel:0,store:[]});
  s.flags.built=s.flags.built||{};s.flags.built[type]=true;s.xp.construction+=3;return 'done';
 },
 dismantle(s,b){
  const inv=s.inv.map(a=>({...a}));
  for(const [id,n] of Object.entries(TZ.buildings[b.type].cost))if(!this.add(s,id,Math.ceil(n/2))){s.inv=inv;return 'full'}
  for(const a of b.store||[])if(!this.add(s,a.id,a.n)){s.inv=inv;return 'full'}
  s.buildings=s.buildings.filter(o=>o!==b);return 'done';
 },
 upgrade(s,b){
  if(b.level>=3)return 'locked';
  const cost=Object.fromEntries(Object.entries(TZ.buildings[b.type].cost).map(([k,n])=>[k,Math.max(1,Math.ceil(n/2)-(s.xp.construction>=10?1:0))]));
  if(!this.pay(s,cost))return 'missing';b.level++;s.xp.construction+=2;return 'done';
 },
 research(s,id){
  const t=TZ.techs[id];if(!t||s.tech.includes(id)||!s.tech.includes(t.parent))return 'locked';
  if(s.insight<t.cost)return 'missing';s.insight-=t.cost;s.tech.push(id);return 'newtech';
 },
 light(time){return .52+.48*Math.cos(((time%720)/720-.5)*Math.PI*2)},
 electricity(s,dt){
  const nodes=s.buildings.filter(b=>{const t=TZ.buildings[b.type];return t.source||t.draw||t.capacity||b.type==='cable'});
  const seen=new Set();
  for(const b of nodes)b.powered=false;
  for(const root of nodes){
   if(seen.has(root))continue;
   const group=[root];seen.add(root);
   for(let i=0;i<group.length;i++)for(const b of nodes){
    if(!seen.has(b)&&Math.abs(b.x-group[i].x)+Math.abs(b.y-group[i].y)<=1){seen.add(b);group.push(b)}
   }
   let supply=0;const batteries=[],generators=[];
   for(const b of group){
    if(b.type==='solar')supply+=4*b.level*Math.max(0,this.light(s.time)*2-1);
    if(b.type==='generator'){
     if(b.fuel<=0&&this.take(s,'coal',1))b.fuel=120;
     if(b.fuel>0){supply+=8*b.level;generators.push(b)}
    }
    if(b.type==='batterybank')batteries.push(b);
   }
   let demand=group.reduce((n,b)=>n+(TZ.buildings[b.type].draw||0),0);
   if(supply<demand)for(const b of batteries){
    const use=Math.min(b.charge/Math.max(dt,.01),demand-supply);b.charge-=use*dt;supply+=use;
   }
   if(supply>=demand){
    for(const b of group)b.powered=true;
    let excess=supply-demand;
    for(const b of batteries){const k=Math.min(40*b.level-b.charge,excess*dt);b.charge+=k;excess-=k/Math.max(dt,.01)}
    if(demand>0)for(const b of generators)b.fuel=Math.max(0,b.fuel-dt);
   }
  }
 },
 quest(s){
  if(!s.flags.station)return 'signal';
  if((s.flags.gather||0)<3)return 'supplies';
  if(!s.flags.built?.foundation||!s.flags.built?.workbench)return 'base';
  if(s.logs.length<3)return 'research';
  if(!s.flags.restored)return 'restore';
  return s.flags.ending?'finished':'decision';
 },
 tick(s,dt){
  s.time+=dt;s.survivalTick+=dt;s.powerTick+=dt;s.animalTick+=dt;
  if(s.survivalTick>=1){
   const d=s.survivalTick;s.survivalTick=0;const p=s.player;
   p.hunger=Math.max(0,p.hunger-d*.055);p.thirst=Math.max(0,p.thirst-d*.08);
   p.energy=Math.max(0,p.energy-d*(p.moving?.065:.015));p.fatigue=Math.min(100,p.fatigue+d*.025);
   const cold=['snow','storm','rain'].includes(s.weather)?-.5:0;
   const sheltered=!!s.interiorReturn||s.buildings.some(b=>['roof','bed'].includes(b.type)&&Math.hypot(b.x-p.x,b.y-p.y)<2);
   const target=36.8+(sheltered?0:cold)-(this.light(s.time)<.55&&!sheltered?.3:0)+(s.coatEquipped?.45:0);
   p.temperature+=Math.max(-.015,Math.min(.015,(target-p.temperature)*.04))*d;
   if(!p.hunger||!p.thirst||p.temperature<36)p.health=Math.max(0,p.health-d*.18);
   else if(p.hunger>65&&p.thirst>65&&p.energy>60)p.health=Math.min(100,p.health+d*.012);
   if(s.time>=s.weatherUntil){
    const biome=TZ.world.biome(p.x,p.y);
    const options=biome==='mountain'?['cloud','snow','wind','fog','clear']:biome==='marsh'?['fog','rain','cloud','fog','clear']:['clear','cloud','rain','storm','fog','wind','snow'];
    s.previousWeather=s.weather;s.weatherChanged=s.time;
    s.weather=options[Math.floor(TZ.hash(Math.floor(s.time),s.seed,12)*options.length)];
    s.weatherUntil=s.time+55+TZ.hash(s.seed,Math.floor(s.time),13)*70;
   }
   if(s.event&&s.time>s.event.until)s.event=null;
   if(s.time>=(s.eventNext||Infinity)){
    const p=s.player;
    for(let i=0;!s.interiorReturn&&i<12;i++){
     const a=TZ.hash(Math.floor(s.time),i,s.seed)*Math.PI*2;
     const x=Math.round(p.x+Math.cos(a)*8),y=Math.round(p.y+Math.sin(a)*8);
     if(!TZ.world.blocked(x,y,s)&&!TZ.world.inside(x,y)){
      s.event={type:'cache',id:'cache'+Math.floor(s.time),x,y,until:s.time+220};break;
     }
    }
    s.eventNext=s.time+260+TZ.hash(s.seed,Math.floor(s.time),6)*120;
   }
  }
  if(s.powerTick>=1){this.electricity(s,s.powerTick);s.powerTick=0}
  if(s.animalTick>=.25){this.animals(s,s.animalTick);s.animalTick=0}
  TZ.world.discover(s);
  s.biomeNotes=s.biomeNotes||{};s.biomeNotes[TZ.world.biome(s.player.x,s.player.y)]=true;
 },
 animals(s,dt){
  const p=s.player;
  s.animals=s.animals.filter(a=>Math.hypot(a.x-p.x,a.y-p.y)<24);
  if(s.animals.length<9){
   const cx=Math.floor(p.x/12),cy=Math.floor(p.y/12);
   for(let i=0;i<12&&s.animals.length<9;i++){
    const x=cx*12+TZ.hash(cx+i,cy,s.seed+1)*24-6,y=cy*12+TZ.hash(cx,cy+i,s.seed+2)*24-6;
    if(Math.hypot(x-p.x,y-p.y)>6&&TZ.world.biome(x,y)!=='water'&&!s.animals.some(a=>Math.hypot(a.x-x,a.y-y)<2))
     s.animals.push({x,y,kind:i%6,angle:i*2.4,wait:0,seek:0});
   }
  }
  for(const a of s.animals){
   const d=Math.hypot(a.x-p.x,a.y-p.y);
   if(d<3){a.angle=Math.atan2(a.y-p.y,a.x-p.x);a.wait=0}
   else{
    a.seek=(a.seek||0)-dt;
    if(a.seek<=0){
     a.seek=5+Math.random()*8;
     const food=TZ.world.around(a.x,a.y,0).find(o=>['berrybush','herbs'].includes(o.type)&&Math.hypot(o.x-a.x,o.y-a.y)<6);
     if(food)a.angle=Math.atan2(food.y-a.y,food.x-a.x);
     else a.angle+=Math.random()*2-1;
    }
   }
   if(a.wait>0){a.wait-=dt;continue}
   if(Math.random()<.025){a.wait=2+Math.random()*4;continue}
   const speed=(d<3?1.6:[.4,.55,.3,.5,.65,.8][a.kind])*(s.weather==='storm'?.5:1);
   const x=a.x+Math.cos(a.angle)*dt*speed,y=a.y+Math.sin(a.angle)*dt*speed;
   if(TZ.world.biome(x,y)!=='water'){a.x=x;a.y=y}else a.angle+=Math.PI;
  }
 }
};
