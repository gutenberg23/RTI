import { defaultState, load, save, renderTabs, renderConfig, renderMatrix, wireHeader } from './ui.js';

const state = load();
renderTabs(state);
renderConfig(state);
renderMatrix(state);
wireHeader(state);

document.getElementById('rebuild-matrix').onclick = () => {
  renderMatrix(state);
};