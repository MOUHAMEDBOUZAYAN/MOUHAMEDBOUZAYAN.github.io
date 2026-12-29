(function initRosterReveal() {
  const root = document.querySelector(".kxr-root");
  if (!root) return;

  const TERRA = [199, 90, 53];
  const CREAM = [241, 233, 216];
  const GRAVITY = 2100;
  const REST = 0.2;
  const REST_WALL = 0.25;
  const FRICTION = 0.5;
  const AIR = 0.25;
  const ANG_AIR = 0.8;
  const FIXED_DT = 1 / 120;
  const ITER = 6;
  const OPEN_MS = 2200;
  const GAP_MS = 650;
  const EXPAND = 2.5;
  const FLOOR = 0.12;

  const ROWS = [
    { name: "Frontend", tags: ["React.js", "Next.js", "Tailwind CSS", "TypeScript", "Responsive", "UI / UX"] },
    { name: "Backend", tags: ["Node.js", "Express", "NestJS", "REST APIs", "JWT / OAuth2", "WebSockets"] },
    { name: "Databases", tags: ["MongoDB", "PostgreSQL", "Supabase", "Mongoose", "Modélisation", "Optimisation"] },
  ];

  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let stopActive = null;

  function elasticOut(t, period) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    const s = period / 4;
    return Math.pow(2, -10 * t) * Math.sin(((t - s) * (2 * Math.PI)) / period) + 1;
  }
  const power4Out = (t) => 1 - Math.pow(1 - t, 4);
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

  function tval(tw, now) {
    return tw.from + (tw.to - tw.from) * tw.ease(clamp01((now - tw.start) / tw.dur));
  }
  function tdone(tw, now) {
    return now - tw.start >= tw.dur;
  }

  function closestSegSeg(p1x, p1y, q1x, q1y, p2x, p2y, q2x, q2y) {
    const d1x = q1x - p1x, d1y = q1y - p1y;
    const d2x = q2x - p2x, d2y = q2y - p2y;
    const rx = p1x - p2x, ry = p1y - p2y;
    const a = d1x * d1x + d1y * d1y;
    const e = d2x * d2x + d2y * d2y;
    const f = d2x * rx + d2y * ry;
    let s = 0, t = 0;
    const EPS = 1e-9;
    if (a <= EPS && e <= EPS) {
      s = 0; t = 0;
    } else if (a <= EPS) {
      t = Math.min(1, Math.max(0, f / e));
    } else {
      const c = d1x * rx + d1y * ry;
      if (e <= EPS) {
        s = Math.min(1, Math.max(0, -c / a));
      } else {
        const b = d1x * d2x + d1y * d2y;
        const denom = a * e - b * b;
        if (denom > EPS) s = Math.min(1, Math.max(0, (b * f - c * e) / denom));
        t = (b * s + f) / e;
        if (t < 0) { t = 0; s = Math.min(1, Math.max(0, -c / a)); }
        else if (t > 1) { t = 1; s = Math.min(1, Math.max(0, (b - c) / a)); }
      }
    }
    return {
      c1x: p1x + d1x * s, c1y: p1y + d1y * s,
      c2x: p2x + d2x * t, c2y: p2y + d2y * t,
    };
  }

  function fitNames() {
    const services = root.querySelector(".kxr-services");
    const names = [...root.querySelectorAll(".kxr-name h2")];
    if (!services || !names.length) return;
    services.style.removeProperty("--row");
    const maxW = Math.max(120, root.clientWidth - 28);
    let size = parseFloat(getComputedStyle(names[0]).fontSize);
    let guard = 0;
    while (names.some((name) => name.scrollWidth > maxW) && size > 28 && guard < 80) {
      size -= 1;
      services.style.setProperty("--row", size + "px");
      guard += 1;
    }
  }

  function resetStatic() {
    root.querySelectorAll(".kxr-service").forEach((service) => {
      service.style.height = "";
      const title = service.querySelector("h2");
      if (title) title.style.color = "";
      service.querySelectorAll(".kxr-img").forEach((img) => img.style.removeProperty("--sh"));
      service.querySelectorAll(".kxr-tags").forEach((tags) => tags.remove());
    });
  }

  function startMotion() {
    const expandedOf = (rs) => rs.collapsedPx * EXPAND;
    const serviceEls = Array.from(root.querySelectorAll(".kxr-service"));
    const rows = serviceEls.map((service) => ({
      service,
      h1: service.querySelector("h2"),
      imgs: Array.from(service.querySelectorAll(".kxr-img")),
      hovered: false,
      collapsedPx: service.offsetHeight,
      curHeight: service.offsetHeight,
      curColor: TERRA.slice(),
      curShift: [50, 50, 50],
      hTween: null,
      cTween: null,
      iTween: [null, null, null],
      tagsEl: null,
      bodies: [],
      fadeOutAt: 0,
      dropTimer: null,
      simW: 0,
      floorY: 0,
    }));

    const cleanupTags = (rs) => {
      if (rs.tagsEl) rs.tagsEl.remove();
      rs.tagsEl = null;
      rs.bodies = [];
      rs.fadeOutAt = 0;
    };

    const createTags = (rs, rowIdx) => {
      cleanupTags(rs);
      const expanded = expandedOf(rs);
      rs.simW = rs.service.offsetWidth;
      rs.floorY = expanded * (1 - FLOOR);

      const container = document.createElement("div");
      container.className = "kxr-tags";
      rs.service.appendChild(container);
      rs.tagsEl = container;

      const now = performance.now();
      ROWS[rowIdx].tags.forEach((label, i) => {
        const el = document.createElement("div");
        el.className = "kxr-tag";
        el.textContent = label;
        container.appendChild(el);
        const bw = el.offsetWidth;
        const bh = el.offsetHeight;
        const r = bh / 2;
        const L = Math.max(0, bw / 2 - r);
        const m = bw * bh * 0.002;
        const invM = 1 / m;
        const invI = 1 / ((m * (bw * bw + bh * bh)) / 12);
        const startX = rs.simW * 0.25 + Math.random() * rs.simW * 0.5;
        const startY = -(bh / 2) - i * 8;
        rs.bodies.push({
          el, x: startX, y: startY,
          vx: (Math.random() - 0.5) * 80, vy: 0,
          a: (Math.random() - 0.5) * 0.4, w: (Math.random() - 0.5) * 3,
          L, r, bw, bh, invM, invI,
          fadeStart: now + i * 40,
        });
      });
    };

    const enterRow = (rs, rowIdx) => {
      rs.hovered = true;
      rs.fadeOutAt = 0;
      const now = performance.now();
      rs.hTween = { from: rs.curHeight, to: expandedOf(rs), start: now, dur: 750, ease: (t) => elasticOut(t, 0.5) };
      rs.cTween = { from: rs.curColor.slice(), to: CREAM, start: now, dur: 250 };
      for (let j = 0; j < rs.imgs.length; j++) {
        rs.iTween[j] = { from: rs.curShift[j], to: -50, start: now + j * 75, dur: 750, ease: (t) => elasticOut(t, 0.5) };
      }
      if (rs.dropTimer) clearTimeout(rs.dropTimer);
      rs.dropTimer = setTimeout(() => { if (rs.hovered) createTags(rs, rowIdx); }, 200);
    };

    const leaveRow = (rs) => {
      rs.hovered = false;
      const now = performance.now();
      if (rs.dropTimer) { clearTimeout(rs.dropTimer); rs.dropTimer = null; }
      if (rs.bodies.length) rs.fadeOutAt = now;
      rs.hTween = { from: rs.curHeight, to: rs.collapsedPx, start: now, dur: 500, ease: (t) => elasticOut(t, 0.75) };
      rs.cTween = { from: rs.curColor.slice(), to: TERRA, start: now, dur: 250 };
      for (let j = 0; j < rs.imgs.length; j++) {
        rs.iTween[j] = { from: rs.curShift[j], to: 50, start: now + j * 75, dur: 750, ease: (t) => elasticOut(t, 0.5) };
      }
    };

    const card = new URLSearchParams(window.location.search).has("card");
    const listeners = [];
    let cardCancelled = false;
    let cardTimer = null;
    const coarse = window.matchMedia("(hover: none), (pointer: coarse)").matches;

    if (card) {
      const cycle = (i) => {
        if (cardCancelled) return;
        enterRow(rows[i], i);
        cardTimer = setTimeout(() => {
          if (cardCancelled) return;
          leaveRow(rows[i]);
          cardTimer = setTimeout(() => cycle((i + 1) % rows.length), GAP_MS);
        }, OPEN_MS);
      };
      cycle(0);
    } else if (coarse) {
      rows.forEach((rs, i) => {
        const onTap = () => {
          if (rs.hovered) {
            leaveRow(rs);
            return;
          }
          rows.forEach((other) => { if (other !== rs && other.hovered) leaveRow(other); });
          enterRow(rs, i);
        };
        rs.service.addEventListener("click", onTap);
        listeners.push(() => rs.service.removeEventListener("click", onTap));
      });
    } else {
      rows.forEach((rs, i) => {
        const onEnter = () => enterRow(rs, i);
        const onLeave = () => leaveRow(rs);
        rs.service.addEventListener("mouseenter", onEnter);
        rs.service.addEventListener("mouseleave", onLeave);
        listeners.push(() => {
          rs.service.removeEventListener("mouseenter", onEnter);
          rs.service.removeEventListener("mouseleave", onLeave);
        });
      });
    }

    const onResize = () => {
      fitNames();
      for (const rs of rows) {
        if (rs.hovered) continue;
        rs.service.style.height = "";
        rs.collapsedPx = rs.service.offsetHeight;
        rs.curHeight = rs.collapsedPx;
      }
    };
    window.addEventListener("resize", onResize);
    listeners.push(() => window.removeEventListener("resize", onResize));

    const endpoints = (b) => {
      const dx = Math.cos(b.a), dy = Math.sin(b.a);
      return { ax: b.x - dx * b.L, ay: b.y - dy * b.L, bx: b.x + dx * b.L, by: b.y + dy * b.L };
    };
    const applyImpulse = (b, px, py, cxp, cyp) => {
      b.vx += px * b.invM; b.vy += py * b.invM;
      const rx = cxp - b.x, ry = cyp - b.y;
      b.w += b.invI * (rx * py - ry * px);
    };
    const ptVel = (b, x, y) => {
      const rx = x - b.x, ry = y - b.y;
      return { vx: b.vx - b.w * ry, vy: b.vy + b.w * rx };
    };
    const resolve = (a, b, cxp, cyp, nx, ny, pen, rest) => {
      const invMb = b ? b.invM : 0;
      if (a.invM + invMb === 0) return;
      const corr = pen / (a.invM + invMb);
      a.x += nx * corr * a.invM; a.y += ny * corr * a.invM;
      if (b) { b.x -= nx * corr * b.invM; b.y -= ny * corr * b.invM; }
      const va = ptVel(a, cxp, cyp);
      const vb = b ? ptVel(b, cxp, cyp) : { vx: 0, vy: 0 };
      const rvx = va.vx - vb.vx, rvy = va.vy - vb.vy;
      const vn = rvx * nx + rvy * ny;
      if (vn > 0) return;
      const rax = cxp - a.x, ray = cyp - a.y;
      const raCrossN = rax * ny - ray * nx;
      let denom = a.invM + a.invI * raCrossN * raCrossN;
      let rbx = 0, rby = 0;
      if (b) {
        rbx = cxp - b.x; rby = cyp - b.y;
        const rbCrossN = rbx * ny - rby * nx;
        denom += b.invM + b.invI * rbCrossN * rbCrossN;
      }
      const j = (-(1 + rest) * vn) / denom;
      applyImpulse(a, nx * j, ny * j, cxp, cyp);
      if (b) applyImpulse(b, -nx * j, -ny * j, cxp, cyp);
      let tx = rvx - vn * nx, ty = rvy - vn * ny;
      const tl = Math.hypot(tx, ty);
      if (tl > 1e-6) {
        tx /= tl; ty /= tl;
        const raCrossT = rax * ty - ray * tx;
        let denomT = a.invM + a.invI * raCrossT * raCrossT;
        if (b) {
          const rbCrossT = rbx * ty - rby * tx;
          denomT += b.invM + b.invI * rbCrossT * rbCrossT;
        }
        let jt = -(rvx * tx + rvy * ty) / denomT;
        const max = FRICTION * Math.abs(j);
        jt = Math.max(-max, Math.min(max, jt));
        applyImpulse(a, tx * jt, ty * jt, cxp, cyp);
        if (b) applyImpulse(b, -tx * jt, -ty * jt, cxp, cyp);
      }
    };

    const stepRow = (rs, dt) => {
      const bodies = rs.bodies;
      if (!bodies.length) return;
      const W = rs.simW, FL = rs.floorY;
      const lin = Math.max(0, 1 - AIR * dt);
      const ang = Math.max(0, 1 - ANG_AIR * dt);
      for (const b of bodies) {
        b.vy += GRAVITY * dt;
        b.vx *= lin; b.vy *= lin; b.w *= ang;
        b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt;
      }
      for (let it = 0; it < ITER; it++) {
        for (let i = 0; i < bodies.length; i++) {
          for (let k = i + 1; k < bodies.length; k++) {
            const A = bodies[i], B = bodies[k];
            const ea = endpoints(A), eb = endpoints(B);
            const cp = closestSegSeg(ea.ax, ea.ay, ea.bx, ea.by, eb.ax, eb.ay, eb.bx, eb.by);
            let nx = cp.c1x - cp.c2x, ny = cp.c1y - cp.c2y;
            let d = Math.hypot(nx, ny);
            const rr = A.r + B.r;
            if (d < rr) {
              if (d < 1e-6) { nx = 0; ny = -1; d = 1; } else { nx /= d; ny /= d; }
              resolve(A, B, (cp.c1x + cp.c2x) / 2, (cp.c1y + cp.c2y) / 2, nx, ny, rr - d, REST);
            }
          }
        }
        for (const b of bodies) {
          const e = endpoints(b);
          const pts = [[e.ax, e.ay], [e.bx, e.by]];
          for (const [px, py] of pts) {
            if (py + b.r > FL) resolve(b, null, px, FL, 0, -1, py + b.r - FL, REST_WALL);
            if (px - b.r < 0) resolve(b, null, 0, py, 1, 0, b.r - px, REST_WALL);
            if (px + b.r > W) resolve(b, null, W, py, -1, 0, px + b.r - W, REST_WALL);
          }
        }
      }
    };

    const applyTweens = (rs, now) => {
      if (rs.hTween) {
        rs.curHeight = tval(rs.hTween, now);
        rs.service.style.height = rs.curHeight + "px";
        if (tdone(rs.hTween, now)) rs.hTween = null;
      }
      if (rs.cTween) {
        const t = power4Out(clamp01((now - rs.cTween.start) / rs.cTween.dur));
        const c = rs.cTween.from.map((v, k) => v + (rs.cTween.to[k] - v) * t);
        rs.curColor = c;
        rs.h1.style.color = "rgb(" + Math.round(c[0]) + "," + Math.round(c[1]) + "," + Math.round(c[2]) + ")";
        if (now - rs.cTween.start >= rs.cTween.dur) rs.cTween = null;
      }
      for (let j = 0; j < rs.iTween.length; j++) {
        const tw = rs.iTween[j];
        if (!tw) continue;
        rs.curShift[j] = tval(tw, now);
        rs.imgs[j].style.setProperty("--sh", String(rs.curShift[j]));
        if (tdone(tw, now)) rs.iTween[j] = null;
      }
    };

    const syncTags = (rs, now) => {
      if (!rs.bodies.length) return;
      for (const b of rs.bodies) {
        b.el.style.transform = "translate(" + (b.x - b.bw / 2) + "px, " + (b.y - b.bh / 2) + "px) rotate(" + b.a + "rad)";
        let op;
        if (rs.fadeOutAt) op = 1 - clamp01((now - rs.fadeOutAt) / 250);
        else op = clamp01((now - b.fadeStart) / 300);
        b.el.style.opacity = String(op);
      }
      if (rs.fadeOutAt && now - rs.fadeOutAt >= 250) cleanupTags(rs);
    };

    let raf = 0;
    let prev = performance.now();
    let acc = 0;
    const loop = (now) => {
      let frame = (now - prev) / 1000;
      prev = now;
      if (frame > 0.05) frame = 0.05;
      acc += frame;
      let steps = 0;
      while (acc >= FIXED_DT && steps < 8) {
        for (const rs of rows) stepRow(rs, FIXED_DT);
        acc -= FIXED_DT;
        steps += 1;
      }
      if (acc > FIXED_DT) acc = 0;
      for (const rs of rows) { applyTweens(rs, now); syncTags(rs, now); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      cardCancelled = true;
      if (cardTimer) clearTimeout(cardTimer);
      listeners.forEach((off) => off());
      rows.forEach((rs) => {
        if (rs.dropTimer) clearTimeout(rs.dropTimer);
        cleanupTags(rs);
        rs.service.style.height = "";
        if (rs.h1) rs.h1.style.color = "";
      });
    };
  }

  function boot() {
    if (stopActive) {
      stopActive();
      stopActive = null;
    }
    fitNames();
    resetStatic();
    if (motionQuery.matches) return;
    stopActive = startMotion();
  }

  const ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  ready.then(boot);
  window.addEventListener("resize", () => {
    if (motionQuery.matches) fitNames();
  });
  if (motionQuery.addEventListener) motionQuery.addEventListener("change", boot);
  else if (motionQuery.addListener) motionQuery.addListener(boot);
})();
