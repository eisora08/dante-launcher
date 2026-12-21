// Adaptador Dante para los presets de la referencia "Achievements" (JokerVerse, MIT).
// Define window.api / window.electronAPI (lo que esos presets esperan) y mapea
// los eventos del overlay de Dante al payload que cada preset consume.
(() => {
  'use strict';
  let cb = null;
  const api = {
    onNotification(fn) { cb = fn; },
    notificationRenderReady() {},
    closeNotificationWindow() {
      try { if (window.danteOverlay && window.danteOverlay.hide) window.danteOverlay.hide(); } catch {}
    },
    getDisplayWorkArea: async () => ({
      x: 0, y: 0,
      width: (window.screen && window.screen.availWidth) || window.innerWidth || 1920,
      height: (window.screen && window.screen.availHeight) || window.innerHeight || 1080,
    }),
    screenshotReady() {},
  };
  window.api = api;
  window.electronAPI = api;

  function map(p) {
    const a = (p && p.achievement) || {};
    const art = (p && p.art) || {};
    const header = art.wide || art.hero || art.cover || '';
    const bg = art.hero || art.cover || art.wide || '';
    return {
      iconPath: p.icon || '', icon: p.icon || '', imagePath: p.icon || '', image: p.icon || '', iconUrl: p.icon || '',
      displayName: a.title || '', title: a.title || '', name: a.title || '',
      description: a.description || '', desc: a.description || '',
      gameName: p.gameTitle || '', gameTitle: p.gameTitle || '', appName: p.gameTitle || '',
      headerPath: header, headerUrl: header, backgroundPath: bg, backgroundUrl: bg, backgroundImage: bg,
      scale: Number(p && p.scale) || 1,
      position: p.position || '',
      presetPosition: ({'top-center': 'center-top', 'bottom-center': 'center-bottom'})[p.position] || p.position || '',
      pos: ({'top-center': 'center-top', 'bottom-center': 'center-bottom'})[p.position] || p.position || '',
      corner: p.position || '',
      globalPercent: a.globalPercent || 0, global_percent: a.globalPercent || 0,
      unlocked: p.unlocked || 0, total: p.total || 0,
      isPlatinum: p.category === 'platinum' || a.grade === 'P' || !!(p.total && p.unlocked >= p.total),
      grade: a.grade || '', category: p.category || '',
      screenshot: p.screenshot || '', screenshotPath: p.screenshot || '',
      duration: p.duration || 5000,
    };
  }

  // Sonido por categoría: el payload ya trae el `sound` resuelto por Dante
  // (archivo de la referencia o synth de respaldo).
  const SOUND_FILES = {steam: '/sounds/steam.wav', arkham: '/sounds/Arkham.wav', 'epic-games': '/sounds/Epic Games.wav', 'gog-galaxy': '/sounds/GOG Galaxy.wav', indiana: '/sounds/Indiana.wav', notify: '/sounds/notify.wav', playstation: '/sounds/playstation.wav', playstation5: '/sounds/Playstation5.wav', platinum: '/sounds/platinum.wav', 'ps5-platinum': '/sounds/Playstation5 Platinum.wav', popcorn: '/sounds/Popcorn.wav', 'steam-deck': '/sounds/Steam Deck.wav', 'windows-10': '/sounds/Windows 10.wav', 'windows-8': '/sounds/Windows 8.wav', xbox: '/sounds/xbox.wav', 'xbox-mythic': '/sounds/Xbox Mythic.wav', 'xbox-rare': '/sounds/Xbox Rare.wav', 'xbox-rare-v1': '/sounds/Xbox Rare.v1.wav', 'xbox-v1': '/sounds/Xbox.v1.wav'};
  let actx = null;
  function playSynth(kind, vg) {
    vg = Math.max(0, Math.min(1, vg === undefined ? 0.55 : vg));
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume().catch(() => {});
      const t = actx.currentTime;
      const tone = (freq, at, dur, vol) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(freq, at);
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(vol * vg, at + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
        o.connect(g).connect(actx.destination);
        o.start(at);
        o.stop(at + dur + 0.05);
      };
      if (kind === 'pop') {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(540, t);
        o.frequency.exponentialRampToValueAtTime(170, t + 0.14);
        g.gain.setValueAtTime(0.16 * vg, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        o.connect(g).connect(actx.destination);
        o.start(t);
        o.stop(t + 0.2);
      } else {
        tone(1318.5, t, 0.55, 0.11);
        tone(1760, t + 0.09, 0.7, 0.09);
      }
    } catch {}
  }
  function playSound(kind, volPct) {
    if (!kind || kind === 'none') return;
    const vg = Math.max(0, Math.min(1, (volPct === undefined ? 55 : Number(volPct) || 0) / 100));
    const file = SOUND_FILES[kind];
    if (file) {
      try {
        const au = new Audio(file);
        au.volume = Math.max(.02, vg * .9);
        au.play().catch(() => playSynth('chime', vg));
        return;
      } catch {}
    }
    playSynth(kind, vg);
  }

  window.addEventListener('DOMContentLoaded', () => {
    if (window.danteOverlay && window.danteOverlay.onEvent) {
      window.danteOverlay.onEvent(p => {
        if (p && p.type === 'achievement') playSound(p.sound || 'chime', p.volume);
        if (cb) { try { cb(map(p)); } catch {} }
      });
    }
  });
})();
