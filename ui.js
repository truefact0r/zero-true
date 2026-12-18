TZ.ui={
 page:'landing',lang:'ru',selected:-1,filter:'all',assign:false,confirmAction:null,storageIndex:-1,toastTimer:0,hudKey:'',
 t(k){return TZ.locales[this.lang][k]||k},
 init(){
  const l=TZ.save.pref('language','ru');this.lang=l==='en'?'en':'ru';
  document.documentElement.lang=this.lang;this.render();
 },
 setLang(l){this.lang=l==='en'?'en':'ru';TZ.save.setPref('language',this.lang);document.documentElement.lang=this.lang;this.hudKey='';this.render();this.hud()},
 btn(key,action,val='',cls='',disabled=false){
  return '<button class="'+cls+'" data-action="'+action+'" data-val="'+val+'"'+(disabled?' disabled':'')+'>'+this.t(key)+'</button>';
 },
 open(page){this.page=page;this.assign=false;this.render()},
 close(){if(this.page==='death')return;this.page=TZ.app.playing?null:'landing';this.render()},
 ask(key,fn){this.previous=this.page;this.confirmAction=fn;this.open('confirm:'+key)},
 notify(key){const el=document.getElementById('toast');el.textContent=this.t(key);el.classList.add('show');clearTimeout(this.toastTimer);this.toastTimer=setTimeout(()=>el.classList.remove('show'),2600)},
 languages(){return '<div class="language"><span>'+this.t('language')+'</span>'+['ru','en'].map(l=>'<button data-action="lang" data-val="'+l+'" class="'+(l===this.lang?'selected':'')+'">'+(l==='ru'?'RU':'EN')+'</button>').join('')+'</div>'},
 brand(){return '<div class="brand"><span class="mark">ZT</span><span>ZERO TRUE<small>'+this.t('subtitle')+'</small></span></div>'},
 dialog(title,body){
  return '<div class="veil"><section class="dialog" role="dialog" aria-modal="true"><header class="dialogHead"><h2>'+this.t(title)+'</h2>'+this.btn('close','close','','ghost')+'</header><div class="dialogBody">'+body+'</div></section></div>';
 },
 cost(cost){return Object.entries(cost).map(([id,n])=>this.t(id)+' ×'+n).join(' · ')},
 render(){
  const el=document.getElementById('screen'),s=TZ.app.state,t=k=>this.t(k),b=(...a)=>this.btn(...a);
  document.getElementById('hud').hidden=!TZ.app.playing||this.page==='landing';
  if(!this.page){el.innerHTML='';return}
  if(this.page==='landing'){
   el.innerHTML='<main class="landing"><div class="landingCard">'+this.brand()+'<div class="eyebrow">2049 / '+t('journal')+'</div><h1>ZERO<span>TRUE</span></h1><p>'+t('intro')+'</p><div class="landingActions">'+b('new','new','','primary')+b('continue','open','loads','',!TZ.save.latest())+b('settings','open','settings')+b('credits','open','credits')+'</div>'+this.languages()+'</div></main>';
   return;
  }
  let body='',title=this.page;
  if(this.page.startsWith('confirm:')){
   title='confirm';body='<p>'+t(this.page.slice(8))+'</p><div class="row">'+b('yes','confirmYes','','primary')+b('no','confirmNo')+'</div>';
  }else if(this.page==='menu'){
   title='menu';body='<div class="list">'+['resume','save','load','settings','title'].map((k,i)=>b(k,['close','open','open','open','title'][i],['','saves','loads','settings',''][i],i===0?'primary':'')).join('')+'</div>';
  }else if(this.page==='settings'){
   body=this.languages()+'<div class="sectionTitle">'+t('quality')+'</div><div class="row">'+['high','low'].map(q=>b(q,'quality',q,(s?.settings.quality||TZ.app.prefs.quality)===q?'selected':'')).join('')+'</div>'+
    '<div class="sectionTitle">'+t('sound')+'</div><div class="row">'+['on','off'].map(q=>b(q,'sound',q,(s?.settings.sound??TZ.app.prefs.sound)===(q==='on')?'selected':'')).join('')+'</div>'+
    '<h3>'+t('controls')+'</h3><p class="muted">'+t('controltext')+'</p>';
  }else if(this.page==='credits'){body='<p>'+t('credittext')+'</p>'}
  else if(this.page==='saves'||this.page==='loads'){
   const saving=this.page==='saves';title=saving?'save':'load';
   body='<div class="list">'+[0,1,2,3].map(i=>{
    const e=TZ.save.read(i),label=i===0?t('autosave'):t('slot')+' '+i;
    return '<div class="card"><div><h3>'+label+'</h3><p>'+(e?t('day')+' '+(Math.floor(e.state.time/720)+1)+' · '+new Date(e.date).toLocaleString(this.lang):t('empty'))+'</p></div>'+
     (saving?(i?b('save','saveSlot',i,'primary',!s):''):b('load','loadSlot',i,'primary',!e))+'</div>';
   }).join('')+'</div>';
  }else if(this.page==='inventory'&&s){
   const cats=['all','resource','food','tool','clothing','medicine','electronics','material','other'];
   body='<div class="row">'+cats.map(c=>b(c,'filter',c,c===this.filter?'selected':'ghost')).join('')+'</div>'+
    '<p class="muted">'+t('draghelp')+'</p><div class="grid inventoryGrid">'+s.inv.map((a,i)=>{
     if(this.filter!=='all'&&TZ.items[a.id][0]!==this.filter)return '';
     return '<button draggable="true" data-drag="'+i+'" data-action="selectItem" data-val="'+i+'" class="card '+(this.selected===i?'selected':'')+'">'+TZ.icon(a.id)+'<h3>'+t(a.id)+'</h3><small>×'+a.n+'</small></button>';
    }).join('')+'</div>';
   const a=s.inv[this.selected];
   if(a){
    const cat=TZ.items[a.id][0],usable=['food','medicine','tool','clothing'].includes(cat);
    const rarity=TZ.items[a.id][1];
    body+='<div class="detail"><h3>'+t(a.id)+'</h3><small>'+t(cat)+' · '+t(rarity==='rare'?'rareLabel':rarity)+'</small><p>'+t(a.id+'_desc')+'</p><div class="row">'+
     (usable?b(['tool','clothing'].includes(cat)?'equip':'use','useItem',this.selected,'primary'):'')+
     b('split','split',this.selected,'',a.n<2||s.inv.length>=32)+b('merge','merge')+(usable?b('assign','assign',this.selected):'')+b('drop','drop',this.selected)+'</div>'+
     (this.assign?'<div class="row">'+t('slotassign')+' '+[0,1,2,3,4].map(i=>b(''+(i+1),'assignSlot',i)).join('')+'</div>':'')+'</div>';
   }
  }else if(this.page==='survival'&&s){
   body='<div class="list">'+['health','hunger','thirst','energy','fatigue','temperature'].map(k=>'<article class="card"><div><h3>'+t(k)+'</h3><p>'+t('stat_'+k)+'</p></div><b>'+s.player[k].toFixed(k==='temperature'?1:0)+(k==='temperature'?' °C':' / 100')+'</b></article>').join('')+'</div>';
  }else if(this.page==='craft'&&s){
   body='<div class="grid">'+Object.entries(TZ.recipes).map(([id,r])=>{
    const unlocked=s.tech.includes(r.tech),near=!r.station||TZ.system.station(s,r.station);
    return '<article class="card">'+TZ.icon(id)+'<h3>'+t(id)+'</h3><p>'+t(id+'_desc')+'</p><p>'+this.cost(r.cost)+'</p>'+
     (r.station?'<p>'+t('requires')+' '+t(r.station)+'</p>':'')+b(unlocked?'create':'locked','craftItem',id,'primary',!unlocked||!near||!TZ.system.canPay(s,r.cost))+'</article>';
   }).join('')+'</div>';
  }else if(this.page==='build'&&s){
   body='<p class="muted">'+t('buildhint')+'</p><div class="row">'+b('remove','buildMode','remove')+b('upgrade','buildMode','upgrade')+'</div><div class="grid">'+
    Object.entries(TZ.buildings).map(([id,r])=>'<article class="card">'+TZ.buildIcon(id)+'<h3>'+t(id)+'</h3><p>'+this.cost(r.cost)+'</p>'+
     b(s.tech.includes(r.tech)?'place':'locked','buildMode',id,'',!s.tech.includes(r.tech)||!TZ.system.canPay(s,r.cost))+'</article>').join('')+'</div>';
  }else if(this.page==='tech'&&s){
   body='<p class="muted">'+t('researchnote')+'</p><div class="sectionTitle">'+t('insight')+' · '+s.insight+'</div><div class="grid">'+
    Object.entries(TZ.techs).map(([id,r])=>'<article class="card"><h3>'+t(id)+'</h3><p>'+t(r.desc)+'</p><p>'+t('insight')+' ×'+r.cost+'</p>'+
     b(s.tech.includes(id)?'done':'learn','researchTech',id,'',s.tech.includes(id)||!s.tech.includes(r.parent)||s.insight<r.cost)+'</article>').join('')+'</div>'+
     '<div class="sectionTitle">'+t('xp')+'</div>'+Object.entries(s.xp).map(([k,v])=>'<p>'+t(k)+' · '+v+' / '+({survival:10,construction:10,explore:15,crafting:12}[k])+' · '+t('perk_'+k)+'</p>').join('');
  }else if(this.page==='journal'&&s){
   const q=TZ.system.quest(s);body='<div class="detail"><div class="eyebrow">'+t('objective')+'</div><h3>'+t(q)+'</h3><p>'+t(q+'hint')+'</p></div>'+
    '<div class="sectionTitle">'+t('record')+'</div><div class="list">'+s.logs.map((k,i)=>'<article class="card"><div><h3>'+t('record')+' '+(i+1)+'</h3><p>'+t(k)+'</p></div>'+b('listen','listen',k)+'</article>').join('')+'</div>'+
    '<div class="sectionTitle">'+t('sidequests')+'</div><div class="list">'+Object.entries(TZ.sidequests).map(([id,q])=>{
     const claimed=s.sideDone?.[id];
     return '<article class="card"><div><h3>'+t(id)+'</h3><p>'+t(q.desc)+'</p>'+(claimed?'<p>'+t(q.log)+'</p>':'')+'</div>'+
      b(claimed?'done':'claim','claim',id,'',!!claimed||!q.test(s))+'</article>';
    }).join('')+'</div>';
  }else if(this.page==='map'&&s){
   body='<p class="muted">'+t('legend')+'</p><canvas id="mapView" class="mapCanvas" width="280" height="280"></canvas><p class="muted">'+t('sector')+' '+Math.floor(s.player.x/16)+', '+Math.floor(s.player.y/16)+'</p>';
  }else if(this.page==='death'&&s){
   body='<p>'+t('deathhint')+'</p><div class="row">'+b('recover','recover','','primary')+b('load','open','loads')+'</div>';
  }else if(this.page==='radio'&&s){
   body='<p>'+t('decisionhint')+'</p><div class="list">'+[1,2,3].map(i=>b('ending'+i,'ending',i)).join('')+'</div>';
  }else if(this.page==='ending'){
   body='<p>'+t('end'+s.flags.ending)+'</p>'+b('resume','close','','primary');
  }else if(this.page==='storage'&&s){
   const obj=s.buildings[this.storageIndex];title='storage';
   body='<div class="sectionTitle">'+t('inventory')+'</div><div class="list">'+s.inv.map((a,i)=>'<div class="card"><div>'+t(a.id)+' ×'+a.n+'</div>'+b('deposit','deposit',i)+'</div>').join('')+'</div>'+
    '<div class="sectionTitle">'+t('storage')+'</div><div class="list">'+(obj?.store||[]).map((a,i)=>'<div class="card"><div>'+t(a.id)+' ×'+a.n+'</div>'+b('withdraw','withdraw',i)+'</div>').join('')+'</div>';
  }else if(this.page==='bed'&&s){
   title='bed';body='<div class="row">'+b('rest','rest','','primary')+b('sleep','sleep')+'</div>';
  }
  el.innerHTML=this.dialog(title,body);
  if(this.page==='death')el.querySelector('[data-action="close"]')?.remove();
  if(this.page==='map'&&s)this.drawMap(s);
 },
 drawMap(s){
  const c=document.getElementById('mapView'),g=c.getContext('2d'),p=s.player,r=35,k=4,cx=Math.round(p.x),cy=Math.round(p.y);
  g.fillStyle='#17251e';g.fillRect(0,0,280,280);
  for(let y=-r;y<r;y++)for(let x=-r;x<r;x++){
   const X=cx+x,Y=cy+y;if(!s.explored[Math.floor(X/16)+','+Math.floor(Y/16)])continue;
   g.fillStyle=TZ.world.interiorWall(X,Y)?'#38483d':TZ.palettes[TZ.world.biome(X,Y)][0];g.fillRect((x+r)*k,(y+r)*k,k,k);
  }
  const mark=(x,y,col)=>{const a=(x-cx+r)*k+2,b=(y-cy+r)*k+2;if(a>=0&&b>=0&&a<280&&b<280){g.fillStyle=col;g.fillRect(a-3,b-3,7,7)}};
  mark(8,-2,'#82c5bf');mark(-9,4,'#dfad68');mark(22,3,'#dfad68');
  if(s.event)mark(s.event.x,s.event.y,'#e6b66a');
  for(const b of s.buildings)mark(b.x,b.y,'#c1ad7c');mark(p.x,p.y,'#f1dc9b');
 },
 hud(){
  const s=TZ.app.state;if(!TZ.app.playing||!s)return;
  const p=s.player,t=k=>this.t(k),q=TZ.system.quest(s),el=id=>document.getElementById(id);
  el('sector').textContent=t('sector')+' '+Math.floor(p.x/16)+', '+Math.floor(p.y/16)+' · '+t(TZ.world.biome(p.x,p.y));
  el('menuButton').setAttribute('aria-label',t('menu'));
  const hour=Math.floor((s.time%720)/30),minute=Math.floor((s.time%30)*2);
  el('weather').textContent=t('day')+' '+(Math.floor(s.time/720)+1)+' · '+String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0')+' · '+t(s.weather);
  const key=JSON.stringify([this.lang,q,s.inv,s.quick,s.equipped]);
  if(key!==this.hudKey){
   this.hudKey=key;
   el('objective').innerHTML='<div class="eyebrow">'+t('objective')+'</div><h3>'+t(q)+'</h3><p>'+t(q+'hint')+'</p>';
   el('hotbar').innerHTML=s.quick.map((id,i)=>'<button class="slot '+(s.equipped===id?'active':'')+'" data-action="quick" data-val="'+i+'" title="'+t(id)+'"><em>'+(i+1)+'</em>'+TZ.icon(id)+'<b>'+TZ.system.count(s,id)+'</b></button>').join('');
  }
  const vital=el('vitals');
  if(vital.dataset.lang!==this.lang){
   vital.dataset.lang=this.lang;
   vital.innerHTML='<button class="statusButton" data-action="open" data-val="survival">'+t('survival')+' ⓘ</button>'+
    [['health','#c87963'],['hunger','#c5a75c'],['thirst','#6fabb4'],['energy','#91a96d']].map(([k,col])=>
    '<div class="vital" data-stat="'+k+'"><span>'+t(k)+'</span><span class="track"><i style="--bar:'+col+'"></i></span><b></b></div>').join('');
  }
  for(const row of vital.querySelectorAll('[data-stat]')){
   const n=Math.round(p[row.dataset.stat]);row.querySelector('i').style.width=n+'%';row.querySelector('b').textContent=n;
  }
  if(!el('tools').innerHTML||el('tools').dataset.lang!==this.lang){
   el('tools').dataset.lang=this.lang;
   el('tools').innerHTML=[['I','inventory'],['C','craft'],['B','build'],['M','map'],['J','journal'],['T','tech']].map(([k,v])=>
    '<button data-action="open" data-val="'+v+'" title="'+t(v)+'"><kbd>'+k+'</kbd>'+t(v)+'</button>').join('');
  }
  const near=TZ.world.near(s);el('near').hidden=!near||!!TZ.app.placement;
  if(near)el('near').innerHTML='<b>E</b> · '+t(near.type==='drop'?'groundItems':near.type);
  const bar=el('placementBar');bar.hidden=!TZ.app.placement;
  if(TZ.app.placement){
   const k=TZ.app.placement.type+'|'+this.lang;
   if(bar.dataset.key!==k){bar.dataset.key=k;bar.innerHTML=(!['remove','upgrade'].includes(TZ.app.placement.type)?this.btn('rotate','rotate'):'')+this.btn('cancel','cancelPlacement')}
  }
 }
};
