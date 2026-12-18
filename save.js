TZ.save={
 prefix:'zero-true-v1:',
 checksum(str){let h=2166136261;for(let i=0;i<str.length;i++)h=Math.imul(h^str.charCodeAt(i),16777619);return (h>>>0).toString(16)},
 pref(key,fallback){try{return localStorage.getItem(this.prefix+key)||fallback}catch{return fallback}},
 setPref(key,value){try{localStorage.setItem(this.prefix+key,value)}catch{}},
 encode(s){
  const copy={...s,player:{...s.player,moving:false},animals:[],animalTick:0,powerTick:0,survivalTick:0};
  const data=JSON.stringify(copy);return JSON.stringify({data,check:this.checksum(data),date:Date.now()});
 },
 decode(raw){
  try{
   const e=JSON.parse(raw);if(typeof e.data!=='string'||this.checksum(e.data)!==e.check)return null;
   const s=JSON.parse(e.data);
   if(s.version!==1||!s.player||!Number.isFinite(s.player.x)||!Number.isFinite(s.player.y)||
    !Array.isArray(s.inv)||!s.inv.every(a=>TZ.items[a.id]&&a.n>0&&a.n<=50)||
    !Array.isArray(s.buildings)||!s.buildings.every(b=>TZ.buildings[b.type])||!s.flags||!s.explored||!Array.isArray(s.tech)||!Array.isArray(s.logs))return null;
   s.player.moving=false;s.animals=[];s.animalTick=0;s.powerTick=0;s.survivalTick=0;s.drops=s.drops||[];
   return {state:s,date:e.date};
  }catch{return null}
 },
 read(slot){
  try{
   const k=this.prefix+'slot'+slot;
   return this.decode(localStorage.getItem(k))||this.decode(localStorage.getItem(k+':backup'));
  }catch{return null}
 },
 write(slot,s){
  try{
   const k=this.prefix+'slot'+slot,old=localStorage.getItem(k);
   if(old&&this.decode(old))localStorage.setItem(k+':backup',old);
   localStorage.setItem(k,this.encode(s));return true;
  }catch{return false}
 },
 latest(){
  return [0,1,2,3].map(i=>({slot:i,entry:this.read(i)})).filter(a=>a.entry).sort((a,b)=>b.entry.date-a.entry.date)[0]||null;
 }
};
