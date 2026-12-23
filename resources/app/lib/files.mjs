import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
export function atomic(file, bytes) {
 fs.mkdirSync(path.dirname(file),{recursive:true});
 const tmp=file+'.'+crypto.randomBytes(6).toString('hex')+'.tmp';
 let fd;
 try {
  fd=fs.openSync(tmp,'w',0o600);
  fs.writeFileSync(fd,bytes);
  fs.fsyncSync(fd);
  fs.closeSync(fd);fd=undefined;
  fs.renameSync(tmp,file);
  // Best effort: persist the directory entry after the rename (not supported on Windows).
  try { const dirFd=fs.openSync(path.dirname(file),'r'); try { fs.fsyncSync(dirFd); } finally { fs.closeSync(dirFd); } } catch {}
 } finally {
  if(fd!==undefined){try{fs.closeSync(fd);}catch{}}
  if(fs.existsSync(tmp)){try{fs.unlinkSync(tmp);}catch{}}
 }
}
const corruptSeen=new Map();
export function json(file,fallback){
 if(!fs.existsSync(file))return fallback;
 let raw;
 try {
  raw=fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'');
  if(!raw.trim())throw Error('arquivo vazio');
  return JSON.parse(raw);
 } catch(error) {
  // Keep a copy of the damaged file once, so the original bytes are never silently lost.
  try {
   const st=fs.statSync(file),sig=st.size+':'+st.mtimeMs;
   if(corruptSeen.get(file)!==sig){
    corruptSeen.set(file,sig);
    const dest=file+'.corrupt-'+new Date().toISOString().replace(/[:.]/g,'-')+'.bak';
    fs.copyFileSync(file,dest);
    console.warn('[files] '+path.basename(file)+' inválido; cópia preservada em '+path.basename(dest));
   }
  } catch {}
  // Fall back to the last known-good backup written by save().
  const backup=file+'.bak';
  if(fs.existsSync(backup)){
   try {
    const restored=JSON.parse(fs.readFileSync(backup,'utf8').replace(/^\uFEFF/,''));
    console.warn('[files] usando backup válido de '+path.basename(file));
    return restored;
   } catch {}
  }
  console.warn('[files] '+path.basename(file)+' ilegível ('+error.message+'); usando valor padrão');
  return fallback;
 }
}
export function save(file,value,{backup=true}={}){
 const serialized=JSON.stringify(value,null,2);
 try {
  if(fs.existsSync(file)){
   const current=fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'');
   // Skip identical writes to avoid pointless disk churn.
   if(current===serialized)return;
   // Rotate the previous valid content to a recovery backup before replacing the file.
   if(backup&&current.trim()){JSON.parse(current);atomic(file+'.bak',current);}
  }
 } catch {}
 atomic(file,serialized);
}
// Daily snapshot in <dir>/snapshots/<name>-YYYY-MM-DD.json, keeping the latest `keep` days.
export function snapshot(file,{keep=7}={}){
 try{
  if(!fs.existsSync(file))return null;
  const dir=path.join(path.dirname(file),'snapshots'),base=path.basename(file).replace(/\.json$/i,''),now=new Date();
  const day=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
  const dest=path.join(dir,base+'-'+day+'.json');
  if(!fs.existsSync(dest)){
   const raw=fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'');
   if(!raw.trim())return null;
   JSON.parse(raw);
   fs.mkdirSync(dir,{recursive:true});
   atomic(dest,raw);
   const old=fs.readdirSync(dir).filter(n=>n.startsWith(base+'-')&&n.endsWith('.json')).sort();
   for(const name of old.slice(0,Math.max(0,old.length-keep)))try{fs.unlinkSync(path.join(dir,name));}catch{}
  }
  return dest;
 }catch{return null;}
}
export const normalize=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
export const digest=s=>crypto.createHash('sha256').update(s).digest('hex');
