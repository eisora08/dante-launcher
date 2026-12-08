// Runtime patches for the Taiga bundle injected into Steam (steam/ngl.bundle.js).
//
// The bundle is minified vendor code. Instead of editing it by hand, each
// patch is an exact snippet swap applied when the file is read: the original
// stays untouched on disk, every patch is visible here, and a snippet that no
// longer matches (Taiga updated) is skipped with a loud log instead of
// corrupting the script.
//
// Patch 1 - install button: Taiga used to hide Steam's own play/install button
// and draw its own with a hardcoded blue gradient, so themes could not style
// it. The replacement keeps Taiga's behaviour (install, menu, progress) but
// gives its control Steam's real classes and lets Steam's stylesheet paint it.

// Patch 6 - achievements summary in the library details: Taiga draws its own
// old-style panel (gdl-la-*). Replace it with a renderer that emits Steam's
// current achievements markup, captured live from the client, so the section
// matches the native UI. The renderer source lives in ngl-ach-summary.js.

import fs from 'node:fs';

const achSummary = fs.readFileSync(new URL('./ngl-ach-summary.js', import.meta.url), 'utf8');
const achTemplate = JSON.parse(fs.readFileSync(new URL('./ach-page-template.json', import.meta.url), 'utf8'));
const achModal = fs.readFileSync(new URL('./ngl-ach-modal.js', import.meta.url), 'utf8');

const PATCHES = [
  {
    name: 'native install button look',
    find: 'o&&(o.style.cssText="display:flex;align-items:stretch;height:52px;"),t.style.cssText="display:flex;align-items:center;gap:12px;padding:0 28px 0 22px;background:linear-gradient(to right,#47bfff 5%,#1a44c2 60%);color:#fff;font-size:22px;font-weight:500;letter-spacing:.03em;text-transform:uppercase;cursor:pointer;border-radius:2px 0 0 2px;";for(let s of Array.from(t.querySelectorAll(":scope > svg")))s.style.width="26px",s.style.height="26px",s.style.fill="currentColor";if(r){r.style.cssText="display:flex;align-items:center;justify-content:center;width:36px;background:#1a44c2;border-left:1px solid rgba(255,255,255,.25);cursor:pointer;border-radius:0 2px 2px 0;";let s=r.querySelector("svg");s&&(s.style.width="12px",s.style.height="12px")}',
    replace: 'o&&(o.style.cssText="display:flex;align-items:stretch;height:46px;overflow:hidden;"),t.style.cssText="display:flex;align-items:center;gap:0;cursor:pointer;";(()=>{const nat=e.previousElementSibling;if(!nat)return;const nc=nat.matches(\'[class*="PlayButtonContainer"]\')?nat:(nat.querySelector(\'[class*="PlayButtonContainer"]\')||nat),nb=nc.querySelector(\'[class*="PlayButton"]:not([class*="Container"])\')||nc.querySelector(\'[class*="PlayButton"]\');if(o){o.classList.remove("_1hhB2Wf7iExA15zh_lDQ_y");for(const c of nc.classList)o.classList.add(c);}if(nb)for(const c of nb.classList)t.classList.add(c);t.classList.add("PlayButton","ButtonChild");})();for(let s of Array.from(t.querySelectorAll(":scope > svg")))s.style.width="20px",s.style.height="20px",s.style.fill="currentColor",s.style.marginRight="6px";let lb=t.querySelector("._33cnXIqTRgRr49_FNXIHj6");lb&&(lb.style.fontSize="16px");if(r){r.style.cssText="display:flex;align-items:center;justify-content:center;width:34px;border-left:1px solid rgba(255,255,255,.22);cursor:pointer;background:transparent;color:inherit;";let s=r.querySelector("svg");s&&(s.style.width="12px",s.style.height="12px")}',
  },
  {
    // The old code bails out as soon as the control already has any background,
    // which is always true now that it carries Steam's generic button class, so
    // the native classes above would never be copied. Drop the guard.
    name: 'always mirror native classes',
    find: 'let i=n.getComputedStyle(t);if(i.backgroundImage!=="none"||i.backgroundColor&&i.backgroundColor!=="rgba(0, 0, 0, 0)"&&i.backgroundColor!=="transparent")return;let o=e.querySelector(".Panel"),r=e.querySelector(\'[data-taiga-act="menu"]\');',
    replace: 'let i=n.getComputedStyle(t);let o=e.querySelector(".Panel"),r=e.querySelector(\'[data-taiga-act="menu"]\');',
  },
  {
    // Install-options menu: Taiga drew a flat grey box. Use the same classes
    // Steam's own context menus use (verified against the live menu markup),
    // which are already styled by the client stylesheet.
    name: 'native install menu panel',
    find: 'min-width:240px;background:#3d4450;box-shadow:0 8px 24px rgba(0,0,0,.55);padding:4px 0;font-size:14px;color:#dcdedf;',
    replace: 'min-width:240px;background:rgba(16,19,30,.9);border:1px solid rgba(255,255,255,.1);border-radius:12px;box-shadow:rgba(0,0,0,.75) 0 30px 60px -22px;padding:4px;font-size:13px;color:#eef1f8;',
  },
  {
    name: 'native install menu items',
    find: 'class="Focusable" data-taiga-menu-act="${c}" style="padding:9px 16px;cursor:pointer;white-space:nowrap;"',
    replace: 'class="_2jXHP0742MyApMUVUM8IFn MenuItem _2uiDecKkKjAq7nimy3uLhG Item _1n7Wloe5jZ6fSuvV18NNWI contextMenuItem Focusable" data-taiga-menu-act="${c}" style="cursor:pointer;white-space:nowrap;"',
  },
  {
    name: 'install menu hover colours',
    find: 'c.style.background="#dcdedf",c.style.color="#3d4450"',
    replace: 'c.style.background="rgba(255,255,255,.08)",c.style.color="#fff"',
  },
  {
    name: 'native achievements summary',
    pattern: /function Lg\(e,t=6,n\)\{[\s\S]*?\}(?=function b6\()/,
    replace: achSummary.trim(),
  },
  {
    // Full achievements page: same idea for the modal opened by the summary.
    // The markup was captured from the client's own achievements page; the
    // modal keeps the existing data loading and lifecycle.
    name: 'native achievements page',
    pattern: /async function wa\(e,t\)\{[\s\S]*?(?=var U_=new WeakMap;)/,
    replace: 'const __TAIGA_ACH_T__=' + JSON.stringify(achTemplate) + ';\n' + achModal.trim(),
  },
];

export function patchNgl(source) {
  let out = String(source || '');
  for (const patch of PATCHES) {
    if (patch.pattern) {
      const all = [...out.matchAll(new RegExp(patch.pattern.source, patch.pattern.flags.includes('g') ? patch.pattern.flags : patch.pattern.flags + 'g'))];
      if (!all.length) {
        console.error('[ngl-patch] skipped "' + patch.name + '": pattern not found (bundle changed?)');
        continue;
      }
      if (all.length > 1) {
        console.error('[ngl-patch] skipped "' + patch.name + '": pattern is not unique');
        continue;
      }
      const at = all[0].index;
      out = out.slice(0, at) + patch.replace + out.slice(at + all[0][0].length);
      continue;
    }
    const at = out.indexOf(patch.find);
    if (at < 0) {
      console.error('[ngl-patch] skipped "' + patch.name + '": snippet not found (bundle changed?)');
      continue;
    }
    if (out.indexOf(patch.find, at + 1) >= 0) {
      console.error('[ngl-patch] skipped "' + patch.name + '": snippet is not unique');
      continue;
    }
    out = out.slice(0, at) + patch.replace + out.slice(at + patch.find.length);
  }
  return out;
}
