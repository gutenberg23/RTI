import { blankMatrix, makeReciprocal, computeWeightsGeomean, computeWeightsEigen, consistencyRatio, normalize } from './ahp.js';

const SCALE = [1,2,3,4,5,6,7,8,9];

export function defaultState() {
  return {
    sets: [
      { key: 'ambientes', name: 'Ambientes', items: [] },
      { key: 'infra', name: 'Ocorrências de Infraestrutura', items: [] },
      { key: 'manut', name: 'Ocorrências de Manutenção', items: [] }
    ],
    criteria: [{ id: 'c1', name: 'Critério 1' }],
    matrices: {}, // matrices[setKey][criterionId] = NxN
    method: 'geomean'
  };
}

export function save(state) { localStorage.setItem('ahp-state', JSON.stringify(state)); }
export function load() { const s = localStorage.getItem('ahp-state'); return s ? JSON.parse(s) : defaultState(); }

export function renderTabs(state) {
  const tabs = document.getElementById('entity-tabs');
  tabs.innerHTML = '';
  state.sets.forEach(set => {
    const el = document.createElement('button');
    el.className = 'tab' + (state.activeSet === set.key ? ' active' : '');
    el.textContent = set.name;
    el.onclick = () => { state.activeSet = set.key; save(state); renderConfig(state); renderMatrix(state); };
    tabs.appendChild(el);
  });
}

export function renderConfig(state) {
  if (!state.activeSet) state.activeSet = state.sets[0].key;
  const set = state.sets.find(s => s.key === state.activeSet);
  document.querySelector('#entity-panel h3').textContent = set.name;
  const list = document.getElementById('entity-list');
  list.innerHTML = '';
  set.items.forEach((name, idx) => {
    const row = document.createElement('div');
    row.className = 'list-item';
    const input = document.createElement('input');
    input.type = 'text';
    input.value = name;
    input.onchange = () => { set.items[idx] = input.value; save(state); renderMatrix(state); };
    const del = document.createElement('button');
    del.textContent = 'Remover';
    del.onclick = () => { set.items.splice(idx,1); save(state); renderConfig(state); renderMatrix(state); };
    row.appendChild(input);
    row.appendChild(del);
    list.appendChild(row);
  });
  const addBtn = document.getElementById('add-entity');
  const addInput = document.getElementById('new-entity-name');
  addBtn.onclick = () => { const v = addInput.value.trim(); if (v) { set.items.push(v); addInput.value=''; save(state); renderConfig(state); renderMatrix(state);} };

  const clist = document.getElementById('criteria-list');
  clist.innerHTML = '';
  state.criteria.forEach((c, idx) => {
    const row = document.createElement('div');
    row.className = 'list-item';
    const input = document.createElement('input');
    input.type = 'text'; input.value = c.name; input.onchange = () => { c.name = input.value; save(state); renderMatrix(state); };
    const del = document.createElement('button'); del.textContent = 'Remover'; del.onclick = () => { state.criteria.splice(idx,1); save(state); renderConfig(state); renderMatrix(state); };
    row.appendChild(input); row.appendChild(del); clist.appendChild(row);
  });
  const addCBtn = document.getElementById('add-criterion');
  const addCInput = document.getElementById('new-criterion-name');
  addCBtn.onclick = () => { const v = addCInput.value.trim(); if (v) { const id = 'c'+Date.now(); state.criteria.push({id, name:v}); addCInput.value=''; save(state); renderConfig(state); renderMatrix(state);} };

  const targetSel = document.getElementById('matrix-target');
  targetSel.innerHTML = '';
  state.sets.forEach(s => { const opt = document.createElement('option'); opt.value = s.key; opt.textContent = s.name; targetSel.appendChild(opt); });
  targetSel.value = state.activeSet;

  const critSel = document.getElementById('matrix-criterion');
  critSel.innerHTML = '';
  state.criteria.forEach(c => { const opt = document.createElement('option'); opt.value = c.id; opt.textContent = c.name; critSel.appendChild(opt); });
  if (!state.activeCriterion) state.activeCriterion = state.criteria[0]?.id;
  critSel.value = state.activeCriterion;
  targetSel.onchange = () => { state.activeSet = targetSel.value; save(state); renderMatrix(state); };
  critSel.onchange = () => { state.activeCriterion = critSel.value; save(state); renderMatrix(state); };
}

export function ensureMatrix(state) {
  const setKey = state.activeSet;
  const critId = state.activeCriterion;
  state.matrices[setKey] ||= {};
  const n = state.sets.find(s => s.key === setKey)?.items.length || 0;
  if (!state.matrices[setKey][critId] || state.matrices[setKey][critId].length !== n) {
    state.matrices[setKey][critId] = blankMatrix(n);
  }
}

function renderGrid(state, A, names) {
  const container = document.getElementById('matrix-container');
  container.innerHTML = '';
  if (A.length === 0) { container.textContent = 'Adicione itens ao conjunto para montar a matriz.'; return; }
  const table = document.createElement('table');
  table.className = 'grid';
  const thead = document.createElement('thead');
  const trh = document.createElement('tr');
  trh.appendChild(document.createElement('th'));
  names.forEach(n => { const th = document.createElement('th'); th.textContent = n; trh.appendChild(th); });
  thead.appendChild(trh);
  table.appendChild(thead);
  const tbody = document.createElement('tbody');
  for (let i = 0; i < A.length; i++) {
    const tr = document.createElement('tr');
    const th = document.createElement('th'); th.textContent = names[i]; tr.appendChild(th);
    for (let j = 0; j < A.length; j++) {
      const td = document.createElement('td');
      if (i === j) { td.textContent = '1'; }
      else {
        const input = document.createElement('input'); input.type = 'number'; input.step = '1'; input.min = '1'; input.max = '9';
        input.value = String(Math.round(A[i][j] * 100) / 100);
        input.onchange = () => {
          let v = parseFloat(input.value);
          if (!SCALE.includes(Math.round(v))) v = Math.min(9, Math.max(1, Math.round(v)));
          A[i][j] = v; makeReciprocal(A);
          save(state); renderMatrix(state);
        };
        td.appendChild(input);
      }
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
  table.appendChild(tbody);
  container.appendChild(table);
}

function renderRank(names, weights) {
  const cont = document.getElementById('rank-container');
  cont.innerHTML = '';
  const order = weights.map((w, i) => ({ name: names[i], w })).sort((a,b) => b.w - a.w);
  order.forEach((o, idx) => {
    const row = document.createElement('div'); row.className='rank-item';
    const left = document.createElement('div'); left.textContent = `${idx+1}. ${o.name}`;
    const right = document.createElement('div'); right.textContent = o.w.toFixed(4);
    row.appendChild(left); row.appendChild(right); cont.appendChild(row);
  });
}

export function renderMatrix(state) {
  ensureMatrix(state);
  const A = state.matrices[state.activeSet][state.activeCriterion];
  const names = state.sets.find(s => s.key === state.activeSet)?.items || [];
  renderGrid(state, A, names);
  const methodSel = document.getElementById('method');
  methodSel.value = state.method;
  methodSel.onchange = () => { state.method = methodSel.value; save(state); renderMatrix(state); };
  let w = state.method === 'geomean' ? computeWeightsGeomean(A) : computeWeightsEigen(A);
  const { cr } = consistencyRatio(A, w);
  document.getElementById('cr-value').textContent = cr.toFixed(4);
  renderRank(names, w);
}

export function wireHeader(state) {
  document.getElementById('export-json').onclick = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'ahp-state.json'; a.click(); URL.revokeObjectURL(a.href);
  };
  document.getElementById('import-json').onclick = () => {
    const input = document.createElement('input'); input.type = 'file'; input.accept = '.json';
    input.onchange = () => { const file = input.files[0]; const reader = new FileReader(); reader.onload = () => { try { const s = JSON.parse(reader.result); Object.assign(state, s); save(state); renderTabs(state); renderConfig(state); renderMatrix(state); } catch {} }; reader.readAsText(file); };
    input.click();
  };
  document.getElementById('reset').onclick = () => { const s = defaultState(); Object.assign(state, s); save(state); renderTabs(state); renderConfig(state); renderMatrix(state); };
}