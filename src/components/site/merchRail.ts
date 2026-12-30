const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);

type Cleanup = () => void;

const GARMENT_PATTERN = [0, 1, 2, 3, 2, 0, 3, 1, 3, 2, 1, 0];

const BASE_ITEMS = [
  {
    id: "tee-graffiti",
    img: "/assets/merch/t1-cutout.webp",
    name: "VAN TEE",
    price: "$45",
    specs: [
      ["FIT", "Oversized"],
      ["FABRIC", "7oz cotton"],
      ["PRINT", "Puff screen print"],
      ["COLOR", "Black"],
    ],
  },
  {
    id: "tee-vintage",
    img: "/assets/merch/t2-cutout.webp",
    name: "FLAME TEE",
    price: "$40",
    specs: [
      ["FIT", "Relaxed"],
      ["FABRIC", "6.5oz cotton"],
      ["PRINT", "Vintage wash graphic"],
      ["COLOR", "Black"],
    ],
  },
  {
    id: "tee-flame",
    img: "/assets/merch/t3-cutout.webp",
    name: "WORDMARK TEE",
    price: "$48",
    specs: [
      ["FIT", "Boxy"],
      ["FABRIC", "8oz heavyweight"],
      ["PRINT", "Front graphic"],
      ["COLOR", "Cream"],
    ],
  },
  {
    id: "tee-signature",
    img: "/assets/merch/t4-cutout.webp",
    name: "SIGNATURE TEE",
    price: "$38",
    specs: [
      ["FIT", "Classic"],
      ["FABRIC", "6oz cotton"],
      ["PRINT", "Signature wordmark"],
      ["COLOR", "Cream"],
    ],
  },
] as const;

const itemAt = (index: number) => BASE_ITEMS[GARMENT_PATTERN[index % GARMENT_PATTERN.length] % BASE_ITEMS.length];

/* ------------------------------------------------------------------ */
/* Product detail modal                                                */
/* ------------------------------------------------------------------ */

const X_ICON =
  '<svg aria-hidden="true" viewBox="0 0 16 16" class="size-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 3l10 10M13 3L3 13"></path></svg>';

interface DetailState {
  root: HTMLDivElement;
  stage: HTMLDivElement;
  drag: HTMLDivElement;
  spin: HTMLDivElement;
  frontBtn: HTMLButtonElement;
  backBtn: HTMLButtonElement;
  closeBtn: HTMLButtonElement;
  index: number;
  side: "front" | "back";
  value: number;
  target: number;
  velocity: number;
  dragging: boolean;
  startX: number;
  startAngle: number;
  raf: number;
  last: number;
  closing: boolean;
  prevOverflow: string;
  openAnim: Animation | null;
  closeAnim: Animation | null;
  onKeyDown: (e: KeyboardEvent) => void;
  onDocKey: (e: KeyboardEvent) => void;
  onDragDown: (e: PointerEvent) => void;
  onDragMove: (e: PointerEvent) => void;
  onDragUp: () => void;
  onDragCancel: () => void;
}

interface RailArgs {
  merch: HTMLElement;
  reduce: boolean;
  cleanups: Cleanup[];
  onModalChange?: (open: boolean) => void;
}

export function initMerchRail({ merch, reduce, cleanups, onModalChange }: RailArgs): void {
  const dataStage = merch.querySelector<HTMLElement>(".merch-stage [data-stage]");
  const caption = merch.querySelector<HTMLElement>(".rail-caption");
  const els = Array.from(merch.querySelectorAll<HTMLElement>("[data-garment]"));
  const n = els.length;
  if (!dataStage || !n) return;

  const sideWidths = els.map(() => 0.4);
  const l = 0.6446; // garment width / height ratio from the reference rail

  // Per-garment DOM refs
  const swingEls: HTMLElement[] = [];
  const turnEls: HTMLElement[] = [];
  const tagEls: (HTMLElement | null)[] = [];
  const drapeEls: HTMLElement[][] = [];
  const shadeEls: HTMLElement[][] = [];

  els.forEach((el) => {
    const spans = Array.from(el.children).filter((c): c is HTMLElement => c.tagName === "SPAN" && c.getAttribute("aria-hidden") === "true");
    const swing = spans.find((s) => s.querySelector("[data-turn]")) ?? spans[0] ?? el;
    const tag = spans.find((s) => s !== swing) ?? null;
    const turn = el.querySelector<HTMLElement>("[data-turn]");
    swingEls.push(swing);
    turnEls.push(turn ?? swing);
    tagEls.push(tag);
    drapeEls.push(Array.from(el.querySelectorAll<HTMLElement>("[data-drape]")));
    const shades = Array.from(el.querySelectorAll<HTMLElement>("[data-turn] span")).filter(
      (s) => s.style.getPropertyValue("--shade") !== "",
    );
    // The reference draws the fabric shade with a CSS mask of the cutout. CSS
    // masks of a large webp are very slow to raster on first reveal, so swap in
    // a black silhouette image with the same geometry and alpha. The look is
    // identical and the bitmap can be decoded ahead of the pin.
    shades.forEach((shade) => {
      const style = shade.getAttribute("style") || "";
      const m = style.match(/mask:\s*url\(["']?([^"')]+)/);
      if (!m) return;
      const img = document.createElement("img");
      img.src = m[1];
      img.alt = "";
      img.draggable = false;
      img.decoding = "async";
      img.loading = "eager";
      img.className = "pointer-events-none absolute inset-0 size-full select-none object-contain object-top";
      img.style.filter = "brightness(0)";
      shade.style.removeProperty("mask");
      shade.style.removeProperty("-webkit-mask");
      shade.style.backgroundColor = "transparent";
      shade.appendChild(img);
    });
    shadeEls.push(shades);
    swing.style.transformOrigin = "50% 1.2903225806451613%";
    swing.style.willChange = "transform";
    if (turn) {
      turn.style.willChange = "transform";
      turn.style.opacity = "1";
    }
  });

  // Last written values per tee: avoids rewriting identical transforms/vars.
  type RState = { rx: number; turn: number; swing: number; drape: number; shade: number; tag: number; on: boolean };
  const rs: RState[] = els.map(() => ({ rx: NaN, turn: NaN, swing: NaN, drape: NaN, shade: NaN, tag: NaN, on: false }));
  const MAX_RENDER_PER_FRAME = 4;
  let renderCursor = 0;

  /* ---------------- rail physics state ---------------- */
  const sp = {
    x: [] as number[],
    vx: [] as number[],
    tx: [] as number[],
    turn: [] as number[],
    vturn: [] as number[],
    tturn: [] as number[],
    swing: [] as number[],
    vswing: [] as number[],
    tag: [] as number[],
    vtag: [] as number[],
    drag: -1,
    grab: 0,
    free: 0,
    last: 0,
    raf: 0,
  };

  let size = { width: 0, h: 300, carousel: false };
  let active: number | null = null;
  let carouselIndex = 0;
  let openIndex: number | null = null;
  let firstLayout = true;
  let pending = -1;
  let auto = true;
  let autoTimer = 0;
  let resumeTimer = 0;
  let detail: DetailState | null = null;

  let ptr = { id: -1, index: -1, x: 0, y: 0, t: 0, moved: false, kind: "", swipe: 0, lastX: 0, lastT: 0, v: 0 };

  const L = (scale: number, turnDeg: number, sideWidth: number) => {
    const r = clamp(1 + turnDeg / 70, 0, 1);
    return scale * l * (sideWidth + r * r * (3 - 2 * r) * (0.94 - sideWidth));
  };

  const calcRender = (i: number) => {
    const h = size.h;
    const ez = h * l;
    const x = sp.x[i] ?? 0;
    const turnDeg = sp.turn[i] ?? -70;
    const swingDeg = sp.swing[i] ?? 0;
    const rad = (turnDeg * Math.PI) / 180;
    const drape = clamp(-0.018 * (sp.vswing[i] ?? 0), -5, 5);
    const shade = 1 - (0.66 + 0.34 * Math.max(0, 0.42 * Math.sin(rad) + 0.91 * Math.cos(rad)));
    const tag = -12 + (sp.tag[i] ?? 0);
    return { rx: x - ez / 2, turnDeg, swingDeg, drape, shade, tag };
  };

  const needsRender = (i: number) => {
    const r = rs[i];
    if (!r.on) return true;
    const v = calcRender(i);
    return (
      Math.abs(v.rx - r.rx) > 0.004 ||
      Math.abs(v.turnDeg - r.turn) > 0.004 ||
      Math.abs(v.swingDeg - r.swing) > 0.0004 ||
      Math.abs(v.drape - r.drape) > 0.0004 ||
      Math.abs(v.shade - r.shade) > 0.0004 ||
      Math.abs(v.tag - r.tag) > 0.004
    );
  };

  const render = (i: number, force = false) => {
    const r = rs[i];
    if (!force && r.on && !needsRender(i)) return;
    const v = calcRender(i);
    if (force || !r.on || Math.abs(v.rx - r.rx) > 0.004) {
      els[i].style.transform = `translate3d(${v.rx.toFixed(2)}px, 0px, 0px)`;
      r.rx = v.rx;
    }
    if (force || !r.on || Math.abs(v.swingDeg - r.swing) > 0.0004) {
      swingEls[i].style.transform = `rotate(${v.swingDeg.toFixed(3)}deg)`;
      r.swing = v.swingDeg;
    }
    if (force || !r.on || Math.abs(v.turnDeg - r.turn) > 0.004) {
      turnEls[i].style.transform = `perspective(1100px) rotateY(${v.turnDeg.toFixed(2)}deg)`;
      r.turn = v.turnDeg;
    }
    if (force || !r.on || Math.abs(v.drape - r.drape) > 0.0004) {
      const drapeStr = `${v.drape.toFixed(3)}deg`;
      drapeEls[i].forEach((d) => d.style.setProperty("--drape", drapeStr));
      r.drape = v.drape;
    }
    if (force || !r.on || Math.abs(v.shade - r.shade) > 0.0004) {
      const shadeStr = v.shade.toFixed(3);
      shadeEls[i].forEach((d) => d.style.setProperty("--shade", shadeStr));
      r.shade = v.shade;
    }
    const tagEl = tagEls[i];
    if (tagEl && (force || !r.on || Math.abs(v.tag - r.tag) > 0.004)) {
      tagEl.style.transform = `rotate(${v.tag.toFixed(2)}deg)`;
      r.tag = v.tag;
    }
    r.on = true;
  };

  const computeTargets = () => {
    const s = size.carousel ? active ?? carouselIndex : active;
    const widths = els.map((_, i) => L(size.h, i === s ? 0 : -70, sideWidths[i]) + 0.035 * size.h);
    const targets = new Array<number>(n).fill(0);
    if (size.carousel) {
      const c = s ?? 0;
      const local = new Array<number>(n).fill(0);
      local[c] = 0;
      for (let i = c + 1; i < n; i++) local[i] = (local[i - 1] ?? 0) + ((widths[i - 1] ?? 0) + (widths[i] ?? 0)) / 2;
      for (let i = c - 1; i >= 0; i--) local[i] = (local[i + 1] ?? 0) - ((widths[i + 1] ?? 0) + (widths[i] ?? 0)) / 2;
      for (let i = 0; i < n; i++) targets[i] = local[i] + size.width / 2;
    } else {
      let o = (size.width - widths.reduce((a, b) => a + b, 0)) / 2;
      widths.forEach((w, i) => {
        targets[i] = o + w / 2;
        o += w;
      });
    }
    return { targets, s };
  };

  const snapAll = () => {
    for (let i = 0; i < n; i++) {
      sp.x[i] = sp.tx[i] ?? 0;
      sp.turn[i] = sp.tturn[i] ?? -70;
      sp.vx[i] = 0;
      sp.vturn[i] = 0;
      sp.swing[i] = 0;
      sp.vswing[i] = 0;
      sp.tag[i] = 0;
      sp.vtag[i] = 0;
      render(i, true);
    }
  };

  const step = (timeMs: number) => {
    // Clamp delta and use enough fixed substeps so the springs behave the same
    // at 60, 120 or a dropped 30 fps frame.
    const elapsed = sp.last ? (timeMs - sp.last) / 1000 : 1 / 60;
    const dt = Math.min(1 / 30, Math.max(0, elapsed));
    sp.last = timeMs;
    let moving = false;
    const substeps = Math.max(1, Math.min(4, Math.round(dt * 120)));
    const h = dt / substeps;
    for (let sub = 0; sub < substeps; sub++) {
      for (let i = 0; i < n; i++) {
        const v0 = sp.vx[i] ?? 0;
        if (i !== sp.drag) {
          const snapped = timeMs > sp.free;
          const k = 130 * (snapped ? 1 : 0);
          const c = snapped ? 2 * Math.sqrt(130) * 0.86 : 3.2;
          const acc = -k * ((sp.x[i] ?? 0) - (sp.tx[i] ?? 0)) - c * v0;
          sp.vx[i] = v0 + acc * h;
          sp.x[i] = (sp.x[i] ?? 0) + (sp.vx[i] ?? 0) * h;
        }
        const ax = ((sp.vx[i] ?? 0) - v0) / h;
        const at =
          -150 * ((sp.turn[i] ?? 0) - (sp.tturn[i] ?? 0)) - 2 * Math.sqrt(150) * 0.78 * (sp.vturn[i] ?? 0);
        sp.vturn[i] = (sp.vturn[i] ?? 0) + at * h;
        sp.turn[i] = (sp.turn[i] ?? 0) + (sp.vturn[i] ?? 0) * h;
        const as = -24 * (sp.swing[i] ?? 0) - 2.1 * (sp.vswing[i] ?? 0) - 0.0045 * clamp(ax, -6000, 6000);
        sp.vswing[i] = (sp.vswing[i] ?? 0) + as * h;
        sp.swing[i] = clamp((sp.swing[i] ?? 0) + (sp.vswing[i] ?? 0) * h, -12, 12);
        const ag =
          -46 * ((sp.tag[i] ?? 0) - (sp.swing[i] ?? 0) * 0.6) - 3.4 * (sp.vtag[i] ?? 0) - (sp.vswing[i] ?? 0) * 0.9;
        sp.vtag[i] = (sp.vtag[i] ?? 0) + ag * h;
        sp.tag[i] = clamp((sp.tag[i] ?? 0) + (sp.vtag[i] ?? 0) * h, -30, 30);
      }
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < n - 1; i++) {
          const a = sp.x[i] ?? 0;
          const b = sp.x[i + 1] ?? 0;
          const overlap =
            (L(size.h, sp.turn[i] ?? -70, sideWidths[i] ?? 0.4) + L(size.h, sp.turn[i + 1] ?? -70, sideWidths[i + 1] ?? 0.4)) / 2 +
            0.012 * size.h -
            (b - a);
          if (overlap <= 0) continue;
          if (i === sp.drag) sp.x[i + 1] = b + overlap;
          else if (i + 1 === sp.drag) sp.x[i] = a - overlap;
          else {
            sp.x[i] = a - overlap / 2;
            sp.x[i + 1] = b + overlap / 2;
          }
          const va = sp.vx[i] ?? 0;
          const vb = sp.vx[i + 1] ?? 0;
          if (va > vb) {
            const av = (va + vb) / 2;
            if (i !== sp.drag) sp.vx[i] = av;
            if (i + 1 !== sp.drag) sp.vx[i + 1] = av;
          }
        }
      }
      if (!size.carousel && n > 0) {
        const e = 0.06 * size.h;
        const left = e + L(size.h, sp.turn[0] ?? -70, sideWidths[0] ?? 0.4) / 2;
        const right = size.width - e - L(size.h, sp.turn[n - 1] ?? -70, sideWidths[n - 1] ?? 0.4) / 2;
        if ((sp.x[0] ?? 0) < left) {
          sp.x[0] = left;
          sp.vx[0] = 0.3 * Math.abs(sp.vx[0] ?? 0);
        }
        if ((sp.x[n - 1] ?? 0) > right) {
          sp.x[n - 1] = right;
          sp.vx[n - 1] = -0.3 * Math.abs(sp.vx[n - 1] ?? 0);
        }
      }
    }
    for (let i = 0; i < n; i++) {
      if (
        Math.abs(sp.vx[i] ?? 0) > 0.4 ||
        (timeMs > sp.free && Math.abs((sp.x[i] ?? 0) - (sp.tx[i] ?? 0)) > 0.25) ||
        Math.abs((sp.turn[i] ?? 0) - (sp.tturn[i] ?? 0)) > 0.05 ||
        Math.abs(sp.vturn[i] ?? 0) > 0.05 ||
        Math.abs(sp.swing[i] ?? 0) > 0.02 ||
        Math.abs(sp.vswing[i] ?? 0) > 0.05 ||
        Math.abs(sp.tag[i] ?? 0) > 0.05 ||
        Math.abs(sp.vtag[i] ?? 0) > 0.08
      ) {
        moving = true;
        break;
      }
    }
    if (sp.drag >= 0 || timeMs < sp.free) moving = true;

    // Spread the DOM writes: the active/dragged tee updates every frame, the
    // rest rotate through the remaining budget in round-robin order so no tee
    // starves and no frame writes all 12. Physics still advances for all 12.
    const priority = sp.drag >= 0 ? sp.drag : active;
    const renderBudget = () => {
      let writes = 0;
      if (priority !== null && priority >= 0 && priority < n && needsRender(priority)) {
        render(priority);
        writes++;
      }
      let scanned = 0;
      while (writes < MAX_RENDER_PER_FRAME && scanned < n) {
        const idx = (renderCursor + scanned) % n;
        scanned++;
        if (idx === priority) continue;
        if (needsRender(idx)) {
          render(idx);
          writes++;
          renderCursor = (idx + 1) % n;
        }
      }
      let remaining = 0;
      for (let i = 0; i < n; i++) if (needsRender(i)) remaining++;
      return remaining;
    };

    if (moving) {
      renderBudget();
      sp.raf = requestAnimationFrame(step);
      return;
    }
    // Settled: snap the residual values, then finish any pending writes over
    // the next frames instead of repainting every tee in this one.
    sp.last = 0;
    for (let i = 0; i < n; i++) {
      if (timeMs > sp.free) sp.x[i] = sp.tx[i] ?? 0;
      sp.swing[i] = 0;
      sp.vswing[i] = 0;
      sp.tag[i] = 0;
      sp.vtag[i] = 0;
    }
    const remaining = renderBudget();
    if (remaining > 0) {
      sp.raf = requestAnimationFrame(step);
    } else {
      sp.raf = 0;
    }
  };

  const startTick = () => {
    if (reduce) {
      snapAll();
      return;
    }
    if (!sp.raf) {
      sp.last = 0;
      sp.raf = requestAnimationFrame(step);
    }
  };

  const kick = (i: number, v: number) => {
    if (reduce || i < 0 || i >= n) return;
    sp.vswing[i] = (sp.vswing[i] ?? 0) + v;
    startTick();
  };

  const applyLayout = (snap: boolean) => {
    const { targets, s } = computeTargets();
    const fresh = sp.x.length !== n;
    for (let i = 0; i < n; i++) {
      sp.tx[i] = targets[i] ?? 0;
      sp.tturn[i] = i === s ? 0 : -70;
      if (fresh || snap) {
        sp.x[i] = sp.tx[i] ?? 0;
        sp.vx[i] = 0;
        sp.turn[i] = sp.tturn[i] ?? -70;
        sp.vturn[i] = 0;
        sp.swing[i] = sp.swing[i] ?? 0;
        sp.vswing[i] = sp.vswing[i] ?? 0;
        sp.tag[i] = 0;
        sp.vtag[i] = 0;
      }
    }
    if (fresh || snap) for (let i = 0; i < n; i++) render(i, true);
    startTick();
  };

  const setCaption = () => {
    if (!caption) return;
    if (active === null) {
      caption.style.opacity = "0";
      caption.textContent = "";
      return;
    }
    caption.style.opacity = "1";
    const item = itemAt(active);
    caption.innerHTML = `${item.name}<span class="rail-caption-price">${item.price}</span>`;
    caption.classList.remove("animate-in", "fade-in");
    caption.classList.add("animate-in", "fade-in");
  };

  const updateButtons = () => {
    els.forEach((el, i) => {
      const on = i === active;
      el.setAttribute("aria-pressed", String(on));
      if (on) el.setAttribute("data-front", "true");
      else el.removeAttribute("data-front");
      el.tabIndex = i === (active ?? 0) ? 0 : -1;
      const z = on ? "30" : String(10 + i);
      if (el.style.zIndex !== z) el.style.zIndex = z;
    });
    setCaption();
  };

  const syncAuto = () => {
    window.clearTimeout(autoTimer);
    if (!auto || reduce || openIndex !== null || size.width <= 0) return;
    const delay = active === null ? 1100 : 1800;
    const tickAuto = () => {
      if (!auto || reduce || openIndex !== null) return;
      autoTimer = 0;
      // setActive calls syncAuto, which schedules the next tick as one tracked timer
      setActive(active === null ? 0 : (active + 1) % n);
      if (!autoTimer) syncAuto();
    };
    autoTimer = window.setTimeout(tickAuto, delay);
  };

  const stopAuto = () => {
    auto = false;
    window.clearTimeout(autoTimer);
  };

  const resumeAutoLater = () => {
    window.clearTimeout(resumeTimer);
    if (reduce) return;
    resumeTimer = window.setTimeout(() => {
      if (openIndex === null) {
        auto = true;
        syncAuto();
      }
    }, 4000);
  };

  // Reference `ey`: stop autoplay and plan to resume it after 4s.
  const pauseAutoAndResume = () => {
    stopAuto();
    resumeAutoLater();
  };

  function setActive(i: number | null): void {
    if (i === active) return;
    const prev = active;
    if (i !== null) {
      kick(i - 1, -30);
      kick(i + 1, 30);
    }
    if (prev !== null && prev !== i) {
      kick(prev - 1, 14);
      kick(prev + 1, -14);
    }
    if (i !== null) carouselIndex = i;
    active = i;
    applyLayout(false);
    updateButtons();
    syncAuto();
  }

  /* ---------------- stage sizing ---------------- */
  const setSize = (width: number) => {
    if (width <= 0) return;
    const avg = sideWidths.reduce((a, b) => a + b, 0) / Math.max(1, n);
    const a0 = L(1, -70, avg) + 0.035;
    const r = (width - 24) / (n * a0 + (L(1, 0, avg) + 0.035 - a0));
    const carousel = r < 200;
    const hRaw = carousel ? Math.min(480, Math.max(220, 0.86 * width)) : Math.min(470, r);
    const h = Math.round(hRaw);
    if (Math.abs(size.width - width) < 0.5 && size.carousel === carousel && Math.abs(size.h - h) < 0.5) return;
    size = { width, h, carousel };
    dataStage.setAttribute("data-mode", carousel ? "carousel" : "rail");
    const ez = h * l;
    const topBase = Math.round(0.07 * h) + 10;
    dataStage.style.height = `${Math.round(topBase + h * 1 + 0.05 * h + 12)}px`;
    els.forEach((el) => {
      el.style.width = `${ez.toFixed(3)}px`;
      el.style.height = `${h}px`;
      el.style.top = `${(topBase - 0.012903225806451613 * h).toFixed(4)}px`;
    });
    if (firstLayout) {
      firstLayout = false;
      applyLayout(true);
      updateButtons();
      syncAuto();
    } else {
      applyLayout(reduce);
    }
  };

  /* ---------------- pointer interaction ---------------- */
  const hitTest = (clientX: number, clientY: number): number | null => {
    const rect = dataStage.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    if (y < 0 || y > size.h + 46) return null;
    let best: number | null = null;
    let bestDist = Infinity;
    for (let i = 0; i < n; i++) {
      const half = L(size.h, sp.turn[i] ?? -70, sideWidths[i] ?? 0.4) / 2 + 4;
      const dist = Math.abs(x - (sp.x[i] ?? 0));
      if (dist < half && dist < bestDist) {
        best = i;
        bestDist = dist;
      }
    }
    return best;
  };

  const carouselBase = () => {
    const s = active ?? carouselIndex;
    const widths = els.map((_, i) => L(size.h, i === s ? 0 : -70, sideWidths[i] ?? 0.4) + 0.035 * size.h);
    const local = new Array<number>(n).fill(0);
    for (let i = s + 1; i < n; i++) local[i] = (local[i - 1] ?? 0) + ((widths[i - 1] ?? 0) + (widths[i] ?? 0)) / 2;
    for (let i = s - 1; i >= 0; i--) local[i] = (local[i + 1] ?? 0) - ((widths[i + 1] ?? 0) + (widths[i] ?? 0)) / 2;
    return local.map((v) => v + size.width / 2);
  };

  const onPointerMove = (e: PointerEvent) => {
    const a = ptr;
    if (a.id === e.pointerId) {
      const dx = e.clientX - a.x;
      const now = performance.now();
      if (!a.moved && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(e.clientY - a.y)) {
        a.moved = true;
        pauseAutoAndResume();
        if (dataStage.isConnected) {
          try {
            dataStage.setPointerCapture(e.pointerId);
          } catch {
            /* ignore */
          }
        }
        if (!size.carousel && a.index >= 0) {
          sp.drag = a.index;
          sp.grab = e.clientX - dataStage.getBoundingClientRect().left - (sp.x[a.index] ?? 0);
        }
      }
      if (a.moved) {
        const inst = (e.clientX - a.lastX) / Math.max(1, now - a.lastT);
        a.v = 0.6 * a.v + 0.4 * inst;
        a.lastX = e.clientX;
        a.lastT = now;
        if (sp.drag >= 0) {
          const nx = e.clientX - dataStage.getBoundingClientRect().left - sp.grab;
          sp.vx[sp.drag] = 1000 * a.v;
          sp.x[sp.drag] = nx;
          sp.free = now + 900;
          startTick();
        } else if (size.carousel) {
          a.swipe = dx;
          const base = carouselBase();
          for (let i = 0; i < n; i++) sp.tx[i] = (base[i] ?? 0) + dx;
          startTick();
        }
      }
      return;
    }
    if (reduce || e.pointerType !== "mouse" || size.carousel || openIndex !== null) return;
    const hit = hitTest(e.clientX, e.clientY);
    const cur = active;
    if (cur !== null && hit !== cur) {
      const rect = dataStage.getBoundingClientRect();
      if (
        Math.abs(e.clientX - rect.left - (sp.x[cur] ?? 0)) < L(size.h, 0, sideWidths[cur] ?? 0.4) / 2 + 14 &&
        (hit === null || Math.abs(e.clientY - rect.top) < size.h + 40)
      ) {
        return;
      }
    }
    if (hit !== null) {
      pauseAutoAndResume();
      setActive(hit);
    }
  };

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    const hit = hitTest(e.clientX, e.clientY);
    const t = performance.now();
    pending = -1;
    ptr = { id: e.pointerId, index: hit ?? -1, x: e.clientX, y: e.clientY, t, moved: false, kind: e.pointerType, swipe: 0, lastX: e.clientX, lastT: t, v: 0 };
  };

  const finishPointer = (e: PointerEvent, cancelled: boolean) => {
    const a = ptr;
    if (a.id !== e.pointerId) return;
    if (dataStage.hasPointerCapture(e.pointerId)) {
      try {
        dataStage.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    }
    ptr = { ...a, id: -1 };
    if (sp.drag >= 0) {
      sp.drag = -1;
      sp.free = performance.now() + 700;
      startTick();
      return;
    }
    if (a.moved && size.carousel) {
      const dx = e.clientX - a.x;
      const cur = active ?? carouselIndex;
      const dir = Math.abs(dx) > 40 || Math.abs(a.v) > 0.45 ? (dx < 0 ? 1 : -1) : 0;
      ptr.swipe = 0;
      setActive(clamp(cur + dir, 0, n - 1));
      for (let i = 0; i < n; i++) kick(i, clamp(-22 * a.v, -30, 30));
      return;
    }
    if (cancelled || a.moved || a.index < 0) return;
    pauseAutoAndResume();
    if (a.kind !== "mouse" && active !== a.index) setActive(a.index);
    else pending = a.index;
  };

  const onPointerUp = (e: PointerEvent) => finishPointer(e, false);
  const onPointerCancel = (e: PointerEvent) => finishPointer(e, true);

  const onPointerLeave = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || ptr.id >= 0 || size.carousel || openIndex !== null) return;
    if (document.activeElement?.matches("[data-garment]:focus-visible")) return;
    setActive(null);
  };

  const onStageKeyDown = (e: KeyboardEvent) => {
    if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    pauseAutoAndResume();
    const cur = active ?? 0;
    const next = e.key === "Home" ? 0 : e.key === "End" ? n - 1 : clamp(cur + (e.key === "ArrowRight" ? 1 : -1), 0, n - 1);
    carouselIndex = next;
    setActive(next);
    els[next]?.focus({ preventScroll: true });
  };

  dataStage.addEventListener("pointermove", onPointerMove);
  dataStage.addEventListener("pointerdown", onPointerDown);
  dataStage.addEventListener("pointerup", onPointerUp);
  dataStage.addEventListener("pointercancel", onPointerCancel);
  dataStage.addEventListener("pointerleave", onPointerLeave);
  dataStage.addEventListener("keydown", onStageKeyDown);
  cleanups.push(() => {
    dataStage.removeEventListener("pointermove", onPointerMove);
    dataStage.removeEventListener("pointerdown", onPointerDown);
    dataStage.removeEventListener("pointerup", onPointerUp);
    dataStage.removeEventListener("pointercancel", onPointerCancel);
    dataStage.removeEventListener("pointerleave", onPointerLeave);
    dataStage.removeEventListener("keydown", onStageKeyDown);
  });

  /* ---------------- garment button events ---------------- */
  els.forEach((el, i) => {
    const onFocus = () => {
      carouselIndex = i;
      if (ptr.id < 0) {
        pauseAutoAndResume();
        setActive(i);
      }
    };
    el.addEventListener("focus", onFocus);
    cleanups.push(() => el.removeEventListener("focus", onFocus));
  });

  const onStageClick = (e: MouseEvent) => {
    const p = pending;
    pending = -1;
    if (e.detail === 0) {
      const btn = (e.target as Element | null)?.closest?.("[data-garment]") as HTMLElement | null;
      const idx = btn ? els.indexOf(btn) : -1;
      if (idx >= 0) openDetail(idx);
      return;
    }
    if (p >= 0) openDetail(p);
  };
  dataStage.addEventListener("click", onStageClick);
  cleanups.push(() => dataStage.removeEventListener("click", onStageClick));

  /* ---------------- product detail modal ---------------- */
  const startSpin = () => {
    const d = detail;
    if (!d) return;
    if (reduce) {
      d.value = d.target;
      d.spin.style.transform = `rotateY(${d.value}deg)`;
      cancelAnimationFrame(d.raf);
      d.raf = 0;
      return;
    }
    if (d.raf) return;
    const stepSpin = (t: number) => {
      const cur = detail;
      if (!cur) return;
      const dt = cur.last ? Math.min(0.034, (t - cur.last) / 1000) : 1 / 60;
      cur.last = t;
      const acc = -90 * (cur.value - cur.target) - 2 * Math.sqrt(90) * 0.82 * cur.velocity;
      cur.velocity += acc * dt;
      cur.value += cur.velocity * dt;
      cur.spin.style.transform = `rotateY(${cur.value.toFixed(2)}deg)`;
      if (Math.abs(cur.value - cur.target) < 0.05 && Math.abs(cur.velocity) < 0.05) {
        cur.value = cur.target;
        cur.spin.style.transform = `rotateY(${cur.value}deg)`;
        cur.raf = 0;
        cur.last = 0;
        return;
      }
      cur.raf = requestAnimationFrame(stepSpin);
    };
    d.raf = requestAnimationFrame(stepSpin);
  };

  const paintSides = (d: DetailState) => {
    const make = (btn: HTMLButtonElement, side: "front" | "back", label: string) => {
      const on = d.side === side;
      btn.setAttribute("aria-pressed", String(on));
      btn.className = `relative pb-1.5 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring ${
        on ? "text-foreground" : "text-muted-foreground hover:text-foreground"
      }`;
      btn.innerHTML = `${label}<span aria-hidden="true" class="absolute inset-x-0 bottom-0 h-px origin-left bg-foreground transition-transform duration-300 motion-reduce:transition-none ${
        on ? "scale-x-100" : "scale-x-0"
      }"></span>`;
    };
    make(d.frontBtn, "front", "Front");
    make(d.backBtn, "back", "Back");
  };

  const flip = (side: "front" | "back") => {
    const d = detail;
    if (!d) return;
    const base = 360 * Math.round(d.value / 360);
    d.target = base + 180 * (side === "back" ? 1 : 0);
    if (Math.abs(d.target - d.value) > 180) d.target -= 360 * Math.sign(d.target - d.value);
    d.side = side;
    paintSides(d);
    startSpin();
  };

  const onDocKey = (e: KeyboardEvent) => {
    const d = detail;
    if (!d || d.closing) return;
    if (d.root.contains(e.target as Node)) return;
    if (e.key === "Escape") {
      e.preventDefault();
      closeDetail();
    } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      flip(d.side === "front" ? "back" : "front");
    } else if (e.key === "Tab") {
      const first = d.root.querySelector<HTMLButtonElement>("button");
      if (first) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  function closeDetail(): void {
    const d = detail;
    if (!d || d.closing) return;
    d.closing = true;
    document.removeEventListener("keydown", onDocKey, true);
    const backdrop = d.root.querySelector<HTMLElement>("[data-detail-backdrop]");
    const card = d.root.querySelector<HTMLElement>("[data-detail-card]");
    backdrop?.classList.remove("opacity-100");
    backdrop?.classList.add("opacity-0");
    if (card) {
      card.classList.remove("translate-y-0", "opacity-100");
      card.classList.add("translate-y-2", "opacity-0");
    }
    const finish = () => {
      if (detail !== d) return;
      d.openAnim?.cancel();
      d.closeAnim?.cancel();
      cancelAnimationFrame(d.raf);
      d.raf = 0;
      d.root.remove();
      document.body.style.overflow = d.prevOverflow;
      detail = null;
      openIndex = null;
      onModalChange?.(false);
      const idx = d.index;
      els[idx]?.focus({ preventScroll: true });
      kick(idx, (idx % 2 ? 1 : -1) * 44);
      resumeAutoLater();
    };
    const liveRect = els[d.index]?.getBoundingClientRect();
    const stageRect = d.stage.getBoundingClientRect();
    if (reduce || !liveRect || stageRect.width === 0) {
      finish();
      return;
    }
    const s = liveRect.height / stageRect.height;
    const dx = liveRect.left + liveRect.width / 2 - (stageRect.left + stageRect.width / 2);
    const dy = liveRect.top - stageRect.top;
    d.closeAnim = d.stage.animate(
      [
        { transform: "none" },
        { transform: `translate(${0.6 * dx}px, ${0.6 * dy - 30}px) scale(${(s + 1) / 2})`, offset: 0.55 },
        { transform: `translate(${dx}px, ${dy}px) scale(${s})` },
      ],
      { duration: 560, easing: "cubic-bezier(.45,0,.55,1)", fill: "forwards" },
    );
    d.closeAnim.onfinish = finish;
  }

  const mountDetail = (index: number): DetailState => {
    const item = itemAt(index);
    const uid = `rail-detail-${Date.now().toString(36)}`;
    const root = document.createElement("div");
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-labelledby", `${uid}-title`);
    root.setAttribute("data-lenis-prevent", "true");
    root.className = "fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-6 text-foreground";

    const specs = item.specs
      .map(
        ([label, value]) =>
          `<div class="flex items-baseline justify-between gap-4 text-xs"><dt class="uppercase tracking-[0.14em] text-muted-foreground">${label}</dt><dd class="font-medium text-foreground">${value}</dd></div>`,
      )
      .join("");

    root.innerHTML = `
      <div aria-hidden="true" data-detail-backdrop class="absolute inset-0 bg-background/90 backdrop-blur-xl transition-opacity duration-300 motion-reduce:transition-none opacity-0"></div>
      <button type="button" data-detail-close class="absolute right-5 top-5 z-10 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium tracking-wide text-muted-foreground outline-none transition-[opacity,color] duration-300 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none opacity-0">Close${X_ICON}</button>
      <div class="relative grid w-full max-w-5xl items-center gap-10 pt-10 md:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div class="mx-auto flex max-h-full flex-col items-center" style="height: min(62vh, 560px);">
          <div aria-hidden="true" class="w-[3px] shrink-0 rounded-full" style="height: 14%; background: linear-gradient(to right, color-mix(in oklab, var(--color-muted-foreground) 50%, white), var(--color-muted-foreground), color-mix(in oklab, var(--color-muted-foreground) 50%, black));"></div>
          <div data-detail-stage class="relative aspect-[200/310] max-h-full flex-1 origin-top">
            <div data-detail-drag class="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing" style="perspective: 1400px;">
              <div data-detail-spin class="absolute inset-0 [transform-style:preserve-3d]"></div>
            </div>
          </div>
        </div>
        <div data-detail-card class="rail-detail-card flex flex-col gap-5 rounded-[1.25rem] border border-border bg-card/80 p-6 text-center shadow-[0_20px_60px_-20px_rgba(0,0,0,0.5)] backdrop-blur-md transition-[opacity,transform] delay-150 duration-500 motion-reduce:transition-none md:p-7 md:text-left translate-y-2 opacity-0">
          <div class="flex flex-col gap-1.5">
            <p class="rail-detail-count font-mono text-[11px] tracking-[0.2em] text-muted-foreground">${String(index + 1).padStart(2, "0")} / ${n}</p>
            <h3 id="${uid}-title" class="rail-detail-title text-2xl font-medium tracking-tight sm:text-3xl">${item.name}</h3>
          </div>
          <dl class="rail-detail-specs flex flex-col gap-2 border-y border-border py-4">${specs}</dl>
          <div role="group" aria-label="Front / Back" class="rail-detail-sides inline-flex justify-center gap-6 md:justify-start">
            <button type="button" data-side="front"></button>
            <button type="button" data-side="back"></button>
          </div>
          <div data-buy class="rail-detail-buy flex items-center gap-4 justify-between" data-priced="">
            <span class="rail-detail-price text-xl font-semibold tracking-tight">${item.price}</span>
            <button type="button" data-detail-cart class="rail-detail-cart rounded-full bg-foreground px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-background transition-transform duration-200 hover:scale-[1.03] active:scale-[0.97] motion-reduce:transition-none">Add to cart</button>
          </div>
          <button type="button" data-detail-back class="rail-detail-back text-xs text-muted-foreground underline-offset-4 outline-none transition-colors hover:text-foreground hover:underline focus-visible:text-foreground focus-visible:underline">Back to the wall</button>
        </div>
      </div>`;

    const stageEl = root.querySelector<HTMLDivElement>("[data-detail-stage]")!;
    const dragEl = root.querySelector<HTMLDivElement>("[data-detail-drag]")!;
    const spinEl = root.querySelector<HTMLDivElement>("[data-detail-spin]")!;
    const frontBtn = root.querySelector<HTMLButtonElement>('[data-side="front"]')!;
    const backBtn = root.querySelector<HTMLButtonElement>('[data-side="back"]')!;
    const closeBtn = root.querySelector<HTMLButtonElement>("[data-detail-close]")!;
    const backLink = root.querySelector<HTMLButtonElement>("[data-detail-back]")!;
    const cartBtn = root.querySelector<HTMLButtonElement>("[data-detail-cart]")!;
    const buyEl = root.querySelector<HTMLDivElement>("[data-buy]")!;

    // Build the spinning tee faces from the garment markup (hanger graphic + photo cutout)
    const sourceTurn = els[index]?.querySelector<HTMLElement>("[data-turn]");
    const hangerSvg = sourceTurn?.querySelector<SVGElement>("svg");
    (["front", "back"] as const).forEach((side) => {
      const face = document.createElement("div");
      face.className = "absolute inset-0 [backface-visibility:hidden]";
      face.style.setProperty("--garment-color", "var(--color-muted-foreground)");
      face.style.setProperty("--garment-under", "color-mix(in oklab, var(--color-muted-foreground) 58%, black)");
      if (side === "back") face.style.transform = "rotateY(180deg)";
      if (hangerSvg) face.appendChild(hangerSvg.cloneNode(true));
      const img = document.createElement("img");
      img.src = item.img;
      img.alt = side === "front" ? item.name : "";
      img.draggable = false;
      img.className =
        "pointer-events-none absolute inset-x-0 bottom-0 size-auto w-full select-none object-contain object-top top-[8%] h-[92%]";
      face.appendChild(img);
      spinEl.appendChild(face);
    });

    const d: DetailState = {
      root,
      stage: stageEl,
      drag: dragEl,
      spin: spinEl,
      frontBtn,
      backBtn,
      closeBtn,
      index,
      side: "front",
      value: 0,
      target: 0,
      velocity: 0,
      dragging: false,
      startX: 0,
      startAngle: 0,
      raf: 0,
      last: 0,
      closing: false,
      prevOverflow: document.body.style.overflow,
      openAnim: null,
      closeAnim: null,
      onKeyDown: () => undefined,
      onDocKey,
      onDragDown: () => undefined,
      onDragMove: () => undefined,
      onDragUp: () => undefined,
      onDragCancel: () => undefined,
    };
    paintSides(d);

    d.onDragDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const cur = detail;
      if (!cur) return;
      cur.dragging = true;
      cur.startX = e.clientX;
      cur.startAngle = cur.value;
      cancelAnimationFrame(cur.raf);
      cur.raf = 0;
      cur.last = 0;
      try {
        cur.drag.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    };
    d.onDragMove = (e: PointerEvent) => {
      const cur = detail;
      if (!cur || !cur.dragging) return;
      cur.value = clamp(cur.startAngle + (e.clientX - cur.startX) * 0.45, cur.startAngle - 220, cur.startAngle + 220);
      cur.spin.style.transform = `rotateY(${cur.value.toFixed(2)}deg)`;
    };
    d.onDragUp = () => {
      const cur = detail;
      if (!cur || !cur.dragging) return;
      cur.dragging = false;
      const mod = ((cur.value % 360) + 360) % 360;
      flip(mod > 90 && mod < 270 ? "back" : "front");
    };
    d.onDragCancel = () => {
      const cur = detail;
      if (!cur) return;
      cur.dragging = false;
      flip(cur.side);
    };
    d.onKeyDown = (e: KeyboardEvent) => {
      const cur = detail;
      if (!cur || cur.closing) return;
      if (e.key === "Escape") {
        e.preventDefault();
        closeDetail();
        return;
      }
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        flip(cur.side === "front" ? "back" : "front");
        return;
      }
      if (e.key !== "Tab") return;
      const btns = Array.from(cur.root.querySelectorAll<HTMLButtonElement>("button")).filter((b) => !b.disabled);
      const first = btns[0];
      const last = btns[btns.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    root.addEventListener("keydown", d.onKeyDown);
    dragEl.addEventListener("pointerdown", d.onDragDown);
    dragEl.addEventListener("pointermove", d.onDragMove);
    dragEl.addEventListener("pointerup", d.onDragUp);
    dragEl.addEventListener("pointercancel", d.onDragCancel);
    root.querySelector("[data-detail-backdrop]")?.addEventListener("click", closeDetail);
    closeBtn.addEventListener("click", closeDetail);
    backLink.addEventListener("click", closeDetail);
    frontBtn.addEventListener("click", () => flip("front"));
    backBtn.addEventListener("click", () => flip("back"));
    cartBtn.addEventListener("click", () => {
      if (buyEl.parentElement?.querySelector(".fbs-tip-note")) return;
      const note = document.createElement("p");
      note.className = "fbs-tip-note text-xs leading-relaxed text-muted-foreground";
      note.setAttribute("role", "status");
      note.textContent = "The merch store is not connected yet. Join the list and the team will write when the drop opens.";
      buyEl.insertAdjacentElement("afterend", note);
    });

    const sourceEl = els[index];
    const sourceRect = sourceEl?.getBoundingClientRect();
    document.body.appendChild(root);
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onDocKey, true);
    closeBtn.focus({ preventScroll: true });

    if (sourceRect && sourceRect.height > 0 && stageEl) {
      const targetRect = stageEl.getBoundingClientRect();
      if (targetRect.width > 0 && !reduce) {
        d.openAnim = stageEl.animate(
          [
            {
              transform: `translate(${sourceRect.left + sourceRect.width / 2 - (targetRect.left + targetRect.width / 2)}px, ${
                sourceRect.top - targetRect.top
              }px) scale(${sourceRect.height / targetRect.height})`,
            },
            {
              transform: `translate(${
                0.4 * (sourceRect.left + sourceRect.width / 2 - (targetRect.left + targetRect.width / 2))
              }px, ${
                0.4 * (sourceRect.top - targetRect.top) - Math.min(90, 0.25 * Math.abs(sourceRect.top - targetRect.top) + 30)
              }px) scale(${((sourceRect.height / targetRect.height + 1) / 2) * 1.03}) rotate(${
                sourceRect.left + sourceRect.width / 2 - (targetRect.left + targetRect.width / 2) > 0 ? -2.5 : 2.5
              }deg)`,
              offset: 0.5,
            },
            { transform: "none" },
          ],
          { duration: 680, easing: "cubic-bezier(.22,.85,.3,1)" },
        );
      }
    }
    requestAnimationFrame(() => {
      if (detail !== d) return;
      const backdrop = root.querySelector<HTMLElement>("[data-detail-backdrop]");
      backdrop?.classList.remove("opacity-0");
      backdrop?.classList.add("opacity-100");
      closeBtn.classList.remove("opacity-0");
      closeBtn.classList.add("opacity-100");
      const card = root.querySelector<HTMLElement>("[data-detail-card]");
      card?.classList.remove("translate-y-2", "opacity-0");
      card?.classList.add("translate-y-0", "opacity-100");
    });
    return d;
  };

  function openDetail(index: number): void {
    if (detail) return;
    stopAuto();
    setActive(index);
    openIndex = index;
    onModalChange?.(true);
    detail = mountDetail(index);
  }

  const destroyDetail = () => {
    const d = detail;
    if (!d) return;
    detail = null;
    document.removeEventListener("keydown", d.onDocKey, true);
    d.openAnim?.cancel();
    d.closeAnim?.cancel();
    cancelAnimationFrame(d.raf);
    d.root.remove();
    document.body.style.overflow = d.prevOverflow;
    openIndex = null;
    onModalChange?.(false);
  };

  /* ---------------- boot ---------------- */
  const ro = new ResizeObserver((entries) => {
    const entry = entries[0];
    if (entry) setSize(entry.contentRect.width);
  });
  ro.observe(dataStage);
  setSize(dataStage.clientWidth);

  // Decode the tee cutouts ahead of the rail reveal so no image decodes during scroll.
  const railImgs = Array.from(new Set(els.flatMap((el) => Array.from(el.querySelectorAll<HTMLImageElement>("img")))));
  const warmRail = () => {
    railImgs.forEach((img) => {
      const p = img.decode?.();
      if (p) p.catch(() => undefined);
    });
  };
  warmRail();
  cleanups.push(() => {
    ro.disconnect();
    cancelAnimationFrame(sp.raf);
    window.clearTimeout(autoTimer);
    window.clearTimeout(resumeTimer);
    destroyDetail();
  });

  // Intro swing kick, staggered after mount
  if (!reduce) {
    const timers = els.map((_, i) => window.setTimeout(() => kick(i, 46 - 2.5 * i), 120 + 55 * i));
    cleanups.push(() => timers.forEach((t) => window.clearTimeout(t)));
  }
}
