import {gameStatus} from './game-status.mjs';

// Shortcuts whose cadastro says they are not installed. They stay in Steam as
// shortcuts (and stay launchable); only the library presentation treats them as
// uninstalled.
export function virtualUninstalledIds(games, config) {
 const account = config && config.account;
 if (!account || !Array.isArray(games)) return [];
 const ids = [];
 for (const game of games) {
  if (!game || game.demo || game.hidden) continue;
  const appId = Number(game.bindings?.[account]) || 0;
  if (!appId) continue;
  let status = '';
  try { status = gameStatus(game, config).status; } catch {}
  const missing = game.notInstalled || status === 'NOT_INSTALLED';
  if (missing) ids.push(appId);
 }
 return [...new Set(ids)].sort((a, b) => a - b);
}
