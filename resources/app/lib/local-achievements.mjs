import fs from 'node:fs';import path from 'node:path';import {json,digest} from './files.mjs';import {zipEntries,readZipEntry} from './zip.mjs';
const isFile=f=>{try{return fs.statSync(f).isFile();}catch{return false;}};
const cache=new Map();
export function readProgress(file){const st=fs.statSync(file);if(st.size>8*1024*1024)throw Error('Arquivo de conquistas excede 8 MB.');const signature=st.size+':'+st.mtimeMs+':'+st.ctimeMs,old=cache.get(file);if(old?.signature===signature)return structuredClone(old.value);let value;
 const special=/\.(ini|cfg)$/i.test(file)||/(^|[\\/])achievement$/i.test(file)?otherFormats(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''),file):null;
 if(special)value=special;
 else if(/\.(ini|cfg)$/i.test(file)){value={};let entry=null;const names={achieved:'earned',earned:'earned',unlocked:'earned',unlocktime:'earned_time',earnedtime:'earned_time',timestamp:'earned_time',time:'earned_time',progress:'progress',curprogress:'progress',maxprogress:'max_progress'};
  for(const line of fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'').split(/\r?\n/)){const section=line.match(/^\s*\[([^\]\r\n]+)\]\s*$/);if(section){entry=section[1].trim();continue;}const field=line.match(/^\s*(Achieved|Earned|Unlocked|UnlockTime|EarnedTime|Timestamp|Time|Progress|CurProgress|MaxProgress)\s*=\s*([^;#\r\n]*)/i);if(!entry||!field||/^steamachievements$/i.test(entry))continue;const raw=field[2].trim(),n=/^(true|yes)$/i.test(raw)?1:/^(false|no)$/i.test(raw)?0:Number(raw);if(!Number.isFinite(n))continue;(value[entry]||={})[names[field[1].toLowerCase()]]=n;}}else value=json(file,null);
 cache.set(file,{signature,value});if(cache.size>96)cache.delete(cache.keys().next().value);return structuredClone(value);
}
// Formatos de outros emuladores de Steam (mesmos locais e formatos que o Hydra Launcher, MIT, documenta):
// SKIDROW (achiev.ini: nome=1@...@hora), 3DM ([State]/[Time] em hexadecimal), RLD!/dodi (State/Time em hexadecimal),
// user_stats.ini (SteamData: "nome"={unlocked = true, time = ...}) e Razor1911 (arquivo "achievement": nome 1 hora).
const hexUint=v=>{const b=Buffer.from(String(v||'').trim().replace(/^0x/i,''),'hex');return b.length>=4?b.readUInt32LE(0):b.length?b.readUIntLE(0,b.length):NaN;};
function iniSections(text){const out={};let cur='';for(const line of text.split(/\r?\n/)){const t=line.trim();if(!t||/^[;#]/.test(t))continue;const sec=t.match(/^\[([^\]]+)\]$/);if(sec){cur=sec[1].trim();out[cur]||={};continue;}const i=t.indexOf('=');if(i<0)continue;(out[cur]||={})[t.slice(0,i).trim().replace(/^"|"$/g,'')]=t.slice(i+1).trim();}return out;}
export function otherFormats(text,file=''){
 if(/(^|[\\/])achievement$/i.test(file)){const value={};for(const line of text.split(/\r?\n/)){const [name,state,time]=line.trim().split(/\s+/);if(name&&/^[01]$/.test(state||''))value[name]={earned:state==='1'?1:0,earned_time:Number(time)||0};}return Object.keys(value).length?value:null;}
 const ini=iniSections(text),key=k=>Object.keys(ini).find(x=>x.toLowerCase()===k);
 // user_stats.ini
 const us=key('achievements');if(us&&Object.values(ini[us]).some(v=>/unlocked\s*=/.test(v))){const value={};for(const [name,raw] of Object.entries(ini[us])){const v=String(raw);const prog=v.match(/(?:^|[{,\s])(?:progress|value)\s*=\s*(\d+(?:\.\d+)?)/i)?.[1];value[name]={earned:/\bunlocked\s*=\s*true\b/i.test(v)?1:0,earned_time:Number(v.match(/(?:^|[{,\s])time\s*=\s*(\d+)/i)?.[1])||0,...(prog!==undefined?{progress:Number(prog)}:{})};}return value;}
 // SKIDROW: [Achievements] nome=1@...@hora
 if(us&&Object.values(ini[us]).some(v=>/^[01]@/.test(v))){const value={};for(const [name,raw] of Object.entries(ini[us])){const parts=String(raw).split('@');value[name]={earned:parts[0]==='1'?1:0,earned_time:Number(parts[parts.length-1])||0};}return value;}
 // 3DM: [State] nome=0101 / [Time] nome=hex
 const st=key('state'),tm=key('time');if(st&&Object.values(ini[st]).some(v=>/^[0-9a-f]{4,}$/i.test(v))){const value={};for(const [name,raw] of Object.entries(ini[st]))value[name]={earned:String(raw)==='0101'?1:0,earned_time:tm&&ini[tm][name]?hexUint(ini[tm][name])||0:0};return value;}
 // RLD!/dodi: [nome] State=hex Time=hex
 const rld=Object.entries(ini).filter(([sec,f])=>sec&&sec.toLowerCase()!=='steam'&&f.State!==undefined&&/^[0-9a-f]+$/i.test(f.State));if(rld.length&&rld.length===Object.keys(ini).filter(sec=>sec&&sec.toLowerCase()!=='steam').length){const value={};for(const [name,f] of rld)value[name]={earned:hexUint(f.State)===1?1:0,earned_time:f.Time&&/^[0-9a-f]+$/i.test(f.Time)?hexUint(f.Time)||0:Number(f.Time)||0};return value;}
 return null;
}
export const schemaRows=schema=>Array.isArray(schema)?schema:schema?.achievements||schema?.game?.availableGameStats?.achievements||schema?.achievement?.list||[];
export function progressEntries(state){const p=state?.achievements||state;if(!p||typeof p!=='object')return [];return Array.isArray(p)?p.map(a=>[String(a.name??a.apiname??a.id??''),a]):Object.entries(p);}
export function compatibleProgress(state,schema,{exact=false}={}){const expected=new Set(schemaRows(schema).map(a=>String(a.name??a.apiname??a.id))),entries=progressEntries(state);if(!expected.size||!entries.length||exact&&entries.length!==expected.size)return false;return entries.every(([id,a])=>expected.has(id)&&(a===true||a===false||a===0||a===1||a&&typeof a==='object'&&['earned','achieved','unlocked','earned_time','progress','max_progress'].some(k=>k in a)));}
export function achievementRoots(game,config,{env=process.env}={}){const roots=[],add=x=>{if(x)roots.push(path.resolve(x));},opts=game.achievementSettings||{},appId=opts.steamAppId||game.metadataSteamAppId||(game.native&&game.appId);add(opts.path);add(game.gameRoot);if(game.path&&!game.demo)add(path.dirname(game.path));if(appId){for(const base of [config.achievementRoot,env.APPDATA&&path.join(env.APPDATA,'SteamAchievements'),env.APPDATA&&path.join(env.APPDATA,'LocalAchievements'),env.APPDATA&&path.join(env.APPDATA,'Steam'),env.APPDATA&&path.join(env.APPDATA,'Goldberg SteamEmu Saves'),env.APPDATA&&path.join(env.APPDATA,'GSE Saves'),env.LOCALAPPDATA&&path.join(env.LOCALAPPDATA,'SteamAchievements'),env.LOCALAPPDATA&&path.join(env.LOCALAPPDATA,'LocalAchievements')].filter(Boolean))add(path.join(base,String(appId)));if(env.APPDATA)add(path.join(env.APPDATA,'SteamAchievements','settings',String(appId)));for(const dir of emulatorSaveDirs(appId,env))add(dir);for(const dir of repackerSaveDirs(appId,env))add(dir);}
// Split-brain del emulador: lanzado vía Steam, el emu puede guardar bajo el
// AppID del shortcut non-Steam (binding del juego) en vez del real. Se suman
// SOLO las carpetas de ese binding (nunca carpetas de otros juegos), con
// menor prioridad que las del AppID real.
for(const bid of [...new Set(Object.values(game.bindings||{}).map(Number).filter(Boolean))].filter(id=>String(id)!==String(appId))){for(const dir of emulatorSaveDirs(bid,env))add(dir);for(const dir of repackerSaveDirs(bid,env))add(dir);}
return [...new Set(roots)];}
// Locais onde os emuladores de Steam (Goldberg/GSE, CODEX, RUNE, EMPRESS, OnlineFix, CreamAPI, SKIDROW, RLD!, dodi,
// SmartSteamEmu, RLE, Razor1911, 3DM, LSX) gravam o progresso, conferido com a lista do Hydra Launcher (MIT).
export function emulatorSaveDirs(appId,env=process.env){const id=String(appId),pub=env.PUBLIC||(env.SystemDrive?path.join(env.SystemDrive+'\\','Users','Public'):''),docs=env.USERPROFILE?path.join(env.USERPROFILE,'Documents'):'',out=[];const add=(...p)=>{if(p[0])out.push(path.join(...p));};
 add(env.APPDATA,'Goldberg SteamEmu Saves',id);add(env.APPDATA,'GSE Saves',id);add(env.APPDATA,'EMPRESS',id,'remote',id);add(env.APPDATA,'EMPRESS',id);add(pub,'Documents','Steam','CODEX',id);add(pub,'Documents','Steam','RUNE',id);add(pub,'Documents','EMPRESS',id,'remote',id);add(pub,'Documents','OnlineFix',id,'Stats');add(env.APPDATA,'CreamAPI',id,'stats');add(docs,'SKIDROW',id,'SteamEmu','UserStats');add(env.LOCALAPPDATA,'SKIDROW',id,'Stats');add(env.PROGRAMDATA,'Steam','RLD!',id,'stats');add(env.APPDATA,'Steam','CODEX',id);add(env.LOCALAPPDATA,'anadius','LSX emu',id);
 add(pub,'Documents','OnlineFix',id);add(env.PROGRAMDATA,'RLD!',id);add(env.PROGRAMDATA,'Steam','Player',id,'stats');add(env.PROGRAMDATA,'Steam','dodi',id,'stats');add(docs,'Player',id,'SteamEmu','UserStats');add(env.LOCALAPPDATA,'SKIDROW',id,'SteamEmu','UserStats');add(env.APPDATA,'SmartSteamEmu',id,'User');add(env.APPDATA,'RLE',id);add(env.APPDATA,'.1911',id);
 return out;}
// Repacker (Steam emulado): saves que dejan los emuladores de Steam en juegos
// NO owned de la cuenta y sin .lua en config/lua. Clasificación propia, fuera
// de emulatorSaveDirs (emuladores) y del progreso nativo de Steam: si el
// archivo elegido cae aquí, la fuente se etiqueta "Repacker (Steam)".
export function repackerSaveDirs(appId,env=process.env){const id=String(appId),pub=env.PUBLIC||(env.SystemDrive?path.join(env.SystemDrive+'\\','Users','Public'):''),docs=env.USERPROFILE?path.join(env.USERPROFILE,'Documents'):'',out=[];const add=(...p)=>{if(p[0])out.push(path.join(...p));};
 add(pub,'Documents','Steam','CODEX',id);add(pub,'Documents','Steam','RUNE',id);add(pub,'Documents','OnlineFix',id,'Stats');add(pub,'Documents','OnlineFix',id);add(pub,'Documents','EMPRESS',id,'remote',id);
 add(env.APPDATA,'Goldberg SteamEmu Saves',id);add(env.APPDATA,'Goldberg UplayEmu Saves',id);add(env.APPDATA,'R1 UplayEmu Saves',id);add(env.APPDATA,'GSE Saves',id);add(env.APPDATA,'EMPRESS',id,'remote',id);add(env.APPDATA,'EMPRESS',id);
 add(env.APPDATA,'NemirtingasEpicEmu',id);add(env.APPDATA,'SmartSteamEmu',id,'User');add(env.APPDATA,'SmartSteamEmu',id);add(env.APPDATA,'Steam','CODEX',id);add(env.APPDATA,'CreamAPI',id,'stats');
 add(env.LOCALAPPDATA,'anadius','LSX emu','achievement_watcher',id);add(env.LOCALAPPDATA,'anadius','LSX emu',id);add(env.LOCALAPPDATA,'UniverseLAN',id);
 add(env.LOCALAPPDATA,'SKIDROW',id,'Stats');add(env.LOCALAPPDATA,'SKIDROW',id,'SteamEmu','UserStats');add(docs,'SKIDROW',id,'SteamEmu','UserStats');add(docs,'Player',id,'SteamEmu','UserStats');
 add(env.PROGRAMDATA,'Steam','RLD!',id,'stats');add(env.PROGRAMDATA,'RLD!',id);add(env.PROGRAMDATA,'Steam','Player',id,'stats');add(env.PROGRAMDATA,'Steam','dodi',id,'stats');
 return out;}
// Meritline/custom: definiciones en TSV (id<TAB>titulo<TAB>descripcion) o JSON + pack de iconos,
// con progreso en progress.txt ("id percent unlocked_unix") junto al juego (LARP data/<titleId>/)
// o en %LOCALAPPDATA%\victory\Achievements. Mismo pipeline que el local: normalizeLocal + iconos locales.
export function parseMeritlineProgress(text){
 const state={};let playtime=0;
 for(const line of String(text||'').split(/\r?\n/)){
  const t=line.trim();if(!t)continue;
  if(t.startsWith('#')){const m=t.match(/^#\s*playtime\s+(\d+)/i);if(m)playtime=Number(m[1])||0;continue;}
  const parts=t.split(/\s+/);if(parts.length<2||!/^\d+$/.test(parts[0]))continue;
  const at=Number(parts[2])||0;
  state[parts[0]]={progress:Math.max(0,Math.min(100,Number(parts[1])||0)),earned:at>0?1:0,earned_time:at||0};
 }
 return Object.keys(state).length?{state,playtime}:null;
}
function meritlineDirs(roots,env){
 const out=[],add=x=>{if(x){const r=path.resolve(x);if(!out.includes(r))out.push(r);}};
 for(const root of roots){
  if(!root||isFile(root))continue;
  add(root);add(path.join(root,'achievements'));
  try{for(const e of fs.readdirSync(path.join(root,'larp','data'),{withFileTypes:true}))if(e.isDirectory())add(path.join(root,'larp','data',e.name,'achievements'));}catch{}
 }
 if(env?.VICTORY_ACH_DIR)add(env.VICTORY_ACH_DIR);
 if(env?.LOCALAPPDATA)add(path.join(env.LOCALAPPDATA,'victory','Achievements'));
 return out;
}
function customSchemaFromDir(dir,language){
 if(!dir||isFile(dir))return null;
 for(const base of [dir,path.dirname(dir)]){
  for(const name of ['achievements.json','achievement_definitions.json','schema.json','definitions/achievements.json','custom_achievements.json']){
   const file=path.join(base,name);if(!isFile(file))continue;
   try{const schema=readProgress(file);if(schemaRows(schema).length)return {schema,base,label:'Custom'};}catch{}
  }
 }
 const langFile=language?`catalog_${language}.tsv`:null;
 for(const base of [dir,path.dirname(dir)]){
  let names=[];
  try{names=fs.readdirSync(base).filter(n=>/^catalog(_[a-z]{2}(-[A-Z]{2})?)?\.tsv$/i.test(n)||/^achievements\.tsv$/i.test(n));}catch{continue;}
  names.sort((a,b)=>{const rank=n=>n===langFile?0:n.toLowerCase()==='catalog.tsv'?1:n.toLowerCase()==='catalog_en.tsv'?2:3;return rank(a)-rank(b);});
  for(const name of names){
   try{
    const rows=[];
    for(const line of fs.readFileSync(path.join(base,name),'utf8').replace(/^\uFEFF/,'').split(/\r?\n/)){
     if(!line.trim())continue;
     const cols=line.split('\t');if(cols.length<2||!/^\d+$/.test(cols[0].trim()))continue;
     const id=cols[0].trim();
     const icon=isFile(path.join(base,'icons',id+'.png'))?'icons/'+id+'.png':isFile(path.join(base,id+'.png'))?id+'.png':'';
     rows.push({id,title:cols[1].trim(),description:(cols[2]||'').trim(),icon,lockedIcon:''});
    }
    if(rows.length)return {schema:rows,base,label:'Custom · Meritline'};
   }catch{}
  }
 }
 return null;
}
export function findCustomAchievements(roots,{env=process.env,language='en'}={}){
 for(const dir of meritlineDirs(roots,env)){
  const file=path.join(dir,'progress.txt');if(!isFile(file))continue;
  let parsed=null;try{parsed=parseMeritlineProgress(fs.readFileSync(file,'utf8'));}catch{continue;}
  if(!parsed)continue;
  const defs=customSchemaFromDir(dir,language)||roots.map(r=>customSchemaFromDir(r,language)).find(Boolean);
  if(defs)return {...defs,state:parsed.state,playtime:parsed.playtime,file};
 }
 return null;
}
// Tenoki: schema completo en tenoke.ini (textos por idioma, hidden, iconos en
// icons.zip junto al ini) y progreso en SteamData/user_stats.ini (formato
// Hydra ya parseado por otherFormats). Búsqueda acotada en el árbol del juego.
const TENOKI_SKIP=new Set(['saved','node_modules','.git','cache','d3d12','dml','crashes']);
function tenokiScan(roots){
 let ini=null,stats=null,statsLoose=null,visited=0;
 for(const root of roots){
  if(!root||isFile(root))continue;
  const queue=[{dir:path.resolve(root),depth:0}];
  while(queue.length&&visited<8000&&(!ini||!stats)){
   const {dir,depth}=queue.shift();let entries;
   try{entries=fs.readdirSync(dir,{withFileTypes:true});}catch{continue;}
   for(const e of entries){
    visited++;
    if(e.isFile()){
     const n=e.name.toLowerCase();
     if(!ini&&(n==='tenoke.ini'||n==='tenoki.ini'))ini=path.join(dir,e.name);
     else if(n==='user_stats.ini'){const f=path.join(dir,e.name);if(path.basename(dir).toLowerCase()==='steamdata'){if(!stats)stats=f;}else if(!statsLoose)statsLoose=f;}
    }else if(e.isDirectory()&&depth<6&&!TENOKI_SKIP.has(e.name.toLowerCase()))queue.push({dir:path.join(dir,e.name),depth:depth+1});
   }
  }
  if(ini&&stats)break;
 }
 return {ini,stats:stats||statsLoose};
}
function tenokeValue(raw){
 let v=String(raw||'').trim();
 if(v.startsWith('"')){const end=v.indexOf('"',1);if(end>0)v=v.slice(1,end);}
 else{v=v.replace(/\s+(?:#|\/\/|;).*$/,'').trim().replace(/^"|"$/g,'');}
 return v;
}
function parseTenokeIni(text){
 const sections=new Map();let cur=null;
 for(const rawLine of String(text||'').split(/\r?\n/)){
  const line=rawLine.trim();if(!line||line.startsWith('#')||line.startsWith('//')||line.startsWith(';'))continue;
  const sec=line.match(/^\[([^\]]+)\]/);if(sec){cur=sec[1].trim();if(!sections.has(cur))sections.set(cur,{});continue;}
  if(!cur)continue;const i=line.indexOf('=');if(i<0)continue;
  sections.get(cur)[line.slice(0,i).trim()]=tenokeValue(line.slice(i+1));
 }
 let appId=null;const tenoke=sections.get('TENOKE');if(tenoke&&/^\d+$/.test(tenoke.id||''))appId=Number(tenoke.id);
 const byId=new Map();
 for(const [sec,fields] of sections){
  const m=sec.match(/^ACHIEVEMENTS\.(.+)$/i);if(!m)continue;
  const rest=m[1],dot=rest.indexOf('.'),id=dot<0?rest:rest.slice(0,dot),sub=dot<0?'':rest.slice(dot+1).toLowerCase();
  if(!id)continue;
  if(!byId.has(id))byId.set(id,{name:id,displayName:{},description:{},hidden:0,icon:'',lockedIcon:''});
  const row=byId.get(id);
  if(sub==='name')Object.assign(row.displayName,fields);
  else if(sub==='desc'||sub==='description')Object.assign(row.description,fields);
  else if(!sub){if(fields.icon)row.icon=fields.icon;const gray=fields.icon_gray||fields.icongray;if(gray)row.lockedIcon=gray;if(fields.hidden!==undefined)row.hidden=fields.hidden;}
 }
 const schema=[...byId.values()].filter(r=>r.icon||Object.keys(r.displayName).length);
 return {schema:schema.length?schema:null,appId};
}
export function findTenokiAchievements(roots,{artDir=null}={}){
 const {ini,stats}=tenokiScan(roots);if(!ini)return null;
 let parsed=null;try{parsed=parseTenokeIni(fs.readFileSync(ini,'utf8').replace(/^\uFEFF/,''));}catch{return null;}
 if(!parsed?.schema)return null;
 const schema=parsed.schema,base=path.dirname(ini);
 let state={},file=null;
 if(stats&&isFile(stats)){
  try{
   const raw=readProgress(stats);
   if(raw&&typeof raw==='object'){
    const byUpper=new Map(schema.map(r=>[r.name.toUpperCase(),r.name]));
    for(const [k,v] of Object.entries(raw))state[byUpper.get(k.toUpperCase())||k]=v;
    file=stats;
   }
  }catch{}
 }
 const iconMap={};
 if(artDir){
  const zipPath=path.join(base,'icons.zip');
  if(isFile(zipPath)){
   try{
    const byName=new Map();for(const e of zipEntries(zipPath))byName.set(path.basename(e.name).toLowerCase(),e);
    const put=(fileName)=>{
     const entry=fileName?byName.get(path.basename(fileName).toLowerCase()):null;if(!entry)return '';
     try{
      const bytes=Buffer.from(readZipEntry(zipPath,entry));let ext=null;
      if(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))ext='png';
      else if(bytes[0]===255&&bytes[1]===216)ext='jpg';
      if(!ext||bytes.length>4*1024*1024)return '';
      const name=digest(bytes)+'.'+ext,dest=path.join(artDir,name);
      fs.mkdirSync(artDir,{recursive:true});if(!isFile(dest))fs.writeFileSync(dest,bytes);
      return '/art/'+name;
     }catch{return '';}
    };
    for(const r of schema){const m={icon:put(r.icon),lockedIcon:put(r.lockedIcon)};if(m.icon||m.lockedIcon)iconMap[r.name.toUpperCase()]=m;}
   }catch{}
  }
 }
 return {schema,state,file,base,appId:parsed.appId,iconMap,label:'Tenoki'};
}
export function findLocalDefinitions(roots){for(const root of roots){if(isFile(root))continue;for(const name of ['achievement_definitions.json','schema.json','steam_settings/achievements.json','definitions/achievements.json']){const file=path.join(root,name);if(!isFile(file))continue;try{const schema=readProgress(file);if(schemaRows(schema).length)return {schema,base:root};}catch{}}}return null;}
export function findLocalProgress(roots,schema,{historicalRoot=null}={}){const candidates=[],add=(file,rank,exact=false)=>{if(!isFile(file)||candidates.some(c=>c.file===file))return;try{const state=readProgress(file);if(compatibleProgress(state,schema,{exact}))candidates.push({state,file,base:path.dirname(file),rank,mtime:fs.statSync(file).mtimeMs});}catch{}};
 for(let rank=0;rank<roots.length;rank++){const root=roots[rank];if(isFile(root)){add(root,rank);continue;}for(const name of ['achievements.json','stats/achievements.json','steam_settings/achievements.json','achievements.ini','Achievements.ini','stats/achievements.ini','Stats/Achievements.ini','CreamAPI.Achievements.cfg','achiev.ini','user_stats.ini','SteamData/user_stats.ini','achievement'])add(path.join(root,name),rank);
  // Pastas de perfil dentro do jogo (3DM e parecidos): 3DMGAME/<perfil>/stats/achievements.ini.
  for(const sub of ['3DMGAME'])try{for(const e of fs.readdirSync(path.join(root,sub),{withFileTypes:true}).slice(0,20))if(e.isDirectory())add(path.join(root,sub,e.name,'stats','achievements.ini'),rank);}catch{}}
 // Historical shortcut IDs require an exact set of API names, never merely equal counts.
 if(!candidates.length&&historicalRoot)try{for(const entry of fs.readdirSync(historicalRoot,{withFileTypes:true}).slice(0,500))if(entry.isDirectory()&&!entry.isSymbolicLink()&&/^\d+$/.test(entry.name))for(const name of ['achievements.json','stats/achievements.json','achievements.ini'])add(path.join(historicalRoot,entry.name,name),1000,true);}catch{}
 candidates.sort((a,b)=>a.rank-b.rank||b.mtime-a.mtime);return candidates[0]||null;
}
