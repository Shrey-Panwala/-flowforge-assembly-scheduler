const el = (id) => document.getElementById(id);
const on = (node, evt, fn) => node.addEventListener(evt, fn);

function buildMatrixTable(container, rows, cols, getValue, onChange) {
  const tbl = document.createElement('table');
  const thead = document.createElement('thead');
  const thr = document.createElement('tr');
  thr.appendChild(document.createElement('th'));
  for (let c = 0; c < cols; c += 1) {
    const th = document.createElement('th');
    th.textContent = `S${c + 1}`;
    thr.appendChild(th);
  }
  thead.appendChild(thr);
  tbl.appendChild(thead);

  const tbody = document.createElement('tbody');
  for (let r = 0; r < rows; r += 1) {
    const tr = document.createElement('tr');
    const th = document.createElement('th');
    th.textContent = `L${r + 1}`;
    tr.appendChild(th);
    for (let c = 0; c < cols; c += 1) {
      const td = document.createElement('td');
      const input = document.createElement('input');
      input.type = 'number';
      input.value = getValue(r, c);
      input.addEventListener('input', () => {
        let v = Number(input.value);
        if (!Number.isFinite(v) || v < 0) v = 0;
        onChange(r, c, v);
      });
      td.appendChild(input);
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
  tbl.appendChild(tbody);
  container.replaceChildren(tbl);
}

function buildSquareTable(container, size, getValue, onChange) {
  const tbl = document.createElement('table');
  const thead = document.createElement('thead');
  const thr = document.createElement('tr');
  thr.appendChild(document.createElement('th'));
  for (let c = 0; c < size; c += 1) {
    const th = document.createElement('th');
    th.textContent = `to L${c + 1}`;
    thr.appendChild(th);
  }
  thead.appendChild(thr);
  tbl.appendChild(thead);

  const tbody = document.createElement('tbody');
  for (let r = 0; r < size; r += 1) {
    const tr = document.createElement('tr');
    const th = document.createElement('th');
    th.textContent = `from L${r + 1}`;
    tr.appendChild(th);
    for (let c = 0; c < size; c += 1) {
      const td = document.createElement('td');
      const input = document.createElement('input');
      input.type = 'number';
      input.value = getValue(r, c);
      input.addEventListener('input', () => {
        let v = Number(input.value);
        if (!Number.isFinite(v) || v < 0) v = 0;
        onChange(r, c, v);
      });
      td.appendChild(input);
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
  tbl.appendChild(tbody);
  container.replaceChildren(tbl);
}

function makeDefaultState() {
  const numLines = Number(el('numLines').value);
  const numStations = Number(el('numStations').value);
  const processTimes = Array.from({ length: numLines }, () => Array.from({ length: numStations }, () => 5));
  const entryTimes = new Array(numLines).fill(2);
  const exitTimes = new Array(numLines).fill(2);
  const transferTimes = Array.from({ length: numLines }, (_, r) => Array.from({ length: numLines }, (_, c) => (r === c ? 0 : 1)));
  return { numLines, numStations, processTimes, entryTimes, exitTimes, transferTimes };
}

let state = makeDefaultState();
let lastResult = null;
let anim = { timer: null, step: 0 };
let viz = { width: null };

function ensureDimensions() {
  const lines = Number(el('numLines').value);
  const stations = Number(el('numStations').value);
  if (state.numLines !== lines) {
    const newPT = Array.from({ length: lines }, (_, r) => state.processTimes[r]?.slice(0, Math.max(stations, 1)) || Array.from({ length: stations }, () => 5));
    const newEntry = Array.from({ length: lines }, (_, r) => state.entryTimes[r] ?? 2);
    const newExit = Array.from({ length: lines }, (_, r) => state.exitTimes[r] ?? 2);
    const newTT = Array.from({ length: lines }, (_, r) => Array.from({ length: lines }, (_, c) => (r === c ? 0 : (state.transferTimes[r]?.[c] ?? 1))));
    state.processTimes = newPT;
    state.entryTimes = newEntry;
    state.exitTimes = newExit;
    state.transferTimes = newTT;
    state.numLines = lines;
  }
  if (state.numStations !== stations) {
    for (let r = 0; r < state.numLines; r += 1) {
      if (state.processTimes[r].length > stations) state.processTimes[r] = state.processTimes[r].slice(0, stations);
      else while (state.processTimes[r].length < stations) state.processTimes[r].push(5);
    }
    state.numStations = stations;
  }
}

function syncTables() {
  buildMatrixTable(el('processTimes'), state.numLines, state.numStations, (r, c) => state.processTimes[r][c], (r, c, v) => {
    state.processTimes[r][c] = Number.isFinite(v) && v >= 0 ? v : 0;
    if (el('autoRecompute').checked) debouncedCompute();
  });
  el('entryTimes').value = state.entryTimes.join(',');
  el('exitTimes').value = state.exitTimes.join(',');
  buildSquareTable(el('transferTimes'), state.numLines, (r, c) => state.transferTimes[r][c], (r, c, v) => {
    state.transferTimes[r][c] = Number.isFinite(v) && v >= 0 ? v : 0;
    if (el('autoRecompute').checked) debouncedCompute();
  });
}

function parseArrayInput(s, expected) {
  const arr = s.split(',').map((x) => Number(x.trim())).filter((x) => Number.isFinite(x));
  if (arr.length !== expected) return null;
  return arr.map(v => (v < 0 ? 0 : v));
}

function randomize() {
  for (let r = 0; r < state.numLines; r += 1) {
    for (let c = 0; c < state.numStations; c += 1) {
      state.processTimes[r][c] = 1 + Math.floor(Math.random() * 9);
    }
  }
  for (let r = 0; r < state.numLines; r += 1) {
    for (let c = 0; c < state.numLines; c += 1) {
      state.transferTimes[r][c] = (r === c) ? 0 : (Math.random() < 0.5 ? 1 : 2);
    }
  }
  state.entryTimes = state.entryTimes.map(() => 1 + Math.floor(Math.random() * 4));
  state.exitTimes = state.exitTimes.map(() => 1 + Math.floor(Math.random() * 4));
  syncTables();
}

function computeScheduleLocal({ numLines, numStations, processTimes, entryTimes, exitTimes, transferTimes }) {
  const dp = Array.from({ length: numLines }, () => Array(numStations).fill(Infinity));
  const parent = Array.from({ length: numLines }, () => Array(numStations).fill(-1));
  for (let i = 0; i < numLines; i += 1) {
    dp[i][0] = (entryTimes[i] || 0) + (processTimes[i][0] || 0);
  }
  for (let j = 1; j < numStations; j += 1) {
    for (let i = 0; i < numLines; i += 1) {
      let best = Infinity;
      let prev = -1;
      for (let p = 0; p < numLines; p += 1) {
        const transfer = p === i ? 0 : (transferTimes[p]?.[i] ?? Infinity);
        const cand = dp[p][j - 1] + transfer + (processTimes[i][j] || 0);
        if (cand < best) { best = cand; prev = p; }
      }
      dp[i][j] = best;
      parent[i][j] = prev;
    }
  }
  let bestFinal = Infinity;
  let bestLine = -1;
  const last = numStations - 1;
  for (let i = 0; i < numLines; i += 1) {
    const total = dp[i][last] + (exitTimes[i] || 0);
    if (total < bestFinal) { bestFinal = total; bestLine = i; }
  }
  const path = Array(numStations).fill(-1);
  let cur = bestLine;
  for (let j = last; j >= 0; j -= 1) { path[j] = cur; cur = parent[cur][j]; }
  const cumulative = [];
  const increments = [];
  let running = (entryTimes[path[0]] || 0) + (processTimes[path[0]][0] || 0);
  cumulative.push(running);
  for (let j = 1; j < numStations; j += 1) {
    const a = path[j - 1];
    const b = path[j];
    const transfer = a === b ? 0 : (transferTimes[a]?.[b] ?? 0);
    const inc = transfer + (processTimes[b][j] || 0);
    increments.push(inc);
    running += inc;
    cumulative.push(running);
  }
  const exitAdded = bestFinal - running;
  const bottlenecks = increments
    .map((inc, idx) => ({ station: idx + 1, line: path[idx + 1], increment: inc }))
    .sort((x, y) => y.increment - x.increment)
    .slice(0, 3);
  return { bestTime: bestFinal, bestFinalLine: bestLine, dp, parent, path, cumulative, increments, exitAdded, bottlenecks };
}

function compute() {
  ensureDimensions();
  const entry = parseArrayInput(el('entryTimes').value, state.numLines);
  const exit = parseArrayInput(el('exitTimes').value, state.numLines);
  if (!entry || !exit) { alert('Entry/Exit times must have exactly numLines values'); return; }
  state.entryTimes = entry;
  state.exitTimes = exit;
  viz.width = null;
  const data = computeScheduleLocal({
    numLines: state.numLines,
    numStations: state.numStations,
    processTimes: state.processTimes,
    entryTimes: state.entryTimes,
    exitTimes: state.exitTimes,
    transferTimes: state.transferTimes
  });
  renderResults(data);
  drawViz(data);
  drawDpTable(data);
  drawBottlenecks(data);
  drawKpis(data);
  drawContribution(data);
  lastResult = data;
}

let computeTimer = null;
function debouncedCompute() {
  clearTimeout(computeTimer);
  computeTimer = setTimeout(compute, 250);
}

function renderResults(data) {
  const { bestTime, bestFinalLine, bottlenecks } = data;
  el('results').innerHTML = `<div><strong>Min time:</strong> ${bestTime} &nbsp; <strong>Final line:</strong> L${bestFinalLine + 1}</div>
  <div><strong>Bottlenecks:</strong> ${bottlenecks.map(b => `S${b.station + 1} on L${(b.line ?? 0) + 1} (+${b.increment})`).join(', ')}</div>`;
}

function drawViz(data) {
  const svg = el('viz');
  const container = svg.parentElement;
  const prevScroll = container.scrollLeft;
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  const rows = state.numLines;
  const cols = state.numStations;
  const margin = { left: 50, right: 30, top: 30, bottom: 30 };
  const availableW = container.getBoundingClientRect().width || 800;
  const minXStepBase = 150;
  const tempW = Math.max(availableW, cols * minXStepBase);
  viz.width = tempW;
  const W = viz.width;
  const scale = availableW / W;
  const minYStepPixel = 60;
  const yStepLogical = minYStepPixel / Math.min(1, scale);
  const gridH = (rows - 1) * yStepLogical || 200;
  const H = margin.top + margin.bottom + gridH;
  const gridW = W - margin.left - margin.right;
  const xStep = gridW / (cols - 1 || 1);
  const yStep = gridH / (rows - 1 || 1);
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('width', '100%');
  svg.setAttribute('height', 'auto');

  function coord(c, r) {
    return [margin.left + c * xStep, margin.top + r * yStep];
  }

  for (let c = 0; c < cols; c += 1) {
    const [x1, y1] = coord(c, 0);
    const [x2, y2] = coord(c, rows - 1);
    const gl = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    gl.setAttribute('x1', x1);
    gl.setAttribute('y1', y1 - 12);
    gl.setAttribute('x2', x2);
    gl.setAttribute('y2', y2 + 12);
    gl.setAttribute('stroke', '#e5e7eb');
    gl.setAttribute('stroke-width', '1');
    gl.setAttribute('stroke-dasharray', '2 6');
    svg.appendChild(gl);
    const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    label.setAttribute('x', x1);
    label.setAttribute('y', margin.top - 6);
    label.setAttribute('text-anchor', 'middle');
    label.setAttribute('font-size', '11');
    label.setAttribute('fill', '#6b7280');
    label.textContent = `S${c + 1}`;
    svg.appendChild(label);
  }

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const [x, y] = coord(c, r);
      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('cx', x);
      circle.setAttribute('cy', y);
      circle.setAttribute('r', 8);
      circle.setAttribute('fill', '#e5e7eb');
      svg.appendChild(circle);
    }
  }

  const path = data.path;
  let d = '';
  for (let c = 1; c < cols; c += 1) {
    const r1 = path[c - 1];
    const r2 = path[c];
    const [x1, y1] = coord(c - 1, r1);
    const [x2, y2] = coord(c, r2);
    if (c === 1) d += `M ${x1} ${y1} `;
    d += `L ${x2} ${y2} `;
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', x1);
    line.setAttribute('y1', y1);
    line.setAttribute('x2', x2);
    line.setAttribute('y2', y2);
    line.setAttribute('stroke', r1 === r2 ? '#10b981' : '#f59e0b');
    line.setAttribute('stroke-width', r1 === r2 ? '4' : '3');
    if (r1 !== r2) {
      line.setAttribute('stroke-dasharray', '6 6');
      const dashAnim = document.createElementNS('http://www.w3.org/2000/svg', 'animate');
      dashAnim.setAttribute('attributeName', 'stroke-dashoffset');
      dashAnim.setAttribute('from', '0');
      dashAnim.setAttribute('to', '12');
      dashAnim.setAttribute('dur', '1.2s');
      dashAnim.setAttribute('repeatCount', 'indefinite');
      line.appendChild(dashAnim);
    } else {
      const widthAnim = document.createElementNS('http://www.w3.org/2000/svg', 'animate');
      widthAnim.setAttribute('attributeName', 'stroke-width');
      widthAnim.setAttribute('values', '4;5;4');
      widthAnim.setAttribute('dur', '1.2s');
      widthAnim.setAttribute('repeatCount', 'indefinite');
      line.appendChild(widthAnim);
    }
    svg.appendChild(line);
  }
  if (d) {
    const animPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    animPath.setAttribute('id', 'animPath');
    animPath.setAttribute('d', d.trim());
    animPath.setAttribute('fill', 'none');
    animPath.setAttribute('stroke', 'transparent');
    svg.appendChild(animPath);
  }

  for (let c = 0; c < cols; c += 1) {
    const r = path[c];
    const [x, y] = coord(c, r);
    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.setAttribute('cx', x);
    circle.setAttribute('cy', y);
    circle.setAttribute('r', 9);
    circle.setAttribute('fill', '#10b981');
    svg.appendChild(circle);
    const halo = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    halo.setAttribute('cx', x);
    halo.setAttribute('cy', y);
    halo.setAttribute('r', 12);
    halo.setAttribute('fill', 'none');
    halo.setAttribute('stroke', 'rgba(16,185,129,0.6)');
    halo.setAttribute('stroke-width', '2');
    const pulse = document.createElementNS('http://www.w3.org/2000/svg', 'animate');
    pulse.setAttribute('attributeName', 'r');
    pulse.setAttribute('values', '10;16;10');
    pulse.setAttribute('dur', '1.4s');
    pulse.setAttribute('repeatCount', 'indefinite');
    halo.appendChild(pulse);
    svg.appendChild(halo);
  }
  container.scrollLeft = prevScroll;
}

function drawDpTable(data) {
  const container = el('dpTable');
  const tbl = document.createElement('table');
  const thead = document.createElement('thead');
  const thr = document.createElement('tr');
  thr.appendChild(document.createElement('th'));
  for (let c = 0; c < state.numStations; c += 1) {
    const th = document.createElement('th');
    th.textContent = `S${c + 1}`;
    thr.appendChild(th);
  }
  thead.appendChild(thr);
  tbl.appendChild(thead);
  const tbody = document.createElement('tbody');
  let minV = Infinity, maxV = -Infinity;
  for (let r = 0; r < state.numLines; r += 1) {
    for (let c = 0; c < state.numStations; c += 1) {
      minV = Math.min(minV, data.dp[r][c]);
      maxV = Math.max(maxV, data.dp[r][c]);
    }
  }
  function heatColor(v) {
    if (!isFinite(v) || maxV === minV) return '#ffffff';
    const t = (v - minV) / (maxV - minV);
    const r = Math.round(255 * t);
    const g = Math.round(255 * (1 - t));
    return `rgba(${r},${g},128,0.25)`;
  }
  for (let r = 0; r < state.numLines; r += 1) {
    const tr = document.createElement('tr');
    const th = document.createElement('th');
    th.textContent = `L${r + 1}`;
    tr.appendChild(th);
    for (let c = 0; c < state.numStations; c += 1) {
      const td = document.createElement('td');
      td.textContent = data.dp[r][c];
      td.style.background = heatColor(data.dp[r][c]);
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
  tbl.appendChild(tbody);
  container.replaceChildren(tbl);
}

function drawBottlenecks(data) {
  const container = el('bottleneckBars');
  container.replaceChildren();
  if (!data.increments?.length) return;
  const maxInc = Math.max(...data.increments);
  for (let i = 0; i < data.increments.length; i += 1) {
    const wrap = document.createElement('div');
    wrap.className = 'bar';
    const fill = document.createElement('span');
    fill.style.width = `${(data.increments[i] / (maxInc || 1)) * 100}%`;
    fill.style.transition = 'width 400ms ease';
    wrap.appendChild(fill);
    const label = document.createElement('div');
    label.className = 'muted';
    label.style.fontSize = '12px';
    label.textContent = `S${i + 2} (+${data.increments[i]})`;
    container.appendChild(label);
    container.appendChild(wrap);
  }
}

// Add pauseAnimation function
function pauseAnimation() {
  if (anim.timer) {
    cancelAnimationFrame(anim.timer);
    anim.timer = null;
    const svg = el('viz');
    const runner = svg.querySelector('#runner');
    if (runner) {
      const [x0, y0] = [Number(runner.getAttribute('cx')), Number(runner.getAttribute('cy'))];
      runner.setAttribute('cx', x0); // Retain current position
      runner.setAttribute('cy', y0);
    }
  }
}

// Update playAnimation to handle speed changes dynamically
function playAnimation() {
  if (!lastResult) return;
  drawViz(lastResult); // Ensure the viz reflects the full computed path
  const svg = el('viz');
  const container = svg.parentElement;
  const W = viz.width;
  const rows = state.numLines;
  const cols = state.numStations;
  const margin = { left: 50, right: 30, top: 30, bottom: 30 };
  const availableW = container.getBoundingClientRect().width || 800;
  const scale = availableW / W;
  const minYStepPixel = 60;
  const yStepLogical = minYStepPixel / Math.min(1, scale);
  const gridH = (rows - 1) * yStepLogical || 200;
  const H = margin.top + margin.bottom + gridH;
  const gridW = W - margin.left - margin.right;
  const xStep = gridW / (cols - 1 || 1);
  const yStep = gridH / (rows - 1 || 1);
  const coord = (c, r) => [margin.left + c * xStep, margin.top + r * yStep];

  const pts = lastResult.path.map((line, c) => coord(c, line));

  const existing = svg.querySelector('#runner');
  if (existing) existing.remove();
  const runner = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  runner.setAttribute('id', 'runner');
  runner.setAttribute('r', '10');
  runner.setAttribute('fill', '#10b981');
  runner.setAttribute('stroke', 'rgba(16,185,129,0.5)');
  runner.setAttribute('stroke-width', '6');
  svg.appendChild(runner);

  const pulse = document.createElementNS('http://www.w3.org/2000/svg', 'animate');
  pulse.setAttribute('attributeName', 'r');
  pulse.setAttribute('values', '8;12;8');
  pulse.setAttribute('dur', '1s');
  pulse.setAttribute('repeatCount', 'indefinite');
  runner.appendChild(pulse);

  let seg = 0;
  let segStart = performance.now();
  const start = () => {
    const [x0, y0] = pts[0];
    runner.setAttribute('cx', x0);
    runner.setAttribute('cy', y0);
  };
  start();

  const tick = (t) => {
    const perSeg = Math.max(200, Number(el('speed').value)); // Update speed dynamically
    const [x0, y0] = pts[seg];
    const [x1, y1] = pts[Math.min(seg + 1, pts.length - 1)];
    const elapsed = t - segStart;
    const p = Math.min(1, elapsed / perSeg);
    const x = x0 + (x1 - x0) * p;
    const y = y0 + (y1 - y0) * p;
    runner.setAttribute('cx', x);
    runner.setAttribute('cy', y);
    if (p >= 1) {
      seg += 1;
      segStart = t;
      if (seg >= pts.length - 1) {
        anim.timer = null;
        start(); // Reset to start for continuous loop
        return;
      }
    }
    anim.timer = requestAnimationFrame(tick);
  };
  if (anim.timer) cancelAnimationFrame(anim.timer);
  anim.timer = requestAnimationFrame(tick);

  // Add event listener to update animation speed when slider changes
  on(el('speed'), 'input', () => {
    if (anim.timer) {
      pauseAnimation();
      playAnimation(); // Restart with new speed
    }
  });
}

function stepAnimation() {
  if (!lastResult) return;
  pauseAnimation();
  const currentStep = Math.min((anim.step || 0) + 1, state.numStations);
  const lastLine = lastResult.path[currentStep - 1] || 0;
  const partialPath = lastResult.path.slice(0, currentStep).concat(Array(state.numStations - currentStep).fill(lastLine));
  drawViz({ path: partialPath });
  anim.step = currentStep;
}

function exportCsv() {
  const rows = [];
  rows.push(['numLines', state.numLines]);
  rows.push(['numStations', state.numStations]);
  rows.push([]);
  rows.push(['EntryTimes', ...state.entryTimes]);
  rows.push(['ExitTimes', ...state.exitTimes]);
  rows.push([]);
  rows.push(['ProcessTimes']);
  for (let r = 0; r < state.numLines; r += 1) {
    rows.push([`L${r + 1}`, ...state.processTimes[r]]);
  }
  rows.push([]);
  rows.push(['TransferTimes']);
  for (let r = 0; r < state.numLines; r += 1) {
    rows.push([`from L${r + 1}`, ...state.transferTimes[r]]);
  }
  const csv = rows.map(r => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'assembly_schedule.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Ensure DOM is ready before adding event listeners
document.addEventListener('DOMContentLoaded', () => {
  syncTables();
  drawViz({ path: Array.from({ length: state.numStations }, () => 0) });

  on(el('darkMode'), 'change', () => {
    if (el('darkMode').checked) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  });

  // Initialize dark mode based on checkbox state
  if (el('darkMode').checked) {
    document.documentElement.classList.add('dark');
  }

  on(el('resize'), 'click', () => {
    ensureDimensions();
    syncTables();
    if (el('autoRecompute').checked) debouncedCompute();
  });
  on(el('randomize'), 'click', () => { randomize(); if (el('autoRecompute').checked) debouncedCompute(); });
  on(el('compute'), 'click', compute);
  on(el('exportCsv'), 'click', exportCsv);
  on(el('play'), 'click', playAnimation);
  on(el('pause'), 'click', pauseAnimation); // Now functional
  on(el('step'), 'click', stepAnimation);
  on(el('toggleSecond'), 'change', () => { if (lastResult) { drawVizWithOverlays(lastResult); } });
  on(el('toggleBottlenecks'), 'change', () => { if (lastResult) { drawVizWithOverlays(lastResult); } });
  on(el('saveScenario'), 'click', () => {
    const name = prompt('Scenario name?');
    if (!name) return;
    localStorage.setItem('scenario:' + name, serializeState());
    alert('Saved.');
  });
  on(el('loadScenario'), 'click', () => {
    const keys = Object.keys(localStorage).filter(k => k.startsWith('scenario:'));
    if (!keys.length) { alert('No saved scenarios'); return; }
    const name = prompt('Enter scenario name to load:\n' + keys.map(k => k.replace('scenario:', '')).join(', '));
    if (!name) return;
    const data = localStorage.getItem('scenario:' + name);
    if (!data) { alert('Not found'); return; }
    try { deserializeState(data); ensureDimensions(); syncTables(); compute(); } catch { alert('Invalid scenario data'); }
  });
  on(el('resetScenario'), 'click', () => { state = makeDefaultState(); syncTables(); if (el('autoRecompute').checked) debouncedCompute(); });
  on(el('clearScenario'), 'click', () => {
    state.processTimes = Array.from({ length: state.numLines }, () => Array.from({ length: state.numStations }, () => 0));
    state.entryTimes = new Array(state.numLines).fill(0);
    state.exitTimes = new Array(state.numLines).fill(0);
    for (let r = 0; r < state.numLines; r += 1) for (let c = 0; c < state.numLines; c += 1) state.transferTimes[r][c] = r === c ? 0 : 0;
    syncTables();
    if (el('autoRecompute').checked) debouncedCompute();
  });

  document.querySelectorAll('.tab').forEach(t => {
    t.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(x => x.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(x => x.classList.remove('active'));
      t.classList.add('active');
      document.getElementById('tab-' + t.dataset.tab).classList.add('active'); // Corrected from getElementId to getElementById
    });
  });
});

function computeSecondBest(result) {
  const { parent, dp } = result;
  const n = state.numStations;
  const k = state.numLines;
  const last = n - 1;
  const totals = [];
  for (let i = 0; i < k; i += 1) totals.push({ i, v: dp[i][last] + (state.exitTimes[i] || 0) });
  totals.sort((a, b) => a.v - b.v);
  if (totals.length < 2) return null;
  const altFinalLine = totals[1].i;
  const path = Array(n).fill(-1);
  let cur = altFinalLine;
  for (let j = last; j >= 0; j -= 1) { path[j] = cur; cur = parent[cur][j]; }
  return path;
}

function drawVizWithOverlays(result) {
  const showSecond = el('toggleSecond').checked;
  const showB = el('toggleBottlenecks').checked;
  drawViz(result);
  if (!showSecond && !showB) return;
  const svg = el('viz');
  const W = svg.clientWidth || svg.parentElement.clientWidth;
  const H = svg.clientHeight || 420;
  const margin = { left: 40, right: 20, top: 20, bottom: 20 };
  const gridW = W - margin.left - margin.right;
  const gridH = H - margin.top - margin.bottom;
  const cols = state.numStations;
  const rows = state.numLines;
  const xStep = gridW / (cols - 1 || 1);
  const yStep = gridH / (rows - 1 || 1);
  function coord(c, r) { return [margin.left + c * xStep, margin.top + r * yStep]; }
  if (showSecond) {
    const alt = computeSecondBest(result);
    if (alt) {
      for (let c = 1; c < cols; c += 1) {
        const r1 = alt[c - 1];
        const r2 = alt[c];
        const [x1, y1] = coord(c - 1, r1);
        const [x2, y2] = coord(c, r2);
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', x1);
        line.setAttribute('y1', y1);
        line.setAttribute('x2', x2);
        line.setAttribute('y2', y2);
        line.setAttribute('stroke', '#3b82f6');
        line.setAttribute('stroke-width', '2');
        line.setAttribute('stroke-dasharray', '4 4');
        svg.appendChild(line);
      }
    }
  }
  if (showB && result.bottlenecks?.length) {
    result.bottlenecks.forEach(b => {
      const c = b.station + 1;
      if (c < 0 || c >= cols) return;
      const r = result.path[c];
      const [x, y] = coord(c, r);
      const star = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      star.setAttribute('cx', x);
      star.setAttribute('cy', y);
      star.setAttribute('r', 12);
      star.setAttribute('fill', 'none');
      star.setAttribute('stroke', '#ef4444');
      star.setAttribute('stroke-width', '2');
      svg.appendChild(star);
    });
  }
}

function serializeState() {
  return JSON.stringify(state);
}

function deserializeState(text) {
  const next = JSON.parse(text);
  if (!next || !Array.isArray(next.processTimes)) throw new Error('Invalid scenario');
  state = next;
}

function drawContribution(result) {
  const container = el('contribTable');
  if (!container) return;
  const table = document.createElement('table');
  const head = document.createElement('thead');
  head.innerHTML = '<tr><th>Station</th><th>Line</th><th>Process</th><th>Transfer</th><th>Increment</th><th>% of total</th></tr>';
  table.appendChild(head);
  const body = document.createElement('tbody');
  let total = result.bestTime;
  for (let j = 0; j < state.numStations; j += 1) {
    const tr = document.createElement('tr');
    const line = result.path[j];
    const proc = state.processTimes[line][j] || 0;
    const trans = j === 0 ? (state.entryTimes[line] || 0) : (result.path[j] === result.path[j-1] ? 0 : (state.transferTimes[result.path[j-1]]?.[result.path[j]] || 0));
    const inc = j === 0 ? (trans + proc) : (trans + proc);
    const pct = ((inc / (total || 1)) * 100).toFixed(1) + '%';
    tr.innerHTML = `<td>S${j+1}</td><td>L${line+1}</td><td>${proc}</td><td>${trans}</td><td>${inc}</td><td>${pct}</td>`;
    body.appendChild(tr);
  }
  table.appendChild(body);
  container.replaceChildren(table);
}

function drawKpis(result) {
  const { bestTime, path } = result;
  const transfers = path.reduce((acc, _, i) => i === 0 ? 0 : acc + (path[i] !== path[i-1] ? 1 : 0), 0);
  let transferTime = 0; let processTime = 0; let entryExit = 0;
  entryExit += (state.entryTimes[path[0]] || 0) + (state.exitTimes[path[path.length-1]] || 0);
  processTime += (state.processTimes[path[0]][0] || 0);
  for (let j = 1; j < state.numStations; j += 1) {
    const a = path[j-1]; const b = path[j];
    const t = (a === b ? 0 : (state.transferTimes[a]?.[b] || 0));
    transferTime += t; processTime += (state.processTimes[b][j] || 0);
  }
  const k = el('kpis');
  k.innerHTML = '';
  const make = (label, value) => { const span = document.createElement('span'); span.className='kpi'; span.innerHTML = `<strong>${label}:</strong> ${value}`; k.appendChild(span); };
  make('Min time', bestTime);
  make('Transfers', `${transfers}`);
  make('Transfer time', `${transferTime}`);
  make('Process time', `${processTime}`);
  make('Entry/Exit', `${entryExit}`);
}