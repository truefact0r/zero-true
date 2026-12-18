const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const root=__dirname,storage=new Map();
const context={console,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)}};
context.window=context;vm.createContext(context);
for(const file of ['locales','data','world','systems','save']){
 vm.runInContext(fs.readFileSync(path.join(root,file+'.js'),'utf8'),context,{filename:file+'.js'});
}
const {TZ}=context,S=TZ.system,s=S.newGame();
assert.equal(TZ.world.biome(0,0),'plains');
assert.equal(TZ.world.biome(22,3),'plains');
assert.equal(TZ.world.biome(10012,10010),'underground');
assert.equal(TZ.world.blocked(10000,10004,s),true);
assert.equal(TZ.world.blocked(10012,10013,s),false);
assert.equal(S.quest(s),'signal');
assert.equal(S.gather(s,{type:'station'}),'foundrecord');
assert.equal(S.quest(s),'supplies');
for(const o of [{type:'tree',id:'test1'},{type:'rock',id:'test2'},{type:'berrybush',id:'test3'}]){
 assert.equal(S.gather(s,o),'gathered');
}
assert.equal(S.quest(s),'base');
assert.equal(S.craft(s,'plank'),'done');
assert.equal(S.build(s,'foundation',-1,0),'done');
assert.equal(S.build(s,'workbench',-2,0),'done');
assert.equal(S.quest(s),'research');
assert.equal(S.gather(s,{type:'site',id:'siteWest',x:-9,y:4}),'foundrecord');
assert.equal(S.gather(s,{type:'site',id:'siteEast',x:22,y:3}),'foundrecord');
assert.equal(S.quest(s),'restore');
const eventState=S.newGame();eventState.time=359;S.tick(eventState,2);
assert.equal(eventState.event.type,'cache');
assert.equal(S.gather(eventState,eventState.event),'gathered');
assert.equal(eventState.event,null);
assert.equal(S.research(s,'advanced'),'newtech');
assert.equal(S.research(s,'electronicsTech'),'newtech');
s.buildings.push({type:'solar',x:0,y:2,level:1,charge:0},
 {type:'cable',x:1,y:2,level:1},{type:'lamp',x:2,y:2,level:1});
s.time=360;S.electricity(s,1);assert.equal(s.buildings.at(-1).powered,true);
s.time=0;S.electricity(s,1);assert.equal(s.buildings.at(-1).powered,false);
assert.equal(TZ.save.write(1,s),true);
assert.equal(TZ.save.read(1).state.logs.length,3);
assert.equal(TZ.save.decode('broken'),null);
assert.equal(TZ.save.write(1,s),true);
storage.set(TZ.save.prefix+'slot1','broken');
assert.ok(TZ.save.read(1),'backup restores a damaged save');
assert.deepEqual(Object.keys(TZ.locales.ru).sort(),Object.keys(TZ.locales.en).sort());
for(const id of Object.keys(TZ.items)){
 assert.ok(TZ.locales.ru[id]&&TZ.locales.ru[id+'_desc'],id);
}
for(const id of [...Object.keys(TZ.buildings),...TZ.biomes,...Object.keys(TZ.techs)]){
 assert.ok(TZ.locales.ru[id],id);
}
console.log('Zero True: world, survival, crafting, building, power, saves and locales OK');
