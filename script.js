const sleep = ms => new Promise(r => setTimeout(r, ms)), rnd = (a, b) => a + Math.random() * (b - a);
// ---- pixel bird species. Each has one perched drawing; flying frames are made by adding wings (wing = [x0, x1, back row, belly row]). ----
const PALS = [
  { b: "#ffffff", W: "#dfe9ff", w: "#1f5fe0", y: "#fcbf49" }, { b: "#e8102f", W: "#ffb0b9", w: "#8f0a1d", y: "#fcbf49" },
  { b: "#ffd23f", W: "#fff3b0", w: "#a87b00", y: "#e8102f" }, { b: "#20c4b4", W: "#ff9a3d", w: "#1188a0", y: "#123a9c" },
  { b: "#4d8dff", W: "#ffffff", w: "#1f5fe0", y: "#fcbf49" }, { b: "#4fc34a", W: "#c7f5a8", w: "#1f7a3a", y: "#e8102f" },
  { b: "#b07a4a", W: "#f3e2c4", w: "#6b4a2b", y: "#fcbf49" }
];
const SP = {
  sparrow:    { map: ["...bbb....","..bbbbb...","..bbkbbyy.",".bbbbbbb..","bwwwbbWW..",".wwwbWW...","..l.l....."], wing: [1,3,3,5], wh: 2, cell: 1.9, pals: PALS },
  kingfisher: { map: ["..bbbb......",".bbbbbb.....",".bbkbbyyyyy.",".bbbbbWW....","bwwwbWWW....",".wwwWWW.....","..l.l......."], wing: [1,3,3,5], wh: 2, cell: 1.9,
                pals: [{ b: "#1f9bff", W: "#ff9a3d", w: "#1f5fe0", y: "#123a9c" }, { b: "#20c4b4", W: "#ffb27a", w: "#1188a0", y: "#e8102f" }] },
  egret:      { map: [".......bbb...",".......bkbyyy",".......bb....","......bb.....",".....bbb.....",".bbbbbbbb....","..bbbbbbb....","....l..l.....","....l..l.....","....l..l....."], wing: [2,6,5,6], wh: 2, cell: 1.9,
                pals: [{ b: "#ffffff", W: "#dfe9ff", w: "#c9d8f5", y: "#fcbf49" }, { b: "#8aa0c8", W: "#dfe9ff", w: "#5b6f94", y: "#fc7f3f" }] },
  swallow:    { map: ["....bbb.....","...bbbkyy...","bbbbbbbbb...","b.bwwwbWW...","....l.l....."], wing: [3,5,2,3], wh: 2, cell: 1.9,
                pals: [{ b: "#1f5fe0", W: "#ff9a5a", w: "#123a9c", y: "#123a9c" }] },
  parrot:     { map: ["...bbbb.....","..bbbbbb....","..bbkbbyyy..","..bbbbbbyy..",".bbbbbbb....","bbwwwwbb....","bbwwwbb.....","b..l.l......"], wing: [2,5,4,6], wh: 2, cell: 1.9,
                pals: [{ b: "#4fc34a", W: "#c7f5a8", w: "#1f7a3a", y: "#e8102f" }, { b: "#ffd23f", W: "#fff3b0", w: "#ff8a3d", y: "#e8102f" }] },
  dove:       { map: ["...bbb......","..bbbkby....",".bbbbbbbb...","bbbwwwbbb...",".bbWWWbb....","..bbbbb.....","...l.l......"], wing: [3,5,2,5], wh: 2, cell: 1.9,
                pals: [{ b: "#a9b8d8", W: "#e6ecfa", w: "#7188bc", y: "#e8102f" }, { b: "#f0b4a0", W: "#fde6dc", w: "#d08870", y: "#e8102f" }] },
  swiftlet:   { frames: null, H: 15, W: 18, cell: 2.2, wh: 0, map: [], cycle: ["up", "down"],
                pals: [{ b: "#4a5063", w: "#8089a0", r: "#cfd4de", y: "#2f3344" }] },
  osprey:     { frames: null, H: 26, W: 36, cell: 2.2, wh: 0, map: [], talon: [.6, .74], noOutline: true, cycle: ["up", "mid", "down", "mid"],
                pals: [{ o: "#271409", d: "#3b1f0d", g: "#412b1e", h: "#341e11", q: "#2c190e", r: "#44352b", f: "#c9c9c9", a: "#a7a7a7", i: "#959595", j: "#777777", m: "#353434", c: "#000000", e: "#e6e720" }] }
};
Object.values(SP).forEach(s => { if (s.map.length) s.W = Math.max(...s.map.map(r => r.length)); });
// swiftlets are drawn like little boomerangs: a thin, curved crescent of wings bent around a small body, a short forked tail, a pale grey rump patch
SP.swiftlet.frames = (function () {
  const W = 18, H = 15, cy = 7;
  const mk = () => Array.from({ length: H }, () => Array(W).fill("."));
  const set = (g, x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = c; };
  const arm = (g, sgn, ctlX, ctlDy, tipX, tipDy) => {                // one boomerang arm: out from the body, then curving back
    const R = { x: 13.2, y: cy + sgn * .8 }, C = { x: ctlX, y: cy + sgn * ctlDy }, T = { x: tipX, y: cy + sgn * tipDy };
    for (let t = 0; t <= 1.0001; t += .015) {
      const u = 1 - t, px = u * u * R.x + 2 * u * t * C.x + t * t * T.x, py = u * u * R.y + 2 * u * t * C.y + t * t * T.y, w = 2.5 - 1.2 * t;
      for (let yy = Math.floor(py - 2); yy <= Math.ceil(py + 2); yy++) for (let xx = Math.floor(px - 2); xx <= Math.ceil(px + 2); xx++) if (Math.hypot(xx - px, yy - py) <= w / 2) set(g, xx, yy, xx > px + .3 && t < .8 ? "w" : "b");
    }
  };
  const build = (open) => {
    const g = mk();
    for (const s of [-1, 1]) arm(g, s, 12.4, open ? 4.6 : 3.4, open ? 3 : 2, open ? 6.8 : 6.2);
    for (let x = 9; x <= 15; x++) set(g, x, cy, "b");
    for (let x = 11; x <= 13; x++) { set(g, x, cy - 1, "b"); set(g, x, cy + 1, "b"); }
    set(g, 16, cy, "b"); set(g, 17, cy, "y");
    set(g, 9, cy, "r"); set(g, 10, cy, "r"); set(g, 10, cy - 1, "r"); set(g, 10, cy + 1, "r");
    set(g, 8, cy - 1, "b"); set(g, 7, cy - 2, "b"); set(g, 8, cy + 1, "b"); set(g, 7, cy + 2, "b"); set(g, 8, cy, "b");
    return g.map(r => r.join(""));
  };
  return { up: build(true), down: build(false), perch: build(true) };
})();
// the osprey is drawn by code in the colours of the pixel-art reference: pale grey head with a dark eye stripe, black hooked beak, yellow eye, dark brown wings and back, grey breast, barred dark tail, grey legs
SP.osprey.frames = (function () {
  const W = 36, H = 26, cx = 16, cy = 17;
  const mk = () => Array.from({ length: H }, () => Array(W).fill("."));
  const set = (g, x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = c; };
  const ell = (g, ex, ey, rx, ry, fn) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const dx = (x - ex) / rx, dy = (y - ey) / ry; if (dx * dx + dy * dy <= 1) set(g, x, y, fn(x, y)); } };
  const wing = (g, rx, ry, L, el, dirX, w0, w1, fn) => {
    for (let t = 0; t <= 1.0001; t += .015) {
      const px = rx + dirX * L * t * Math.cos(el), py = ry - L * t * Math.sin(el), w = w0 + (w1 - w0) * t;
      for (let yy = Math.floor(py - w); yy <= Math.ceil(py + w); yy++) for (let xx = Math.floor(px - w); xx <= Math.ceil(px + w); xx++) { const d = Math.hypot(xx - px, yy - py); if (d <= w / 2) set(g, xx, yy, fn(t, (yy - py) / (w / 2), xx, yy)); }
    }
  };
  const build = (near, far, dive) => {
    const g = mk();
    if (!dive) wing(g, cx + 2.5, cy - 2.6, 15, far, 1, 4.6, 1.4, (t, s, x, y) => (t > .7 && (x + y) % 3 === 0 ? "q" : t < .3 ? "r" : "h"));
    for (let x = cx - 16; x <= cx - 7; x++) { const spread = (cx - 7 - x) * .13; for (let y = Math.round(cy - 1.4 - spread); y <= Math.round(cy + 1.8 + spread); y++) set(g, x, y, (x + 40) % 4 < 2 ? "q" : "r"); }
    ell(g, cx, cy, 8.6, 3.6, (x, y) => (y < cy - .9 ? "o" : y < cy + 1.6 ? "f" : "a"));
    const hx = cx + 10.6, hy = cy - 2.2;
    ell(g, hx, hy, 3.1, 2.8, (x, y) => (y > hy + 1.5 ? "a" : "f"));
    for (let x = Math.round(hx - 3); x <= Math.round(hx + 1); x++) { set(g, x, hy - .4, "d"); set(g, x, hy + .6, "d"); }
    set(g, hx + 1.6, hy - .2, "e");
    set(g, hx + 3.4, hy + .2, "c"); set(g, hx + 4.4, hy + .8, "c"); set(g, hx + 4.4, hy + 1.8, "c"); set(g, hx + 3.4, hy + 1.1, "c");
    for (const lx of [cx + 3, cx + 6.5]) { set(g, lx, cy + 3.8, "i"); set(g, lx, cy + 4.8, "i"); set(g, lx, cy + 5.8, "j"); set(g, lx + 1, cy + 6.6, "m"); set(g, lx + 2, cy + 6.1, "m"); set(g, lx + 1, cy + 5.6, "m"); }
    wing(g, cx + .8, cy - 1.6, dive ? 14 : 17, near, -1, dive ? 3.4 : 6, 1.6, (t, s, x, y) => (t < .22 ? "g" : t < .55 ? (s < -.2 ? "g" : "d") : (x + y) % 3 === 0 ? "q" : t > .85 ? "h" : "o"));
    return g.map(r => r.join(""));
  };
  return { up: build(1.15, .3), mid: build(.42, -.05), down: build(-.5, -.7), dive: build(-.12, 0, true), perch: build(.42, -.05) };
})();
function gridFor(sp, frame) {
  if (sp.frames) return sp.frames[frame].map(r => [...r]);
  const wh = sp.wh, g = Array.from({ length: sp.map.length + 2 * wh }, () => Array(sp.W).fill("."));
  sp.map.forEach((r, y) => [...r].forEach((c, x) => { if (c === ".") return; if (c === "l" && frame !== "perch") return; g[y + wh][x] = c; }));
  if (frame === "up" || frame === "down") {
    const [x0, x1, top, bot] = sp.wing;
    for (let k = 1; k <= wh; k++) {
      const y = frame === "up" ? top + wh - k : bot + wh + k;
      for (let x = x0 + (k - 1); x <= x1 - (k - 1); x++) if (g[y] && g[y][x] === ".") g[y][x] = "w";
    }
  }
  return g;
}
function birdURI(frame, sp, pal) {
  const g = gridFor(sp, frame), H = g.length + 2, Wd = sp.W + 2, out = "#123a9c";
  const col = Array.from({ length: H }, () => Array(Wd).fill(null));
  g.forEach((row, y) => row.forEach((c, x) => { if (c !== ".") col[y + 1][x + 1] = c === "k" ? (pal.k || out) : c === "l" ? "#f5a623" : (pal[c] || pal.b); }));
  const res = col.map(r => r.slice());
  if (!sp.noOutline) for (let y = 0; y < H; y++) for (let x = 0; x < Wd; x++) if (!col[y][x] && [[1,0],[-1,0],[0,1],[0,-1]].some(([a, b]) => col[y + b] && col[y + b][x + a])) res[y][x] = out;
  let r = ""; res.forEach((row, y) => row.forEach((c, x) => { if (c) r += "<rect x='" + x + "' y='" + y + "' width='1.02' height='1.02' fill='" + c + "'/>"; }));
  return 'url("data:image/svg+xml,' + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 " + Wd + " " + H + "' shape-rendering='crispEdges'>" + r + "</svg>") + '")';
}
// ---- visitor / admin gate. Admin needs the password; the check is stored as a hash, not the password itself. ----
const PW_SHA = "9f618dd8de14b618363741a20570ed400f9f25c30fe7f85db2cd3cd31c0894fc", PW_DJB = 12498576;
const passOK = async v => {
  v = v.trim();
  try { if (window.crypto && crypto.subtle) { const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v)); return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, "0")).join("") === PW_SHA; } } catch (e) {}
  let h = 5381; for (const ch of v) h = ((h << 5) + h + ch.charCodeAt(0)) >>> 0; return h === PW_DJB;
};
const getRole = () => { try { return sessionStorage.getItem("bd_role") || ""; } catch (e) { return ""; } };
const setRole = r => { try { sessionStorage.setItem("bd_role", r); } catch (e) {} document.body.classList.toggle("admin", r === "admin"); if (r === "admin") setTimeout(syncAll, 800); };
if (getRole() === "admin") document.body.classList.add("admin");
function openGate() {
  const g = document.createElement("div"); g.id = "gate";
  g.innerHTML = '<div class="gbox"><div class="gt">BIRDDEX</div><div class="gs">WHO IS LOOKING?</div><div class="gb"><button id="gv">VISITOR</button><button id="ga">ADMIN</button></div><div class="gp" hidden><div class="pwrap"><input id="gpw" type="password" placeholder="PASSWORD" autocomplete="off"><div class="dots"></div></div><button id="go">ENTER</button><div class="gm"></div><button id="gx" class="gl">&#9664; BACK</button></div></div>';
  const rows = document.createElement("div"); rows.className = "grows";          // row 1 -> right, row 2 -> left, ...
  for (let i = 0, n = Math.ceil(Math.max(innerHeight, screen.height) / 64) + 1; i < n; i++) {
    const r = document.createElement("div"); r.className = "grow " + (i % 2 ? "rowl" : "rowr");
    r.style.animationDuration = (34 + (i * 7) % 22) + "s"; r.style.animationDelay = "-" + ((i * 13) % 30) + "s"; r.style.backgroundPositionX = (-(i * 37) % 128) + "px";
    rows.appendChild(r);
  }
  g.insertBefore(rows, g.firstChild);
  const gt = g.querySelector(".gt");
  gt.innerHTML = [..."BIRDDEX"].map((ch, i) => '<span style="animation-delay:' + (i * .12).toFixed(2) + 's">' + ch + "</span>").join("");
  document.body.appendChild(g);
  const $ = s => g.querySelector(s), pbox = $(".gp"), pw = $("#gpw"), msg = $(".gm");
  $("#gv").onclick = () => { setRole("visitor"); g.remove(); };
  $("#ga").onclick = () => { $(".gb").hidden = true; pbox.hidden = false; pw.focus(); };
  $("#gx").onclick = () => { pbox.hidden = true; $(".gb").hidden = false; msg.textContent = ""; pw.value = ""; pw.dispatchEvent(new Event("input")); };
  const tryIn = async () => { if (await passOK(pw.value)) { setRole("admin"); g.remove(); toast("ADMIN MODE ON"); } else { msg.textContent = "WRONG PASSWORD"; pw.select(); } };
  const dots = $(".dots");                       // typed password shows as slowly bobbing squares
  pw.addEventListener("input", () => {
    while (dots.children.length < pw.value.length) { const d = document.createElement("i"), i = dots.children.length; d.style.animationDelay = "-" + (((performance.now() / 1000) + i * .35) % 2.6).toFixed(2) + "s"; dots.appendChild(d); }
    while (dots.children.length > pw.value.length) dots.lastChild.remove();
  });
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) entryBird(g);
  $("#go").onclick = tryIn; pw.addEventListener("keydown", e => { if (e.key === "Enter") tryIn(); });
}
if (!getRole()) openGate();
document.getElementById("logout").onclick = () => { setRole("visitor"); toast("LOGGED OUT - VISITOR MODE"); };
const toastEl = document.getElementById("toast"); let toastT;
function toast(m) { toastEl.textContent = m; toastEl.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove("on"), 7000); }
const ls = k => { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } };
const guessRepo = () => { const m = location.hostname.match(/^([^.]+)\.github\.io$/i); if (!m) return ""; const seg = location.pathname.split("/")[1]; return m[1] + "/" + (seg && !/\.html?$/i.test(seg) ? seg : m[1] + ".github.io"); };
const cfg = () => { const t = ls("bd_token"), r = ls("bd_repo") || guessRepo(); return t && r ? { r, t, b: ls("bd_branch") } : null; };
const ghErr = (st, j) => new Error(st === 401 ? "TOKEN WRONG OR EXPIRED" : st === 403 || st === 404 ? "REPO NAME OR TOKEN PERMISSION WRONG (needs Contents: read and write)" : (j && j.message) || "GITHUB ERROR " + st);
const ghH = t => ({ Authorization: "Bearer " + t, Accept: "application/vnd.github+json" });
const shrink = f => new Promise((res, rej) => {            // resize to max 1200px wide, save as jpg
  const u = URL.createObjectURL(f), im = new Image();
  im.onload = () => { const k = Math.min(1, 1200 / im.width), c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); c.toBlob(b => b ? res(b) : rej(new Error("could not convert image")), "image/jpeg", .85); };
  im.onerror = () => rej(new Error("not an image")); im.src = u;
});
const b64 = blob => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result.split(",")[1]); fr.readAsDataURL(blob); });
async function ghPut(c, path, content, msg) {                 // create or replace one file in the repo (retries if GitHub says it changed)
  const url = "https://api.github.com/repos/" + c.r + "/contents/" + path, H = ghH(c.t);
  for (let i = 0; i < 3; i++) {
    const g = await fetch(url + "?ref=" + encodeURIComponent(c.b) + "&t=" + Date.now(), { headers: H });
    const sha = g.ok ? (await g.json()).sha : undefined;
    const p = await fetch(url, { method: "PUT", headers: Object.assign({ "Content-Type": "application/json" }, H), body: JSON.stringify({ message: msg, content, branch: c.b, sha }) });
    if (p.ok) return p.json();
    if (p.status !== 409 && p.status !== 422) throw ghErr(p.status, await p.json().catch(() => ({})));
  }
  throw new Error("GITHUB BUSY - TRY AGAIN");
}
async function setManifest(c, slugs) {                          // images/manifest.json tells visitors which birds have photos (and busts old caches)
  const url = "https://api.github.com/repos/" + c.r + "/contents/images/manifest.json?ref=" + encodeURIComponent(c.b) + "&t=" + Date.now();
  let m = {}; try { const g = await fetch(url, { headers: ghH(c.t) }); if (g.ok) m = JSON.parse(atob((await g.json()).content.replace(/\s/g, ""))); } catch (e) {}
  slugs.forEach(s => { m[s] = Date.now(); });
  await ghPut(c, "images/manifest.json", btoa(JSON.stringify(m)), "Update photo list");
}
let pubQ = Promise.resolve();
const publishList = list => (pubQ = pubQ.then(async () => {   // list = [[slot, file], ...]; one at a time
  const c = cfg(), done = [], bad = [];
  try { if (!c.b) { const g = await fetch("https://api.github.com/repos/" + c.r, { headers: ghH(c.t) }); if (!g.ok) throw ghErr(g.status, await g.json().catch(() => ({}))); c.b = (await g.json()).default_branch; localStorage.setItem("bd_branch", c.b); } } catch (e) { list.forEach(([s, f]) => savePhoto(s.dataset.name, f)); toast("UPLOAD FAILED: " + e.message); return; }
  for (let i = 0; i < list.length; i++) {
    const [s, f] = list[i]; toast("UPLOADING " + (i + 1) + " OF " + list.length + "...");
    try { await ghPut(c, "images/" + slug(s.dataset.name) + ".jpg", await b64(await shrink(f)), "Photo: " + s.dataset.name); done.push(s); await delPhoto(s.dataset.name); }
    catch (e) { bad.push(s.dataset.name + " (" + e.message + ")"); savePhoto(s.dataset.name, f); if (/TOKEN|REPO/.test(e.message)) break; }
  }
  if (done.length) { try { await setManifest(c, done.map(s => slug(s.dataset.name))); } catch (e) {} }
  toast(done.length ? "PUBLISHED " + done.length + "! LIVE FOR EVERYONE IN ABOUT A MINUTE." + (bad.length ? " FAILED: " + bad.join(", ") : "") : "UPLOAD FAILED: " + bad[0]);
}));
const EXTS = ["jpg", "jpeg", "png", "webp"];       // image types tried, in order

// ---- wallpaper themes: bg/m = wall + motif colors, light/dark = bevel, b1/b2 = banner gradient ----
const SHAPES = {
  sprout:["X.X.X","XXXXX",".XXX.","..X.."], ripple:["XXX.XXX",".......","..XXX.."], wave:[".X...X.","X.X.X.X"],
  dots:["X.X",".X.","X.X"], reed:["..X..","..X..","X.X.X",".XXX.","..X.."], cloud:[".XX.","XXXX"],
  star:["..X..",".XXX.","..X.."], leaf:["XX.","XXX",".XX"], diamond:["..X..",".XXX.","XXXXX",".XXX.","..X.."], grid:["XXXX","X...","X..."]
};
const THEMES = {
  forest:{s:"leaf",bg:"#5fb04a",m:"#4a9a3a",light:"#86cc6a",dark:"#2f6b2a",b1:"#2e7d32",b2:"#8fd4ff"},
  meadow:{s:"sprout",bg:"#9ad45a",m:"#84bf44",light:"#bfe784",dark:"#5f9230",b1:"#6fbf44",b2:"#bfe9ff"},
  pond:{s:"ripple",bg:"#3aa7e8",m:"#2e8fd0",light:"#7cc8f5",dark:"#1a5fa0",b1:"#1565c0",b2:"#9ee7ff"},
  ocean:{s:"wave",bg:"#1f5fd6",m:"#184db0",light:"#5a90f0",dark:"#0c2f80",b1:"#0a2a7a",b2:"#4da3ff"},
  shore:{s:"dots",bg:"#f0d9a0",m:"#dcc080",light:"#fbeccb",dark:"#a8884a",b1:"#2f86c8",b2:"#fff3c4"},
  marsh:{s:"reed",bg:"#3fb59a",m:"#2f9c84",light:"#7edcc4",dark:"#1c6e5c",b1:"#1d7a5f",b2:"#b9f0e0"},
  sky:{s:"cloud",bg:"#6ec6ff",m:"#b8e6ff",light:"#b8e6ff",dark:"#2f86c8",b1:"#2f86c8",b2:"#e6f6ff"},
  night:{s:"star",bg:"#4a52b8",m:"#7a82e0",light:"#7a82e0",dark:"#262c82",b1:"#262c82",b2:"#6a72d8"},
  sunset:{s:"diamond",bg:"#ff8a3d",m:"#ff6d1f",light:"#ffb56e",dark:"#b04a0c",b1:"#e8102f",b2:"#ffd84d"},
  city:{s:"grid",bg:"#8d95a8",m:"#7a8296",light:"#b3bacb",dark:"#4b5263",b1:"#e8102f",b2:"#cfd6e6"},
  rose:{s:"diamond",bg:"#e0384f",m:"#c92a40",light:"#f27a8a",dark:"#8f0a1d",b1:"#8f0a1d",b2:"#ff9aa8"}
};
// which theme each group uses (names must match data.js; anything missing falls back to meadow)
const GROUP_THEME = {"Waterfowl":"pond","Grebes":"marsh","Seabirds":"ocean","Shorebirds":"shore","Herons & Allies":"marsh","Rails & Allies":"pond",
 "Pigeons & Doves":"meadow","Raptors":"sky","Nocturnals":"night","Swifts":"sky","Swallows":"ocean","Woodswallows":"shore","Cuckoos":"forest",
 "Parrots & Parakeets":"rose","Bee-eaters":"sunset","Kingfishers":"pond","Barbets":"forest","Woodpeckers":"meadow","Corvids":"night",
 "Old-World Flycatchers":"forest","Fantails":"meadow","Drongos":"night","Monarch Flycatchers":"ocean","Cuckooshrikes":"sky","Shrikes":"city","Bulbuls":"rose",
 "Thornbills & Gerygones":"forest","Grassbirds":"meadow","Cisticolas & Allies":"pond","Tree & Scimitar Babblers":"forest","Reed Warblers":"marsh","Sunbirds":"sunset","Pipits":"shore",
 "Old World Sparrows":"city","Estrildids":"meadow","Old World Orioles":"sunset","Starlings & Mynas":"city"};
function tile(shape, color) {
  let r = "";
  [[4, 4], [18, 18]].forEach(([ox, oy]) => shape.forEach((row, y) => [...row].forEach((c, x) => { if (c === "X") r += '<rect x="' + (ox + x * 2) + '" y="' + (oy + y * 2) + '" width="2" height="2"/>'; })));
  return 'url("data:image/svg+xml,' + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='28' height='28' viewBox='0 0 28 28' shape-rendering='crispEdges'><g fill='" + color + "'>" + r + "</g></svg>") + '")';
}
const mix = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const x = p(a), y = p(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
// ---- IUCN tag: pixel circle, color by status ----
const IUCN = {
  EX:{n:"EXTINCT",c:"#7a3fa8",t:"#fff"}, EW:{n:"EXTINCT IN WILD",c:"#b07be0",t:"#fff"},
  CR:{n:"CRITICAL",c:"#d81e05",t:"#fff"}, EN:{n:"ENDANGERED",c:"#fc7f3f",t:"#fff"},
  VU:{n:"VULNERABLE",c:"#f9e814",t:"#fff"}, NT:{n:"NEAR THREATENED",c:"#1f7a3a",t:"#fff"},
  LC:{n:"LEAST CONCERN",c:"#1188a0",e:"#123d46",m:"#175562",t:"#fff"}, DD:{n:"DATA DEFICIENT",c:"#c9d3e6",t:"#123a9c"}, NE:{n:"NOT EVALUATED",c:"#ffffff",t:"#123a9c"}
};
const shade = (h, f) => "#" + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * f).toString(16).padStart(2, "0")).join("");
function badge(st) {                       // chunky 12x10 pixel oval, dark outline + shaded left/bottom edge
  const R = [[3,8],[2,9],[1,10],[0,11],[0,11],[0,11],[0,11],[1,10],[2,9],[3,8]];
  const ins = (x, y) => y >= 0 && y < 10 && x >= R[y][0] && x <= R[y][1];
  const edgeCell = (x, y) => ins(x, y) && !(ins(x - 1, y) && ins(x + 1, y) && ins(x, y - 1) && ins(x, y + 1));
  const edge = st.e || shade(st.c, .45), mid = st.m || shade(st.c, .62); let r = "";
  for (let y = 0; y < 10; y++) for (let x = 0; x < 12; x++) {
    if (!ins(x, y)) continue;
    const col = edgeCell(x, y) ? edge : (edgeCell(x - 1, y) || edgeCell(x, y + 1)) ? mid : st.c;
    r += "<rect x='" + x + "' y='" + y + "' width='1.02' height='1.02' fill='" + col + "'/>";
  }
  return { edge, img: 'url("data:image/svg+xml,' + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 10' shape-rendering='crispEdges'>" + r + "</svg>") + '")' };
}
const slug = n => n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const gallery = document.getElementById("gallery"), nav = document.getElementById("nav");
const prev = document.getElementById("prev"), txt = document.getElementById("txt");
let total = 0, found = 0, selected = null;
const all = [];
const photosEl = document.getElementById("photos");
const updatePhotos = () => photosEl.textContent = "PHOTOS: " + found + "/" + total;

function showInfo() {
  if (!selected) return;
  const s = selected;
  txt.innerHTML = '<div class="nm"></div><div class="chips"><span class="c1"></span><span class="c2"></span><span class="c3"></span></div>';
  txt.querySelector(".nm").textContent = s.dataset.name;
  txt.querySelector(".c1").textContent = "No." + s.dataset.no;
  txt.querySelector(".c2").textContent = s.dataset.group;
  txt.querySelector(".c3").textContent = s.dataset.src ? "PHOTO: YES" : "PHOTO: NOT YET";
  const st = IUCN[s.dataset.status] || IUCN.NE, box = document.getElementById("iucn");
  box.innerHTML = '<div class="circ"></div><div class="cap"></div>';
  const ci = box.querySelector(".circ"); const bd = badge(st); ci.style.backgroundImage = bd.img; ci.style.setProperty("--sh", bd.edge); ci.style.color = st.t; ci.textContent = s.dataset.status;
  box.querySelector(".cap").textContent = st.n;
  prev.innerHTML = "";
  if (s.dataset.src) { const im = new Image(); im.src = s.dataset.src; prev.appendChild(im); } else prev.textContent = "NO PHOTO";
}
function select(slot) {
  if (navigator.vibrate) navigator.vibrate(8);
  if (selected) selected.classList.remove("sel");
  selected = slot; slot.classList.add("sel"); showInfo();
}
function setImage(slot, src) {                   // remembers the original; shows the saved crop (if any)
  slot.dataset.orig = src; const r = CROPS[slug(slot.dataset.name)];
  if (!r) { showImage(slot, src); return Promise.resolve(); }
  return cropToUrl(src, r).then(u => showImage(slot, u)).catch(() => showImage(slot, src));
}
function showImage(slot, src) {
  const first = !slot.dataset.src; slot.dataset.src = src;
  const old = slot.querySelector("img, .ph"); if (old) old.remove();
  const im = new Image(); im.src = src; im.alt = ""; slot.prepend(im);
  if (first) { found++; updatePhotos(); }
  if (selected === slot) showInfo();
}
function autoLoad(slot, name) {            // tries images/<slug>.jpg, .jpeg, .png, .webp
  let i = 0;
  const t = () => {
    if (i >= EXTS.length) { const p = document.createElement("span"); p.className = "ph"; p.textContent = "?"; slot.prepend(p); return; }
    const im = new Image(), src = "images/" + slug(name) + "." + EXTS[i++];
    im.onload = () => setImage(slot, src); im.onerror = t; im.src = src;
  }; t();
}
const picker = document.createElement("input"); picker.type = "file"; picker.accept = "image/*";
// ---- photos you add are saved in this browser (IndexedDB), so they are still here next time ----
let dbp = null;
const db = () => dbp || (dbp = new Promise((res, rej) => { try { const q = indexedDB.open("birddex", 1); q.onupgradeneeded = () => q.result.createObjectStore("photos"); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); } catch (e) { rej(e); } }));
const dbDo = (mode, fn) => db().then(d => new Promise((res, rej) => { const t = d.transaction("photos", mode), r = fn(t.objectStore("photos")); t.oncomplete = () => res(r.result); t.onerror = () => rej(t.error); }));
const savePhoto = (n, blob) => dbDo("readwrite", s => s.put(blob, slug(n))).catch(() => {});
const getPhoto = n => dbDo("readonly", s => s.get(slug(n))).catch(() => null);
const delPhoto = n => dbDo("readwrite", s => s.delete(slug(n))).catch(() => {});
const CROPS = {};
const localCrops = () => { try { return JSON.parse(localStorage.getItem("bd_crops") || "{}"); } catch (e) { return {}; } };
const cropsP = fetch("crops.json?t=" + Math.floor(Date.now() / 20000), { cache: "no-store" }).then(r => r.ok ? r.json() : {}).catch(() => ({})).then(c => Object.assign(CROPS, c, localCrops()));
function cropToUrl(src, r) {
  return new Promise((res, rej) => { const im = new Image(); im.onload = () => { const W = im.naturalWidth, H = im.naturalHeight, c = document.createElement("canvas"); c.width = Math.max(1, Math.round(r.w * W)); c.height = Math.max(1, Math.round(r.h * H)); c.getContext("2d").drawImage(im, r.x * W, r.y * H, r.w * W, r.h * H, 0, 0, c.width, c.height); try { res(c.toDataURL("image/jpeg", .92)); } catch (e) { rej(e); } }; im.onerror = rej; im.src = src; });
}
async function ensureBranch(c) {
  if (!c.b) { const g = await fetch("https://api.github.com/repos/" + c.r, { headers: ghH(c.t) }); if (!g.ok) throw ghErr(g.status, {}); c.b = (await g.json()).default_branch; try { localStorage.setItem("bd_branch", c.b); } catch (e) {} }
  return c;
}
async function saveCrop(sl, rect) {                  // rect = {x,y,w,h} as fractions of the photo, or null to remove. Returns "SITE", "LOCAL" or "ERR:..."
  if (!rect && !CROPS[sl]) return;
  if (rect) CROPS[sl] = rect; else delete CROPS[sl];
  const keepLocal = () => { try { const l = localCrops(); if (rect) l[sl] = rect; else delete l[sl]; localStorage.setItem("bd_crops", JSON.stringify(l)); } catch (e) {} };
  keepLocal(); const c = cfg(); if (!c) return "LOCAL";
  try {
    await ensureBranch(c); let m = {};
    try { const g = await fetch("https://api.github.com/repos/" + c.r + "/contents/crops.json?ref=" + encodeURIComponent(c.b) + "&t=" + Date.now(), { headers: ghH(c.t) }); if (g.ok) m = JSON.parse(atob((await g.json()).content.replace(/\s/g, ""))); } catch (e) {}
    if (rect) m[sl] = rect; else delete m[sl];
    await ghPut(c, "crops.json", b64s(JSON.stringify(m)), "Crop: " + sl);
    try { const l = localCrops(); delete l[sl]; localStorage.setItem("bd_crops", JSON.stringify(l)); } catch (e) {}
    return "SITE";
  } catch (e) { return "ERR:" + e.message; }
}
const manP = fetch("images/manifest.json?t=" + Math.floor(Date.now() / 20000), { cache: "no-store" }).then(r => r.ok ? r.json() : {}).catch(() => ({}));
function loadSlot(slot, name) {
  Promise.all([getPhoto(name), manP, cropsP]).then(([b, m]) => {
    if (b) return setImage(slot, URL.createObjectURL(b));
    const v = m[slug(name)]; if (!v) return autoLoad(slot, name);
    const src = "images/" + slug(name) + ".jpg?v=" + v, im = new Image(); im.onload = () => setImage(slot, src); im.onerror = () => autoLoad(slot, name); im.src = src;
  });
}
picker.onchange = () => {
  const f = picker.files[0]; picker.value = "";
  if (!f || !selected) return;
  const s = selected; saveCrop(slug(s.dataset.name), null); setImage(s, URL.createObjectURL(f));
  if (!cfg()) { savePhoto(s.dataset.name, f); toast("SAVED IN THIS BROWSER ONLY. PRESS GITHUB SETUP SO EVERYONE CAN SEE IT."); return; }
  publishList([[s, f]]);
};
const many = document.createElement("input"); many.type = "file"; many.accept = "image/*"; many.multiple = true;
many.onchange = () => {                                            // pick many photos named like the birds, e.g. asian-emerald-dove.jpg
  const files = [...many.files]; many.value = ""; const list = [], skip = [];
  files.forEach(f => { const s = all.find(x => slug(x.dataset.name) === slug(f.name.replace(/\.[^.]+$/, ""))); if (s) { list.push([s, f]); saveCrop(slug(s.dataset.name), null); setImage(s, URL.createObjectURL(f)); } else skip.push(f.name); });
  if (!list.length) return toast("NO FILE NAME MATCHES A BIRD. NAME THEM LIKE asian-emerald-dove.jpg");
  if (!cfg()) { list.forEach(([s, f]) => savePhoto(s.dataset.name, f)); return toast("SAVED IN THIS BROWSER ONLY. PRESS GITHUB SETUP FIRST."); }
  if (skip.length) toast("SKIPPED (NO MATCH): " + skip.slice(0, 4).join(", ")); publishList(list);
};
document.getElementById("many").onclick = () => many.click();
document.getElementById("setup").onclick = () => {
  const m = document.createElement("div"); m.className = "ghm";
  m.innerHTML = '<div class="ghb"><h3>PUBLISH TO GITHUB</h3>REPO (yourname/reponame)<input id="ghr" autocomplete="off" spellcheck="false"><br>TOKEN <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">(make one here)</a><input id="ght" type="password" autocomplete="off" placeholder="github_pat_..."><div class="ghs"></div><button class="go">SAVE &amp; TEST</button><button class="x">CLOSE</button></div>';
  document.body.appendChild(m); const $ = s => m.querySelector(s), st = (t, ok) => { $(".ghs").textContent = t; $(".ghs").className = "ghs" + (ok ? " ok" : ""); };
  $("#ghr").value = ls("bd_repo") || guessRepo(); if (ls("bd_token")) $("#ght").placeholder = "(token saved - leave blank to keep)";
  $(".x").onclick = () => m.remove();
  const normRepo = s => { s = s.trim().replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\.git$/i, ""); const m = s.match(/^([^./\s]+)\.github\.io\/([^/\s]+)/i); if (m) return m[1] + "/" + m[2]; return s.replace(/^github\.com\//i, "").split("/").slice(0, 2).join("/"); };
  $(".go").onclick = async () => {
    const r = normRepo($("#ghr").value), t = ($("#ght").value || ls("bd_token")).replace(/[\s"']/g, "");
    $("#ghr").value = r;
    if (!r || !t) return st("NEED THE REPO (yourname/reponame) AND A TOKEN.");
    st("TESTING THE TOKEN...");
    try {
      const u = await fetch("https://api.github.com/user", { headers: ghH(t) });
      if (u.status === 401) return st("GITHUB REJECTED THE TOKEN (BAD CREDENTIALS). COPY THE WHOLE TOKEN AGAIN - IT STARTS WITH github_pat_ OR ghp_. IF IT IS OLD IT MAY HAVE EXPIRED, SO MAKE A NEW ONE.");
      const who = u.ok ? (await u.json()).login : "?", scopes = u.headers.get("x-oauth-scopes");
      const g = await fetch("https://api.github.com/repos/" + r, { headers: ghH(t) });
      if (!g.ok) {
        let names = []; try { const l = await fetch("https://api.github.com/user/repos?per_page=100&sort=updated", { headers: ghH(t) }); if (l.ok) names = (await l.json()).map(x => x.full_name); } catch (e) {}
        if (names.length === 1) { $("#ghr").value = names[0]; return st("THE TOKEN WORKS, BUT I COULD NOT FIND " + r + ". THE ONLY REPO IT CAN SEE IS " + names[0] + " - I FILLED THAT IN. PRESS SAVE & TEST AGAIN."); }
        return st("THE TOKEN WORKS (" + who + ") BUT CANNOT SEE THE REPO " + r + ". " + (names.length ? "REPOS IT CAN SEE: " + names.slice(0, 5).join(", ") + "." : "IT HAS NO REPO ACCESS: EDIT THE TOKEN ON GITHUB, CHOOSE 'ONLY SELECT REPOSITORIES' AND TICK YOUR REPO."));
      }
      const info = await g.json();
      localStorage.setItem("bd_repo", r); localStorage.setItem("bd_token", t); localStorage.setItem("bd_branch", info.default_branch); setTimeout(syncAll, 300);
      const warn = scopes !== null && !/(^|,\s*)(repo|public_repo)(,|$)/.test(scopes) ? " BUT THIS CLASSIC TOKEN LACKS THE 'repo' TICK BOX, SO UPLOADS WILL FAIL." : "";
      st("CONNECTED AS " + who + " TO " + info.full_name + " (" + info.default_branch + ")." + (warn || " ADD PHOTO NOW PUBLISHES FOR EVERYONE. (THE FIRST UPLOAD CONFIRMS THE 'CONTENTS: READ AND WRITE' PERMISSION.)"), !warn);
    } catch (e) { st("COULD NOT REACH GITHUB: " + e.message + ". CHECK YOUR INTERNET AND AD-BLOCKERS."); }
  };
};
document.getElementById("rm").onclick = () => {      // forget the saved photo, go back to the images folder
  if (!selected) return; const s = selected;
  delPhoto(s.dataset.name).then(() => {
    if (s.dataset.src) { delete s.dataset.src; found--; updatePhotos(); }
    const o = s.querySelector("img, .ph"); if (o) o.remove();
    autoLoad(s, s.dataset.name); showInfo();
  });
};
document.getElementById("add").onclick = () => picker.click();

const localExtra = () => { try { return JSON.parse(localStorage.getItem("bd_extra") || "[]"); } catch (e) { return []; } };
const EXTRA_REPO = typeof EXTRA !== "undefined" ? EXTRA : [], repoSlugs = new Set(EXTRA_REPO.map(x => slug(x.name)));
const localKeep = localExtra().filter(x => !repoSlugs.has(slug(x.name)));        // browser-only additions not yet on the site
try { if (localKeep.length !== localExtra().length) localStorage.setItem("bd_extra", JSON.stringify(localKeep)); } catch (e) {}
const DATA2 = (() => {                                                           // the bird list + any birds you added, numbered by position
  const gs = DATA.split("\n").map(l => { const [g, b] = l.split("|"); return { g, b: b.split(",") }; }), seen = new Set(gs.flatMap(x => x.b.map(n => slug(n))));
  EXTRA_REPO.concat(localKeep).forEach(x => {
    if (seen.has(slug(x.name))) return; seen.add(slug(x.name));
    let t = gs.find(y => y.g === x.group); if (!t) gs.push(t = { g: x.group, b: [] });
    t.b.push(x.name); if (x.status && x.status !== "LC" && typeof STATUS !== "undefined") STATUS[x.name] = x.status;
  });
  return gs.map(x => x.g + "|" + x.b.join(",")).join("\n");
})();
DATA2.split("\n").forEach(line => {
  const [gname, list] = line.split("|"), birds = list.split(",");
  const th = THEMES[GROUP_THEME[gname]] || Object.values(THEMES)[[...gname].reduce((a, ch) => a + ch.charCodeAt(0), 0) % Object.keys(THEMES).length];
  const box = document.createElement("section"); box.className = "box";
  ["bg","light","dark","b1","b2"].forEach(k => box.style.setProperty("--" + k, th[k]));
  box.innerHTML = '<div class="top"><button class="arr l">&#9664;</button><div class="banner"><span></span><i></i></div><button class="arr r">&#9654;</button></div><div class="wall"><div class="slots"></div></div>';
  box.querySelector(".banner span").textContent = gname.toUpperCase();
  box.querySelector(".banner i").textContent = birds.length;
  const wall = box.querySelector(".wall");
  wall.style.backgroundColor = th.bg; wall.style.backgroundImage = tile(SHAPES[th.s], mix(th.bg, th.m, .55)); wall.style.backgroundSize = "28px 28px";
  const grid = box.querySelector(".slots");
  grid.style.gridTemplateColumns = "repeat(" + Math.min(birds.length, 6) + ", auto)"; if (birds.length > 8) grid.dataset.big = 1;
  birds.forEach(b => {
    total++;
    const s = document.createElement("div"); s.className = "slot";
    s.dataset.name = b; s.dataset.group = gname; s.dataset.status = (typeof STATUS !== "undefined" && STATUS[b]) || "LC"; s.dataset.no = String(total).padStart(3, "0");
    s.title = b; s.innerHTML = "<b>" + s.dataset.no + "</b>";
    s.onclick = () => select(s); s.ondblclick = () => openBig(s); all.push(s);
    loadSlot(s, b); grid.appendChild(s);
    if (total === 1) select(s);
  });
  gallery.appendChild(box);
  const bt = document.createElement("button"); bt.textContent = ({ "Tree & Scimitar Babblers": "BABBLERS" })[gname] || gname.split(/[ ,]/)[0].toUpperCase(); bt.title = gname;
  bt.onclick = () => gallery.scrollTo({ left: box.offsetLeft - gallery.offsetLeft - 10, behavior: "smooth" });
  nav.appendChild(bt); box._b = bt;
});
document.getElementById("count").textContent = "BIRDS: " + total; updatePhotos();
document.getElementById("title").innerHTML = [..."BIRDDEX"].map((c, i) => '<span style="animation-delay:' + i * .12 + 's">' + c + "</span>").join("");

gallery.addEventListener("wheel", e => { if (!e.shiftKey && Math.abs(e.deltaY) > Math.abs(e.deltaX) && gallery.scrollHeight <= gallery.clientHeight + 2) { gallery.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
const boxes = [...gallery.children];
gallery.addEventListener("scroll", () => {
  let a = 0; boxes.forEach((b, i) => { if (b.offsetLeft - gallery.offsetLeft - 40 <= gallery.scrollLeft) a = i; });
  boxes.forEach((b, i) => b._b.classList.toggle("on", i === a));
});
boxes[0]._b.classList.add("on");
const go = i => gallery.scrollTo({ left: boxes[i].offsetLeft - gallery.offsetLeft - 10, behavior: "smooth" });
boxes.forEach((b, i) => {
  const l = b.querySelector(".l"), r = b.querySelector(".r");
  l.disabled = i === 0; r.disabled = i === boxes.length - 1;
  l.onclick = () => go(i - 1); r.onclick = () => go(i + 1);
});

const step = d => { const n = all[all.indexOf(selected) + d]; if (n) { select(n); n.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" }); } };
document.getElementById("pb").onclick = () => step(-1);
document.getElementById("nb").onclick = () => step(1);

// ---- double-click a photo to see it big; arrows (or keyboard) go to the next / previous photo ----
const lb = document.createElement("div"); lb.id = "lb";
lb.innerHTML = '<div class="lbbox"><div class="lbstage"><img alt=""></div><div class="lbnav"><button class="lbarr l"><i>&#9664;</i><span></span></button><div class="lbcap"></div><button class="lbarr r"><span></span><i>&#9654;</i></button></div><div class="lbhint">&#9664; &#9654; KEYS TO BROWSE &middot; CLICK OUTSIDE OR PRESS ESC TO CLOSE</div></div>';
document.body.appendChild(lb);
const lbL = lb.querySelector(".l"), lbR = lb.querySelector(".r"); let cur = null;
function nbr(d) {                              // next bird (in dex order) that has a photo
  const i = all.indexOf(cur);
  for (let k = 1; k < all.length; k++) { const n = all[(i + d * k + all.length * 2) % all.length]; if (n.dataset.src) return n; }
  return null;
}
function setArrow(btn, s, label) {
  btn.hidden = !s;
  if (!s) return;
  btn.querySelector("span").textContent = label + "\n" + s.dataset.name;
  btn.onclick = e => { e.stopPropagation(); goBig(s); };
}
function goBig(s) { select(s); s.scrollIntoView({ block: "nearest", inline: "center" }); openBig(s); }
function openBig(slot) {
  if (!slot || !slot.dataset.src) return;
  cur = slot;
  lb.querySelector("img").src = slot.dataset.src;
  lb.querySelector(".lbcap").textContent = "No." + slot.dataset.no + "  " + slot.dataset.name;
  setArrow(lbL, nbr(-1), "PREV"); setArrow(lbR, nbr(1), "NEXT");
  lb.classList.add("on");
}
lb.onclick = e => { if (e.target.closest(".lbarr")) return; lb.classList.remove("on"); };
document.addEventListener("keydown", e => {
  if (!lb.classList.contains("on")) return;
  if (e.key === "Escape") lb.classList.remove("on");
  if (e.key === "ArrowRight" && nbr(1)) goBig(nbr(1));
  if (e.key === "ArrowLeft" && nbr(-1)) goBig(nbr(-1));
});
prev.onclick = () => openBig(selected);   // tap the preview to enlarge (works on phones)

// ---- small IUCN counter in the header ----
const cnt = {}; all.forEach(s => cnt[s.dataset.status] = (cnt[s.dataset.status] || 0) + 1);
const ic = document.getElementById("iucnc");
["CR", "EN", "VU", "NT", "LC"].forEach(k => {
  const st = IUCN[k], bd = badge(st), d = document.createElement("div");
  d.className = "mini"; d.title = st.n; d.innerHTML = '<div class="mc"></div><b></b>';
  const mc = d.querySelector(".mc"); mc.style.backgroundImage = bd.img; mc.style.setProperty("--sh", bd.edge); mc.style.color = st.t; mc.textContent = k;
  d.querySelector("b").textContent = cnt[k] || 0; ic.appendChild(d);
});

// ---- search (not case sensitive; ignores dashes/spaces; matches name, group or number) ----
const q = document.getElementById("q"), res = document.getElementById("res");
const norm = s => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
let hits = [], act = -1;
function goTo(s) { select(s); s.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" }); res.classList.remove("on"); }
function paintAct() { [...res.querySelectorAll("[data-i]")].forEach(d => d.classList.toggle("act", +d.dataset.i === act)); }
function runSearch() {
  const t = norm(q.value); act = -1;
  hits = t ? all.filter(s => norm(s.dataset.name).includes(t) || norm(s.dataset.group).includes(t) || s.dataset.no.includes(q.value.trim())) : [];
  all.forEach(s => s.classList.toggle("dim", !!t && !hits.includes(s)));
  res.innerHTML = "";
  if (!t) { res.classList.remove("on"); return; }
  const top = document.createElement("div"); top.className = hits.length ? "cnt" : "none"; top.textContent = hits.length ? hits.length + " FOUND" : "NO BIRD FOUND"; res.appendChild(top);
  hits.slice(0, 12).forEach((s, i) => {
    const d = document.createElement("div"); d.dataset.i = i;
    d.innerHTML = "<small></small><span></span>"; d.querySelector("small").textContent = "No." + s.dataset.no + " \u00b7 " + s.dataset.group;
    d.querySelector("span").textContent = s.dataset.name; d.onclick = () => goTo(s); res.appendChild(d);
  });
  res.classList.add("on");
}
q.addEventListener("input", runSearch);
q.addEventListener("focus", () => { if (q.value) runSearch(); });
q.addEventListener("keydown", e => {
  const n = Math.min(hits.length, 12);
  if (e.key === "ArrowDown" && n) { act = (act + 1) % n; paintAct(); e.preventDefault(); }
  else if (e.key === "ArrowUp" && n) { act = (act - 1 + n) % n; paintAct(); e.preventDefault(); }
  else if (e.key === "Enter" && hits.length) goTo(hits[Math.max(act, 0)]);
  else if (e.key === "Escape") { q.value = ""; runSearch(); q.blur(); }
});
document.addEventListener("click", e => { if (!e.target.closest("#sw")) res.classList.remove("on"); });

// ---- bird helper ----
function makeBird() {
  const el = document.createElement("div"); el.className = "fbird";
  const B = { el, sp: null, pal: null, flap: null, w: 0, h: 0, foot: 0 };
  B.set = (name, pi, scale) => {
    const sp = SP[name]; B.sp = sp; B.pal = sp.pals[(pi == null ? Math.floor(Math.random() * sp.pals.length) : pi) % sp.pals.length];
    const cell = sp.cell * (scale || 1), rows = sp.frames ? sp.H + 2 : sp.map.length + 2 * sp.wh + 2;
    B.w = (sp.W + 2) * cell; B.h = rows * cell; B.foot = sp.frames ? B.h : (1 + sp.wh + sp.map.length) * cell;
    el.style.width = B.w + "px"; el.style.height = B.h + "px"; return B;
  };
  B.draw = f => { el.style.backgroundImage = birdURI(f, B.sp, B.pal); };
  B.put = (x, y, face, tr) => { el.style.transition = tr || "none"; el.style.transform = "translate(" + x + "px," + y + "px) scaleX(" + face + ")"; };
  B.feetY = edge => edge - B.foot + 1;                 // top-left y that puts the feet on a horizontal edge
  B.flapOff = () => { if (B.flap) { clearInterval(B.flap); B.flap = null; } };
  B.flapOn = ms => { B.flapOff(); let u = 0; const cyc = B.sp.cycle || ["up", "down"]; B.draw(cyc[0]); B.flap = setInterval(() => B.draw(cyc[++u % cyc.length]), ms || 140); };
  return B;
}
const mount = (B, parent) => { B.el.classList.toggle("fx", parent === document.body); parent.appendChild(B.el); };
const bump = el => { el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); setTimeout(() => el.classList.remove("bump"), 400); };

// ---- entry screen: the red bird sits on BIRDDEX, flies off (title shakes), and comes back (title shakes) ----
async function entryBird(g) {
  const gt = g.querySelector(".gt"), B = makeBird(); B.set("sparrow", 1, 2); g.appendChild(B.el);
  const rects = () => { const gr = g.getBoundingClientRect(), t = gt.getBoundingClientRect(); return { W: gr.width, x: t.left - gr.left, y: t.top - gr.top, w: t.width }; };
  const spot = rx => { const r = rects(); return { x: r.x + rx * r.w - B.w / 2, y: B.feetY(r.y + 12) }; };
  const shake = () => { gt.classList.remove("shake"); void gt.offsetWidth; gt.classList.add("shake"); setTimeout(() => gt.classList.remove("shake"), 500); };
  let rx = .8, perched = true, face = 1;
  const track = setInterval(() => { if (!g.isConnected) { clearInterval(track); return; } if (perched) { const s = spot(rx); B.put(s.x, s.y, face); } }, 150);
  B.draw("perch"); { const s = spot(rx); B.put(s.x, s.y, face); } B.el.style.opacity = 1;
  for (;;) {
    await sleep(rnd(3000, 5000)); if (!g.isConnected) return;
    perched = false; const right = Math.random() < .5; face = right ? 1 : -1;
    const s = spot(rx), r = rects(); B.put(s.x, s.y, face); B.flapOn(); shake(); await sleep(250);
    B.put(right ? r.W + 70 : -70 - B.w, s.y - 10, face, "transform 2.4s cubic-bezier(.5,0,.8,.6)"); await sleep(2500);
    B.flapOff(); B.el.style.opacity = 0;
    await sleep(rnd(2500, 5000)); if (!g.isConnected) return;
    const left = Math.random() < .5; face = left ? 1 : -1; rx = rnd(.1, .85);
    const t = spot(rx), r2 = rects();
    B.el.style.opacity = 1; B.flapOn(); B.put(left ? -70 - B.w : r2.W + 70, t.y - rnd(0, 30), face); void B.el.offsetWidth;
    B.put(t.x, t.y, face, "transform 2.6s cubic-bezier(.25,.7,.35,1)"); await sleep(2700);
    B.flapOff(); B.draw("perch"); perched = true; shake();
  }
}

// ---- smooth curved flight paths (used by the osprey) ----
function bez(P0, C, P1, n) {                                  // quadratic curve; each sample points along the path
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    const x = u * u * P0.x + 2 * u * t * C.x + t * t * P1.x, y = u * u * P0.y + 2 * u * t * C.y + t * t * P1.y;
    const dx = 2 * u * (C.x - P0.x) + 2 * t * (P1.x - C.x), dy = 2 * u * (C.y - P0.y) + 2 * t * (P1.y - C.y);
    const f = dx < 0 ? -1 : 1;
    pts.push({ x, y, f, th: f * Math.atan2(dy, Math.abs(dx)) * 180 / Math.PI });
  }
  return pts;
}
function fly(B, pts, dur, easing) {
  B.el.style.transition = "none";
  const kf = pts.map(p => ({ transform: "translate(" + p.x + "px," + p.y + "px) rotate(" + p.th + "deg) scaleX(" + p.f + ")" }));
  const an = B.el.animate(kf, { duration: dur, easing, fill: "forwards" });
  return an.finished.then(() => { B.el.style.transform = kf[kf.length - 1].transform; an.cancel(); }).catch(() => {});
}

// ---- main page visitors: small birds land on a group table / name or on the bottom bar; rarely an osprey dives at the small bird ----
(function () {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const main = document.getElementById("gallery"), panel = document.getElementById("panel");
  const SMALL = ["sparrow", "sparrow", "kingfisher", "egret", "swallow", "parrot", "dove"];
  const clean = B => { B.flapOff(); B.el.style.opacity = 0; B.el.remove(); };

  async function visit(attack, fast) {                       // fast = skip the fly-in (used by the 057 shortcut)
    const B = makeBird(); B.set(SMALL[Math.floor(Math.random() * SMALL.length)]);
    let place = null;
    if (Math.random() > .38) {                                   // 62%: a group table or group name
      const mr = main.getBoundingClientRect();
      const cands = [...main.querySelectorAll(".box")].map(b => { const bn = b.querySelector(".banner").getBoundingClientRect(); return { b, bn, L: Math.max(bn.left, mr.left + 16), R: Math.min(bn.right, mr.right - 16) }; })
        .filter(c => c.R - c.L > 90 && c.bn.top >= mr.top && c.bn.bottom <= mr.bottom);
      if (cands.length) { const c = cands[Math.floor(Math.random() * cands.length)]; place = { kind: "box", box: c.b, c, onTable: Math.random() < .4 }; }
    }
    if (!place) place = { kind: "bar" };
    let tx, y, face, shakeEl, fled = false;
    if (place.kind === "box") {
      const { box, c } = place, br = box.getBoundingClientRect(), mr = main.getBoundingClientRect();
      tx = rnd(c.L, c.R) - br.left - B.w / 2; y = B.feetY(place.onTable ? 1 : c.bn.top - br.top + 2); shakeEl = box;
      mount(B, box); const left = Math.random() < .5; face = left ? 1 : -1;
      if (fast) { B.el.style.opacity = 1; B.draw("perch"); B.put(tx, y, face); }
      else {
        B.el.style.opacity = 1; B.flapOn(); B.put((left ? mr.left - 60 - B.w : mr.right + 60) - br.left, y - rnd(0, 26), face); void B.el.offsetWidth;
        B.put(tx, y, face, "transform 2.6s cubic-bezier(.25,.7,.35,1)"); await sleep(2700);
      }
    } else {                                                      // bottom bar: we watch it fly down from the top or up from the bottom
      const pr = panel.getBoundingClientRect(); shakeEl = panel;
      tx = rnd(pr.left + 30, Math.max(pr.left + 31, pr.right - 30 - B.w)); y = B.feetY(pr.top + 1);
      mount(B, document.body); const above = Math.random() < .55, sx = tx + rnd(-260, 260), sy = above ? -B.h - 30 : innerHeight + 30; face = tx >= sx ? 1 : -1;
      if (fast) { B.el.style.opacity = 1; B.draw("perch"); B.put(tx, y, face); }
      else {
        B.el.style.opacity = 1; B.flapOn(); B.put(sx, sy, face); void B.el.offsetWidth;
        B.put(tx, y, face, "transform 2.8s cubic-bezier(.2,.6,.3,1)"); await sleep(2900);
      }
    }
    B.flapOff(); B.draw("perch"); bump(shakeEl);
    if (attack) { await sleep(fast ? 500 : rnd(1600, 2500)); await osprey(B, place, shakeEl); fled = true; }
    else await sleep(rnd(3500, 6500));
    if (!fled) {
      if (place.kind === "box") {
        const right = Math.random() < .5, f2 = right ? 1 : -1, mr2 = main.getBoundingClientRect(), br2 = place.box.getBoundingClientRect();
        B.put(tx, y, f2); B.flapOn(); bump(shakeEl); await sleep(250);
        B.put((right ? mr2.right + 60 : mr2.left - 60 - B.w) - br2.left, y - 8, f2, "transform 2.4s cubic-bezier(.5,0,.8,.6)"); await sleep(2500);
      } else {                                                    // flies up and away
        const ex = Math.min(innerWidth - 20, Math.max(20, tx + rnd(-320, 320))), f2 = ex >= tx ? 1 : -1;
        B.put(tx, y, f2); B.flapOn(); bump(shakeEl); await sleep(250);
        B.put(ex, -B.h - 50, f2, "transform 2.6s cubic-bezier(.5,0,.9,.5)"); await sleep(2700);
      }
    }
    clean(B);
  }

  async function osprey(B, place, shakeEl) {                     // rare: an osprey swoops in from the top right, dives onto the small bird, grabs it and flies off with it
    const R = B.el.getBoundingClientRect(), O = makeBird(); O.set("osprey", 0); mount(O, document.body);
    const tf = SP.osprey.talon, face = -1, thDive = -60;
    const talon = (x, y, th, f) => { const lx = f * (tf[0] - .5) * O.w, ly = (tf[1] - .5) * O.h, a = th * Math.PI / 180; return { x: x + O.w / 2 + lx * Math.cos(a) - ly * Math.sin(a), y: y + O.h / 2 + lx * Math.sin(a) + ly * Math.cos(a) }; };
    const aim = { x: R.left + R.width / 2, y: R.top + R.height * .3 }, off = talon(0, 0, thDive, face);
    const hx = aim.x - off.x, hy = aim.y - off.y;                              // where the osprey must be so its talons meet the bird
    const dive = bez({ x: innerWidth + 90, y: -O.h - 80 }, { x: hx + 190, y: hy - 330 }, { x: hx, y: hy }, 24);
    O.el.style.transition = "none"; O.el.style.transform = "translate(" + dive[0].x + "px," + dive[0].y + "px) rotate(" + dive[0].th + "deg) scaleX(-1)";
    O.draw("dive"); O.el.style.opacity = 1;
    await fly(O, dive, 1900, "cubic-bezier(.4,0,.85,.6)");                   // streamlined dive, wings swept back
    bump(shakeEl);                                                            // the grab
    const R2 = B.el.getBoundingClientRect(); mount(B, document.body); B.put(R2.left, R2.top, face); B.flapOn(60); void B.el.offsetWidth;
    const out = bez({ x: hx, y: hy }, { x: hx - 130, y: hy + 170 }, { x: -O.w - 200, y: hy - 260 }, 28);
    const held = out.map(p => { const t = talon(p.x, p.y, p.th, p.f); return { x: t.x - B.w / 2, y: t.y - B.h * .3, th: 0, f: p.f }; });
    O.flapOn(110); const T = "cubic-bezier(.4,0,.7,1)";
    await Promise.all([fly(O, out, 2800, T), fly(B, held, 2800, T)]);        // pulls out of the dive and carries the bird away
    clean(O);
  }

  async function swarm() {                                       // a swarm of gray-rumped swiftlets sweeps across the screen; the page trembles by 1px
    const dir = Math.random() < .5 ? 1 : -1, n = 18, els = [document.querySelector("header"), document.getElementById("bar"), main, document.getElementById("info")];
    const x0 = dir > 0 ? -60 : innerWidth + 60, x1 = dir > 0 ? innerWidth + 60 : -60;
    els.forEach(e => e.classList.add("tremor"));
    let t = 0, last = 0;
    const flock = [];
    for (let i = 0; i < n; i++) {
      t += rnd(40, 120); const delay = t, dur = rnd(2000, 2900), y0 = rnd(90, Math.max(100, innerHeight - 150)), amp = rnd(5, 16), ph = rnd(0, 6);
      last = Math.max(last, delay + dur);
      flock.push((async () => {
        await sleep(delay);
        const B = makeBird(); B.set("swiftlet", 0); mount(B, document.body);
        const pts = Array.from({ length: 16 }, (_, k) => ({ x: x0 + (x1 - x0) * k / 15 - (dir > 0 ? B.w : 0), y: y0 + Math.sin(ph + k * .9) * amp, f: dir, th: 0 }));
        B.el.style.transition = "none"; B.el.style.transform = "translate(" + pts[0].x + "px," + pts[0].y + "px) rotate(0deg) scaleX(" + dir + ")";
        B.flapOn(70); B.el.style.opacity = 1;
        await fly(B, pts, dur, "linear"); clean(B);
      })());
    }
    await Promise.all(flock);
    els.forEach(e => e.classList.remove("tremor"));
  }

  // secret shortcut: press 0, 5, 7 (not while typing in a box) and a bird appears and the osprey catches it right away
  let keys = "", lastKey = 0;
  addEventListener("keydown", e => {
    const t = e.target; if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
    if (document.getElementById("gate")) return;
    if (!/^[0-9]$/.test(e.key)) { keys = ""; return; }
    keys = (keys + e.key).slice(-3);
    if (Date.now() - lastKey < 1500) return;
    if (keys === "057") { lastKey = Date.now(); keys = ""; toast("BIRD SUMMONED!"); visit(true, true); }
    else if (keys === "061") { lastKey = Date.now(); keys = ""; toast("SWIFTLET SWARM!"); swarm(); }
  });
  (async function () {
    let first = true;
    for (;;) {
      await sleep(first ? rnd(3500, 6000) : rnd(8000, 15000)); first = false;
      if (document.getElementById("gate")) continue;
      const r = Math.random();
      if (r < .06) await visit(true); else await visit(false);
    }
  })();
})();

// ---- TIPS panel: photography and bird watching tips, organised in tabs and sections ----
(function () {
  if (typeof TIPS === "undefined") return;
  const el = document.createElement("div"); el.id = "tips";
  el.innerHTML = '<div class="tpanel"><div class="thead"><b>&#9733; BIRD TIPS</b><button id="trand">RANDOM TIP</button><button id="tclose">&#10005; CLOSE</button></div><div class="ttabs"></div><div class="tbody"></div></div>';
  document.body.appendChild(el);
  const tabs = el.querySelector(".ttabs"), body = el.querySelector(".tbody"); let cur = Object.keys(TIPS)[0];
  function render() {
    tabs.innerHTML = ""; body.innerHTML = "";
    Object.keys(TIPS).forEach(k => { const b = document.createElement("button"); b.textContent = k; b.className = k === cur ? "on" : ""; b.onclick = () => { cur = k; render(); }; tabs.appendChild(b); });
    let n = 0;
    TIPS[cur].forEach(sec => {
      const s = document.createElement("div"); s.className = "tsec"; const h = document.createElement("h3"); h.textContent = sec.s.toUpperCase(); s.appendChild(h);
      sec.t.forEach(t => { n++; const p = document.createElement("div"); p.className = "tip"; const i = document.createElement("i"); i.textContent = "#" + n; p.appendChild(i); p.appendChild(document.createTextNode(t)); s.appendChild(p); });
      body.appendChild(s);
    });
    body.scrollTop = 0;
  }
  const open = () => { render(); el.classList.add("on"); }, close = () => el.classList.remove("on");
  document.getElementById("tipsbtn").onclick = open;
  el.querySelector("#tclose").onclick = close;
  el.addEventListener("click", e => { if (e.target === el) close(); });
  addEventListener("keydown", e => { if (e.key === "Escape") close(); });
  el.querySelector("#trand").onclick = () => {
    const all = [...body.querySelectorAll(".tip")], p = all[Math.floor(Math.random() * all.length)];
    all.forEach(x => x.classList.remove("flash")); void p.offsetWidth; p.classList.add("flash"); p.scrollIntoView({ block: "center", behavior: "smooth" });
  };
})();

// ---- ADD A BIRD (admin): name + group; the number is worked out from its position and later birds shift down by one ----
const b64s = s => btoa(unescape(encodeURIComponent(s)));
document.getElementById("addbird").onclick = () => {
  const groups = DATA2.split("\n").map(l => { const [g, b] = l.split("|"); return { g, n: b.split(",").length }; });
  const m = document.createElement("div"); m.className = "ghm";
  m.innerHTML = '<div class="ghb"><h3>ADD A BIRD</h3>NAME<input id="abn" autocomplete="off" spellcheck="false" placeholder="e.g. Chinese Pond-Heron">GROUP<select id="abg"></select><input id="abng" placeholder="NEW GROUP NAME" hidden>IUCN STATUS<select id="abs"></select><div class="ghs"></div><button class="go">ADD BIRD</button><button class="x">CLOSE</button></div>';
  document.body.appendChild(m); const $ = s => m.querySelector(s), st = (t, ok) => { $(".ghs").textContent = t; $(".ghs").className = "ghs" + (ok ? " ok" : ""); };
  const opt = (sel, v, t) => { const o = document.createElement("option"); o.value = v; o.textContent = t; $(sel).appendChild(o); };
  groups.forEach(x => opt("#abg", x.g, x.g)); opt("#abg", "__new", "+ NEW GROUP...");
  Object.keys(IUCN).forEach(k => opt("#abs", k, k + " - " + IUCN[k].n)); $("#abs").value = "LC";
  const preview = () => {
    const nw = $("#abg").value === "__new"; $("#abng").hidden = !nw;
    let n = 0, hit = false; groups.forEach(x => { if (!hit) n += x.n; if (x.g === $("#abg").value) hit = true; });
    st("IT WILL BE No." + String(n + 1).padStart(3, "0") + (nw ? "" : ", AT THE END OF THAT GROUP") + ". THE BIRDS AFTER IT MOVE DOWN BY ONE.", true);
  };
  $("#abg").onchange = preview; preview(); $(".x").onclick = () => m.remove();
  $(".go").onclick = async () => {
    const name = $("#abn").value.trim().replace(/\s+/g, " "), group = $("#abg").value === "__new" ? $("#abng").value.trim() : $("#abg").value, status = $("#abs").value;
    if (!name || !group) return st("NEED A NAME AND A GROUP.");
    if (/[|,\n]/.test(name + group)) return st("PLEASE LEAVE OUT COMMAS AND | SYMBOLS.");
    if (all.some(s => slug(s.dataset.name) === slug(name))) return st("THAT BIRD IS ALREADY IN THE LIST.");
    const bird = { name, group, status }, c = cfg(); let msg = "ADDED IN THIS BROWSER ONLY. PRESS GITHUB SETUP SO EVERYONE SEES IT.";
    if (!c && !m._warned) { m._warned = true; return st("GITHUB IS NOT SET UP, SO ONLY THIS BROWSER WOULD SEE THIS BIRD. CLOSE THIS, PRESS GITHUB SETUP, THEN ADD IT. (OR PRESS ADD BIRD AGAIN TO KEEP IT HERE ONLY.)"); }
    try { localStorage.setItem("bd_extra", JSON.stringify(localExtra().concat([bird]))); } catch (e) {}
    if (c) {
      st("SAVING TO GITHUB...");
      try { await pushExtras(c, [bird]); msg = "ADDED! SAVED TO GITHUB. I WILL CHECK THAT IT IS LIVE FOR EVERYONE."; try { sessionStorage.setItem("bd_verify", JSON.stringify({ name })); } catch (e) {} }
      catch (e) { msg = "SAVED IN THIS BROWSER ONLY (" + e.message + ")."; }
    }
    st(msg, true); toast(msg); setTimeout(() => location.reload(), 1600);
  };
};

// ---- make sure changes reach everyone ----
async function pushExtras(c, birds) {                       // add birds to extra.js in the repo (merging with what is already there)
  if (!c.b) { const g = await fetch("https://api.github.com/repos/" + c.r, { headers: ghH(c.t) }); if (!g.ok) throw ghErr(g.status, {}); c.b = (await g.json()).default_branch; try { localStorage.setItem("bd_branch", c.b); } catch (e) {} }
  let cur = EXTRA_REPO;
  try { const g = await fetch("https://api.github.com/repos/" + c.r + "/contents/extra.js?ref=" + encodeURIComponent(c.b) + "&t=" + Date.now(), { headers: ghH(c.t) }); if (g.ok) { const t = decodeURIComponent(escape(atob((await g.json()).content.replace(/\s/g, "")))); cur = JSON.parse(t.slice(t.indexOf("["), t.lastIndexOf("]") + 1)); } } catch (e) {}
  birds.forEach(bd => { if (!cur.some(x => slug(x.name) === slug(bd.name))) cur = cur.concat([bd]); });
  await ghPut(c, "extra.js", b64s("const EXTRA = " + JSON.stringify(cur, null, 1) + ";\n"), "Add bird: " + birds.map(x => x.name).join(", "));
}
async function verifyLive() {                               // after adding a bird: wait until the live site really has it
  let v = null; try { v = JSON.parse(sessionStorage.getItem("bd_verify") || "null"); } catch (e) {}
  if (!v || location.protocol === "file:") return;
  for (let i = 0; i < 40; i++) {
    try { const t = await (await fetch("extra.js?t=" + Date.now(), { cache: "no-store" })).text(); if (t.includes(JSON.stringify(v.name).slice(1, -1))) { sessionStorage.removeItem("bd_verify"); return toast("CONFIRMED: " + v.name + " IS LIVE FOR EVERYONE."); } } catch (e) {}
    if (i === 0) toast("CHECKING THAT " + v.name + " IS LIVE FOR EVERYONE...");
    await sleep(6000);
  }
  toast("NOT LIVE YET. GITHUB CAN BE SLOW - REFRESH IN A FEW MINUTES.");
}
let syncing = false;
async function syncAll() {                                  // admin + GitHub set up: publish any birds/photos that only exist in this browser
  if (!document.body.classList.contains("admin")) return;
  verifyLive();
  const c = cfg(); if (!c || syncing) return; syncing = true;
  try {
    const pend = localExtra().filter(x => !repoSlugs.has(slug(x.name)));
    if (pend.length) { await pushExtras(c, pend); toast("PUBLISHED " + pend.length + " BIRD(S) FOR EVERYONE."); }
    const keys = await dbDo("readonly", s => s.getAllKeys()).catch(() => []), list = [];
    for (const k of keys || []) { const s = all.find(x => slug(x.dataset.name) === k), b = await getPhoto(k); if (s && b) list.push([s, b]); }
    if (list.length) publishList(list);
  } catch (e) {}
  syncing = false;
}
setTimeout(syncAll, 1500);
