// Dante Overlay: cola de tarjetas (logro desbloqueado / jugando ahora / sesión terminada).
// Sonidos (web/sounds/) y presets "steam"/"ps5" adaptados de "Achievements"
// por JokerVerse (MIT) — ver web/sounds/NOTICE.txt para el crédito completo.
// Los eventos llegan por preload (Electron) como {type, preset, sound, duration, ...}.
// - achievement: preset compact (default, icono protagonista) | cinematic (hero grande) | minimal.
// - nowplaying: tarjeta de inicio de sesión (sin la palabra "Achievements").
// - sessionend: tarjeta de cierre con la duración de ESTA sesión y el total.
(() => {
  'use strict';
  const stack = document.getElementById('stack');
  const queue = [];
  let active = null;

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };

  function fmtSecs(s) {
    s = Math.max(0, Math.round(Number(s) || 0));
    if (s < 60) return s + 's';
    const m = Math.floor(s / 60), h = Math.floor(m / 60);
    if (h > 0) return h + 'h ' + String(m % 60).padStart(2, '0') + 'm';
    return m + 'm';
  }

  // Sonidos propios (WebAudio, sin assets): chime suave y pop corto.
  let actx = null;
  const SOUND_FILES = {steam: '/sounds/steam.wav', arkham: '/sounds/Arkham.wav', 'epic-games': '/sounds/Epic Games.wav', 'gog-galaxy': '/sounds/GOG Galaxy.wav', indiana: '/sounds/Indiana.wav', notify: '/sounds/notify.wav', playstation: '/sounds/playstation.wav', playstation5: '/sounds/Playstation5.wav', platinum: '/sounds/platinum.wav', 'ps5-platinum': '/sounds/Playstation5 Platinum.wav', popcorn: '/sounds/Popcorn.wav', 'steam-deck': '/sounds/Steam Deck.wav', 'windows-10': '/sounds/Windows 10.wav', 'windows-8': '/sounds/Windows 8.wav', xbox: '/sounds/xbox.wav', 'xbox-mythic': '/sounds/Xbox Mythic.wav', 'xbox-rare': '/sounds/Xbox Rare.wav', 'xbox-rare-v1': '/sounds/Xbox Rare.v1.wav', 'xbox-v1': '/sounds/Xbox.v1.wav'};
  function playSound(kind, volPct) {
    if (!kind || kind === 'none') return;
    const vg = Math.max(0, Math.min(1, (volPct === undefined ? 55 : Number(volPct) || 0) / 100));
    const file = SOUND_FILES[kind];
    if (file) {
      try {
        const au = new Audio(file);
        au.volume = Math.max(.02, vg * .9);
        au.play().catch(() => playSound('chime', volPct));
        return;
      } catch {}
    }
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume().catch(() => {});
      const t = actx.currentTime;
      const tone = (freq, at, dur, type, vol) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = type || 'sine';
        o.frequency.setValueAtTime(freq, at);
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime((vol || 0.12) * vg, at + 0.015);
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
        tone(1318.5, t, 0.55, 'sine', 0.11);
        tone(1760, t + 0.09, 0.7, 'sine', 0.09);
        tone(2637, t + 0.09, 0.35, 'sine', 0.03);
      }
    } catch {}
  }

  function heroBlock(p, chip) {
    const art = p.art || {};
    const hero = el('div', 'hero');
    const bgUrl = art.hero || art.cover || art.wide || '';
    if (bgUrl) {
      const img = el('img', 'bg');
      img.src = bgUrl;
      img.alt = '';
      hero.appendChild(img);
    }
    if (chip) hero.appendChild(el('span', 'eyebrow-top', chip));
    if (art.logo) {
      const logo = el('img', 'logo');
      logo.src = art.logo;
      logo.alt = '';
      logo.addEventListener('error', () => logo.replaceWith(el('div', 'gametitle', p.gameTitle || '')));
      hero.appendChild(logo);
    } else if (p.gameTitle) {
      hero.appendChild(el('div', 'gametitle', p.gameTitle));
    }
    return hero;
  }

  // Tarjeta de sesión: inicio (nowplaying) o cierre con duración (sessionend).
  function buildSessionCard(p) {
    const end = p.type === 'sessionend';
    const card = el('div', 'card session');
    card.appendChild(heroBlock(p, end ? 'Finished' : 'Now Playing'));
    const body = el('div', 'body');
    const texts = el('div', 'texts');
    texts.appendChild(el('div', 'eyebrow', end ? 'Session complete' : 'Session started'));
    const art = p.art || {};
    if (!art.logo && p.gameTitle) texts.appendChild(el('div', 'title', p.gameTitle));
    let sub;
    if (end) {
      sub = 'Played ' + fmtSecs(p.sessionSeconds) + ' this session';
      if (Number(p.totalSeconds) > 0) sub += ' · ' + fmtSecs(p.totalSeconds) + ' total';
    } else {
      sub = p.sub || 'Playtime starting!';
    }
    texts.appendChild(el('div', 'desc', sub));
    body.appendChild(texts);
    card.appendChild(body);
    return card;
  }

  // Logro compacto (default): icono protagonista con borde, badge de rareza,
  // título/descripción y miniatura de la captura si llegó.
  function buildCompactCard(p) {
    const a = p.achievement || {};
    const card = el('div', 'card preset-compact');
    const row = el('div', 'compact-row');
    const wrap = el('div', 'iconwrap');
    if (p.icon) {
      const icon = el('img', 'ach-icon-lg');
      icon.src = p.icon;
      icon.alt = '';
      wrap.appendChild(icon);
    } else {
      wrap.appendChild(el('div', 'ach-icon-lg ach-placeholder', '★'));
    }
    const pct = Number(a.globalPercent);
    if (Number.isFinite(pct) && pct > 0) wrap.appendChild(el('span', 'rarity-badge', pct.toFixed(1).replace(/\.0$/, '') + '%'));
    row.appendChild(wrap);

    const texts = el('div', 'texts');
    texts.appendChild(el('div', 'compact-title', a.title || p.title || ''));
    if (a.description) texts.appendChild(el('div', 'compact-desc', a.description));
    const total = Number(p.total) || 0, unlocked = Number(p.unlocked) || 0;
    if (total > 0) texts.appendChild(el('div', 'compact-meta', (p.gameTitle ? p.gameTitle + ' · ' : '') + unlocked + ' / ' + total));
    else if (p.gameTitle) texts.appendChild(el('div', 'compact-meta', p.gameTitle));
    row.appendChild(texts);

    card.appendChild(row);
    return card;
  }

  // Logro minimal: píldora pequeña, icono circular + textos en una línea.
  function buildMinimalCard(p) {
    const a = p.achievement || {};
    const card = el('div', 'card preset-minimal');
    const row = el('div', 'minimal-row');
    if (p.icon) {
      const icon = el('img', 'ach-icon-sm');
      icon.src = p.icon;
      icon.alt = '';
      row.appendChild(icon);
    }
    const texts = el('div', 'texts');
    texts.appendChild(el('div', 'title', a.title || p.title || ''));
    if (a.description) texts.appendChild(el('div', 'desc desc-1', a.description));
    row.appendChild(texts);
    card.appendChild(row);
    return card;
  }

  // Logro cinematic: hero grande del juego + barra de progreso (el diseño anterior).
  function buildCinematicCard(p) {
    const a = p.achievement || {};
    const card = el('div', 'card achievement');
    card.appendChild(heroBlock(p, ''));
    const body = el('div', 'body');
    if (p.icon) {
      const icon = el('img', 'ach-icon');
      icon.src = p.icon;
      icon.alt = '';
      body.appendChild(icon);
    }
    const texts = el('div', 'texts');
    texts.appendChild(el('div', 'eyebrow', 'Achievement unlocked'));
    texts.appendChild(el('div', 'title', a.title || p.title || ''));
    if (a.description) texts.appendChild(el('div', 'desc', a.description));
    const total = Number(p.total) || 0, unlocked = Number(p.unlocked) || 0;
    if (total > 0) {
      const meta = el('div', 'meta');
      const bar = el('div', 'bar');
      const fill = document.createElement('i');
      fill.style.width = Math.min(100, Math.round(unlocked * 1000 / total) / 10) + '%';
      bar.appendChild(fill);
      meta.appendChild(bar);
      meta.appendChild(el('span', 'count', unlocked + ' / ' + total));
      const pct = Number(a.globalPercent);
      if (Number.isFinite(pct) && pct > 0) meta.appendChild(el('span', 'rarity', pct.toFixed(1).replace(/\.0$/, '') + '%'));
      texts.appendChild(meta);
    }
    body.appendChild(texts);
    if (p.screenshot) {
      const shot = el('img', 'compact-shot');
      shot.src = p.screenshot;
      shot.alt = '';
      body.appendChild(shot);
    }
    card.appendChild(body);
    return card;
  }

  // Presets adaptados de la referencia "Achievements" (JokerVerse, MIT):
  // steam = su preset Steam (cuadrado, degradado oscuro); ps5 = su preset PS5.
  function buildRefCard(p, variant) {
    const a = p.achievement || {};
    const card = el('div', 'card preset-' + variant);
    const row = el('div', 'ref-row');
    if (p.icon) {
      const icon = el('img', 'ref-icon');
      icon.src = p.icon;
      icon.alt = '';
      row.appendChild(icon);
    }
    const texts = el('div', 'texts');
    texts.appendChild(el('div', 'ref-title', a.title || p.title || ''));
    if (a.description) texts.appendChild(el('div', 'ref-desc', a.description));
    row.appendChild(texts);
    card.appendChild(row);
    return card;
  }

  function buildCard(p) {
    if (p.type === 'nowplaying' || p.type === 'sessionend') return buildSessionCard(p);
    const card = p.preset === 'cinematic' ? buildCinematicCard(p)
      : p.preset === 'minimal' ? buildMinimalCard(p)
      : (p.preset === 'steam' || p.preset === 'ps5') ? buildRefCard(p, p.preset)
      : buildCompactCard(p);
    card.classList.add('cat-' + (p.category || 'steam'));
    return card;
  }

  function next() {
    if (active || !queue.length) return;
    const p = queue.shift();
    // Escala por transform sobre el stack (la ventana se dimensiona en main);
    // el origen sigue la posición configurada para que crezca hacia adentro.
    const sc = Math.max(.6, Math.min(1.6, Number(p.scale) || 1));
    const pos = String(p.position || 'bottom-right');
    stack.style.transform = 'scale(' + sc + ')';
    stack.style.transformOrigin = (pos.includes('top') ? 'top ' : 'bottom ') + (pos.includes('left') ? 'left' : pos.includes('center') ? 'center' : 'right');
    // Anclar arriba/abajo según la posición configurada de la ventana.
    const topSide = String(p.position || '').startsWith('top');
    document.body.style.placeItems = topSide ? 'start center' : 'end center';
    document.body.style.padding = topSide ? '12px 0 0' : '0 0 14px';
    const card = buildCard(p);
    active = card;
    stack.appendChild(card);
    if (p.type === 'achievement') playSound(p.sound || 'chime', p.volume);
    requestAnimationFrame(() => requestAnimationFrame(() => card.classList.add('in')));
    const wait = Math.max(2500, Number(p.duration) || 5000);
    setTimeout(() => {
      card.classList.remove('in');
      card.classList.add('out');
      setTimeout(() => {
        card.remove();
        if (active === card) active = null;
        next();
      }, 320);
    }, wait);
  }

  function enqueue(p) {
    if (!p || typeof p !== 'object') return;
    queue.push(p);
    if (queue.length > 6) queue.splice(0, queue.length - 6);
    next();
  }

  if (window.danteOverlay && typeof window.danteOverlay.onEvent === 'function') {
    window.danteOverlay.onEvent(enqueue);
  } else {
    window.addEventListener('dante-overlay', e => enqueue(e.detail));
  }

  // Demo en el navegador (Dante → Overlay → Probar): ?demo=achievement|nowplaying|sessionend
  const demo = new URLSearchParams(location.search).get('demo');
  if (demo === 'achievement' || demo === 'nowplaying' || demo === 'sessionend') {
    setTimeout(() => enqueue({
      type: demo,
      preset: 'compact',
      sound: 'chime',
      duration: 8000,
      gameTitle: 'Spider-Man: Miles Morales',
      icon: '',
      art: {},
      sub: 'Playtime starting!',
      sessionSeconds: 3725,
      totalSeconds: 54000,
      achievement: {title: demo === 'achievement' ? 'Venom Punch!' : '', description: 'Defeat an enemy with a Venom Punch.', globalPercent: 12.4},
      unlocked: 7, total: 50,
    }), 250);
  }
})();
