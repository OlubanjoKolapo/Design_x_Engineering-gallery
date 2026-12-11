/**
 * Block World 2D: a line chart with fading pixel columns beneath it. Drag or hover to read a point.
 * No dependencies. Draws on a canvas inside the element you give it; colours come from CSS variables.
 *
 *   const chart = pixelChart(el, [12, 14, 13, 18], { label: "Visits per week", format: (v) => `${v}k` });
 *   chart.update(newData);  chart.destroy();
 */

                                 
                                                                              
                
                  
                                                                      
                
                                                                    
                           
     
                                                                                      
                                                                                                       
     
                                                                                 
                                                          
                                           
                                                                     
                                                                            
  

const NOISE = Array.from({ length: 1024 }, (_, i) => {
  let h = 2166136261 ^ i;
  h = Math.imul(h ^ (h >>> 13), 1597334677);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
});

function rgb(colour        , el             ) {
  const probe = document.createElement("span");
  probe.style.color = colour;
  el.appendChild(probe);
  const c = getComputedStyle(probe).color;
  probe.remove();
  return (c.match(/[\d.]+/g) ?? ["0", "0", "0"]).slice(0, 3).join(",");
}

export function pixelChart(el             , data          , options                   ) {
  const o = options;
  const height = o.height ?? 220;
  el.classList.add("bw-chart");
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", o.label);
  el.style.height = `${height}px`;
  const canvas = document.createElement("canvas");
  const tip = document.createElement("span");
  tip.className = "bw-chart-tip";
  tip.hidden = true;
  el.append(canvas, tip);
  const g = canvas.getContext("2d") ;

  let values = data.slice();
  let shown           = [];
  let goal           = [];
  let hover                = null;
  let w = 0;
  let raf = 0;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let lo = 0;
  let hi = 1;

  const css = getComputedStyle(el);
  const pick = (key                                    , fallback        ) => o.colours?.[key] ?? (css.getPropertyValue(`--bw-chart-${key}`).trim() || fallback);
  let colours = { line: "", pixel: "", rule: "", ring: "" };
  const readColours = () => {
    colours = { line: pick("line", "#3346d3"), pixel: rgb(pick("pixel", "#3346d3"), el), rule: pick("rule", "rgba(0,0,0,.08)"), ring: pick("ring", "#ffffff") };
  };

  const scale = () => {
    const all = o.baseline == null ? values : [...values, o.baseline];
    lo = Math.min(...all);
    hi = Math.max(...all);
    if (hi - lo < 1e-9) (lo -= 1), (hi += 1);
    goal = values.map((v) => (v - lo) / (hi - lo));
    if (still.matches || shown.length !== goal.length) shown = still.matches ? goal.slice() : goal.map(() => 0);
  };

  function draw() {
    let moving = false;
    for (let i = 0; i < shown.length; i++) {
      const d = goal[i] - shown[i];
      if (Math.abs(d) > 0.0008) (shown[i] += d * 0.16), (moving = true);
      else shown[i] = goal[i];
    }
    const cell = o.cell ?? (w < 520 ? 7 : 10);
    const size = cell - 2;
    const top = 18;
    const floor = Math.round(height * 0.16);
    const inset = 8;
    const n = shown.length;
    const X = (i        ) => (i / Math.max(1, n - 1)) * (w - inset);
    const Y = (v        ) => top + (1 - v) * (height - top - floor);
    g.clearRect(0, 0, w, height);
    if (n < 2) return;
    const cut = hover == null ? Infinity : X(hover);

    g.fillStyle = colours.rule;
    for (let x = cell * 4 - 1; x < w; x += cell * 4) g.fillRect(x, top, 1, height - top);

    // Pixels under the line: bright near it, fading towards the floor.
    for (let k = 0, cols = Math.ceil(w / cell); k < cols; k++) {
      const x = k * cell;
      const at = Math.min(n - 1, ((x + size / 2) / (w - inset)) * (n - 1));
      const i0 = Math.floor(at);
      const v = shown[i0] + ((shown[i0 + 1] ?? shown[i0]) - shown[i0]) * (at - i0);
      const y0 = Y(v) + 5;
      const depth = height - y0;
      const dim = x > cut ? 0.3 : 1;
      for (let y = Math.ceil(y0 / cell) * cell; y < height; y += cell) {
        const fade = 1 - (y - y0) / depth;
        const a = Math.pow(fade, 1.7) * (0.22 + 0.78 * NOISE[(k * 37 + (y / cell) * 101) % 1024]) * dim;
        if (a < 0.03) continue;
        g.fillStyle = `rgba(${colours.pixel},${a.toFixed(3)})`;
        g.fillRect(x, y, size, size);
      }
    }

    if (o.baseline != null) {
      g.strokeStyle = colours.line;
      g.globalAlpha = 0.45;
      g.setLineDash([2, 4]);
      g.lineWidth = 1;
      g.beginPath();
      const by = Y((o.baseline - lo) / (hi - lo));
      g.moveTo(0, by);
      g.lineTo(w, by);
      g.stroke();
      g.setLineDash([]);
      g.globalAlpha = 1;
    }

    const trace = (from        , to        , alpha        ) => {
      g.globalAlpha = alpha;
      g.strokeStyle = colours.line;
      g.lineWidth = 2.25;
      g.lineJoin = "round";
      g.beginPath();
      for (let i = from; i <= to; i++) (i === from ? g.moveTo(X(i), Y(shown[i])) : g.lineTo(X(i), Y(shown[i])));
      g.stroke();
      g.globalAlpha = 1;
    };
    const end = n - 1;
    trace(0, hover ?? end, 1);
    if (hover != null && hover < end) trace(hover, end, 0.35);

    // The marker is a turned square, like the blocks.
    const m = hover ?? end;
    if (hover != null) {
      g.fillStyle = colours.line;
      g.globalAlpha = 0.35;
      g.fillRect(X(m) - 0.5, 0, 1, height);
      g.globalAlpha = 1;
    }
    g.save();
    g.translate(X(m), Y(shown[m]));
    g.rotate(Math.PI / 4);
    g.fillStyle = colours.ring;
    g.fillRect(-7, -7, 14, 14);
    g.fillStyle = colours.line;
    g.fillRect(-4.5, -4.5, 9, 9);
    g.restore();
    raf = moving ? requestAnimationFrame(draw) : 0;
  }
  const redraw = () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(draw);
  };

  const resize = () => {
    w = Math.round(el.getBoundingClientRect().width);
    const ratio = Math.min(2, devicePixelRatio || 1);
    canvas.width = w * ratio;
    canvas.height = height * ratio;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${height}px`;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    redraw();
  };

  const setHover = (i               ) => {
    if (i === hover) return;
    hover = i;
    o.onScrub?.(i);
    if (i == null || !o.format) tip.hidden = true;
    else {
      tip.hidden = false;
      tip.textContent = typeof o.format === "function" ? o.format(values[i], i) : new Intl.NumberFormat(undefined, o.format).format(values[i]);
      tip.style.left = `${Math.min(w - 48, Math.max(48, (i / Math.max(1, values.length - 1)) * (w - 8)))}px`;
    }
    redraw();
  };
  const at = (clientX        ) => {
    const r = el.getBoundingClientRect();
    setHover(Math.round(Math.min(1, Math.max(0, (clientX - r.left) / (r.width - 8))) * (values.length - 1)));
  };
  const onMove = (e              ) => at(e.clientX);
  const onLeave = () => setHover(null);
  const onUp = (e              ) => e.pointerType !== "mouse" && setHover(null);
  el.addEventListener("pointermove", onMove);
  el.addEventListener("pointerdown", onMove);
  el.addEventListener("pointerleave", onLeave);
  el.addEventListener("pointercancel", onLeave);
  el.addEventListener("pointerup", onUp);
  const ro = new ResizeObserver(resize);
  ro.observe(el);

  readColours();
  scale();
  resize();

  return {
    update(next          ) {
      values = next.slice();
      scale();
      redraw();
    },
    /** Read the --bw-* colours again, e.g. after a theme change. */
    restyle() {
      readColours();
      redraw();
    },
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerdown", onMove);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("pointercancel", onLeave);
      el.removeEventListener("pointerup", onUp);
      canvas.remove();
      tip.remove();
    },
  };
}
