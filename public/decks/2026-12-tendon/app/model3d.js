/* The ring finger in 3D, rendered in the page without a library: a small software rasterizer with a depth
   buffer and per-pixel smooth shading (normals interpolated across every triangle, so no facets), a thin edge
   line along every silhouette, on a floor grid in mm (5 mm squares) with a soft contact shadow. Orthographic, so
   the mm scale holds everywhere. Data: window.TENDON_MESH from finger3d.js (demo/tendon/make_3d_model.py).

   const m = tendonModel(canvas, opts)
     opts.width, opts.height  size on the slide in CSS px (default: the canvas's width and height attributes)
     opts.mode                'surface' (default) or 'outlines' (the real mask outlines of every 8th slice)
     opts.yaw, opts.pitch     the still view, radians (default -0.5, 0.42); t = 0 of the turn is the still, so
                              a static export shows it
     opts.spin                true: swings slowly around the still view while its slide is shown (default true)
     opts.drag                true: drag to turn (default true)
     opts.fill                share of the width the finger's length takes at yaw 0 (default 0.86)
     opts.cy                  vertical position of the model's center, share of the height (default 0.5)
     opts.active              optional function; the model only moves while it returns true
   returns { draw(), setMode(m), setView(yaw, pitch), start(), stop() }. It starts and stops by itself with
   the 'enter' event of its slide. The canvas is transparent where nothing is drawn: put it on a .plate. */
(function(){
  'use strict';
  const D = window.TENDON_MESH;
  const COLORS = { 1: ['--s-prox', '--s-prox-line'], 2: ['--s-mid', '--s-mid-line'], 3: ['--s-dist', '--s-dist-line'], 4: ['--s-fdp', '--s-fdp-line'], 5: ['--s-fds', '--s-fds-line'] };
  const hex = h => { h = h.trim().replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
  const dec16 = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
  const norm = v => { const l = Math.hypot(...v); return v.map(x => x / l); };

  let G = null;   // geometry, decoded once and shared by every canvas
  function geometry(){
    if (G || !D) return G;
    const [sx, sy, sz] = D.size_mm, meshes = [];
    // world: X along the finger (knuckle to the left), Y up (the palm side, where the probe was), Z across
    const decoded = D.structures.map(s => ({ id: s.id, v: dec16(s.verts, Int16Array), t: dec16(s.tris, Uint16Array) }));
    const meanZ = id => { const v = decoded.find(d => d.id === id).v; let a = 0; for (let i = 2; i < v.length; i += 3) a += v[i]; return a / (v.length / 3) / 100; };
    const flip = meanZ(1) > meanZ(3) ? -1 : 1;   // turn 180 degrees about the vertical, never mirror
    const toWorld = (x, y, z) => [flip * (z - sz / 2), sy / 2 - y, flip * (x - sx / 2)];
    let yMin = Infinity, zMin = Infinity, zMax = -Infinity;
    for (const d of decoded){
      const n = d.v.length / 3, P = new Float32Array(n * 3);
      for (let i = 0; i < n; i++){ const w = toWorld(d.v[3 * i] / 100, d.v[3 * i + 1] / 100, d.v[3 * i + 2] / 100); P.set(w, 3 * i); yMin = Math.min(yMin, w[1]); zMin = Math.min(zMin, w[2]); zMax = Math.max(zMax, w[2]); }
      const T = new Uint32Array(d.t);
      let vol = 0;   // wind every triangle outward (signed volume)
      for (let f = 0; f < T.length; f += 3){ const a = 3 * T[f], b = 3 * T[f + 1], c = 3 * T[f + 2];
        vol += P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c]); }
      if (vol < 0) for (let f = 0; f < T.length; f += 3){ const t = T[f + 1]; T[f + 1] = T[f + 2]; T[f + 2] = t; }
      const N = new Float32Array(n * 3);   // smooth corner normals, area weighted
      for (let f = 0; f < T.length; f += 3){
        const a = 3 * T[f], b = 3 * T[f + 1], c = 3 * T[f + 2];
        const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        for (const k of [a, b, c]){ N[k] += nx; N[k + 1] += ny; N[k + 2] += nz; }
      }
      for (let i = 0; i < n; i++){ const l = Math.hypot(N[3 * i], N[3 * i + 1], N[3 * i + 2]) || 1; N[3 * i] /= l; N[3 * i + 1] /= l; N[3 * i + 2] /= l; }
      meshes.push({ id: d.id, P, N, T });
    }
    // the outlines, smoothed a little along their length (they were simplified to a 1.5 px polygon)
    const outlines = (D.outlines || []).map(o => {
      const p = dec16(o.pts, Int16Array); let pts = [];
      for (let i = 0; i < p.length; i += 2) pts.push([p[i] / 100, p[i + 1] / 100]);
      for (let r = 0; r < 2; r++){ const q = []; for (let i = 0; i < pts.length; i++){ const a = pts[i], b = pts[(i + 1) % pts.length]; q.push([.75 * a[0] + .25 * b[0], .75 * a[1] + .25 * b[1]], [.25 * a[0] + .75 * b[0], .25 * a[1] + .75 * b[1]]); } pts = q; }
      return { id: o.id, pts: pts.map(([x, y]) => toWorld(x, y, o.z / 100)) };
    });
    G = { meshes, outlines, length: sz, floorY: yMin - 0.35, zMin, zMax };
    return G;
  }

  // the floor: grid lines every 5 mm and the soft shadow of the surfaces, painted once in floor coordinates
  function floorTexture(g, line, shadow){
    const PPM = 20, x0 = Math.floor(-g.length / 2 / 5) * 5 - 5, x1 = -x0, z0 = Math.floor((g.zMin - 3) / 5) * 5, z1 = Math.ceil((g.zMax + 3) / 5) * 5;
    const W = (x1 - x0) * PPM, H = (z1 - z0) * PPM;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d');
    x.strokeStyle = line; x.lineWidth = 2;
    x.beginPath();
    for (let m = x0; m <= x1 + 1e-6; m += 5){ const u = (m - x0) * PPM; x.moveTo(u, 0); x.lineTo(u, H); }
    for (let m = z0; m <= z1 + 1e-6; m += 5){ const v = (m - z0) * PPM; x.moveTo(0, v); x.lineTo(W, v); }
    x.stroke();
    // shadow: the footprint of every triangle, seen from straight above, blurred
    if (shadow){
    const s = document.createElement('canvas'); s.width = W / 4; s.height = H / 4;
    const sx = s.getContext('2d'); sx.fillStyle = '#000';
    for (const m of g.meshes){ const P = m.P, T = m.T; sx.beginPath();
      for (let f = 0; f < T.length; f += 3){ for (let j = 0; j < 3; j++){ const a = 3 * T[f + j], u = (P[a] - x0) * PPM / 4, v = (P[a + 2] - z0) * PPM / 4; j ? sx.lineTo(u, v) : sx.moveTo(u, v); } sx.closePath(); }
      sx.fill(); }
    x.save(); x.globalAlpha = 0.30; x.filter = 'blur(22px)'; x.drawImage(s, 0, 0, W, H);
    x.globalAlpha = 0.10; x.filter = 'blur(4px)'; x.drawImage(s, 0, 0, W, H); x.restore();
    }
    // fade toward the edges of the floor
    x.globalCompositeOperation = 'destination-in';
    const fx = x.createLinearGradient(0, 0, W, 0); fx.addColorStop(0, 'rgba(0,0,0,0)'); fx.addColorStop(.1, '#000'); fx.addColorStop(.9, '#000'); fx.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = fx; x.fillRect(0, 0, W, H);
    const fz = x.createLinearGradient(0, 0, 0, H); fz.addColorStop(0, 'rgba(0,0,0,0)'); fz.addColorStop(.25, '#000'); fz.addColorStop(.75, '#000'); fz.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = fz; x.fillRect(0, 0, W, H);
    return { c, x0, z0, PPM };
  }

  window.tendonModel = function(canvas, opts = {}){
    const g = geometry(); if (!g || !canvas) return null;
    const W = opts.width || +canvas.getAttribute('width'), H = opts.height || +canvas.getAttribute('height'), R = 2;
    const BW = W * R, BH = H * R;
    canvas.width = BW; canvas.height = BH; canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    const ctx = canvas.getContext('2d');
    const root = getComputedStyle(document.documentElement);
    const col = {}; for (const k in COLORS) col[k] = { fill: hex(root.getPropertyValue(COLORS[k][0])).map(v => v / 255), line: hex(root.getPropertyValue(COLORS[k][1])) };
    const floors = { surface: floorTexture(g, '#E4E0D7', true), outlines: floorTexture(g, '#E4E0D7', false) };
    const st = { yaw0: opts.yaw != null ? opts.yaw : -0.5, pitch: opts.pitch != null ? opts.pitch : 0.42, yaw: 0, mode: opts.mode || 'surface' };
    st.yaw = st.yaw0;
    const S = (opts.fill || 0.86) * W / g.length * R;      // device px per mm
    const cx = BW / 2, cy = BH * (opts.cy != null ? opts.cy : 0.5);
    const L1 = norm([-0.45, 0.75, 0.55]), L2 = norm([0.7, 0.1, 0.5]), Hh = norm([L1[0], L1[1], L1[2] + 1]);
    // buffers of the rasterizer
    const img = ctx.createImageData(BW, BH), px = new Uint32Array(img.data.buffer);
    const zb = new Float32Array(BW * BH), idb = new Uint8Array(BW * BH);
    const layer = document.createElement('canvas'); layer.width = BW; layer.height = BH; const lx = layer.getContext('2d');
    const lineRGB = {}; for (const k in col) lineRGB[k] = col[k].line;

    function rot(){ const cyw = Math.cos(st.yaw), syw = Math.sin(st.yaw), cp = Math.cos(st.pitch), sp = Math.sin(st.pitch);
      // yaw about the vertical, then pitch toward the viewer; view z points at the viewer
      return { cyw, syw, cp, sp, f: (x, y, z) => { const x1 = x * cyw + z * syw, z1 = -x * syw + z * cyw; return [x1, y * cp - z1 * sp, y * sp + z1 * cp]; } }; }

    function drawFloor(r){
      // a plane is an affine map on screen: floor (u, v) texture px -> device px
      const floor = floors[st.mode] || floors.surface, { cyw, syw, sp } = r, k = S / floor.PPM;
      const o = r.f(floor.x0, g.floorY, floor.z0);
      ctx.setTransform(k * cyw, -k * sp * syw, k * syw, k * sp * cyw, cx + S * o[0], cy - S * o[1]);
      ctx.drawImage(floor.c, 0, 0);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }

    function drawSurface(r){
      zb.fill(-1e9); idb.fill(0); px.fill(0);
      for (const m of g.meshes){
        const n = m.P.length / 3, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), NV = new Float32Array(n * 3);
        for (let i = 0; i < n; i++){
          const p = r.f(m.P[3 * i], m.P[3 * i + 1], m.P[3 * i + 2]); X[i] = cx + S * p[0]; Y[i] = cy - S * p[1]; Z[i] = p[2];
          const q = r.f(m.N[3 * i], m.N[3 * i + 1], m.N[3 * i + 2]); NV[3 * i] = q[0]; NV[3 * i + 1] = q[1]; NV[3 * i + 2] = q[2];
        }
        const [cr, cg, cb] = col[m.id].fill, id = m.id, T = m.T;
        for (let f = 0; f < T.length; f += 3){
          const a = T[f], b = T[f + 1], c = T[f + 2];
          const ax = X[a], ay = Y[a], bx = X[b], by = Y[b], qx = X[c], qy = Y[c];
          const area = (bx - ax) * (qy - ay) - (by - ay) * (qx - ax);
          if (area >= -1e-6) continue;                     // turned away (screen y points down)
          const minX = Math.max(0, Math.floor(Math.min(ax, bx, qx))), maxX = Math.min(BW - 1, Math.ceil(Math.max(ax, bx, qx)));
          const minY = Math.max(0, Math.floor(Math.min(ay, by, qy))), maxY = Math.min(BH - 1, Math.ceil(Math.max(ay, by, qy)));
          if (minX > maxX || minY > maxY) continue;
          const inv = 1 / area;
          for (let yy = minY; yy <= maxY; yy++){
            const sy = yy + .5;
            for (let xx = minX; xx <= maxX; xx++){
              const sx = xx + .5;
              const w0 = ((bx - sx) * (qy - sy) - (by - sy) * (qx - sx)) * inv; if (w0 < 0) continue;
              const w1 = ((qx - sx) * (ay - sy) - (qy - sy) * (ax - sx)) * inv; if (w1 < 0) continue;
              const w2 = 1 - w0 - w1; if (w2 < 0) continue;
              const z = w0 * Z[a] + w1 * Z[b] + w2 * Z[c], i = yy * BW + xx;
              if (z <= zb[i]) continue;
              zb[i] = z; idb[i] = id;
              let nx = w0 * NV[3 * a] + w1 * NV[3 * b] + w2 * NV[3 * c], ny = w0 * NV[3 * a + 1] + w1 * NV[3 * b + 1] + w2 * NV[3 * c + 1], nz = w0 * NV[3 * a + 2] + w1 * NV[3 * b + 2] + w2 * NV[3 * c + 2];
              const l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); nx *= l; ny *= l; nz *= l;
              if (nz < 0){ nx = -nx; ny = -ny; nz = -nz; }
              const d1 = nx * L1[0] + ny * L1[1] + nz * L1[2], d2 = nx * L2[0] + ny * L2[1] + nz * L2[2];
              const hs = nx * Hh[0] + ny * Hh[1] + nz * Hh[2];
              const k = 0.30 + 0.08 * ny + 0.62 * (d1 > 0 ? d1 : 0) + 0.12 * (d2 > 0 ? d2 : 0);
              const sp = hs > 0 ? 0.28 * Math.pow(hs, 30) : 0;
              const rim = 0.10 * Math.pow(1 - nz, 3);
              const R8 = Math.min(255, 255 * (cr * k + sp + rim)), G8 = Math.min(255, 255 * (cg * k + sp + rim)), B8 = Math.min(255, 255 * (cb * k + sp + rim));
              px[i] = 0xff000000 | (B8 << 16) | (G8 << 8) | R8;
            }
          }
        }
      }
      // an edge line where the surface meets the paper or another structure, or jumps in depth
      const tol = 0.6;
      for (let yy = 1; yy < BH - 1; yy++) for (let xx = 1; xx < BW - 1; xx++){
        const i = yy * BW + xx, id = idb[i]; if (!id) continue;
        const z = zb[i];
        if (idb[i - 1] === id && idb[i + 1] === id && idb[i - BW] === id && idb[i + BW] === id &&
            zb[i - 1] >= z - tol && zb[i + 1] >= z - tol && zb[i - BW] >= z - tol && zb[i + BW] >= z - tol) continue;
        const [lr, lg, lb] = lineRGB[id], p = px[i], t = 0.7;
        const r8 = p & 255, g8 = (p >> 8) & 255, b8 = (p >> 16) & 255;
        px[i] = 0xff000000 | (Math.round(b8 + (lb - b8) * t) << 16) | (Math.round(g8 + (lg - g8) * t) << 8) | Math.round(r8 + (lr - r8) * t);
      }
      lx.putImageData(img, 0, 0);
      ctx.drawImage(layer, 0, 0);
    }

    function drawOutlines(r){
      const items = g.outlines.map(o => { const P = o.pts.map(p => r.f(p[0], p[1], p[2])); let z = 0; P.forEach(p => z += p[2]); return { id: o.id, P, z: z / P.length }; });
      items.sort((p, q) => p.z - q.z);
      ctx.lineJoin = 'round';
      for (const it of items){
        const c = col[it.id];
        ctx.beginPath(); it.P.forEach((p, i) => { const x = cx + S * p[0], y = cy - S * p[1]; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.closePath();
        ctx.fillStyle = `rgba(${c.fill.map(v => Math.round(v * 255)).join(',')},0.30)`; ctx.fill();
        ctx.strokeStyle = `rgb(${c.line.join(',')})`; ctx.lineWidth = 1.25 * R; ctx.stroke();
      }
    }

    function draw(){
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, BW, BH);
      const r = rot();
      drawFloor(r);
      st.mode === 'outlines' ? drawOutlines(r) : drawSurface(r);
    }

    // slow swing around the still view; t = 0 is the still, so the static export shows the still
    let raf = 0, t0 = 0, idle = 0, dragging = null;
    const slide = canvas.closest('.slide');
    const live = () => (!slide || slide.classList.contains('active')) && (!opts.active || opts.active());
    let last = -1e9;
    function tick(t){
      if (!live()){ raf = 0; return; }
      if (t - last < 40 && !dragging){ raf = requestAnimationFrame(tick); return; }   // about 25 frames a second is enough for a slow turn
      last = t;
      if (opts.spin !== false && !dragging && t > idle) st.yaw = st.yaw0 + 0.45 * Math.sin((t - t0) / 20000 * 2 * Math.PI);
      draw(); raf = requestAnimationFrame(tick);
    }
    function start(){ if (!raf && live()){ t0 = performance.now(); idle = 0; raf = requestAnimationFrame(tick); } }
    function stop(){ if (raf) cancelAnimationFrame(raf); raf = 0; st.yaw = st.yaw0; draw(); }
    if (slide) slide.addEventListener('enter', () => { st.yaw = st.yaw0; draw(); start(); });
    if (opts.drag !== false){
      canvas.style.cursor = 'grab'; canvas.style.touchAction = 'none';
      canvas.addEventListener('pointerdown', e => { dragging = { x: e.clientX, y: e.clientY, yaw: st.yaw, pitch: st.pitch }; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; e.preventDefault(); });
      canvas.addEventListener('pointermove', e => { if (!dragging) return; const stage = document.getElementById('stage'), k = 1280 / ((stage && stage.getBoundingClientRect().width) || 1280);
        st.yaw = dragging.yaw + (e.clientX - dragging.x) * k * 0.008; st.pitch = Math.max(0.05, Math.min(1.3, dragging.pitch + (e.clientY - dragging.y) * k * 0.006)); if (!raf) draw(); });
      const up = () => { if (!dragging) return; dragging = null; canvas.style.cursor = 'grab'; st.yaw0 = st.yaw; t0 = performance.now(); idle = t0 + 2500; t0 = idle; };
      canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    }
    draw();
    return { draw, start, stop, setMode(m){ st.mode = m; draw(); }, setView(yaw, pitch){ st.yaw0 = st.yaw = yaw; if (pitch != null) st.pitch = pitch; draw(); } };
  };
})();
