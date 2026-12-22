// Startup do injetor: entra junto com a Steam (sem espera fixa de 15 s) e tenta conectar rápido enquanto ela abre.
import test from 'node:test';
import assert from 'node:assert/strict';
import {SteamInjector} from '../lib/steam-inject.mjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

function makeInjector(readiness) {
 const sent=[];
 const inj=new SteamInjector({scripts:async()=>({shared:'window.__ready__=true;'}),kindOf:()=>'shared'});
 inj.ws={readyState:1,send(){},close(){}};
 inj.sessions.set('T1','S1');inj.kinds.set('T1','shared');
 const delays=[];
 inj.schedule=(id,delay)=>{delays.push(delay);};
 inj.send=async(method,params)=>{
  const e=String(params.expression||'');
  if(e.startsWith('window.__TAIGA_INJECTED__==='))return {result:{value:false}};
  if(e==='document.readyState')return {result:{value:'complete'}};
  if(e.includes('performance.now()'))return {result:{value:readiness}};
  if(e.includes('window.__ready__=true;')){sent.push(e);return {result:{value:true}};}
  return {};
 };
 return {inj,delays,sent};
}

test('shared injection waits for Steam readiness instead of a fixed 15s delay',async()=>{
 const readiness={age:400,client:true,popup:true,store:true};
 const {inj,delays,sent}=makeInjector(readiness);
 assert.equal(await inj.ensure('T1'),false);
 assert.equal(sent.length,0);
 assert.ok(delays[0]>0&&delays[0]<=500,'short wait while the shared context settles');
 readiness.age=2200;readiness.store=false;
 assert.equal(await inj.ensure('T1'),false,'missing store still blocks');
 readiness.store=true;readiness.popup=false;
 assert.equal(await inj.ensure('T1'),false,'missing popup still blocks');
 readiness.popup=true;
 assert.equal(await inj.ensure('T1'),true,'injects well before the old 15s wait');
 assert.equal(sent.length,1);
 assert.equal(inj.injected.get('T1'),'shared');
 inj.stop();
});

test('disconnected injector retries on the fast timer between normal ticks',async()=>{
 const inj=new SteamInjector({scripts:async()=>({}),interval:3000,retryInterval:30});
 let connects=0;
 inj.connect=async()=>{connects++;};
 inj.start();
 await sleep(130);
 assert.ok(connects>=2,'retries before the 3s main interval: '+connects);
 inj.stop();
 const atStop=connects;
 await sleep(80);
 assert.equal(connects,atStop,'fast retry stops with the injector');
});
