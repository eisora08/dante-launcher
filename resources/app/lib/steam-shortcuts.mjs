import {normalize} from './files.mjs';

export function cleanShortcutPath(value){
 return String(value||'').trim().replace(/^"+|"+$/g,'').replace(/\//g,'\\').replace(/\\+/g,'\\').replace(/\\$/g,'').toLowerCase();
}

function managedShortcut(entry){
 return /(?:^|\s)--taiga-launch(?:\s|$)/i.test(String(entry?.options||''));
}

function unboundGame(game,account){
 return game&&!game.hidden&&!game.demo&&!game.native&&!game.bindings?.[account];
}

function candidateFor(entry,games,account){
 const exe=cleanShortcutPath(entry.exe);
 const path=g=>cleanShortcutPath(g.path);
 const root=g=>cleanShortcutPath(g.gameRoot);
 const exact=exe?games.filter(g=>unboundGame(g,account)&&(path(g)===exe||root(g)===exe||(root(g)&&exe.startsWith(root(g)+'\\')))):[];
 if(exact.length===1)return {id:exact[0].id,title:exact[0].title,match:'exe'};
 const key=normalize(entry.title);
 if(!key)return null;
 const byName=games.filter(g=>unboundGame(g,account)&&normalize(g.title)===key);
 return byName.length===1?{id:byName[0].id,title:byName[0].title,match:'name'}:null;
}

// Read-only view of shortcuts.vdf entries for the current account. A shortcut
// already bound to a Dante game is never offered again; unbound shortcuts show
// the best matching Dante game (or null when a new entry must be created).
export function scanSteamShortcuts(entries,games,account){
 const list=Array.isArray(entries)?entries:[],db=Array.isArray(games)?games:[];
 return list.filter(entry=>entry&&entry.appId&&entry.appId>=2147483648).map(entry=>{
  const appId=Number(entry.appId)>>>0;
  const bound=db.find(g=>g&&g.bindings?.[account]===appId);
  const managed=managedShortcut(entry);
  return {
   appId,
   title:String(entry.title||''),
   exe:String(entry.exe||''),
   options:String(entry.options||''),
   managed,
   linked:bound?{id:bound.id,title:bound.title}:null,
   candidate:bound||managed?null:candidateFor(entry,db,account)
  };
 });
}
