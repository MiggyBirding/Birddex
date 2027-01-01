// Photo viewer upgrades: zoom (wheel / pinch / side slider), download icon, and an admin crop tool with aspect ratios.
(function () {
  const stage = lb.querySelector(".lbstage"), img0 = stage.querySelector("img"), zw = document.createElement("div");
  zw.className = "zw"; img0.replaceWith(zw); zw.appendChild(img0); const img = img0;
  const zs = document.createElement("input"); zs.type = "range"; zs.className = "zs"; zs.min = 1; zs.max = 5; zs.step = .02; zs.value = 1; zs.title = "ZOOM"; stage.appendChild(zs);
  const tools = document.createElement("div"); tools.className = "lbtools";
  tools.innerHTML = '<button class="dl" title="Download photo"><svg viewBox="0 0 24 24"><path d="M12 3v12m0 0l-5-5m5 5l5-5M5 20h14"/></svg></button><button class="cr" title="Crop photo (admin)"><svg viewBox="0 0 24 24"><path d="M7 2v15h15M2 7h15v15"/></svg></button>';
  stage.appendChild(tools);
  let z = 1, px = 0, py = 0;
  const clampPan = () => { const mx = Math.max(0, (img.clientWidth * z - zw.clientWidth) / 2), my = Math.max(0, (img.clientHeight * z - zw.clientHeight) / 2); px = Math.max(-mx, Math.min(mx, px)); py = Math.max(-my, Math.min(my, py)); };
  const apply = () => { clampPan(); img.style.transform = "translate(" + px + "px," + py + "px) scale(" + z + ")"; zs.value = z; zw.style.cursor = z > 1 ? "grab" : "zoom-in"; };
  const reset = () => { z = 1; px = py = 0; apply(); };
  const zoomAt = (nz, cx, cy) => { nz = Math.max(1, Math.min(5, nz)); const r = zw.getBoundingClientRect(), ox = cx - (r.left + r.width / 2), oy = cy - (r.top + r.height / 2); px = ox - (ox - px) * nz / z; py = oy - (oy - py) * nz / z; z = nz; apply(); };
  zw.addEventListener("wheel", e => { e.preventDefault(); zoomAt(z * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX, e.clientY); }, { passive: false });
  zs.oninput = () => { const r = zw.getBoundingClientRect(); zoomAt(+zs.value, r.left + r.width / 2, r.top + r.height / 2); };
  const P = new Map(); let d0 = 0, z0 = 1;
  zw.addEventListener("pointerdown", e => { zw.setPointerCapture(e.pointerId); P.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (P.size === 2) { const [a, b] = [...P.values()]; d0 = Math.hypot(a.x - b.x, a.y - b.y); z0 = z; } });
  zw.addEventListener("pointermove", e => {
    const p = P.get(e.pointerId); if (!p) return;
    if (P.size === 2) { P.set(e.pointerId, { x: e.clientX, y: e.clientY }); const [a, b] = [...P.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (d0) zoomAt(z0 * d / d0, (a.x + b.x) / 2, (a.y + b.y) / 2); }
    else if (z > 1) { px += e.clientX - p.x; py += e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; apply(); }
  });
  const up = e => P.delete(e.pointerId); zw.addEventListener("pointerup", up); zw.addEventListener("pointercancel", up);
  zw.addEventListener("dblclick", e => { e.stopPropagation(); zoomAt(z > 1 ? 1 : 2.5, e.clientX, e.clientY); });
  lb.onclick = e => { if (e.target.closest(".lbarr,.zw,.zs,.lbtools,.cropui")) return; lb.classList.remove("on"); };

  const baseOpen = openBig;
  openBig = function (slot) { baseOpen(slot); if (!slot || !slot.dataset.src) return; lb.dataset.mode = "bird"; reset(); };
  window.showPhoto = (src, cap) => {                                // a plain photo (used by the wishlist): no prev/next, no crop
    cur = null; img.src = src; lb.querySelector(".lbcap").textContent = cap || ""; lbL.hidden = lbR.hidden = true; lb.dataset.mode = "plain"; reset(); lb.classList.add("on");
  };
  tools.querySelector(".dl").onclick = e => { e.stopPropagation(); const a = document.createElement("a"); a.href = img.src; a.download = ((cur && slug(cur.dataset.name)) || "photo") + ".jpg"; document.body.appendChild(a); a.click(); a.remove(); };

  // ---- crop tool (admin) ----
  const RATIOS = [["FREE", null], ["ORIGINAL", 0], ["1:1", 1], ["4:3", 4 / 3], ["3:2", 3 / 2], ["16:9", 16 / 9], ["5:4", 5 / 4], ["3:4", 3 / 4], ["2:3", 2 / 3], ["9:16", 9 / 16]];
  const ui = document.createElement("div"); ui.className = "cropui"; ui.hidden = true;
  ui.innerHTML = '<div class="crbar"></div><div class="cstage"><img alt=""><div class="cbox"><i class="h nw"></i><i class="h ne"></i><i class="h sw"></i><i class="h se"></i></div></div><div class="crbtn"><button class="rs">RESET</button><button class="cc">CANCEL</button><button class="sv">SAVE CROP</button></div>';
  lb.appendChild(ui);
  const cimg = ui.querySelector(".cstage img"), box = ui.querySelector(".cbox"), bar = ui.querySelector(".crbar");
  let ar = null, R = { x: 0, y: 0, w: 0, h: 0 }, IW = 0, IH = 0, drag = null;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const draw = () => { box.style.left = R.x + "px"; box.style.top = R.y + "px"; box.style.width = R.w + "px"; box.style.height = R.h + "px"; };
  const mark = lab => bar.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.textContent === lab));
  RATIOS.forEach(([lab, r]) => {
    const b = document.createElement("button"); b.textContent = lab; bar.appendChild(b);
    b.onclick = () => {
      if (r === null) ar = null;
      else if (r === 0) { ar = null; R = { x: 0, y: 0, w: IW, h: IH }; }
      else { ar = r; const cx = R.x + R.w / 2, cy = R.y + R.h / 2, w = Math.min(IW, IH * r), h = w / r; R = { x: cl(cx - w / 2, 0, IW - w), y: cl(cy - h / 2, 0, IH - h), w, h }; }
      mark(lab); draw();
    };
  });
  const openCrop = () => {
    if (!cur || !document.body.classList.contains("admin")) return;
    cimg.onload = () => { IW = cimg.clientWidth; IH = cimg.clientHeight; const c = CROPS[slug(cur.dataset.name)]; R = c ? { x: c.x * IW, y: c.y * IH, w: c.w * IW, h: c.h * IH } : { x: 0, y: 0, w: IW, h: IH }; ar = null; mark("FREE"); draw(); };
    cimg.src = cur.dataset.orig || cur.dataset.src; ui.hidden = false;
  };
  tools.querySelector(".cr").onclick = e => { e.stopPropagation(); openCrop(); };
  box.addEventListener("pointerdown", e => {
    e.preventDefault(); e.stopPropagation(); box.setPointerCapture(e.pointerId); const h = e.target.closest(".h"), r = cimg.getBoundingClientRect();
    drag = h ? { t: "h", c: h.className.split(" ")[1], r0: { ...R } } : { t: "m", sx: e.clientX, sy: e.clientY, r0: { ...R } }; drag.left = r.left; drag.top = r.top;
  });
  box.addEventListener("pointermove", e => {
    if (!drag) return;
    if (drag.t === "m") { R.x = cl(drag.r0.x + e.clientX - drag.sx, 0, IW - R.w); R.y = cl(drag.r0.y + e.clientY - drag.sy, 0, IH - R.h); }
    else {
      const c = drag.c, o = drag.r0, ax = c.includes("w") ? o.x + o.w : o.x, ay = c.includes("n") ? o.y + o.h : o.y, qx = cl(e.clientX - drag.left, 0, IW), qy = cl(e.clientY - drag.top, 0, IH);
      const sx = qx < ax ? -1 : 1, sy = qy < ay ? -1 : 1; let w = Math.abs(qx - ax), h = Math.abs(qy - ay);
      if (ar) { if (w / Math.max(h, 1) > ar) w = h * ar; else h = w / ar; const mw = sx > 0 ? IW - ax : ax, mh = sy > 0 ? IH - ay : ay; if (w > mw) { w = mw; h = w / ar; } if (h > mh) { h = mh; w = h * ar; } }
      if (w < 24 || h < 24) return; R = { x: sx > 0 ? ax : ax - w, y: sy > 0 ? ay : ay - h, w, h };
    }
    draw();
  });
  const end = () => { drag = null; }; box.addEventListener("pointerup", end); box.addEventListener("pointercancel", end);
  ui.querySelector(".rs").onclick = () => { ar = null; R = { x: 0, y: 0, w: IW, h: IH }; mark("FREE"); draw(); };
  ui.querySelector(".cc").onclick = () => { ui.hidden = true; };
  ui.querySelector(".sv").onclick = async () => {
    const s = cur, sl = slug(s.dataset.name), full = R.w > IW * .995 && R.h > IH * .995, f = v => +v.toFixed(4);
    const rect = full ? null : { x: f(R.x / IW), y: f(R.y / IH), w: f(R.w / IW), h: f(R.h / IH) };
    ui.hidden = true; const st = await saveCrop(sl, rect);
    await setImage(s, s.dataset.orig); openBig(s);
    toast(st === "SITE" ? "CROP SAVED FOR EVERYONE." : st === "LOCAL" ? "CROP SAVED ON THIS DEVICE ONLY. SET UP GITHUB SO EVERYONE SEES IT." : st ? "CROP SAVED HERE ONLY (" + st.replace("ERR:", "") + ")." : "CROP REMOVED.");
  };
})();
