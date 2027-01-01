// Admin wishlist: locked tab with a money counter, an editable list, and progress toward each item. Saved encrypted.
(function () {
  const WISH_SHA = "c2df5a60e8fe9999549b4f3c3eda2e0124846ee130824477070de86d33d93729", WISH_DJB = 1343101900;
  const BILLS = [1000, 500, 200, 100, 50, 20], COINS = [20, 10, 5, 1, .25, .05];
  const SEED = [
    { name: "Peak Design Slide Lite Camera Strap (Eclipse)", price: 4900, link: "https://www.lazada.com.ph/products/peak-design-slide-lite-camera-strap-i3461392067-s17789433096.html" },
    { name: "Canon AD-E1 Multi-Function Shoe Adapter", price: 3543, link: "https://shopee.ph/Canon-Multi-Function-Shoe-Adapter-AD-E1-i.1894984752.46314795813" },
    { name: "K&F Concept KF31.094 Metal Phone Clamp", price: 498, link: "https://www.lazada.com.ph/products/kf-kf-concept-cell-phone-mobile-holder-clamp-clip-two-cold-shoe-kf31084-kf31094-mvp-camera-i4417682228-as24885002814.html" },
    { name: "Water Resistant SD Card Case", price: 324, link: "https://shopee.ph/product/325631426/41975045859" }
  ];
  const enc = new TextEncoder(), dec = new TextDecoder();
  const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const fmt = n => "P " + (+n).toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
  const safe = u => /^https?:\/\//i.test(u || "") ? u : "";
  const b2s = b => { const a = new Uint8Array(b); let s = ""; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode.apply(null, a.subarray(i, i + 8192)); return btoa(s); };
  const s2b = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const keyFor = async (pw, salt) => { const m = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveKey"]); return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" }, m, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]); };
  const seal = async (obj, pw) => { const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)); const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await keyFor(pw, salt), enc.encode(JSON.stringify(obj))); return JSON.stringify({ v: 1, s: b2s(salt), i: b2s(iv), d: b2s(ct) }); };
  const unseal = async (txt, pw) => { const o = JSON.parse(txt); return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: s2b(o.i) }, await keyFor(pw, s2b(o.s)), s2b(o.d)))); };
  const okPw = async v => { v = v.trim(); try { if (crypto.subtle) { const d = await crypto.subtle.digest("SHA-256", enc.encode(v)); return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, "0")).join("") === WISH_SHA; } } catch (e) {} let h = 5381; for (const ch of v) h = ((h << 5) + h + ch.charCodeAt(0)) >>> 0; return h === WISH_DJB; };
  const toDataUrl = (f, max) => new Promise((res, rej) => { const u = URL.createObjectURL(f), im = new Image(); im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL("image/jpeg", .82)); URL.revokeObjectURL(u); }; im.onerror = () => rej(new Error("not an image")); im.src = u; });

  let W = null, pw = null, tm = null, built = false;
  const panel = document.createElement("div"); panel.id = "wish"; document.body.appendChild(panel);
  const money = () => Math.round((BILLS.reduce((a, d) => a + d * (W.money.b[d] || 0), 0) + COINS.reduce((a, d) => a + d * (W.money.c[d] || 0), 0) + (+W.money.o || 0)) * 100) / 100;
  const status = t => { const e = panel.querySelector(".wst"); if (e) e.textContent = t; };

  async function loadWish() {
    let loc = null; try { loc = JSON.parse(localStorage.getItem("bd_wish")); } catch (e) {}
    let rem = null;
    try {
      const c = cfg(); let txt = null;
      if (c) { const g = await fetch("https://api.github.com/repos/" + c.r + "/contents/wishlist.enc?t=" + Date.now() + (c.b ? "&ref=" + encodeURIComponent(c.b) : ""), { headers: ghH(c.t) }); if (g.ok) txt = atob((await g.json()).content.replace(/\s/g, "")); }
      else { const g = await fetch("wishlist.enc?t=" + Date.now(), { cache: "no-store" }); if (g.ok) txt = await g.text(); }
      if (txt) rem = await unseal(txt, pw);
    } catch (e) { toast("COULD NOT READ THE SITE COPY (" + e.message + "). USING THIS DEVICE'S COPY."); }
    W = [loc, rem].filter(Boolean).sort((a, b) => (b.updated || 0) - (a.updated || 0))[0] || { items: SEED.map(x => ({ id: rid(), ...x })), money: { b: {}, c: {}, o: 0 }, updated: 0 };
    W.money = W.money || { b: {}, c: {}, o: 0 }; W.money.b = W.money.b || {}; W.money.c = W.money.c || {};
  }
  function save() {
    W.updated = Date.now(); try { localStorage.setItem("bd_wish", JSON.stringify(W)); } catch (e) {}
    status("SAVING..."); clearTimeout(tm);
    tm = setTimeout(async () => {
      const c = cfg();
      if (!c || !(window.crypto && crypto.subtle)) return status("SAVED ON THIS DEVICE ONLY (GITHUB NOT SET UP)");
      try { await ensureBranch(c); await ghPut(c, "wishlist.enc", b64s(await seal(W, pw)), "Update wishlist"); status("SAVED ON THE SITE (ENCRYPTED)"); } catch (e) { status("SAVED HERE ONLY: " + e.message); }
    }, 1200);
  }

  function build() {
    panel.innerHTML = '<div class="wp"><div class="wh"><b>&#9733; WISHLIST</b><span class="wst"></span><button class="wadd">+ ITEM</button><button class="wx">CLOSE</button></div><div class="wmoney"><div class="wtot"><span class="wt"></span><button class="wclr">RE-ENTER (CLEAR ALL)</button></div><div class="wgrid"></div></div><div class="wsum"></div><div class="wlist"></div></div>';
    const grid = panel.querySelector(".wgrid");
    const field = (label, kind, d) => { const l = document.createElement("label"), i = document.createElement("input"); l.textContent = label; i.type = "number"; i.min = 0; i.step = kind === "o" ? "any" : 1; i.dataset.kind = kind; i.dataset.d = d;
      i.oninput = () => { const v = Math.max(0, parseFloat(i.value) || 0); if (kind === "o") W.money.o = v; else W.money[kind][d] = v; save(); refresh(); }; l.appendChild(i); grid.appendChild(l); };
    BILLS.forEach(d => field("BILL P" + d, "b", d)); COINS.forEach(d => field("COIN P" + d, "c", d)); field("OTHER P (GCASH...)", "o", "o");
    panel.querySelector(".wclr").onclick = () => { W.money = { b: {}, c: {}, o: 0 }; syncInputs(); save(); refresh(); const f = grid.querySelector("input"); if (f) f.focus(); };
    panel.querySelector(".wadd").onclick = () => openItem(null);
    panel.querySelector(".wx").onclick = () => panel.classList.remove("on");
    built = true;
  }
  function syncInputs() { panel.querySelectorAll(".wgrid input").forEach(i => { const v = i.dataset.kind === "o" ? W.money.o : W.money[i.dataset.kind][i.dataset.d]; i.value = v ? v : ""; }); }
  function refresh() {
    const m = money(); panel.querySelector(".wt").textContent = "MY MONEY: " + fmt(m);
    const left = W.items.map(i => ({ i, r: Math.max(0, i.price - m) })), next = left.filter(x => x.r > 0).sort((a, b) => a.r - b.r)[0], can = left.filter(x => x.r === 0).length, all = W.items.reduce((a, i) => a + i.price, 0);
    panel.querySelector(".wsum").textContent = (next ? "CLOSEST GOAL: " + next.i.name + " - " + fmt(next.r) + " TO GO. " : W.items.length ? "YOU CAN BUY EVERYTHING ON THE LIST! " : "THE LIST IS EMPTY. ") + "YOU CAN BUY " + can + " OF " + W.items.length + " RIGHT NOW. ALL ITEMS COST " + fmt(all) + (all > m ? " (" + fmt(all - m) + " SHORT)." : ".");
    const list = panel.querySelector(".wlist"); list.innerHTML = "";
    W.items.forEach(it => {
      const r = Math.max(0, it.price - m), pct = it.price > 0 ? Math.min(100, m / it.price * 100) : 100, d = document.createElement("div"); d.className = "wi";
      d.innerHTML = '<div class="wimg"></div><div class="wb"><div class="wn"></div><div class="wpr"></div><div class="wbar"><i></i></div><div class="wtx"></div><div class="wbtn"><a target="_blank" rel="noopener noreferrer">OPEN LINK</a><button class="ed">EDIT</button><button class="rm">REMOVE</button></div></div>';
      const im = d.querySelector(".wimg"); if (it.img) { const x = new Image(); x.src = it.img; x.alt = ""; im.appendChild(x); im.onclick = () => showPhoto(it.img, it.name); } else im.textContent = "NO PHOTO";
      d.querySelector(".wn").textContent = it.name; d.querySelector(".wpr").textContent = fmt(it.price);
      d.querySelector(".wbar i").style.width = pct + "%"; if (r === 0) d.querySelector(".wbar").classList.add("done");
      d.querySelector(".wtx").textContent = r === 0 ? "YOU CAN BUY THIS NOW!" : Math.floor(pct) + "% THERE - " + fmt(r) + " TO GO";
      const a = d.querySelector("a"), href = safe(it.link); if (href) a.href = href; else a.remove();
      d.querySelector(".ed").onclick = () => openItem(it);
      d.querySelector(".rm").onclick = () => { if (confirm('Remove "' + it.name + '" from the list?')) { W.items = W.items.filter(x => x.id !== it.id); save(); refresh(); } };
      list.appendChild(d);
    });
  }
  function openItem(it) {
    const m = document.createElement("div"); m.className = "ghm"; m.style.zIndex = 95;
    m.innerHTML = '<div class="ghb"><h3></h3>NAME<input id="wfn" autocomplete="off">PRICE (P)<input id="wfp" type="number" min="0" step="any">LINK<input id="wfl" placeholder="https://...">PHOTO (UPLOAD)<input id="wff" type="file" accept="image/*">OR PHOTO LINK<input id="wfu" placeholder="https://...jpg"><div class="ghs"></div><button class="go">SAVE</button><button class="x">CANCEL</button></div>';
    document.body.appendChild(m); const $ = s => m.querySelector(s), st = t => { $(".ghs").textContent = t; };
    $("h3").textContent = it ? "EDIT ITEM" : "ADD ITEM"; if (it) { $("#wfn").value = it.name; $("#wfp").value = it.price; $("#wfl").value = it.link || ""; $("#wfu").value = /^https?:/.test(it.img || "") ? it.img : ""; }
    $(".x").onclick = () => m.remove();
    $(".go").onclick = async () => {
      const name = $("#wfn").value.trim(), price = parseFloat($("#wfp").value);
      if (!name || !(price >= 0)) return st("NEED A NAME AND A PRICE.");
      const link = $("#wfl").value.trim(); if (link && !safe(link)) return st("THE LINK MUST START WITH http:// OR https://");
      let img = it ? it.img : ""; const f = $("#wff").files[0], u = $("#wfu").value.trim();
      try { if (f) img = await toDataUrl(f, 700); else if (u) { if (!safe(u)) return st("THE PHOTO LINK MUST START WITH http:// OR https://"); img = u; } } catch (e) { return st("COULD NOT READ THAT PHOTO."); }
      if (it) Object.assign(it, { name, price, link, img }); else W.items.push({ id: rid(), name, price, link, img });
      save(); refresh(); m.remove();
    };
  }

  async function openWish() { if (!built) build(); syncInputs(); refresh(); panel.classList.add("on"); status(""); }
  function askPassword() {
    const m = document.createElement("div"); m.className = "ghm"; m.style.zIndex = 95;
    m.innerHTML = '<div class="ghb"><h3>WISHLIST IS LOCKED</h3>PASSWORD<input id="wpw" type="password" autocomplete="off"><div class="ghs"></div><button class="go">UNLOCK</button><button class="x">CANCEL</button></div>';
    document.body.appendChild(m); const $ = s => m.querySelector(s); $("#wpw").focus(); $(".x").onclick = () => m.remove();
    const go = async () => { const v = $("#wpw").value; if (!(await okPw(v))) { $(".ghs").textContent = "WRONG PASSWORD."; return; } pw = v.trim(); m.remove(); toast("OPENING WISHLIST..."); await loadWish(); openWish(); };
    $(".go").onclick = go; $("#wpw").addEventListener("keydown", e => { if (e.key === "Enter") go(); });
  }
  document.getElementById("wishbtn").onclick = () => { if (pw && W) openWish(); else askPassword(); };
  document.getElementById("logout").addEventListener("click", () => { pw = null; W = null; panel.classList.remove("on"); });
  addEventListener("keydown", e => { if (e.key === "Escape" && !document.querySelector(".ghm")) panel.classList.remove("on"); });
})();
