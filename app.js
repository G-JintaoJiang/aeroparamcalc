const GAMMA = 1.4;
const R = 287.05287;
const G0 = 9.80665;
const T0 = 288.15;
const P0 = 101325;
const RHO0 = 1.225;
const FT_TO_M = 0.3048;

const fmt = (value, digits = 8) => {
  if (!Number.isFinite(value)) return "无有效结果";
  if (Math.abs(value) >= 100000 || (Math.abs(value) > 0 && Math.abs(value) < 0.0001)) {
    return value.toExponential(6);
  }
  return Number(value.toPrecision(digits)).toString();
};

const byId = (id) => document.getElementById(id);

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab, .panel").forEach((el) => el.classList.remove("active"));
    tab.classList.add("active");
    byId(tab.dataset.tab).classList.add("active");
  });
});

document.querySelectorAll(".topbar-inner, .tabs, .panel").forEach((el) => el.classList.add("reveal"));
if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("revealed");
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));
} else {
  document.querySelectorAll(".reveal").forEach((el) => el.classList.add("revealed"));
}

let calcExpr = "";
let angleMode = "deg";
const calcDisplay = byId("calcDisplay");
const calcCopyStatus = byId("calcCopyStatus");
const copyCalcBtn = byId("copyCalcBtn");

const calcTokens = { pi: "pi", e: "e", square: "^2", cube: "^3" };

function factorial(value) {
  if (!Number.isFinite(value) || value < 0 || Math.floor(value) !== value) return NaN;
  if (value > 170) return Infinity;
  let out = 1;
  for (let i = 2; i <= value; i++) out *= i;
  return out;
}

function trigInput(value) {
  return angleMode === "deg" ? value * Math.PI / 180 : value;
}

function trigOutput(value) {
  return angleMode === "deg" ? value * 180 / Math.PI : value;
}

function balanceParentheses(expr) {
  let depth = 0;
  for (const char of expr) {
    if (char === "(") depth++;
    if (char === ")") depth = Math.max(0, depth - 1);
  }
  return expr + ")".repeat(depth);
}

function evaluateExpression(expr) {
  const scope = {
    sin: (x) => Math.sin(trigInput(x)),
    cos: (x) => Math.cos(trigInput(x)),
    tan: (x) => Math.tan(trigInput(x)),
    asin: (x) => trigOutput(Math.asin(x)),
    acos: (x) => trigOutput(Math.acos(x)),
    atan: (x) => trigOutput(Math.atan(x)),
    log: Math.log10,
    ln: Math.log,
    sqrt: Math.sqrt,
    abs: Math.abs,
    exp: Math.exp,
    deg: (x) => x * 180 / Math.PI,
    rad: (x) => x * Math.PI / 180,
    fact: factorial,
    pi: Math.PI,
    e: Math.E
  };
  let jsExpr = balanceParentheses(expr).replace(/\^/g, "**");
  if (!/^[\d+\-*/%.(),\sA-Za-z_*]+$/.test(jsExpr)) throw new Error("bad expression");
  jsExpr = jsExpr.replace(/\b(sin|cos|tan|asin|acos|atan|log|ln|sqrt|abs|exp|deg|rad|fact|pi|e)\b/g, "scope.$1");
  return Function("scope", `"use strict"; return (${jsExpr})`)(scope);
}

function handleCalcKey(key) {
  if (key === "clear") calcExpr = "";
  else if (key === "back") calcExpr = calcExpr.slice(0, -1);
  else if (key === "angleMode") {
    angleMode = angleMode === "deg" ? "rad" : "deg";
    byId("angleModeBtn").textContent = angleMode.toUpperCase();
    return;
  } else if (key === "=") {
    try {
      calcExpr = String(evaluateExpression(calcExpr));
    } catch {
      calcExpr = "错误";
    }
  } else {
    if (calcExpr === "错误") calcExpr = "";
    calcExpr += calcTokens[key] || key;
  }
  calcDisplay.textContent = calcExpr || "0";
}

function pulseCalcButton(button) {
  if (!button) return;
  button.classList.remove("calc-key-hit");
  void button.offsetWidth;
  button.classList.add("calc-key-hit");
}

function findCalcButton(key) {
  const escaped = window.CSS?.escape ? CSS.escape(key) : key.replace(/"/g, '\\"');
  return document.querySelector(`[data-calc="${escaped}"]`);
}

document.querySelectorAll("[data-calc]").forEach((button) => {
  button.addEventListener("click", () => {
    pulseCalcButton(button);
    handleCalcKey(button.dataset.calc);
  });
});

copyCalcBtn.addEventListener("click", async () => {
  const text = calcDisplay.textContent.trim();
  try {
    await navigator.clipboard.writeText(text);
    calcCopyStatus.textContent = `已复制：${text}`;
  } catch {
    calcCopyStatus.textContent = "复制失败，请手动选中文本复制";
  }
});

document.addEventListener("keydown", (event) => {
  if (event.target.matches("input, select, textarea")) return;
  const keyMap = { Enter: "=", Backspace: "back", Escape: "clear" };
  const key = keyMap[event.key] || event.key;
  if (/^[\d+\-*/%.()^]$/.test(key) || ["=", "back", "clear"].includes(key)) {
    event.preventDefault();
    pulseCalcButton(findCalcButton(key));
    handleCalcKey(key);
  }
});

function renderStatus(element, text, isWarning = false) {
  element.textContent = text;
  element.classList.toggle("status-warn", isWarning);
}

const unitCategories = [
  {
    name: "长度",
    baseLabel: "米",
    units: [["米", 1, "m"], ["千米", 1000, "km"], ["厘米", 0.01, "cm"], ["毫米", 0.001, "mm"], ["英寸", 0.0254, "in"], ["英尺", 0.3048, "ft"], ["英里", 1609.344, "mile"], ["海里", 1852, "n mile"]]
  },
  {
    name: "质量",
    baseLabel: "千克",
    units: [["千克", 1, "kg"], ["克", 0.001, "g"], ["毫克", 1e-6, "mg"], ["吨", 1000, "t"], ["磅", 0.45359237, "lb"], ["盎司", 0.028349523125, "oz"]]
  },
  {
    name: "压强",
    baseLabel: "帕斯卡",
    units: [["帕斯卡", 1, "Pa"], ["千帕", 1000, "kPa"], ["兆帕", 1e6, "MPa"], ["标准大气压", 101325, "atm"], ["bar", 100000, "bar"], ["psi", 6894.757293, "psi"]]
  },
  {
    name: "力",
    baseLabel: "牛",
    units: [["牛", 1, "N"], ["千牛", 1000, "kN"], ["千克力", 9.80665, "kgf"], ["克力", 0.00980665, "gf"], ["磅力", 4.448221615, "lbf"]]
  },
  {
    name: "角度",
    baseLabel: "弧度",
    units: [["弧度", 1, "rad"], ["度", Math.PI / 180, "deg"], ["圈", 2 * Math.PI, "rev"], ["角分", Math.PI / 10800, "arcmin"], ["角秒", Math.PI / 648000, "arcsec"]]
  },
  {
    name: "体积",
    baseLabel: "立方米",
    units: [["立方米", 1, "m3"], ["升", 0.001, "L"], ["毫升", 1e-6, "mL"], ["立方厘米", 1e-6, "cm3"], ["立方英尺", 0.028316846592, "ft3"], ["立方英寸", 0.000016387064, "in3"]]
  },
  {
    name: "能量",
    baseLabel: "焦耳",
    units: [["焦耳", 1, "J"], ["千焦", 1000, "kJ"], ["千瓦时", 3.6e6, "kWh"], ["卡", 4.184, "cal"], ["千卡", 4184, "kcal"]]
  },
  {
    name: "面积",
    baseLabel: "平方米",
    units: [["平方米", 1, "m2"], ["平方厘米", 0.0001, "cm2"], ["平方毫米", 1e-6, "mm2"], ["平方英尺", 0.09290304, "ft2"], ["平方英寸", 0.00064516, "in2"]]
  },
  {
    name: "速度",
    baseLabel: "米/秒",
    units: [["米/秒", 1, "m/s"], ["千米/时", 1 / 3.6, "km/h"], ["节", 0.514444444, "kt"], ["英里/时", 0.44704, "mph"], ["英尺/秒", 0.3048, "ft/s"]]
  },
  {
    name: "密度",
    baseLabel: "千克/立方米",
    units: [["千克/立方米", 1, "kg/m3"], ["克/立方厘米", 1000, "g/cm3"], ["磅/立方英尺", 16.01846337, "lb/ft3"]]
  },
  {
    name: "功率",
    baseLabel: "瓦",
    units: [["瓦", 1, "W"], ["千瓦", 1000, "kW"], ["马力", 735.49875, "PS"], ["英尺磅力/秒", 1.355817948, "ft*lbf/s"]]
  },
  {
    name: "时间",
    baseLabel: "秒",
    units: [["秒", 1, "s"], ["分钟", 60, "min"], ["小时", 3600, "h"], ["天", 86400, "d"], ["周", 604800, "wk"], ["年", 31557600, "yr"]]
  },
  {
    name: "温度",
    baseLabel: "开尔文",
    temp: true,
    units: [["开尔文", "K"], ["摄氏度", "degC"], ["华氏度", "degF"]]
  }
];

let activeUnitCategory = unitCategories[0].name;
let unitSyncing = false;

function tempToK(value, unit) {
  if (unit === "摄氏度") return value + 273.15;
  if (unit === "华氏度") return (value - 32) * 5 / 9 + 273.15;
  return value;
}

function tempFromK(value, unit) {
  if (unit === "摄氏度") return value - 273.15;
  if (unit === "华氏度") return (value - 273.15) * 9 / 5 + 32;
  return value;
}

function unitToBase(category, value, unitName) {
  if (category.temp) return tempToK(value, unitName);
  return value * category.units.find(([name]) => name === unitName)[1];
}

function unitFromBase(category, baseValue, unitName) {
  if (category.temp) return tempFromK(baseValue, unitName);
  return baseValue / category.units.find(([name]) => name === unitName)[1];
}

function unitSymbol(category, unitName) {
  return category.units.find(([name]) => name === unitName)?.[2] || "";
}

function renderUnitCategories() {
  const list = byId("unitCategoryList");
  list.replaceChildren();
  unitCategories.forEach((category) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `unit-category ${category.name === activeUnitCategory ? "active" : ""}`;
    button.textContent = category.name;
    button.addEventListener("click", () => {
      activeUnitCategory = category.name;
      renderUnitCategories();
      renderUnitBoard();
    });
    list.append(button);
  });
}

function renderUnitBoard() {
  const board = byId("unitBoard");
  const category = unitCategories.find((item) => item.name === activeUnitCategory);
  const names = category.units.map(([name]) => name);
  const baseValue = category.temp ? tempToK(1, category.baseLabel) : category.units.find(([name]) => name === category.baseLabel)[1];
  board.replaceChildren();

  const header = document.createElement("div");
  header.className = "unit-board-head";
  header.innerHTML = `<h2>${category.name}</h2><span>基准：${category.baseLabel} = 1</span>`;
  board.append(header);

  const grid = document.createElement("div");
  grid.className = "unit-input-grid";
  names.forEach((name) => {
    const label = document.createElement("label");
    label.className = "unit-input-card";
    const input = document.createElement("input");
    input.type = "number";
    input.step = "any";
    input.dataset.unit = name;
    input.value = fmt(unitFromBase(category, baseValue, name), 10);
    input.addEventListener("input", () => syncUnitInputs(category, input));
    const title = document.createElement("span");
    const symbol = unitSymbol(category, name);
    title.textContent = symbol ? `${name} (${symbol})` : name;
    label.append(title, input);
    grid.append(label);
  });
  board.append(grid);
}

function syncUnitInputs(category, sourceInput) {
  if (unitSyncing) return;
  const value = Number(sourceInput.value);
  if (!Number.isFinite(value)) return;
  const baseValue = unitToBase(category, value, sourceInput.dataset.unit);
  unitSyncing = true;
  document.querySelectorAll("#unitBoard input[data-unit]").forEach((input) => {
    if (input !== sourceInput) input.value = fmt(unitFromBase(category, baseValue, input.dataset.unit), 10);
  });
  unitSyncing = false;
}

function atmosphere(altM) {
  const h = Math.max(-5000, Math.min(86000, altM));
  if (h <= 11000) {
    const lapse = -0.0065;
    const t = T0 + lapse * h;
    const p = P0 * Math.pow(t / T0, -G0 / (lapse * R));
    return { t, p, rho: p / (R * t) };
  }
  const t11 = 216.65;
  const p11 = 22632.040095;
  const p = p11 * Math.exp(-G0 * (h - 11000) / (R * t11));
  return { t: t11, p, rho: p / (R * t11) };
}

function speedToMps(value, unit) {
  return value * ({ mps: 1, kph: 1 / 3.6, kt: 0.514444444 }[unit] || 1);
}

function impactPressureFromMach(p, mach) {
  return p * (Math.pow(1 + (GAMMA - 1) / 2 * mach * mach, GAMMA / (GAMMA - 1)) - 1);
}

function machFromImpactPressure(p, qc) {
  return Math.sqrt((2 / (GAMMA - 1)) * (Math.pow(qc / p + 1, (GAMMA - 1) / GAMMA) - 1));
}

function totalFromStatic(ts, ps, mach) {
  const factor = 1 + (GAMMA - 1) / 2 * mach * mach;
  return { tt: ts * factor, pt: ps * Math.pow(factor, GAMMA / (GAMMA - 1)) };
}

function staticFromTotal(tt, pt, mach) {
  const factor = 1 + (GAMMA - 1) / 2 * mach * mach;
  return { ts: tt / factor, ps: pt / Math.pow(factor, GAMMA / (GAMMA - 1)) };
}

let altitudeSyncing = false;
let stateSyncing = false;
let lastStateEdited = "static";

function syncAltitude(source) {
  if (altitudeSyncing) return;
  altitudeSyncing = true;
  const altM = byId("altitudeM");
  const altFt = byId("altitudeFt");
  if (source === "m") altFt.value = fmt(Number(altM.value) / FT_TO_M, 8);
  else altM.value = fmt(Number(altFt.value) * FT_TO_M, 8);
  altitudeSyncing = false;
  updateAero();
}

function updateSpeedUnitOptions() {
  const type = byId("speedType").value;
  const speedUnit = byId("speedUnit");
  const previous = speedUnit.value || "mps";
  speedUnit.replaceChildren();
  if (type === "mach") {
    speedUnit.disabled = true;
    speedUnit.add(new Option("", ""));
    return;
  }
  speedUnit.disabled = false;
  [["mps", "m/s"], ["kph", "km/h"], ["kt", "kt"]].forEach(([value, text]) => speedUnit.add(new Option(text, value)));
  if ([...speedUnit.options].some((option) => option.value === previous)) speedUnit.value = previous;
}

function updateAero() {
  const altM = Number(byId("altitudeM").value);
  const atm = atmosphere(altM);
  const soundSpeed = Math.sqrt(GAMMA * R * atm.t);
  const value = Number(byId("speedValue").value);
  const type = byId("speedType").value;
  let mach = 0;

  if (type === "mach") mach = value;
  if (type === "tas") mach = speedToMps(value, byId("speedUnit").value) / soundSpeed;
  if (type === "eas") mach = speedToMps(value, byId("speedUnit").value) / Math.sqrt(GAMMA * P0 / RHO0) / Math.sqrt(atm.p / P0);
  if (type === "cas") mach = machFromImpactPressure(atm.p, impactPressureFromMach(P0, speedToMps(value, byId("speedUnit").value) / Math.sqrt(GAMMA * P0 / RHO0)));

  const tas = mach * soundSpeed;
  const eas = tas * Math.sqrt(atm.rho / RHO0);
  const qc = impactPressureFromMach(atm.p, mach);
  const cas = Math.sqrt(GAMMA * P0 / RHO0) * machFromImpactPressure(P0, qc);
  const rows = [
    ["高度", `${fmt(altM)} m / ${fmt(altM / FT_TO_M)} ft`],
    ["静温 Ts", `${fmt(atm.t)} K / ${fmt(atm.t - 273.15)} C`],
    ["静压 Ps", `${fmt(atm.p)} Pa`],
    ["密度", `${fmt(atm.rho)} kg/m3`],
    ["声速", `${fmt(soundSpeed)} m/s`],
    ["马赫数", fmt(mach)],
    ["TAS", `${fmt(tas)} m/s / ${fmt(tas / 0.514444444)} kt`],
    ["EAS", `${fmt(eas)} m/s / ${fmt(eas / 0.514444444)} kt`],
    ["CAS", `${fmt(cas)} m/s / ${fmt(cas / 0.514444444)} kt`]
  ];
  byId("aeroResults").innerHTML = rows.map(([k, v]) => `<div class="metric"><span>${k}</span><strong>${v}</strong></div>`).join("");
  syncStateFromAero(atm, mach);
}

function syncStateFromAero(atm, mach) {
  if (stateSyncing) return;
  stateSyncing = true;
  byId("stateMach").value = fmt(mach, 8);
  byId("staticTemp").value = fmt(atm.t, 8);
  byId("staticPress").value = fmt(atm.p, 8);
  const total = totalFromStatic(atm.t, atm.p, mach);
  byId("totalTemp").value = fmt(total.tt, 8);
  byId("totalPress").value = fmt(total.pt, 8);
  stateSyncing = false;
  updateStateFlow();
}

function updateStateFlow(source = lastStateEdited) {
  if (stateSyncing) return;
  const mach = Number(byId("stateMach").value);
  const area = Number(byId("flowArea").value);
  let ts;
  let ps;
  let tt;
  let pt;

  stateSyncing = true;
  if (source !== "total") {
    ts = Number(byId("staticTemp").value);
    ps = Number(byId("staticPress").value);
    ({ tt, pt } = totalFromStatic(ts, ps, mach));
    byId("totalTemp").value = fmt(tt, 8);
    byId("totalPress").value = fmt(pt, 8);
  } else {
    tt = Number(byId("totalTemp").value);
    pt = Number(byId("totalPress").value);
    ({ ts, ps } = staticFromTotal(tt, pt, mach));
    byId("staticTemp").value = fmt(ts, 8);
    byId("staticPress").value = fmt(ps, 8);
  }
  stateSyncing = false;

  const soundSpeed = Math.sqrt(GAMMA * R * ts);
  const velocity = mach * soundSpeed;
  const rho = ps / (R * ts);
  const mdot = rho * velocity * area;
  byId("flowArea").title = `质量流量 m_dot = ${fmt(mdot)} kg/s`;
  const rows = [
    ["质量流量", `${fmt(mdot)} kg/s`],
    ["流速", `${fmt(velocity)} m/s`]
  ];
  byId("flowResults").innerHTML = rows.map(([k, value]) => `<div class="metric"><span>${k}</span><strong>${value}</strong></div>`).join("");
}

function layerSum(first, ratio, layers) {
  if (Math.abs(ratio - 1) < 1e-10) return first * layers;
  return first * (Math.pow(ratio, layers) - 1) / (ratio - 1);
}

function renderLayerPreview(first, ratio, layers) {
  const preview = byId("blPreview");
  const details = byId("blDetails");
  preview.replaceChildren();
  if (![first, ratio, layers].every(Number.isFinite) || first <= 0 || ratio <= 0 || layers <= 0) {
    details.textContent = "-";
    return;
  }
  const count = Math.max(1, Math.min(30, Math.round(layers)));
  const values = Array.from({ length: count }, (_, index) => first * Math.pow(ratio, index));
  const max = Math.max(...values);
  values.forEach((value) => {
    const bar = document.createElement("span");
    bar.className = "layer-bar";
    bar.style.height = `${Math.max(5, 76 * value / max)}px`;
    bar.title = fmt(value, 10);
    preview.append(bar);
  });
  const last = first * Math.pow(ratio, Math.max(0, layers - 1));
  details.textContent = `首层 ${fmt(first, 10)}，末层 ${fmt(last, 10)}，显示 ${count} 层`;
}

function solveBoundary() {
  const ids = ["blTotal", "blFirst", "blRatio", "blLayers"];
  const vals = Object.fromEntries(ids.map((id) => [id, byId(id).value === "" ? null : Number(byId(id).value)]));
  const missing = ids.filter((id) => vals[id] === null);
  const out = byId("blResult");
  const clearPreview = () => renderLayerPreview(NaN, NaN, NaN);
  if (missing.length !== 1) {
    renderStatus(out, "请只留空一个参数", true);
    clearPreview();
    return;
  }
  const known = Object.entries(vals).filter(([, value]) => value !== null).map(([, value]) => value);
  if (known.some((value) => !Number.isFinite(value) || value <= 0)) {
    renderStatus(out, "已填写参数必须为正数", true);
    clearPreview();
    return;
  }

  const miss = missing[0];
  let result = NaN;
  if (miss === "blTotal") result = layerSum(vals.blFirst, vals.blRatio, vals.blLayers);
  if (miss === "blFirst") result = vals.blTotal / layerSum(1, vals.blRatio, vals.blLayers);
  if (miss === "blLayers") {
    result = Math.abs(vals.blRatio - 1) < 1e-10
      ? vals.blTotal / vals.blFirst
      : Math.log(vals.blTotal * (vals.blRatio - 1) / vals.blFirst + 1) / Math.log(vals.blRatio);
  }
  if (miss === "blRatio") {
    const uniform = vals.blFirst * vals.blLayers;
    if (Math.abs(vals.blTotal - uniform) < 1e-10) result = 1;
    else {
      let lo = vals.blTotal > uniform ? 1 : 0.000001;
      let hi = vals.blTotal > uniform ? 10 : 1;
      while (vals.blTotal > uniform && layerSum(vals.blFirst, hi, vals.blLayers) < vals.blTotal && hi < 1e6) hi *= 2;
      for (let i = 0; i < 100; i++) {
        const mid = (lo + hi) / 2;
        if (layerSum(vals.blFirst, mid, vals.blLayers) < vals.blTotal) lo = mid;
        else hi = mid;
      }
      result = (lo + hi) / 2;
    }
  }

  const labels = { blTotal: "边界层总厚度", blFirst: "第一层厚度", blRatio: "增长率", blLayers: "总层数" };
  if (!Number.isFinite(result) || result <= 0) {
    renderStatus(out, "当前参数无有效解", true);
    clearPreview();
    return;
  }
  vals[miss] = result;
  renderStatus(out, `${labels[miss]} = ${fmt(result, 10)}`);
  renderLayerPreview(vals.blFirst, vals.blRatio, vals.blLayers);
}

renderUnitCategories();
renderUnitBoard();
updateSpeedUnitOptions();
updateAero();
updateStateFlow();
solveBoundary();

byId("altitudeM").addEventListener("input", () => syncAltitude("m"));
byId("altitudeFt").addEventListener("input", () => syncAltitude("ft"));
byId("speedType").addEventListener("input", () => {
  updateSpeedUnitOptions();
  updateAero();
});
["speedValue", "speedUnit"].forEach((id) => byId(id).addEventListener("input", updateAero));
["stateMach", "staticTemp", "staticPress"].forEach((id) => byId(id).addEventListener("input", () => {
  lastStateEdited = "static";
  updateStateFlow("static");
}));
["totalTemp", "totalPress"].forEach((id) => byId(id).addEventListener("input", () => {
  lastStateEdited = "total";
  updateStateFlow("total");
}));
byId("flowArea").addEventListener("input", () => updateStateFlow(lastStateEdited));
["blTotal", "blFirst", "blRatio", "blLayers"].forEach((id) => byId(id).addEventListener("input", solveBoundary));
