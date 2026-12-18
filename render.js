TZ.render={
 canvas:null,g:null,scale:2,camX:0,camY:0,w:0,h:0,
 init(){this.canvas=document.getElementById('world');this.g=this.canvas.getContext('2d',{alpha:false});this.resize()},
 resize(){
  let scale=innerWidth<600?2:Math.max(2,Math.floor(Math.min(innerWidth/550,innerHeight/360)));
  if((TZ.app.state?.settings.quality||TZ.app.prefs.quality)==='low')scale++;
  this.scale=scale;this.w=Math.ceil(innerWidth/scale);this.h=Math.ceil(innerHeight/scale);
  this.canvas.width=this.w;this.canvas.height=this.h;this.g.imageSmoothingEnabled=false;
 },
 point(x,y){return [Math.round(x*16+8-this.camX),Math.round(y*16+12-this.camY)]},
 screenToWorld(x,y){return {x:(x/this.scale+this.camX-8)/16,y:(y/this.scale+this.camY-12)/16}},
 draw(s,menu,clock,placement){
  const g=this.g,p=s.player,w=this.w,h=this.h;
  const px=menu?(w<400?.58:.55)*w:w*.5,py=menu?h*.64:h*.52;
  this.camX=Math.round(p.x*16+8-px);this.camY=Math.round(p.y*16+12-py);
  g.fillStyle='#718756';g.fillRect(0,0,w,h);
  const left=Math.floor(this.camX/16)-1,top=Math.floor(this.camY/16)-1;
  const right=Math.ceil((this.camX+w)/16)+1,bottom=Math.ceil((this.camY+h)/16)+1;
  for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
   if(s.interiorReturn&&!TZ.world.inside(x,y)){g.fillStyle='#19231f';g.fillRect(x*16-this.camX,y*16-this.camY,16,16);continue}
   const b=TZ.world.biome(x,y),v=Math.floor(TZ.hash(x,y,TZ.world.seed)*16);
   g.drawImage(TZ.art.tile(TZ.world.interiorWall(x,y)?'wall':b,v),x*16-this.camX,y*16-this.camY);
   if(x>=0&&x<=13&&y>=-5&&y<=5)g.drawImage(TZ.art.pathTile(x,y),x*16-this.camX,y*16-this.camY);
  }
  const objs=[];
  for(let cy=Math.floor((top-4)/16);cy<=Math.floor((bottom+4)/16);cy++)
   for(let cx=Math.floor((left-4)/16);cx<=Math.floor((right+4)/16);cx++)
    for(const o of TZ.world.chunk(cx,cy))if(TZ.world.live(o,s))objs.push(o);
  objs.push(...s.buildings);
  for(const d of s.drops||[])objs.push({...d,type:'drop'});
  if(s.event)objs.push(s.event);
  for(const a of s.animals||[])objs.push({x:a.x,y:a.y,type:'animal',frame:a.kind});
  objs.push({x:p.x,y:p.y,type:'player'});
  objs.sort((a,b)=>a.y-b.y||((TZ.buildings[a.type]?.layer||0)-(TZ.buildings[b.type]?.layer||0)));
  for(const o of objs){
   if(s.interiorReturn&&!TZ.world.inside(o.x,o.y))continue;
   const [x,y]=this.point(o.x,o.y);let type=o.type,frame=0,dx,dy;
   if(type==='player'){frame=p.moving?Math.floor(clock*7)%2:0;dx=8;dy=23}
   else if(type==='station'){dx=56;dy=77}
   else if(type==='tree'){frame=Math.floor((o.v||0)*3);dx=14;dy=39}
   else if(type==='site'){
    frame=Math.floor((o.v||0)*5);dx=26;dy=40;
   }
   else if(type==='cache'){dx=12;dy=24}
   else if(type==='entrance'){dx=16;dy=16}
   else if(type==='exit'||type==='terminal'){dx=12;dy=20}
   else if(type==='animal'){frame=o.frame;dx=9;dy=15}
   else if(['rock','claypit','scrap'].includes(type)){dx=11;dy=14}
   else if(type==='drop'){dx=6;dy=9}
   else if(type==='spring'){dx=13;dy=13}
   else if(['berrybush','herbs'].includes(type)){dx=9;dy=14}
   else{dx=12;dy=24}
   if(x+dx<0||x-dx>w||y+5<0||y-dy>h)continue;
   const img=TZ.art.sprite(type,frame);
   if(o.rot%2===1&&TZ.buildings[type]){
    g.save();g.translate(x,y);g.scale(-1,1);g.drawImage(img,-dx,-dy);g.restore();
   }else g.drawImage(img,x-dx,y-dy);
   if(type==='station'){
    g.fillStyle=Math.floor(clock*1.4)%3?'#d7ad65':'#f3d493';g.fillRect(x+21,y-76,2,2);
   }
   if(o.powered&&TZ.buildings[type]?.draw){
    g.fillStyle='#e2b96b';g.fillRect(x+5,y-9,2,2);
   }
  }
  if(placement?.point){
   const q=placement.point,[x,y]=this.point(q.x,q.y);
   g.fillStyle=placement.valid?'#d6bd6a66':'#bc574b88';g.fillRect(x-8,y-12,16,16);
   g.strokeStyle=placement.valid?'#e9c878':'#e07760';g.strokeRect(x-8.5,y-12.5,16,16);
  }
  if(!menu){
   const light=s.interiorReturn?.78:TZ.system.light(s.time);
   if(light<.88){g.fillStyle='rgba(29,39,63,'+((.88-light)*.68)+')';g.fillRect(0,0,w,h)}
   if(light<.7)for(const b of s.buildings)if(b.type==='lamp'&&b.powered){
    const [x,y]=this.point(b.x,b.y);g.fillStyle='rgba(247,199,102,'+(.13*(.7-light)/.5)+')';
    for(let k=0;k<5;k++)g.fillRect(x-30+k*4,y-24-k*4,60-k*8,36+k*8);
   }
   const drawWeather=(weather,alpha)=>{
    if(alpha<=0)return;
    g.globalAlpha=alpha;
    if(['rain','storm','snow'].includes(weather)){
    const n=s.settings.quality==='low'?35:85;
    for(let i=0;i<n;i++){
     const x=((i*79+clock*(weather==='snow'?9:75))%(w+20))-10;
     const y=((i*47+clock*(weather==='snow'?23:160))%(h+20))-10;
     g.fillStyle=weather==='snow'?'#d5e0c5aa':'#a9c5b588';g.fillRect(x|0,y|0,weather==='snow'?2:1,weather==='snow'?2:5);
    }
    }
    if(weather==='fog'){g.fillStyle='#b3c4ae33';g.fillRect(0,0,w,h)}
    if(weather==='cloud'||weather==='storm'){g.fillStyle='#34415119';g.fillRect(0,0,w,h)}
    g.globalAlpha=1;
   };
   const blend=s.weatherChanged==null?1:Math.min(1,Math.max(0,(s.time-s.weatherChanged)/8));
   if(!s.interiorReturn){
    if(blend<1)drawWeather(s.previousWeather,1-blend);
    drawWeather(s.weather,blend);
   }
  }
 }
};
