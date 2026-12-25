import test from 'node:test';
import assert from 'node:assert/strict';
import {scanSteamShortcuts,cleanShortcutPath} from '../lib/steam-shortcuts.mjs';

const account='100';
const entries=[
 {appId:3256501531,title:'Young_Again_s02.c11_Public',exe:'"E:\\Games\\Young Again\\Game.exe"',options:''},
 {appId:3256501532,title:'Same Name',exe:'"D:\\Other\\Other.exe"',options:''},
 {appId:3256501533,title:'Title Match',exe:'"D:\\Missing\\x.exe"',options:''},
 {appId:3256501534,title:'Already Linked',exe:'"D:\\Linked\\x.exe"',options:''},
 {appId:3256501535,title:'Dante Owned',exe:'"C:\\Dante.exe"',options:'--taiga-launch abc'}
];
const games=[
 {id:'g1',title:'Young Again',path:'E:/Games/Young Again/Game.exe',bindings:{}},
 {id:'g2',title:'Title Match',path:'D:\\Different\\file.exe',bindings:{}},
 {id:'g3',title:'Already Linked',path:'D:\\Linked\\x.exe',bindings:{'100':3256501534}},
 {id:'g4',title:'Already Linked Other',path:'D:\\Linked\\x.exe',bindings:{}}
];

test('normalizes Windows paths from shortcuts', () => {
 assert.equal(cleanShortcutPath('"E:/Games/Young Again/Game.exe"'),'e:\\games\\young again\\game.exe');
});

test('matches by executable then title, skips linked and managed shortcuts', () => {
 const items=scanSteamShortcuts(entries,games,account);
 const byId=Object.fromEntries(items.map(x=>[x.appId,x]));
 assert.equal(byId[3256501531].candidate.id,'g1');
 assert.equal(byId[3256501531].candidate.match,'exe');
 assert.equal(byId[3256501532].candidate,null);
 assert.equal(byId[3256501533].candidate.id,'g2');
 assert.equal(byId[3256501533].candidate.match,'name');
 assert.equal(byId[3256501534].linked.id,'g3');
 assert.equal(byId[3256501534].candidate,null);
 assert.equal(byId[3256501535].managed,true);
 assert.equal(byId[3256501535].candidate,null);
});

test('does not offer games already bound in the current account', () => {
 const entriesOnly=[{appId:3256501536,title:'Title Match',exe:'D:\\nope.exe',options:''}];
 const bound=[{id:'g2',title:'Title Match',path:'D:\\Different\\file.exe',bindings:{'100':999}}];
 assert.equal(scanSteamShortcuts(entriesOnly,bound,account)[0].candidate,null);
});
