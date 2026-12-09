import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {parseMeritlineProgress,findCustomAchievements} from '../lib/local-achievements.mjs';
import {AchievementProviderManager,normalizeLocal} from '../lib/achievement-manager.mjs';

const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452','hex');

test('Meritline progress.txt parses percent/unlocked/playtime',()=>{
 const r=parseMeritlineProgress('# id percent unlocked_unix\n# playtime 3600\n1 100 1796784522\n13 3 0\nbad line\n15 22\n');
 assert.equal(r.playtime,3600);
 assert.deepEqual(r.state['1'],{progress:100,earned:1,earned_time:1796784522});
 assert.deepEqual(r.state['13'],{progress:3,earned:0,earned_time:0});
 assert.deepEqual(r.state['15'],{progress:22,earned:0,earned_time:0});
 assert.equal(parseMeritlineProgress('# only comments\n'),null);
});

test('Custom loader finds LARP progress.txt + localized TSV + icon pack and feeds normalizeLocal',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'taiga-custom-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const gameRoot=path.join(dir,'Game');const achDir=path.join(gameRoot,'larp','data','7952987A','achievements');
 fs.mkdirSync(path.join(achDir,'icons'),{recursive:true});
 fs.writeFileSync(path.join(gameRoot,'game.exe'),'MZ');
 fs.writeFileSync(path.join(achDir,'progress.txt'),'# id percent unlocked_unix\n# playtime 60\n1 100 1796784522\n2 40 0\n');
 fs.writeFileSync(path.join(achDir,'catalog_en.tsv'),'1\tFirst\tDo it\n2\tSecond\tDo more\n3\tThird\tFinish\n');
 fs.writeFileSync(path.join(achDir,'catalog_es.tsv'),'1\tPrimero\tHazlo\n2\tSegundo\tHaz más\n3\tTercero\tTermina\n');
 fs.writeFileSync(path.join(achDir,'icons','1.png'),PNG);
 const found=findCustomAchievements([gameRoot],{env:{},language:'es'});
 assert.ok(found, 'custom set found');
 assert.equal(found.schema.length,3);
 assert.equal(found.schema[0].title,'Primero');
 assert.equal(found.schema[0].icon,'icons/1.png');
 assert.equal(found.schema[1].icon,'');
 assert.equal(found.state['1'].earned,1);
 assert.equal(found.playtime,60);
 const list=normalizeLocal(found.schema,found.state,'es','en');
 assert.equal(list.length,3);
 assert.equal(list.filter(a=>a.unlocked).length,1);
 assert.equal(list[1].progress,40);
});

test('Manager local provider reads custom set end-to-end (icons copied to art cache)',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'taiga-custom-mgr-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const gameRoot=path.join(dir,'Game');const achDir=path.join(gameRoot,'larp','data','ABC123','achievements');
 fs.mkdirSync(path.join(achDir,'icons'),{recursive:true});
 const exe=path.join(gameRoot,'game.exe');
 fs.writeFileSync(exe,'MZ');
 fs.writeFileSync(path.join(achDir,'progress.txt'),'1 100 1796784522\n2 10 0\n');
 fs.writeFileSync(path.join(achDir,'catalog_en.tsv'),'1\tFirst\tDo it\n2\tSecond\tDo more\n');
 fs.writeFileSync(path.join(achDir,'icons','1.png'),PNG);
 fs.writeFileSync(path.join(achDir,'icons','2.png'),PNG);
 const manager=new AchievementProviderManager({config:()=>({language:'en'}),dir,providers:{},account:()=>null,env:{}});
 const game={id:'g1',uuid:'11111111-2222-3333-4444-555555555555',title:'Custom Game',path:exe,gameRoot,profile:'pc',achievementSettings:{provider:'local',path:achDir}};
 const data=await manager.get(game);
 assert.equal(data.status,'ok');
 assert.equal(data.total,2);
 assert.equal(data.unlocked,1);
 assert.match(data.source,/Custom/);
 assert.ok(data.achievements[0].icon.startsWith('/art/'), 'local icon copied: '+data.achievements[0].icon);
});

test('Custom JSON definitions (schemaRows shape) also load',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'taiga-custom-json-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const achDir=path.join(dir,'stuff','achievements');fs.mkdirSync(achDir,{recursive:true});
 fs.writeFileSync(path.join(achDir,'progress.txt'),'7 100 42\n');
 fs.writeFileSync(path.join(achDir,'achievements.json'),JSON.stringify([{id:'7',displayName:'Seven',description:'Lucky',icon:'7.png'}]));
 fs.writeFileSync(path.join(achDir,'7.png'),PNG);
 const found=findCustomAchievements([achDir],{env:{},language:'en'});
 assert.ok(found);
 assert.equal(found.label,'Custom');
 assert.equal(found.schema[0].id,'7');
 assert.equal(found.state['7'].earned,1);
});
