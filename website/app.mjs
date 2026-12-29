import { evaluate } from "./domain.mjs";
const el = (id) => document.getElementById(id);
const svgNS = "http://www.w3.org/2000/svg";
const names = {
  range: "Range",
  mean_grid: "Mean-grid",
  nominal: "Nominal PL",
  deterministic: "Deterministic",
  all_display: "All-display",
  direct: "Direct MNL",
  manual: "Your catalog",
};
const concentrations = [0.25, 0.5, 0.75, 1, 1.5, 2, 3];
let data,
  marketIndex = 0,
  capacity = 2,
  alpha = 1,
  policy = "range",
  offered = [],
  timer = null,
  noteContext;
const sessionValues = new Map();
const storage = {
  get(key, fallback = "") {
    if (sessionValues.has(key)) return sessionValues.get(key);
    try {
      return localStorage.getItem(key) ?? fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    sessionValues.set(key, value);
    try {
      localStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  },
};
function availability(ready) {
  document
    .querySelectorAll("#desk button,#desk select,#desk input")
    .forEach((node) => (node.disabled = !ready));
}
function sweepLabel() {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  el("sweep").textContent = reduced ? "Next concentration" : "Sweep α";
  el("sweep").disabled = !data || (reduced && alpha === concentrations.at(-1));
  if (reduced) el("sweep").removeAttribute("aria-pressed");
  else el("sweep").setAttribute("aria-pressed", "false");
}

const market = () => data.cohort.markets[marketIndex];
const current = () =>
  data.cases.find((c) => c.market === market().id && c.K === capacity);
const noteKey = () => `shortlist-range-note-${market().id}-${capacity}`;
function status(text) {
  el("status").textContent = text;
}
function stop() {
  clearInterval(timer);
  timer = null;
  sweepLabel();
}
function svg(name, attrs, text) {
  const n = document.createElementNS(svgNS, name);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  if (text !== undefined) n.textContent = text;
  return n;
}
function contentWidth(node) {
  const style = getComputedStyle(node);
  return Math.max(
    200,
    Math.floor(
      node.getBoundingClientRect().width -
        parseFloat(style.borderLeftWidth) -
        parseFloat(style.borderRightWidth) -
        parseFloat(style.paddingLeft) -
        parseFloat(style.paddingRight),
    ),
  );
}
function drawSummary() {
  const plot = el("summary-plot"),
    width = contentWidth(plot.parentElement),
    left = 100,
    right = width - 12;
  plot.setAttribute("viewBox", `0 0 ${width} 110`);
  plot.style.width = width + "px";
  plot.replaceChildren();
  for (const [label, y] of [
    ["Range", 17],
    ["Mean-grid", 61],
  ])
    plot.append(
      svg("text", { x: 0, y: y + 5 }, label),
      svg("path", { d: `M${left} ${y}H${right}`, class: "stem" }),
      svg("circle", { cx: right, cy: y, r: 6, class: "dot" }),
    );
  plot.append(
    svg("text", { x: right, y: 100, "text-anchor": "end" }, "0.51977% each"),
  );
}
function clearFigure(node) {
  for (const child of [...node.children])
    if (!["title", "desc"].includes(child.tagName)) child.remove();
}
function loadPolicy(value) {
  policy = value;
  offered = [...current().policies[value]];
  render();
}
function buildProducts() {
  el("products").replaceChildren();
  for (let i = 0; i < 7; i++) {
    const row = document.createElement("div");
    row.className = "product";
    const label = document.createElement("label"),
      box = document.createElement("input"),
      text = document.createElement("span"),
      value = document.createElement("span");
    box.type = "checkbox";
    box.id = "product-" + i;
    box.setAttribute("aria-label", "Include product " + (i + 1));
    text.textContent = "Product " + (i + 1);
    value.id = "value-" + i;
    box.onchange = () => {
      stop();
      if (box.checked && offered.length >= 5) {
        box.checked = false;
        status(
          "Catalog limit is five. Remove a product before adding another.",
        );
        return;
      }
      offered = box.checked
        ? [...offered, i].sort((a, b) => a - b)
        : offered.filter((j) => j !== i);
      policy = "manual";
      render();
      status(
        "Your catalog recalculated locally; saved policy choices are unchanged.",
      );
    };
    label.append(box, text);
    row.append(label, value);
    el("products").append(row);
  }
}
function render() {
  if (!data) return;
  const m = market(),
    c = current(),
    result = evaluate(m, offered, capacity, alpha),
    ai = c.alphas.indexOf(alpha),
    oracle = c.oracle[ai];
  el("market").value = String(marketIndex);
  el("catalog-count").textContent = offered.length + " / 5 selected";
  el("choice-label").textContent =
    names[policy] +
    (policy === "manual"
      ? " · browser calculation"
      : " · saved selection-grid choice");
  document
    .querySelectorAll("[data-policy]")
    .forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.policy === policy)),
    );
  document
    .querySelectorAll("[data-k]")
    .forEach((b) =>
      b.setAttribute("aria-pressed", String(Number(b.dataset.k) === capacity)),
    );
  document
    .querySelectorAll("[data-alpha]")
    .forEach((b) =>
      b.setAttribute("aria-pressed", String(Number(b.dataset.alpha) === alpha)),
    );
  for (let i = 0; i < 7; i++) {
    el("product-" + i).checked = offered.includes(i);
    el("value-" + i).textContent = m.revenues[i] + " units";
  }
  el("revenue").textContent = result.revenue.toFixed(4);
  el("oracle").textContent = oracle.toFixed(4);
  el("regret").textContent =
    (100 * Math.max(0, 1 - result.revenue / oracle)).toFixed(3) + "%";
  el("note-preview").textContent =
    storage.get(noteKey()) ||
    "No review note saved for this market and capacity.";
  const plot = el("exposure-plot");
  clearFigure(plot);
  const plotWidth = Math.max(200, contentWidth(plot.parentElement)),
    plotLeft = 45,
    plotRight = plotWidth - 25;
  plot.setAttribute("viewBox", `0 0 ${plotWidth} 400`);
  plot.style.width = plotWidth + "px";
  for (const tick of [0, 0.5, 1]) {
    const x = plotLeft + (plotRight - plotLeft) * tick;
    plot.append(
      svg("line", { x1: x, x2: x, y1: 25, y2: 345, class: "axis" }),
      svg("text", { x, y: 375, "text-anchor": "middle" }, tick * 100 + "%"),
    );
  }
  for (let i = 0; i < 7; i++) {
    const y = 45 + i * 44;
    plot.append(svg("text", { x: 3, y: y + 11 }, "P" + (i + 1)));
    plot.append(
      svg("rect", {
        x: plotLeft,
        y,
        width: (plotRight - plotLeft) * result.exposure[0][i],
        height: 10,
        rx: 2,
        class: "bar-a",
      }),
    );
    plot.append(
      svg("rect", {
        x: plotLeft,
        y: y + 15,
        width: (plotRight - plotLeft) * result.exposure[1][i],
        height: 10,
        rx: 2,
        class: "bar-b",
      }),
    );
  }
  el("input-rows").replaceChildren();
  for (let i = 0; i < 7; i++) {
    const row = document.createElement("tr");
    [
      "P" + (i + 1),
      m.revenues[i],
      m.customer_weights[0][i],
      m.customer_weights[1][i],
      m.ranking_scores[0][i],
      m.ranking_scores[1][i],
      (100 * result.exposure[0][i]).toFixed(2) + "%",
      (100 * result.exposure[1][i]).toFixed(2) + "%",
    ].forEach((v, j) => {
      const cell = document.createElement(j === 0 ? "th" : "td");
      if (j === 0) cell.scope = "row";
      cell.textContent = String(v);
      row.append(cell);
    });
    el("input-rows").append(row);
  }
  const curve = el("curve");
  clearFigure(curve);
  const curveWidth = Math.max(200, contentWidth(curve.parentElement)),
    curveLeft = 45,
    curveRight = curveWidth - 25;
  curve.setAttribute("viewBox", `0 0 ${curveWidth} 270`);
  curve.style.width = curveWidth + "px";
  const maximum = Math.max(...c.oracle) * 1.1,
    x = (a) => curveLeft + ((curveRight - curveLeft) * (a - 0.25)) / 2.75,
    y = (v) => 210 - (175 * v) / maximum;
  for (const value of [0, maximum / 2, maximum])
    curve.append(
      svg("line", {
        x1: curveLeft,
        x2: curveRight,
        y1: y(value),
        y2: y(value),
        class: "axis",
      }),
      svg(
        "text",
        { x: curveLeft - 8, y: y(value) + 5, "text-anchor": "end" },
        value.toFixed(1),
      ),
    );
  for (const a of [0.25, 1, 2, 3])
    curve.append(
      svg("text", { x: x(a), y: 242, "text-anchor": "middle" }, String(a)),
    );
  el("curve-rows").replaceChildren();
  for (const a of concentrations) {
    const row = document.createElement("tr");
    [
      String(a),
      evaluate(m, offered, capacity, a).revenue.toFixed(4),
      c.oracle[c.alphas.indexOf(a)].toFixed(4),
    ].forEach((value, i) => {
      const cell = document.createElement(i === 0 ? "th" : "td");
      if (i === 0) cell.scope = "row";
      cell.textContent = value;
      row.append(cell);
    });
    el("curve-rows").append(row);
  }
  const chosen = concentrations.map((a) => [
      x(a),
      y(evaluate(m, offered, capacity, a).revenue),
    ]),
    best = concentrations.map((a) => [x(a), y(c.oracle[c.alphas.indexOf(a)])]);
  const path = (points) =>
    points.map(([a, b], i) => (i ? "L" : "M") + a + " " + b).join(" ");
  curve.append(
    svg("path", { d: path(best), class: "oracle-line" }),
    svg("path", { d: path(chosen), class: "curve-line" }),
  );
  for (const [a, b] of chosen)
    curve.append(svg("circle", { cx: a, cy: b, r: 3, class: "dot" }));
  if (!timer) sweepLabel();
}
async function load() {
  stop();
  data = null;
  availability(false);
  el("desk").hidden = true;
  el("retry").hidden = true;
  el("loading").textContent = "Loading the checked markets…";
  try {
    const r = await fetch("study.json", { cache: "no-cache" });
    if (!r.ok) throw Error("HTTP " + r.status);
    const next = await r.json();
    if (
      next.cohort.markets.length !== 32 ||
      next.cases.length !== 96 ||
      !next.summary.complete ||
      !next.reproduction.complete ||
      !next.cases.every(
        (c) => c.oracle.length === 7 && c.oracle.every(Number.isFinite),
      )
    )
      throw Error("Study shape mismatch");
    data = next;
    el("market").replaceChildren();
    data.cohort.markets.forEach((m, i) => {
      const o = document.createElement("option");
      o.value = String(i);
      o.textContent = m.id + " · seven products";
      el("market").append(o);
    });
    el("alphas").replaceChildren();
    for (const a of concentrations) {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.alpha = String(a);
      b.textContent = String(a);
      b.setAttribute(
        "aria-label",
        "Concentration " +
          a +
          (data.cohort.selection_alpha.includes(a)
            ? ", selection grid"
            : ", held-out grid"),
      );
      b.onclick = () => {
        stop();
        alpha = a;
        render();
        status("Concentration changed; the selected catalog stays fixed.");
      };
      el("alphas").append(b);
    }
    buildProducts();
    el("desk").hidden = false;
    availability(true);
    loadPolicy("range");
    el("loading").textContent =
      "32 authored markets checked in two executions. Catalog edits below recalculate the mathematical model locally.";
  } catch (error) {
    data = null;
    availability(false);
    el("loading").textContent =
      "Saved study unavailable (" +
      error.message +
      "). The calculator and export are unavailable; study notes remain readable.";
    el("retry").hidden = false;
  }
}
el("retry").onclick = load;
el("market").onchange = (e) => {
  stop();
  marketIndex = Number(e.target.value);
  loadPolicy(policy === "manual" ? "range" : policy);
  status("Loaded market " + market().id + ".");
};
document.querySelectorAll("[data-policy]").forEach(
  (b) =>
    (b.onclick = () => {
      stop();
      loadPolicy(b.dataset.policy);
      status(names[policy] + " saved catalog loaded.");
    }),
);
document.querySelectorAll("[data-k]").forEach(
  (b) =>
    (b.onclick = () => {
      stop();
      capacity = Number(b.dataset.k);
      loadPolicy(policy === "manual" ? "range" : policy);
      status("Shortlist capacity changed to " + capacity + ".");
    }),
);
el("sweep").onclick = () => {
  if (!data) return;
  if (timer) {
    stop();
    return;
  }
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const i = concentrations.indexOf(alpha);
    if (i < concentrations.length - 1) {
      alpha = concentrations[i + 1];
      render();
      status(
        "Next concentration shown without animation; the selected catalog stays fixed.",
      );
    }
    return;
  }
  alpha = concentrations[0];
  render();
  el("sweep").textContent = "Stop sweep";
  el("sweep").setAttribute("aria-pressed", "true");
  timer = setInterval(() => {
    const i = concentrations.indexOf(alpha);
    if (i === concentrations.length - 1) {
      stop();
      status("Seven-concentration sweep completed.");
      return;
    }
    alpha = concentrations[i + 1];
    render();
  }, 900);
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});
new IntersectionObserver((entries) => {
  if (!entries[0].isIntersecting) stop();
}).observe(el("workbench"));
matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", stop);
el("edit").onclick = () => {
  if (!data) return;
  stop();
  el("editor").returnValue = "cancel";
  noteContext = noteKey();
  el("editor-context").textContent = market().id + " / shortlist " + capacity;
  el("note").value = storage.get(noteContext);
  el("editor").showModal();
};
el("editor").addEventListener("close", () => {
  if (el("editor").returnValue === "save") {
    const ok = storage.set(noteContext, el("note").value);
    render();
    status(
      ok
        ? "Review note saved in this browser."
        : "Note kept in this tab. Export the receipt before closing or reloading; browser storage is unavailable.",
    );
  }
});
el("export").onclick = () => {
  if (!data) return;
  stop();
  const result = evaluate(market(), offered, capacity, alpha),
    c = current(),
    reference = c.oracle[c.alphas.indexOf(alpha)];
  const receipt = {
    schema: "shortlist-range-v1",
    provenance: data.cohort.provenance,
    market: market(),
    capacity,
    alpha,
    policy,
    catalog: offered,
    expected_revenue: result.revenue,
    exposure: result.exposure,
    grid_oracle_revenue: reference,
    relative_regret: Math.max(0, 1 - result.revenue / reference),
    cohort_sha256: data.cohort_sha256,
    protocol_commit: data.protocol_commit,
    note: storage.get(noteKey()),
    limits: data.summary.limits,
    execution:
      "Local mathematical calculator, not empirical customer or assistant data",
    created_at: new Date().toISOString(),
  };
  const url = URL.createObjectURL(
      new Blob([JSON.stringify(receipt, null, 2) + "\n"], {
        type: "application/json",
      }),
    ),
    link = document.createElement("a");
  link.href = url;
  link.download = `shortlist-range-${market().id}-k${capacity}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  status("Decision receipt export requested.");
};
function preference(id, cls, key) {
  const enabled = storage.get(key) === "true";
  document.body.classList.toggle(cls, enabled);
  el(id).setAttribute("aria-pressed", String(enabled));
  if (id === "theme") el(id).textContent = "Dark view";
  el(id).onclick = () => {
    const value = document.body.classList.toggle(cls);
    storage.set(key, String(value));
    el(id).setAttribute("aria-pressed", String(value));
    if (id === "theme") el(id).textContent = "Dark view";
  };
}
preference("theme", "dark", "shortlist-range-dark");
preference("text-size", "larger", "shortlist-range-larger");
load();

new ResizeObserver(() => {
  if (data && !el("desk").hidden) render();
}).observe(el("exposure-plot").parentElement);
new ResizeObserver(() => {
  if (data && !el("desk").hidden) render();
}).observe(el("curve").parentElement);

new ResizeObserver(drawSummary).observe(el("summary-plot").parentElement);
drawSummary();
