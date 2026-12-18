TZ.hash=(x,y,s=0)=>{
 let n=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(s|0,1442695041);
 n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;
};
TZ.noise=(x,y,s=0)=>{
 const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,U=u*u*(3-2*u),V=v*v*(3-2*v),h=TZ.hash;
 return (h(a,b,s)*(1-U)+h(a+1,b,s)*U)*(1-V)+(h(a,b+1,s)*(1-U)+h(a+1,b+1,s)*U)*V;
};
TZ.world={
 size:16,cache:new Map(),terrain:new Map(),seed:2049,
 reset(seed){this.seed=seed;this.cache.clear();this.terrain.clear()},
 biome(x,y){
  x=Math.floor(x);y=Math.floor(y);
  const cx=Math.floor(x/16),cy=Math.floor(y/16),key=cx+','+cy;
  if(!this.terrain.has(key)){
   const tiles=[];
   for(let j=0;j<16;j++)for(let i=0;i<16;i++)tiles.push(this.biomeRaw(cx*16+i,cy*16+j));
   this.terrain.set(key,tiles);
   if(this.terrain.size>240)this.terrain.delete(this.terrain.keys().next().value);
  }
  return this.terrain.get(key)[(y-cy*16)*16+x-cx*16];
 },
 biomeRaw(x,y){
  const d=Math.hypot(x,y),s=this.seed;
  if(this.inside(x,y))return 'underground';
  if(d<14)return 'plains';
  if(x>=10&&x<=26&&y>=-4&&y<=7)return 'plains';
  const regions=[
   [-32,-17,13,'forest'],[-35,36,13,'marsh'],[46,-30,15,'mountain'],
   [22,24,9,'water'],[65,10,13,'city'],[77,31,12,'industry'],
   [-65,-38,12,'military'],[-42,-65,12,'lab'],[-65,-65,11,'underground']
  ];
  for(const [a,b,r,t] of regions){
   if(Math.hypot(x-a,y-b)<r+TZ.noise(x/6,y/6,s+32)*3)return t;
  }
  const river=Math.abs(y-(Math.sin(x*.045)*13+Math.sin(x*.013)*22+24));
  if(river<1.5+TZ.noise(x*.06,y*.06,s)*1.5)return 'water';
  const n=TZ.noise(x/24,y/24,s),m=TZ.noise(x/42+8,y/42-9,s+3);
  const urban=TZ.noise(x/32-8,y/32+4,s+9);
  if(d>23&&urban>.72){
   const t=TZ.noise(x/15,y/15,s+20);
   return t<.27?'underground':t<.43?'lab':t<.59?'military':t<.75?'industry':'city';
  }
  if(n<.23)return 'water';
  if(n>.76)return 'mountain';
  if(m<.29)return 'marsh';
  return n>.48?'forest':'plains';
 },
 inside(x,y){return x>=10000&&x<10024&&y>=10000&&y<10018},
 interiorWall(x,y){
  if(!this.inside(x,y))return false;
  const a=Math.floor(x)-10000,b=Math.floor(y)-10000;
  return a===0||a===23||b===0||b===17||
   (b===7&&a>=2&&a<=8)||(b===7&&a>=15&&a<=21)||
   (a===7&&b>=10&&b<=14)||(a===17&&b>=10&&b<=14);
 },
 chunk(cx,cy){
  const key=cx+','+cy;if(this.cache.has(key))return this.cache.get(key);
  const out=[],s=this.seed,h=TZ.hash;
  if(cx>=625&&cx<=626&&cy>=625&&cy<=626){
   for(const o of [
    {x:10012,y:10015,type:'exit',id:'deepExit'},
    {x:10012,y:10003,type:'terminal',id:'deepRecord'},
    {x:10004,y:10004,type:'scrap',id:'deepScrap1'},
    {x:10020,y:10004,type:'scrap',id:'deepScrap2'}
   ])if(Math.floor(o.x/16)===cx&&Math.floor(o.y/16)===cy)out.push(o);
   this.cache.set(key,out);return out;
  }
  for(let j=0;j<16;j++)for(let i=0;i<16;i++){
   const x=cx*16+i,y=cy*16+j,b=this.biome(x,y),r=h(x,y,s+1),v=h(x,y,s+2);
   let type=null;
   if(b==='forest'&&r<.24)type=r<.15?'tree':r<.20?'berrybush':'herbs';
   else if(b==='plains'&&r<.085)type=r<.025?'tree':r<.05?'berrybush':r<.067?'herbs':'rock';
   else if(b==='marsh'&&r<.14)type=r<.07?'herbs':r<.11?'claypit':'berrybush';
   else if(b==='mountain'&&r<.22)type=r<.16?'rock':'scrap';
   else if(b==='water'&&r<.012)type='spring';
   else if(['city','industry','military','lab','underground'].includes(b)&&r<.12)type=r<.08?'scrap':'rock';
   if(type&&Math.hypot(x-8,y+2)>5&&Math.hypot(x,y)>4)out.push({x,y,type,id:'o'+x+','+y,v});
  }
  if(Math.hypot(cx,cy)>1&&h(cx,cy,s+6)<.35){
   const x=cx*16+5+Math.floor(h(cx,cy,s+7)*6),y=cy*16+5+Math.floor(h(cx,cy,s+8)*6);
   if(this.biome(x,y)!=='water')out.push({x,y,type:'site',id:'s'+cx+','+cy,v:h(cx,cy,s+10)});
  }
  if(cx===0&&cy===0)out.push(
   {x:8,y:-2,type:'station',id:'origin',v:0},
   {x:2,y:2,type:'tree',id:'introTree',v:0},
   {x:-2,y:2,type:'rock',id:'introRock',v:0},
   {x:0,y:4,type:'berrybush',id:'introBerry',v:0},
   {x:3,y:5,type:'herbs',id:'introHerb',v:0},
   {x:5,y:1,type:'scrap',id:'introScrap',v:0}
  );
  if(cx===0&&cy===-1)for(const [x,y] of [[5,-8],[7,-9],[10,-8],[12,-7],[14,-9],[2,-7],[0,-9]])out.push({x,y,type:'tree',id:'grove'+x+','+y,v:0});
  if(cx===1&&cy===0)for(const [x,y] of [[16,2],[18,0],[19,5],[17,8],[20,10]])out.push({x,y,type:'tree',id:'grove'+x+','+y,v:0});
  if(cx===-1&&cy===0)out.push({x:-9,y:4,type:'site',id:'siteWest',v:.2});
  if(cx===1&&cy===0)out.push({x:22,y:3,type:'site',id:'siteEast',v:.7});
  if(cx===-5&&cy===-5)out.push({x:-65,y:-65,type:'entrance',id:'deepEntrance',v:0});
  if(cx===0&&cy===-1)out.push({x:4,y:-11,type:'spring',id:'introSpring',v:0});
  this.cache.set(key,out);
  if(this.cache.size>160)this.cache.delete(this.cache.keys().next().value);
  return out;
 },
 around(x,y,r=1){
  const cx=Math.floor(x/16),cy=Math.floor(y/16),a=[];
  for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)a.push(...this.chunk(cx+i,cy+j));
  return a;
 },
 discover(state){
  const x=Math.floor(state.player.x/16),y=Math.floor(state.player.y/16);
  if(!state.explored[x+','+y])state.xp.explore+=2;
  state.explored[x+','+y]=true;
 },
 live(o,state){return !state.depleted[o.id]||state.time>=state.depleted[o.id]},
 near(state){
  let best=null,dist=state.xp.explore>=15?2.45:2.05;
  for(const o of this.around(state.player.x,state.player.y,1)){
   const d=Math.hypot(o.x-state.player.x,o.y-state.player.y);
   if(d<dist&&this.live(o,state)){best=o;dist=d}
  }
  for(const b of state.buildings){
   const d=Math.hypot(b.x-state.player.x,b.y-state.player.y);
   if(d<dist&&['storage','bed','radio','fridge','generator'].includes(b.type)){best=b;dist=d}
  }
  for(const d of state.drops||[]){
   const n=Math.hypot(d.x-state.player.x,d.y-state.player.y);
   if(n<dist){best={...d,type:'drop',dropId:d.id};dist=n}
  }
  if(state.event){
   const d=Math.hypot(state.event.x-state.player.x,state.event.y-state.player.y);
   if(d<dist){best=state.event;dist=d}
  }
  if(!best){
   const p=state.player;
   for(let y=Math.round(p.y)-1;y<=Math.round(p.y)+1;y++)for(let x=Math.round(p.x)-1;x<=Math.round(p.x)+1;x++){
    if(this.biome(x,y)==='water'&&Math.hypot(x-p.x,y-p.y)<2){
     const o={x,y,type:'spring',id:'water'+x+','+y};
     if(this.live(o,state))return o;
    }
   }
  }
  return best;
 },
 blocked(x,y,state){
  if(this.inside(x,y)&&this.interiorWall(x,y))return true;
  if(this.biome(Math.round(x),Math.round(y))==='water')return true;
  for(const o of this.around(x,y,1)){
   if(!this.live(o,state))continue;
   if(o.type==='station'&&x>5.5&&x<10.5&&y>-4.5&&y<-.4)return true;
   if(['tree','rock','site','entrance'].includes(o.type)&&Math.hypot(o.x-x,o.y-y)<.65)return true;
  }
  return state.buildings.some(b=>['woodwall','stonewall','fence','workbench','kiln','storage','generator','solar','batterybank'].includes(b.type)&&Math.hypot(b.x-x,b.y-y)<.56);
 }
};
