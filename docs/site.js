// Dante Launcher landing — theme, language, interactions and live release data

const I18N = {
  es: {
    'meta.title': 'Dante Launcher — Tus juegos fuera de Steam, dentro de Steam',
    'meta.desc': 'Dante Launcher convierte tus juegos locales, repacks, ports, emuladores y Recomp en páginas nativas de Steam: arte, metadata, logros, overlay y playtime. Gratis y open source.',
    'a11y.skip': 'Saltar al contenido',
    'nav.features': 'Funciones',
    'nav.gallery': 'Galería',
    'nav.lumaforge': 'LumaForge',
    'nav.faq': 'Preguntas',
    'nav.download': 'Descargar',
    'theme.toLight': 'Cambiar a modo claro',
    'theme.toDark': 'Cambiar a modo oscuro',
    'hero.badge': 'Integrado en tu biblioteca de Steam',
    'hero.titleA': 'Tus juegos fuera de Steam,',
    'hero.titleB': 'ahora dentro de Steam.',
    'hero.subtitle': 'Dante Launcher convierte tus juegos locales, repacks, ports, emuladores y Recomp en páginas nativas de Steam: portada, metadata, logros, overlay y playtime. Steam sigue siendo Steam; Dante solo lo hace sentir completo.',
    'hero.cta': 'Descargar para Windows',
    'hero.github': 'Ver en GitHub',
    'hero.meta1': 'Windows 10 / 11 (64-bit)',
    'hero.meta2': 'Gratis y open source',
    'hero.meta3': 'Requiere Steam instalado',
    'hero.caption': 'Tu colección, catálogo Recomp y biblioteca de Steam',
    'platforms.label': 'Compatible con',
    'features.eyebrow': 'Por qué Dante',
    'features.title': 'Lo que un atajo de Steam no te da',
    'features.subtitle': 'Un juego añadido a mano queda como una entrada vacía. Dante lo convierte en un juego de verdad dentro de tu biblioteca, sin tocar tus juegos reales de Steam.',
    'f1.title': 'Integración nativa con Steam',
    'f1.text': 'Portada, hero, logo, icono, descripción, noticias y metadata reales en lugar de un atajo vacío. Tu juego se ve como uno comprado en Steam, con la misma interfaz y los mismos estilos.',
    'f2.title': 'Juegos instalados fuera de Steam',
    'f2.text': 'PC locales, repacks, ports, emuladores y juegos de otras tiendas. Si ya tenías un atajo no-Steam, Dante lo convierte conservando su AppID, arte y colecciones.',
    'f3.title': 'Logros como los de Steam',
    'f3.text': 'Resumen en la biblioteca, modal detallado, rareza, brillo en logros raros y cabecera de 100%. Lee logros locales, RetroAchievements, emuladores y tiendas; si un juego no tiene fuente, no inventa.',
    'f4.title': 'Overlay y notificaciones',
    'f4.text': 'Toasts de logros con tarjetas animadas, sonidos seleccionables, tarjetas de inicio y fin de sesión y modos nativo o personalizado.',
    'f5.title': 'Recomp sin complicaciones',
    'f5.text': 'Catálogo, páginas de release, historial, instalación y desinstalación. Protección contra duplicados y reposicionado seguro del ejecutable. Solo necesitas tu copia legal del juego.',
    'f6.title': 'Temas, plugins y modos de inicio',
    'f6.text': 'Tema recomendado Glass Dawn, sección nativa de temas de Steam, plugins LumaForge con interruptores por función y arranque en ventana, bandeja con overlay o solo integración. Tus juegos de Steam reales no se tocan.',
    'f7.title': 'Tus juegos de Steam, intactos',
    'f7.text': 'Dante no reemplaza a Steam ni toca tus juegos comprados: solo añade a tu biblioteca los juegos que tú decides importar. Steam sigue siendo el cliente que los abre, guarda tu playtime y muestra tus logros.',
    'gallery.eyebrow': 'Vista previa',
    'gallery.title': 'Así se ve por dentro',
    'gallery.subtitle': 'Capturas reales de Dante Launcher integrado con Steam.',
    'gallery.tab0': 'Antes y después',
    'gallery.tab1': 'Perfil de juego',
    'gallery.tab2': 'Logros',
    'gallery.tab3': 'Tiempo de juego',
    'gallery.tab4': 'Overlay',
    'gallery.tab5': 'Notificaciones',
    'gallery.tab6': 'Recomp',
    'gallery.tab7': 'Temas',
    'gallery.tab8': 'Plugins',
    'gallery.ba.before': 'Sin Dante',
    'gallery.ba.after': 'Con Dante',
    'gallery.ba.hint': 'Arrastra para comparar',
    'gallery.prev': 'Anterior',
    'gallery.next': 'Siguiente',
    'gallery.open': 'Ampliar imagen',
    'gallery.dot': 'Ver captura',
    'gallery.cap0.title': 'Antes y después',
    'gallery.cap0.text': 'Sin Dante, el juego queda como un atajo no-Steam vacío. Con Dante obtiene página completa: portada, hero, logo, descripción, metadata, noticias, logros y playtime.',
    'gallery.cap1.title': 'Perfil de juego integrado',
    'gallery.cap1.text': 'La ficha del juego se integra en tu biblioteca con perfil, portada, actividad, logros y playtime como cualquier título de Steam.',
    'gallery.cap2.title': 'Logros con interfaz nativa',
    'gallery.cap2.text': 'Resumen en la biblioteca, modal detallado, rareza y cabecera de 100% con el mismo lenguaje visual que Steam.',
    'gallery.cap3.title': 'Tiempo de juego real',
    'gallery.cap3.text': 'Steam contabiliza tus sesiones y muestra el playtime en el perfil y en la ficha del juego, igual que en un juego nativo.',
    'gallery.cap4.title': 'Overlay dentro del juego',
    'gallery.cap4.text': 'Tarjetas animadas de logros y sesiones, con presets, sonidos y posición que puedes elegir.',
    'gallery.cap5.title': 'Notificaciones y ajustes',
    'gallery.cap5.text': 'Toasts de logro desbloqueado y avisos de sesión con estilos nativo o personalizado, escala y duración configurables.',
    'gallery.cap6.title': 'Catálogo Recomp',
    'gallery.cap6.text': 'Explora, instala y actualiza proyectos Recomp con historial de versiones y protección contra duplicados.',
    'gallery.cap7.title': 'Temas de Steam',
    'gallery.cap7.text': 'Sección nativa de temas con previews, fuentes y el tema recomendado Glass Dawn.',
    'gallery.cap8.title': 'Plugins LumaForge',
    'gallery.cap8.text': 'Activa solo las funciones que quieras con interruptores por plugin desde un panel integrado.',
    'lumaforge.eyebrow': 'Opcional',
    'lumaforge.title': '¿Necesitas la integración LumaForge?',
    'lumaforge.subtitle': 'No es obligatoria: Dante Launcher funciona por sí solo. Si quieres más dentro de Steam, los plugins LumaForge (LumaForge CDP Proxy y steam-store-helper, mantenidos por eisora08) añaden funciones extra y cada una se puede activar o desactivar.',
    'lumaforge.note': 'Los plugins LumaForge son opcionales y parte del ecosistema LumaForge de eisora08.',
    'lf1.title': 'Scripts Lua dentro de Steam',
    'lf1.text': 'Panel LumaForge integrado en la tienda: explora, instala y fija scripts Lua, y añade juegos con el botón «Add via LumaForge».',
    'lf2.title': 'Descargador de scripts Lua',
    'lf2.text': 'Elige un proveedor y descarga el paquete Lua del juego desde un modal integrado en Steam, con estado, límites y opción de obtener manifiestos automáticamente.',
    'lf3.title': 'Fixes para juegos Lua',
    'lf3.text': 'Aplica y gestiona fixes de juegos compatibles desde el propio panel, sin salir de Steam.',
    'lf4.title': 'Cloud saves para juegos Lua',
    'lf4.text': 'Sincroniza partidas con Google Drive mediante CloudRedirect y mantén logros y playtime al día entre equipos.',
    'lf5.title': 'Control de versiones',
    'lf5.text': 'Descarga, sube o cambia la versión de un juego Lua cuando quieras, directamente desde Steam.',
    'lf6.title': 'Catálogo Recomp en la tienda',
    'lf6.text': 'Explora el catálogo Recomp integrado en la tienda de Steam y abre fichas completas con versiones, detalles y descarga.',
    'lf7.title': 'Fichas de juegos Recomp',
    'lf7.text': 'Cada juego Recomp tiene su propia página dentro de Steam con portada, media, versiones, requisitos y botones de instalación o actualización.',
    'lf8.title': 'Logros en tu perfil',
    'lf8.text': 'Tus juegos integrados muestran logros en tu perfil de Steam con el mismo aspecto que los juegos nativos.',
    'lf9.title': 'Actividad reciente en tu perfil',
    'lf9.text': 'La actividad reciente de tus juegos aparece en tu perfil de Steam como la de cualquier otro juego nativo.',
    'lf.prev': 'Anterior',
    'lf.next': 'Siguiente',
    'lf.open': 'Ampliar imagen',
    'lf.dot': 'Ver captura',
    'install.eyebrow': 'Descarga e instalación',
    'install.title': 'Descarga e instala en tres pasos',
    'install.subtitle': 'Sin configuraciones raras. Dante se apoya en tu Steam y en tu biblioteca actual.',
    'step1.title': 'Descarga y ejecuta',
    'step1.text': 'Baja el ZIP desde GitHub Releases, descomprímelo y abre Dante Launcher. No necesitas API keys.',
    'step2.title': 'Añade tus juegos',
    'step2.text': 'Selecciona un ejecutable o carpeta, o convierte un atajo no-Steam que ya tengas. Dante busca arte, metadata y logros disponibles.',
    'step3.title': 'Juega desde Steam',
    'step3.text': 'Abre Steam y lanza el juego desde tu biblioteca como cualquier otro título. Steam gestiona el lanzamiento; Dante pone la integración.',
    'install.req.title': 'Requisitos',
    'install.req1': 'Windows 10 u 11 (64-bit)',
    'install.req2': 'Steam instalado e iniciado',
    'install.req3': 'Sin API keys para arte y metadata',
    'releases.latest': 'Última versión',
    'releases.summary': 'Integración estable con Steam, conversión de atajos externos con backup y extras en vivo sin reiniciar.',
    'releases.download': 'Descargar ZIP',
    'releases.previous': 'Versiones anteriores',
    'releases.all': 'Ver todas las releases en GitHub',
    'faq.eyebrow': 'Preguntas frecuentes',
    'faq.title': 'Lo que conviene saber',
    'faq.q1': '¿Necesito Steam para usarlo?',
    'faq.a1': 'Sí. Dante se integra con tu Steam: los juegos que añades aparecen en tu biblioteca como juegos no-Steam gestionados y se lanzan a través de Steam. No es un launcher independiente.',
    'faq.q2': '¿Funciona con juegos instalados fuera de Steam?',
    'faq.a2': 'Sí, ese es su propósito: juegos de PC locales (incluidos repacks), ports, proyectos Recomp, emuladores (PSP, PS2, PS3, Switch, retro) y juegos de otras tiendas como Epic, GOG o Xbox. También convierte un atajo no-Steam que ya tengas en Steam, conservando su AppID, arte y colecciones.',
    'faq.q3': '¿Tengo que añadir mis juegos reales de Steam a Dante?',
    'faq.a3': 'No. Dante solo gestiona los juegos que tú añades; los juegos comprados en Steam siguen funcionando normal desde Steam y no se tocan.',
    'faq.q4': '¿Qué gana un juego no-Steam al pasarlo por Dante?',
    'faq.a4': 'Página nativa de Steam con portada, hero, logo, descripción, noticias y metadata; arte y tarjetas; playtime; logros con la interfaz de Steam; overlay y notificaciones. Un atajo normal de Steam se queda en una entrada vacía y Dante evita eso.',
    'faq.q5': '¿De dónde salen los logros?',
    'faq.a5': 'Depende del juego: archivos locales de logros (Goldberg, CODEX, OnlineFix, repacker…), emuladores y ports (RPCS3, Vita3K, ShadPS4), RetroAchievements, PSN o tiendas como Epic, GOG o Xbox. Si un juego no tiene ninguna fuente disponible, no inventa logros.',
    'faq.q6': '¿El catálogo Recomp descarga juegos?',
    'faq.a6': 'El catálogo sirve para instalar y gestionar proyectos Recomp compatibles, pero Dante no incluye ni distribuye juegos originales, ROMs, ISOs ni contenido con copyright. Necesitas tu propia copia legal del juego.',
    'faq.q7': '¿Tiene que estar Dante abierto mientras juego?',
    'faq.a7': 'No hace falta tener la ventana abierta: puedes iniciarlo con la ventana, en bandeja con overlay o en modo solo integración. Steam sigue siendo quien lanza el juego.',
    'faq.q8': '¿Es gratis? ¿Es oficial de Taiga?',
    'faq.a8': 'Es gratis y open source (Apache 2.0). Es un fork no oficial de Taiga Launcher, mantenido por eisora08, con la atribución y licencia original preservadas.',
    'faq.q9': '¿En qué sistemas funciona?',
    'faq.a9': 'Windows 10 u 11 de 64 bits, con Steam instalado. No requiere API keys para arte ni metadata. La interfaz está disponible en español, inglés, portugués, francés y alemán.',
    'footer.tagline': 'Dante Launcher · Free & Open Source · © 2026 eisora08',
    'footer.fork': 'Fork no oficial de Taiga Launcher · Apache 2.0',
    'footer.issues': 'Issues',
    'footer.license': 'Licencia'
  },
  en: {
    'meta.title': 'Dante Launcher — Your games outside Steam, now inside Steam',
    'meta.desc': 'Dante Launcher turns your local games, repacks, ports, emulators and Recomp into native Steam pages: art, metadata, achievements, overlay and playtime. Free and open source.',
    'a11y.skip': 'Skip to content',
    'nav.features': 'Features',
    'nav.gallery': 'Gallery',
    'nav.lumaforge': 'LumaForge',
    'nav.faq': 'FAQ',
    'nav.download': 'Download',
    'theme.toLight': 'Switch to light mode',
    'theme.toDark': 'Switch to dark mode',
    'hero.badge': 'Built into your Steam library',
    'hero.titleA': 'Your games outside Steam,',
    'hero.titleB': 'now inside Steam.',
    'hero.subtitle': 'Dante Launcher turns your local games, repacks, ports, emulators and Recomp into native Steam pages: cover, metadata, achievements, overlay and playtime. Steam stays Steam; Dante just makes it feel complete.',
    'hero.cta': 'Download for Windows',
    'hero.github': 'View on GitHub',
    'hero.meta1': 'Windows 10 / 11 (64-bit)',
    'hero.meta2': 'Free and open source',
    'hero.meta3': 'Requires Steam installed',
    'hero.caption': 'Your collection, Recomp catalog and Steam library',
    'platforms.label': 'Works with',
    'features.eyebrow': 'Why Dante',
    'features.title': 'What a Steam shortcut doesn\'t give you',
    'features.subtitle': 'A manually added game stays as an empty entry. Dante turns it into a real game in your library, without touching your actual Steam games.',
    'f1.title': 'Native Steam integration',
    'f1.text': 'Real cover, hero, logo, icon, description, news and metadata instead of an empty shortcut. Your game looks like one bought on Steam, with the same interface and styles.',
    'f2.title': 'Games installed outside Steam',
    'f2.text': 'Local PC games, repacks, ports, emulators and games from other stores. If you already had a non-Steam shortcut, Dante converts it while keeping its AppID, art and collections.',
    'f3.title': 'Achievements just like Steam\'s',
    'f3.text': 'Library summary, detailed modal, rarity, rare glow and 100% header. Reads local achievements, RetroAchievements, emulators and stores; if a game has no source, it doesn\'t make them up.',
    'f4.title': 'Overlay and notifications',
    'f4.text': 'Achievement toasts with animated cards, selectable sounds, session start and end cards, and native or custom modes.',
    'f5.title': 'Recomp made simple',
    'f5.text': 'Catalog, release pages, history, install and uninstall. Duplicate protection and safe executable repointing. You only need your legal copy of the game.',
    'f6.title': 'Themes, plugins and startup modes',
    'f6.text': 'Glass Dawn recommended theme, native Steam themes section, LumaForge plugins with per-feature switches and startup in window, tray with overlay or integration-only mode. Your real Steam games are never touched.',
    'f7.title': 'Your Steam games, untouched',
    'f7.text': 'Dante doesn\'t replace Steam or touch your purchased games: it only adds the games you choose to import to your library. Steam remains the client that launches them, tracks your playtime and shows your achievements.',
    'gallery.eyebrow': 'Preview',
    'gallery.title': 'See how it looks inside',
    'gallery.subtitle': 'Real screenshots of Dante Launcher integrated with Steam.',
    'gallery.tab0': 'Before & after',
    'gallery.tab1': 'Game profile',
    'gallery.tab2': 'Achievements',
    'gallery.tab3': 'Playtime',
    'gallery.tab4': 'Overlay',
    'gallery.tab5': 'Notifications',
    'gallery.tab6': 'Recomp',
    'gallery.tab7': 'Themes',
    'gallery.tab8': 'Plugins',
    'gallery.ba.before': 'Without Dante',
    'gallery.ba.after': 'With Dante',
    'gallery.ba.hint': 'Drag to compare',
    'gallery.prev': 'Previous',
    'gallery.next': 'Next',
    'gallery.open': 'Enlarge image',
    'gallery.dot': 'View screenshot',
    'gallery.cap0.title': 'Before and after',
    'gallery.cap0.text': 'Without Dante, the game stays an empty non-Steam shortcut. With Dante it gets a full page: cover, hero, logo, description, metadata, news, achievements and playtime.',
    'gallery.cap1.title': 'Integrated game profile',
    'gallery.cap1.text': 'The game page blends into your library with profile, cover, activity, achievements and playtime like any Steam title.',
    'gallery.cap2.title': 'Achievements with native UI',
    'gallery.cap2.text': 'Library summary, detailed modal, rarity and 100% header using the same visual language as Steam.',
    'gallery.cap3.title': 'Real playtime tracking',
    'gallery.cap3.text': 'Steam counts your sessions and shows playtime on your profile and game page, just like a native game.',
    'gallery.cap4.title': 'In-game overlay',
    'gallery.cap4.text': 'Animated achievement and session cards, with presets, sounds and position you can choose.',
    'gallery.cap5.title': 'Notifications and settings',
    'gallery.cap5.text': 'Achievement unlock toasts and session notices with native or custom styles, configurable scale and duration.',
    'gallery.cap6.title': 'Recomp catalog',
    'gallery.cap6.text': 'Browse, install and update Recomp projects with version history and duplicate protection.',
    'gallery.cap7.title': 'Steam themes',
    'gallery.cap7.text': 'Native themes section with previews, sources and the recommended Glass Dawn theme.',
    'gallery.cap8.title': 'LumaForge plugins',
    'gallery.cap8.text': 'Enable only the features you want with per-plugin switches from a built-in panel.',
    'lumaforge.eyebrow': 'Optional',
    'lumaforge.title': 'Do you need the LumaForge integration?',
    'lumaforge.subtitle': 'It is not required: Dante Launcher works on its own. If you want more inside Steam, the LumaForge plugins (LumaForge CDP Proxy and steam-store-helper, maintained by eisora08) add extra features, and each one can be enabled or disabled.',
    'lumaforge.note': 'LumaForge plugins are optional and part of the LumaForge ecosystem by eisora08.',
    'lf1.title': 'Lua scripts inside Steam',
    'lf1.text': 'LumaForge panel built into the store: browse, install and pin Lua scripts, and add games with the “Add via LumaForge” button.',
    'lf2.title': 'Lua script downloader',
    'lf2.text': 'Pick a provider and download the game\'s Lua package from a modal built into Steam, with status, limits and an option to fetch manifests automatically.',
    'lf3.title': 'Fixes for Lua games',
    'lf3.text': 'Apply and manage fixes for compatible games right from the panel, without leaving Steam.',
    'lf4.title': 'Cloud saves for Lua games',
    'lf4.text': 'Sync saves with Google Drive through CloudRedirect and keep achievements and playtime up to date across PCs.',
    'lf5.title': 'Version control',
    'lf5.text': 'Download, upload or switch the version of a Lua game whenever you want, straight from Steam.',
    'lf6.title': 'Recomp catalog in the store',
    'lf6.text': 'Browse the Recomp catalog integrated into the Steam store and open full pages with versions, details and downloads.',
    'lf7.title': 'Recomp game pages',
    'lf7.text': 'Every Recomp game gets its own page inside Steam with cover, media, versions, requirements and install or update buttons.',
    'lf8.title': 'Achievements on your profile',
    'lf8.text': 'Your integrated games show achievements on your Steam profile with the same look as native games.',
    'lf9.title': 'Recent activity on your profile',
    'lf9.text': 'Recent activity from your games appears on your Steam profile like any other native game.',
    'lf.prev': 'Previous',
    'lf.next': 'Next',
    'lf.open': 'Enlarge image',
    'lf.dot': 'View screenshot',
    'install.eyebrow': 'Download & setup',
    'install.title': 'Download and install in three steps',
    'install.subtitle': 'No weird setup. Dante builds on your Steam and your current library.',
    'step1.title': 'Download and run',
    'step1.text': 'Grab the ZIP from GitHub Releases, extract it and open Dante Launcher. No API keys needed.',
    'step2.title': 'Add your games',
    'step2.text': 'Pick an executable or folder, or convert a non-Steam shortcut you already have. Dante fetches the available art, metadata and achievements.',
    'step3.title': 'Play from Steam',
    'step3.text': 'Open Steam and launch the game from your library like any other title. Steam handles launching; Dante adds the integration.',
    'install.req.title': 'Requirements',
    'install.req1': 'Windows 10 or 11 (64-bit)',
    'install.req2': 'Steam installed and running',
    'install.req3': 'No API keys for art and metadata',
    'releases.latest': 'Latest version',
    'releases.summary': 'Stable Steam integration, external shortcut conversion with backup, and live extras without restarting.',
    'releases.download': 'Download ZIP',
    'releases.previous': 'Previous versions',
    'releases.all': 'View all releases on GitHub',
    'faq.eyebrow': 'Frequently asked questions',
    'faq.title': 'Good to know',
    'faq.q1': 'Do I need Steam to use it?',
    'faq.a1': 'Yes. Dante integrates with your Steam: games you add show up in your library as managed non-Steam games and launch through Steam. It is not a standalone launcher.',
    'faq.q2': 'Does it work with games installed outside Steam?',
    'faq.a2': 'Yes, that is its purpose: local PC games (including repacks), ports, Recomp projects, emulators (PSP, PS2, PS3, Switch, retro) and games from other stores like Epic, GOG or Xbox. It can also convert a non-Steam shortcut you already have in Steam, keeping its AppID, art and collections.',
    'faq.q3': 'Do I need to add my real Steam games to Dante?',
    'faq.a3': 'No. Dante only manages the games you add; games bought on Steam keep working normally from Steam and are never touched.',
    'faq.q4': 'What does a non-Steam game gain from Dante?',
    'faq.a4': 'A native Steam page with cover, hero, logo, description, news and metadata; art and cards; playtime; achievements using Steam\'s UI; overlay and notifications. A regular Steam shortcut stays as an empty entry, and Dante fixes that.',
    'faq.q5': 'Where do achievements come from?',
    'faq.a5': 'It depends on the game: local achievement files (Goldberg, CODEX, OnlineFix, repacker…), emulators and ports (RPCS3, Vita3K, ShadPS4), RetroAchievements, PSN or stores like Epic, GOG or Xbox. If a game has no available source, it doesn\'t invent achievements.',
    'faq.q6': 'Does the Recomp catalog download games?',
    'faq.a6': 'The catalog installs and manages compatible Recomp projects, but Dante does not include or distribute original games, ROMs, ISOs or copyrighted content. You need your own legal copy of the game.',
    'faq.q7': 'Does Dante have to be open while I play?',
    'faq.a7': 'You don\'t need the window open: you can start it with the window, in the tray with overlay, or in integration-only mode. Steam is still what launches the game.',
    'faq.q8': 'Is it free? Is it official Taiga?',
    'faq.a8': 'It is free and open source (Apache 2.0). It is an unofficial Taiga Launcher fork maintained by eisora08, with the original attribution and license preserved.',
    'faq.q9': 'Which systems does it run on?',
    'faq.a9': 'Windows 10 or 11 64-bit, with Steam installed. No API keys are required for art or metadata. The interface is available in Spanish, English, Portuguese, French and German.',
    'footer.tagline': 'Dante Launcher · Free & Open Source · © 2026 eisora08',
    'footer.fork': 'Unofficial fork of Taiga Launcher · Apache 2.0',
    'footer.issues': 'Issues',
    'footer.license': 'License'
  }
};

const GALLERY = [
  { src: 'screenshots/repack-integration.png', alt: 'Game page with Dante Launcher integration in Steam' },
  { src: 'screenshots/profile-integration.png', alt: 'Integrated game profile in Steam' },
  { src: 'screenshots/achievements-repack.png', alt: 'Native Steam achievements panel' },
  { src: 'screenshots/playtime-tracking.png', alt: 'Playtime tracking and session summary in Steam' },
  { src: 'screenshots/overlay.png', alt: 'Achievement overlay' },
  { src: 'screenshots/achievement-toast.png', alt: 'Achievement toast and overlay settings in Dante Launcher' },
  { src: 'screenshots/recomp-extra.png', alt: 'Recomp catalog inside Dante Launcher' },
  { src: 'screenshots/steam-themes.png', alt: 'Steam themes section' },
  { src: 'screenshots/lumaforge-plugins.png', alt: 'LumaForge plugins panel' }
];

const GALLERY_ITEMS = GALLERY.map((item, i) => ({
  ...item,
  titleKey: `gallery.cap${i}.title`,
  textKey: `gallery.cap${i}.text`
}));

const REPO = 'eisora08/dante-launcher';
const RELEASES_URL = `https://github.com/${REPO}/releases`;
const API_URL = `https://api.github.com/repos/${REPO}/releases?per_page=4`;
const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const THEME_KEY = 'dante-theme';
const LANG_KEY = 'dante-lang';

const state = {
  lang: 'es',
  theme: 'dark',
  tab: 0,
  galleryHover: false,
  galleryFocus: false,
  galleryInView: false,
  lfIndex: 0,
  lfHover: false,
  lfFocus: false,
  lfInView: false,
  releases: null,
  latestRelease: null,
  asset: null,
  lightboxIndex: 0,
  lightboxList: [],
  lightboxReturn: null
};

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function t(key) {
  return (I18N[state.lang] && I18N[state.lang][key]) || I18N.es[key] || key;
}

function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}

function formatDate(iso) {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat(state.lang === 'es' ? 'es-ES' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    }).format(new Date(iso));
  } catch {
    return String(iso).slice(0, 10);
  }
}

function formatSize(bytes) {
  if (!bytes) return '';
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

/* ---------- Theme ---------- */
function syncThemeUI() {
  const btn = $('#theme-toggle');
  if (!btn) return;
  const label = t(state.theme === 'dark' ? 'theme.toLight' : 'theme.toDark');
  btn.setAttribute('aria-label', label);
  btn.setAttribute('title', label);
  const meta = $('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', state.theme === 'dark' ? '#090b0e' : '#f7f8fa');
}

function applyTheme(theme, persist = false) {
  if (theme !== 'light' && theme !== 'dark') theme = 'dark';
  state.theme = theme;
  document.documentElement.setAttribute('data-theme', theme);
  syncThemeUI();
  if (persist) writeStorage(THEME_KEY, theme);
}

function initTheme() {
  const media = window.matchMedia('(prefers-color-scheme: light)');
  const saved = readStorage(THEME_KEY);
  const initial = saved || document.documentElement.getAttribute('data-theme') || (media.matches ? 'light' : 'dark');
  applyTheme(initial, false);

  $('#theme-toggle')?.addEventListener('click', () => {
    applyTheme(state.theme === 'dark' ? 'light' : 'dark', true);
  });

  media.addEventListener('change', e => {
    if (!readStorage(THEME_KEY)) applyTheme(e.matches ? 'light' : 'dark', false);
  });
}

/* ---------- Language ---------- */
function applyLang(lang) {
  if (!I18N[lang]) lang = 'es';
  state.lang = lang;
  document.documentElement.lang = lang;
  document.title = t('meta.title');
  const desc = $('meta[name="description"]');
  if (desc) desc.setAttribute('content', t('meta.desc'));
  $('meta[property="og:title"]')?.setAttribute('content', t('meta.title'));
  $('meta[property="og:description"]')?.setAttribute('content', t('meta.desc'));

  $$('[data-i18n]').forEach(el => {
    el.textContent = t(el.dataset.i18n);
  });

  $$('.lang-toggle button').forEach(btn => {
    btn.setAttribute('aria-pressed', String(btn.dataset.lang === lang));
  });

  syncThemeUI();
  updateGalleryCaption();
  updateLfCopy();
  if (state.lightboxList.length && !$('#lightbox').hidden) renderLightbox();
  updateReleaseUI();
  writeStorage(LANG_KEY, lang);
}

function initLang() {
  const saved = readStorage(LANG_KEY);
  const browser = (navigator.language || 'es').toLowerCase();
  const detected = browser.startsWith('es') ? 'es' : browser.startsWith('en') ? 'en' : 'es';
  const initial = saved && I18N[saved] ? saved : detected;
  applyLang(initial);

  $$('.lang-toggle button').forEach(btn => {
    btn.addEventListener('click', () => applyLang(btn.dataset.lang));
  });
}

/* ---------- Scroll UI ---------- */
function initScrollUI() {
  const nav = $('#nav');
  const bar = $('#scroll-progress-bar');
  const back = $('#back-to-top');
  let ticking = false;

  const update = () => {
    const y = window.scrollY || document.documentElement.scrollTop;
    nav.classList.toggle('is-scrolled', y > 12);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = `${max > 0 ? Math.min(100, (y / max) * 100) : 0}%`;
    back.classList.toggle('is-visible', y > 720);
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
  update();

  back.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' });
  });
}

/* ---------- Mobile menu ---------- */
function initMenu() {
  const nav = $('#nav');
  const btn = $('#menu-btn');
  const close = () => {
    nav.classList.remove('menu-open');
    btn.setAttribute('aria-expanded', 'false');
  };
  btn.addEventListener('click', () => {
    const open = !nav.classList.contains('menu-open');
    nav.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', String(open));
  });
  $$('#mobile-menu a').forEach(a => a.addEventListener('click', close));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') close();
  });
}

/* ---------- Reveal on scroll ---------- */
function initReveal() {
  const items = $$('[data-reveal]');
  if (REDUCED || !('IntersectionObserver' in window)) {
    items.forEach(el => el.classList.add('is-visible'));
    return;
  }
  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      entry.target.classList.toggle('is-visible', entry.isIntersecting);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -48px 0px' });
  items.forEach(el => io.observe(el));
}

/* ---------- Gallery & lightbox ---------- */
const GALLERY_INTERVAL = 6000;
let galleryTimer = null;
let gallerySwipe = null;
let gallerySuppressClick = false;

const gallerySlides = () => $$('#gallery-slides .gallery-slide');
const galleryCount = () => gallerySlides().length;

function updateGalleryCaption() {
  const i = state.tab;
  const items = $$('.gallery-caption-item');
  items.forEach((item, idx) => {
    const active = idx === i;
    item.classList.toggle('is-active', active);
    item.setAttribute('aria-hidden', String(!active));
  });
  $('#gallery-prev')?.setAttribute('aria-label', t('gallery.prev'));
  $('#gallery-next')?.setAttribute('aria-label', t('gallery.next'));
  $('#gallery-open')?.setAttribute('aria-label', t('gallery.open'));
  $$('.gallery-dot').forEach((dot, idx) => dot.setAttribute('aria-label', `${t('gallery.dot')} ${idx + 1}`));
}

function restartGalleryProgress() {
  const bar = $('#gallery-progress-bar');
  if (!bar) return;
  bar.style.animationDuration = `${GALLERY_INTERVAL}ms`;
  bar.classList.remove('is-running');
  void bar.offsetWidth;
  if (!REDUCED) bar.classList.add('is-running');
}

function clearGalleryTimer() {
  if (galleryTimer) {
    clearTimeout(galleryTimer);
    galleryTimer = null;
  }
}

function scheduleGallery() {
  clearGalleryTimer();
  const carousel = $('#gallery-carousel');
  if (!carousel || REDUCED || !state.galleryInView || carousel.classList.contains('is-paused') || isLightboxOpen()) return;
  galleryTimer = setTimeout(() => {
    setTab(state.tab + 1);
    scheduleGallery();
  }, GALLERY_INTERVAL);
  restartGalleryProgress();
}

function syncGalleryPause() {
  const carousel = $('#gallery-carousel');
  if (!carousel) return;
  const paused = !state.galleryInView || state.galleryHover || state.galleryFocus || document.hidden || isLightboxOpen();
  carousel.classList.toggle('is-paused', paused);
  if (paused) clearGalleryTimer();
  else scheduleGallery();
}

function setTab(index) {
  const count = galleryCount();
  if (!count) return;
  state.tab = ((index % count) + count) % count;
  $$('.gallery-tab').forEach(btn => {
    const active = Number(btn.dataset.tab) === state.tab;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
    btn.tabIndex = active ? 0 : -1;
  });
  gallerySlides().forEach((slide, i) => {
    const active = i === state.tab;
    slide.classList.toggle('is-active', active);
    slide.setAttribute('aria-hidden', String(!active));
  });
  const slidesEl = $('#gallery-slides');
  if (slidesEl) slidesEl.style.transform = `translate3d(-${state.tab * 100}%, 0, 0)`;
  $$('.gallery-dot').forEach((dot, i) => {
    const active = i === state.tab;
    dot.classList.toggle('is-active', active);
    dot.setAttribute('aria-selected', String(active));
  });
  updateGalleryCaption();
}

function isLightboxOpen() {
  const box = $('#lightbox');
  return !!box && !box.hidden;
}

function renderLightbox() {
  const list = state.lightboxList;
  if (!list.length) return;
  state.lightboxIndex = ((state.lightboxIndex % list.length) + list.length) % list.length;
  const item = list[state.lightboxIndex];
  const img = $('#lightbox-img');
  img.src = item.src;
  img.alt = item.alt || '';
  $('#lightbox-cap').textContent = `${t(item.titleKey)} — ${t(item.textKey)}`;
}

function openLightbox(index, list = GALLERY_ITEMS, opener = null) {
  if (!list.length) return;
  state.lightboxList = list;
  state.lightboxIndex = ((index % list.length) + list.length) % list.length;
  if (opener) state.lightboxReturn = opener;
  else if (!isLightboxOpen()) state.lightboxReturn = document.activeElement;
  renderLightbox();
  const box = $('#lightbox');
  box.hidden = false;
  document.body.style.overflow = 'hidden';
  $('#lightbox-close').focus();
  syncGalleryPause();
  syncLfPause();
}

function closeLightbox() {
  $('#lightbox').hidden = true;
  document.body.style.overflow = '';
  const ret = state.lightboxReturn;
  if (ret && typeof ret.focus === 'function') {
    ret.focus();
    if (ret.closest && ret.closest('#lf-carousel')) {
      state.lfFocus = false;
      syncLfPause();
    }
    if (ret.closest && ret.closest('#gallery-carousel')) {
      state.galleryFocus = false;
    }
  }
  syncGalleryPause();
  syncLfPause();
}

function initBeforeAfter() {
  const ba = $('#ba');
  const handle = $('#ba-handle');
  if (!ba || !handle) return;
  let dragging = false;

  const setPos = pct => {
    const value = Math.max(0, Math.min(100, pct));
    ba.style.setProperty('--ba', `${value}%`);
    handle.setAttribute('aria-valuenow', String(Math.round(value)));
  };
  const posFromEvent = e => {
    const r = ba.getBoundingClientRect();
    return r.width ? ((e.clientX - r.left) / r.width) * 100 : 50;
  };

  ba.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragging = true;
    ba.classList.add('is-touched', 'is-dragging');
    ba.setPointerCapture(e.pointerId);
    setPos(posFromEvent(e));
  });
  ba.addEventListener('pointermove', e => {
    if (dragging) setPos(posFromEvent(e));
  });
  const endDrag = e => {
    if (!dragging) return;
    dragging = false;
    ba.classList.remove('is-dragging');
    try { ba.releasePointerCapture(e.pointerId); } catch {}
  };
  ba.addEventListener('pointerup', endDrag);
  ba.addEventListener('pointercancel', endDrag);

  handle.addEventListener('keydown', e => {
    const cur = parseFloat(handle.getAttribute('aria-valuenow')) || 50;
    const step = e.shiftKey ? 10 : 2;
    if (e.key === 'ArrowLeft') { setPos(cur - step); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { setPos(cur + step); e.preventDefault(); }
    else if (e.key === 'Home') { setPos(0); e.preventDefault(); }
    else if (e.key === 'End') { setPos(100); e.preventDefault(); }
  });

  setPos(50);
}

function initGallery() {
  const carousel = $('#gallery-carousel');
  const dots = $('#gallery-dots');
  const slides = gallerySlides();
  const tabs = $$('.gallery-tab');
  if (!carousel || !dots || !slides.length) return;

  slides.forEach((_, i) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'gallery-dot';
    dot.setAttribute('role', 'tab');
    dot.addEventListener('click', () => {
      setTab(i);
      scheduleGallery();
    });
    dots.append(dot);
  });

  tabs.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      setTab(Number(btn.dataset.tab));
      scheduleGallery();
    });
    btn.addEventListener('keydown', e => {
      if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      const dir = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1;
      const next = tabs[(idx + dir + tabs.length) % tabs.length];
      next.focus();
      setTab(Number(next.dataset.tab));
      scheduleGallery();
    });
  });

  setTab(state.tab);
  initBeforeAfter();

  $('#gallery-prev')?.addEventListener('click', () => {
    setTab(state.tab - 1);
    scheduleGallery();
  });
  $('#gallery-next')?.addEventListener('click', () => {
    setTab(state.tab + 1);
    scheduleGallery();
  });
  $('#gallery-open')?.addEventListener('click', e => {
    openLightbox(state.tab, GALLERY_ITEMS, e.currentTarget);
  });

  carousel.addEventListener('keydown', e => {
    if (isLightboxOpen()) return;
    if (e.target.closest('.gallery-tab, .ba')) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setTab(state.tab - 1);
      scheduleGallery();
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setTab(state.tab + 1);
      scheduleGallery();
    }
  });

  carousel.addEventListener('mouseenter', () => {
    state.galleryHover = true;
    syncGalleryPause();
  });
  carousel.addEventListener('mouseleave', () => {
    state.galleryHover = false;
    syncGalleryPause();
  });
  carousel.addEventListener('focusin', () => {
    state.galleryFocus = true;
    syncGalleryPause();
  });
  carousel.addEventListener('focusout', e => {
    if (!carousel.contains(e.relatedTarget)) {
      state.galleryFocus = false;
      syncGalleryPause();
    }
  });

  const stage = $('#gallery-stage');
  stage?.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return;
    if (e.target.closest('.ba, .gallery-arrow, .gallery-zoom')) return;
    gallerySwipe = { x: e.clientX, y: e.clientY };
  });
  stage?.addEventListener('pointerup', e => {
    if (!gallerySwipe) return;
    const dx = e.clientX - gallerySwipe.x;
    const dy = e.clientY - gallerySwipe.y;
    gallerySwipe = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      gallerySuppressClick = true;
      setTab(state.tab + (dx < 0 ? 1 : -1));
      scheduleGallery();
      setTimeout(() => { gallerySuppressClick = false; }, 350);
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearGalleryTimer();
    else syncGalleryPause();
  });

  $('#lightbox-close').addEventListener('click', closeLightbox);
  $('#lightbox-prev').addEventListener('click', () => openLightbox(state.lightboxIndex - 1, state.lightboxList));
  $('#lightbox-next').addEventListener('click', () => openLightbox(state.lightboxIndex + 1, state.lightboxList));
  $('#lightbox').addEventListener('click', e => {
    if (e.target === e.currentTarget) closeLightbox();
  });
  document.addEventListener('keydown', e => {
    if (!isLightboxOpen()) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') openLightbox(state.lightboxIndex - 1, state.lightboxList);
    if (e.key === 'ArrowRight') openLightbox(state.lightboxIndex + 1, state.lightboxList);
  });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.target !== carousel) return;
        state.galleryInView = entry.isIntersecting;
        syncGalleryPause();
      });
    }, { threshold: 0.25 });
    io.observe(carousel);
  } else {
    state.galleryInView = true;
  }
  syncGalleryPause();
}

/* ---------- LumaForge carousel ---------- */
const LF_INTERVAL = 5000;
let lfTimer = null;
let lfSwipe = null;
let lfSuppressClick = false;

const lfSlides = () => $$('#lf-slides .lf-slide');
const lfCount = () => lfSlides().length;

function lfItems() {
  return lfSlides().map((fig, i) => {
    const img = $('img', fig);
    return {
      src: img.getAttribute('src'),
      alt: img.alt,
      titleKey: `lf${i + 1}.title`,
      textKey: `lf${i + 1}.text`
    };
  });
}

function updateLfCopy() {
  const i = state.lfIndex;
  $$('.lf-caption-item').forEach((item, idx) => {
    const active = idx === i;
    item.classList.toggle('is-active', active);
    item.setAttribute('aria-hidden', String(!active));
  });
  $('#lf-prev')?.setAttribute('aria-label', t('lf.prev'));
  $('#lf-next')?.setAttribute('aria-label', t('lf.next'));
  $('#lf-open')?.setAttribute('aria-label', t('lf.open'));
  $$('.lf-dot').forEach((dot, idx) => dot.setAttribute('aria-label', `${t('lf.dot')} ${idx + 1}`));
}

function updateLfUI() {
  const slides = lfSlides();
  const count = slides.length;
  if (!count) return;
  state.lfIndex = ((state.lfIndex % count) + count) % count;
  slides.forEach((slide, i) => {
    const active = i === state.lfIndex;
    slide.classList.toggle('is-active', active);
    slide.setAttribute('aria-hidden', String(!active));
  });
  const dots = $$('.lf-dot');
  dots.forEach((dot, i) => {
    const active = i === state.lfIndex;
    dot.classList.toggle('is-active', active);
    dot.setAttribute('aria-selected', String(active));
  });
  updateLfCopy();
}

function restartLfProgress() {
  const bar = $('#lf-progress-bar');
  if (!bar) return;
  bar.style.animationDuration = `${LF_INTERVAL}ms`;
  bar.classList.remove('is-running');
  void bar.offsetWidth;
  if (!REDUCED) bar.classList.add('is-running');
}

function clearLfTimer() {
  if (lfTimer) {
    clearTimeout(lfTimer);
    lfTimer = null;
  }
}

function scheduleLf() {
  clearLfTimer();
  const carousel = $('#lf-carousel');
  if (!carousel || REDUCED || !state.lfInView || carousel.classList.contains('is-paused') || isLightboxOpen()) return;
  lfTimer = setTimeout(() => {
    state.lfIndex += 1;
    updateLfUI();
    scheduleLf();
  }, LF_INTERVAL);
  restartLfProgress();
}

function setLfSlide(index) {
  const count = lfCount();
  if (!count) return;
  state.lfIndex = ((index % count) + count) % count;
  updateLfUI();
  scheduleLf();
}

function syncLfPause() {
  const carousel = $('#lf-carousel');
  if (!carousel) return;
  const paused = !state.lfInView || state.lfHover || state.lfFocus || document.hidden || isLightboxOpen();
  carousel.classList.toggle('is-paused', paused);
  if (paused) clearLfTimer();
  else scheduleLf();
}

function initLf() {
  const carousel = $('#lf-carousel');
  const dots = $('#lf-dots');
  const slides = lfSlides();
  if (!carousel || !dots || !slides.length) return;

  slides.forEach((_, i) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'lf-dot';
    dot.setAttribute('role', 'tab');
    dot.addEventListener('click', () => setLfSlide(i));
    dots.append(dot);
  });

  updateLfUI();

  $('#lf-prev')?.addEventListener('click', () => setLfSlide(state.lfIndex - 1));
  $('#lf-next')?.addEventListener('click', () => setLfSlide(state.lfIndex + 1));
  $('#lf-open')?.addEventListener('click', e => {
    if (lfSuppressClick) {
      lfSuppressClick = false;
      return;
    }
    openLightbox(state.lfIndex, lfItems(), e.currentTarget);
  });

  carousel.addEventListener('keydown', e => {
    if (isLightboxOpen()) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setLfSlide(state.lfIndex - 1);
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setLfSlide(state.lfIndex + 1);
    }
  });

  carousel.addEventListener('mouseenter', () => {
    state.lfHover = true;
    syncLfPause();
  });
  carousel.addEventListener('mouseleave', () => {
    state.lfHover = false;
    syncLfPause();
  });
  carousel.addEventListener('focusin', () => {
    state.lfFocus = true;
    syncLfPause();
  });
  carousel.addEventListener('focusout', e => {
    if (!carousel.contains(e.relatedTarget)) {
      state.lfFocus = false;
      syncLfPause();
    }
  });

  const stage = $('.lf-stage', carousel);
  stage?.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return;
    lfSwipe = { x: e.clientX, y: e.clientY };
  });
  stage?.addEventListener('pointerup', e => {
    if (!lfSwipe) return;
    const dx = e.clientX - lfSwipe.x;
    const dy = e.clientY - lfSwipe.y;
    lfSwipe = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      lfSuppressClick = true;
      setLfSlide(state.lfIndex + (dx < 0 ? 1 : -1));
      setTimeout(() => { lfSuppressClick = false; }, 350);
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearLfTimer();
    else syncLfPause();
  });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.target !== carousel) return;
        state.lfInView = entry.isIntersecting;
        syncLfPause();
      });
    }, { threshold: 0.25 });
    io.observe(carousel);
  } else {
    state.lfInView = true;
  }

  syncLfPause();
}

/* ---------- Platforms marquee ---------- */
function initPlatforms() {
  const track = $('#platforms-track');
  if (!track) return;
  const list = $('.platforms-list', track);
  if (!list) return;
  const clone = list.cloneNode(true);
  clone.setAttribute('aria-hidden', 'true');
  track.append(clone);
  track.classList.add('is-ready');
}

/* ---------- Hero tilt ---------- */
function initHeroTilt() {
  const visual = $('.hero-visual');
  const frame = $('.window-frame');
  if (!visual || !frame || REDUCED) return;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const MAX = 5;
  visual.addEventListener('pointermove', e => {
    const r = frame.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    frame.classList.add('is-tilting');
    frame.style.setProperty('--ry', `${(px * MAX * 2).toFixed(2)}deg`);
    frame.style.setProperty('--rx', `${(-py * MAX * 2).toFixed(2)}deg`);
  });
  visual.addEventListener('pointerleave', () => {
    frame.classList.remove('is-tilting');
    frame.style.setProperty('--rx', '0deg');
    frame.style.setProperty('--ry', '0deg');
  });
}

/* ---------- FAQ ---------- */
function initFaq() {
  $$('.faq-q').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const open = !item.classList.contains('open');
      $$('.faq-item.open').forEach(other => {
        if (other !== item) {
          other.classList.remove('open');
          $('.faq-q', other)?.setAttribute('aria-expanded', 'false');
        }
      });
      item.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
  });
}

/* ---------- Releases ---------- */
function updateReleaseUI() {
  const latest = state.latestRelease;
  const dateEl = $('#latest-date');
  if (latest && dateEl) {
    dateEl.textContent = formatDate(latest.published_at || latest.created_at);
  }
  if (latest) {
    const tag = latest.tag_name || '';
    const version = tag.startsWith('v') ? tag : `v${tag}`;
    const chip = $('#version-chip');
    if (chip) chip.textContent = version;
    const versionEl = $('#latest-version');
    if (versionEl) versionEl.textContent = version;
    const assetEl = $('#latest-asset');
    if (assetEl) assetEl.textContent = state.asset ? `${state.asset.name} · ${formatSize(state.asset.size)}` : '';
  }
  renderReleaseList();
}

function renderReleaseList() {
  const list = $('#release-list');
  if (!list) return;
  const releases = state.releases;
  if (!releases || !releases.length) return;

  list.innerHTML = '';
  releases.forEach((rel, i) => {
    const li = document.createElement('li');
    li.className = 'release-item';
    const a = document.createElement('a');
    a.href = rel.html_url || RELEASES_URL;
    a.target = '_blank';
    a.rel = 'noopener';

    const name = document.createElement('span');
    name.className = 'rel-name';
    name.textContent = rel.name || rel.tag_name || 'Release';
    const meta = document.createElement('span');
    meta.className = 'rel-meta';
    meta.textContent = i === 0 ? t('releases.latest') : formatDate(rel.published_at || rel.created_at);

    a.append(name, meta);
    li.append(a);
    list.append(li);
  });
}

async function loadReleases() {
  try {
    const res = await fetch(API_URL, { headers: { Accept: 'application/vnd.github+json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const releases = await res.json();
    if (!Array.isArray(releases) || !releases.length) return;
    state.releases = releases.filter(r => !r.draft).slice(0, 4);
    if (!state.releases.length) return;
    state.latestRelease = state.releases[0];
    const latest = state.latestRelease;
    const assets = Array.isArray(latest.assets) ? latest.assets : [];
    state.asset = assets.find(a => /\.zip$/i.test(a.name)) || assets[0] || null;

    const downloadUrl = state.asset?.browser_download_url || latest.html_url || RELEASES_URL;
    ['#latest-download', '#hero-download'].forEach(sel => {
      const el = $(sel);
      if (el) el.href = downloadUrl;
    });
    $$('.nav-download, .mobile-download').forEach(el => {
      el.href = downloadUrl;
    });

    updateReleaseUI();
  } catch {
    // Static fallback content in the HTML stays visible.
  }
}

function init() {
  initTheme();
  initLf();
  initLang();
  initPlatforms();
  initHeroTilt();
  initScrollUI();
  initMenu();
  initReveal();
  initGallery();
  initFaq();
  loadReleases();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
