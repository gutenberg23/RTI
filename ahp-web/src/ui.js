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

function createFractionInput(value, onChange) {
  const container = document.createElement('div');
  container.className = 'fraction-input';
  
  // Converter valor decimal para fração
  let numerator = 1, denominator = 1;
  if (value !== 1) {
    // Encontrar fração aproximada para o valor
    const tolerance = 0.001;
    let bestError = Math.abs(value - 1);
    
    // Procurar frações simples entre 1/9 e 9/1
    for (let n = 1; n <= 9; n++) {
      for (let d = 1; d <= 9; d++) {
        const frac = n / d;
        const error = Math.abs(frac - value);
        if (error < bestError && error < tolerance) {
          bestError = error;
          numerator = n;
          denominator = d;
        }
      }
    }
  }
  
  // Criar visual de fração
  const fractionDisplay = document.createElement('div');
  fractionDisplay.className = 'fraction-display';
  
  const numeratorSpan = document.createElement('span');
  numeratorSpan.className = 'numerator';
  numeratorSpan.textContent = numerator;
  
  const fractionBar = document.createElement('div');
  fractionBar.className = 'fraction-bar';
  
  const denominatorSpan = document.createElement('span');
  denominatorSpan.className = 'denominator';
  denominatorSpan.textContent = denominator;
  
  fractionDisplay.appendChild(numeratorSpan);
  fractionDisplay.appendChild(fractionBar);
  fractionDisplay.appendChild(denominatorSpan);
  
  // Criar seletores
  const selectors = document.createElement('div');
  selectors.className = 'fraction-selectors';
  
  const numeratorSelect = document.createElement('select');
  numeratorSelect.className = 'numerator-select';
  for (let i = 1; i <= 9; i++) {
    const option = document.createElement('option');
    option.value = i;
    option.textContent = i;
    if (i === numerator) option.selected = true;
    numeratorSelect.appendChild(option);
  }
  
  const denominatorSelect = document.createElement('select');
  denominatorSelect.className = 'denominator-select';
  for (let i = 1; i <= 9; i++) {
    const option = document.createElement('option');
    option.value = i;
    option.textContent = i;
    if (i === denominator) option.selected = true;
    denominatorSelect.appendChild(option);
  }
  
  selectors.appendChild(numeratorSelect);
  selectors.appendChild(document.createTextNode('/'));
  selectors.appendChild(denominatorSelect);
  
  // Event listeners
  const updateFraction = () => {
    const num = parseInt(numeratorSelect.value);
    const den = parseInt(denominatorSelect.value);
    const fractionValue = num / den;
    
    numeratorSpan.textContent = num;
    denominatorSpan.textContent = den;
    
    onChange(fractionValue);
  };
  
  numeratorSelect.onchange = updateFraction;
  denominatorSelect.onchange = updateFraction;
  
  // Alternar entre visualização e edição
  fractionDisplay.onclick = () => {
    fractionDisplay.style.display = 'none';
    selectors.style.display = 'flex';
  };
  
  // Ocultar seletores quando clicar fora
  const hideSelectors = (e) => {
    if (!container.contains(e.target)) {
      fractionDisplay.style.display = 'block';
      selectors.style.display = 'none';
      document.removeEventListener('click', hideSelectors);
    }
  };
  
  setTimeout(() => {
    document.addEventListener('click', hideSelectors);
  }, 100);
  
  container.appendChild(fractionDisplay);
  container.appendChild(selectors);
  
  return container;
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
      if (i === j) { 
        td.textContent = '1'; 
      }
      else {
        const fractionInput = createFractionInput(A[i][j], (value) => {
          A[i][j] = value;
          makeReciprocal(A);
          save(state);
          renderMatrix(state);
        });
        td.appendChild(fractionInput);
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
  // Importar CSV (matriz e nomes) para o conjunto e critério ativos
  document.getElementById('import-csv').onclick = () => {
    const input = document.createElement('input'); input.type = 'file'; input.accept = '.csv,text/csv';
    input.onchange = () => {
      const file = input.files[0];
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const text = reader.result;
          const { names, matrix } = parseCSVMatrix(text);
          const setKey = state.activeSet;
          const critId = state.activeCriterion;
          // Atualizar itens e matriz
          const set = state.sets.find(s => s.key === setKey);
          if (!set) throw new Error('Conjunto ativo inválido.');
          set.items = names;
          state.matrices[setKey] ||= {};
          state.matrices[setKey][critId] = makeReciprocal(matrix);
          save(state);
          renderTabs(state);
          renderConfig(state);
          renderMatrix(state);
          alert('Importação CSV concluída com sucesso!');
        } catch (e) {
          alert('Erro ao importar CSV: ' + e.message);
        }
      };
      reader.readAsText(file);
    };
    input.click();
  };
  document.getElementById('reset').onclick = () => { const s = defaultState(); Object.assign(state, s); save(state); renderTabs(state); renderConfig(state); renderMatrix(state); };
}

// Parser de CSV para matriz NxN com nomes na primeira coluna
function parseCSVMatrix(text) {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
  if (lines.length === 0) throw new Error('Arquivo CSV vazio.');
  const rows = lines.map(line => line.split(';').map(cell => cell.trim()).filter(c => c.length > 0));
  const n = rows.length;
  // Cada linha deve ter n+1 colunas: [nome, v1, v2, ..., vn]
  rows.forEach((r, idx) => {
    if (r.length !== n + 1) throw new Error(`Linha ${idx + 1} deve ter ${n + 1} colunas; recebeu ${r.length}.`);
  });
  const names = rows.map(r => r[0]);
  const matrix = new Array(n).fill(0).map(() => new Array(n).fill(1));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const raw = rows[i][j + 1];
      const val = parseFractionOrNumber(raw);
      if (!isFinite(val) || val <= 0) throw new Error(`Valor inválido na linha ${i + 1}, coluna ${j + 2}: '${raw}'.`);
      matrix[i][j] = val;
    }
  }
  return { names, matrix };
}

// Aceita 'a/b', inteiros ou decimais (com vírgula ou ponto)
function parseFractionOrNumber(str) {
  const s = String(str).trim();
  if (s.includes('/')) {
    const [numStr, denStr] = s.split('/');
    const num = parseFloat(numStr.replace(',', '.'));
    const den = parseFloat(denStr.replace(',', '.'));
    if (!isFinite(num) || !isFinite(den) || den === 0) throw new Error(`Fração inválida: '${str}'.`);
    return num / den;
  } else {
    const num = parseFloat(s.replace(',', '.'));
    if (!isFinite(num) || num <= 0) throw new Error(`Número inválido: '${str}'.`);
    return num;
  }
}