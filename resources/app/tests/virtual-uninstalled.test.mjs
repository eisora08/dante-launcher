import test from 'node:test';
import assert from 'node:assert/strict';
import {virtualUninstalledIds} from '../lib/virtual-uninstalled.mjs';

const config = {account: '100', steamDir: '', launchers: {}};

test('marks bound not-installed games without touching installed ones', () => {
 const games = [
  {id: 'a', notInstalled: true, bindings: {'100': 111}},
  {id: 'b', notInstalled: false, bindings: {'100': 222}, path: 'C:/Games/Game/Game.exe'},
  {id: 'c', demo: true, notInstalled: true, bindings: {'100': 333}},
  {id: 'd', hidden: true, notInstalled: true, bindings: {'100': 444}},
  {id: 'e', notInstalled: true, bindings: {'200': 555}},
  {id: 'f', notInstalled: true}
 ];
 assert.deepEqual(virtualUninstalledIds(games, config), [111]);
});

test('uses the active account and removes duplicate app ids', () => {
 const games = [
  {id: 'a', notInstalled: true, bindings: {'200': 900}},
  {id: 'b', notInstalled: true, bindings: {'200': 900}},
  {id: 'c', notInstalled: true, bindings: {'200': 800}}
 ];
 assert.deepEqual(virtualUninstalledIds(games, {account: '200'}), [800, 900]);
 assert.deepEqual(virtualUninstalledIds(games, {account: '100'}), []);
});
