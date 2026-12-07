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

const PATCHES = [
  {
    name: 'native install button look',
    find: 'o&&(o.style.cssText="display:flex;align-items:stretch;height:52px;"),t.style.cssText="display:flex;align-items:center;gap:12px;padding:0 28px 0 22px;background:linear-gradient(to right,#47bfff 5%,#1a44c2 60%);color:#fff;font-size:22px;font-weight:500;letter-spacing:.03em;text-transform:uppercase;cursor:pointer;border-radius:2px 0 0 2px;";for(let s of Array.from(t.querySelectorAll(":scope > svg")))s.style.width="26px",s.style.height="26px",s.style.fill="currentColor";if(r){r.style.cssText="display:flex;align-items:center;justify-content:center;width:36px;background:#1a44c2;border-left:1px solid rgba(255,255,255,.25);cursor:pointer;border-radius:0 2px 2px 0;";let s=r.querySelector("svg");s&&(s.style.width="12px",s.style.height="12px")}',
    replace: 'o&&(o.style.cssText="display:flex;align-items:stretch;height:46px;overflow:hidden;"),t.style.cssText="display:flex;align-items:center;gap:10px;padding:4px 14px;cursor:pointer;";(()=>{const nat=e.previousElementSibling,nb=nat?nat.querySelector(\'[class*="PlayButton"]\'):null;if(nat)for(const c of nat.classList)if(c!=="_1hhB2Wf7iExA15zh_lDQ_y"&&o)o.classList.add(c);if(nb)for(const c of nb.classList)t.classList.add(c);o&&o.classList.add("PlayButtonContainer");t.classList.add("PlayButton","ButtonChild");})();for(let s of Array.from(t.querySelectorAll(":scope > svg")))s.style.width="20px",s.style.height="20px",s.style.fill="currentColor";if(r){r.style.cssText="display:flex;align-items:center;justify-content:center;width:34px;border-left:1px solid rgba(255,255,255,.22);cursor:pointer;background:transparent;color:inherit;";let s=r.querySelector("svg");s&&(s.style.width="12px",s.style.height="12px")}',
  },
];

export function patchNgl(source) {
  let out = String(source || '');
  for (const patch of PATCHES) {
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
