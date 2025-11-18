// Importar os dados do JSON
const fs = require('fs');
const jsonData = JSON.parse(fs.readFileSync('./ahp-web/ambientes.json', 'utf8'));

// Importar as funções AHP
const { computeWeightsGeomean, computeWeightsEigen, normalize } = require('./ahp-web/src/ahp.js');

// Obter a matriz do ambiente
const matriz = jsonData.matrices.ambientes.c1;
const nomes = jsonData.sets[0].items;

console.log('=== DADOS DA MATRIZ ===');
console.log('Número de itens:', nomes.length);
console.log('Primeiros 5 itens:', nomes.slice(0, 5));

console.log('\n=== CALCULANDO PESOS - MÉTODO GEOMEAN ===');
const pesosGeomean = computeWeightsGeomean(matriz);
const rankingGeomean = nomes.map((nome, i) => ({
  nome,
  peso: pesosGeomean[i],
  posicao: 0
})).sort((a, b) => b.peso - a.peso);

rankingGeomean.forEach((item, i) => {
  item.posicao = i + 1;
  console.log(`${i + 1}. ${item.nome}: ${item.peso.toFixed(4)}`);
});

console.log('\n=== CALCULANDO PESOS - MÉTODO EIGEN ===');
const pesosEigen = computeWeightsEigen(matriz);
const rankingEigen = nomes.map((nome, i) => ({
  nome,
  peso: pesosEigen[i],
  posicao: 0
})).sort((a, b) => b.peso - a.peso);

rankingEigen.forEach((item, i) => {
  item.posicao = i + 1;
  console.log(`${i + 1}. ${item.nome}: ${item.peso.toFixed(4)}`);
});

console.log('\n=== RESULTADOS ESPERADOS (EXCEL) ===');
const resultadosExcel = [
  ['TELHADO', 0.1400],
  ['ELÉTRICA', 0.1170],
  ['MURO', 0.1133],
  ['ENCANAMENTO E CONEXÕES DE GÁS', 0.1040],
  ['CERCA', 0.0728],
  ['SALA DE AULA', 0.0578],
  ['FACHADA', 0.0550],
  ['COZINHA', 0.0402],
  ['BANHEIRO E VESTIÁRIO', 0.0301],
  ['REFEITÓRIO', 0.0246],
  ['ÁREA DE CIRCULAÇÃO', 0.0228],
  ['SALA DE LEITURA', 0.0223],
  ['LABORATÓRIO DE CIÊNCIAS DA NATUREZA', 0.0212],
  ['PÁTIO', 0.0194],
  ['DIREÇÃO', 0.0192],
  ['SECRETARIA', 0.0186],
  ['COORDENAÇÃO', 0.0169],
  ['SALA DE PROFESSORES', 0.0168],
  ['LABORATÓRIO DE INFORMÁTICA', 0.0155],
  ['DESPENSA', 0.0124],
  ['QUADRA', 0.0119],
  ['SALA DE VIDEO', 0.0116],
  ['SALA DO GRÊMIO', 0.0110],
  ['AUDITÓRIO', 0.0091],
  ['SALA DE RECURSO', 0.0089],
  ['ALMOXARIFADO', 0.0077]
];

resultadosExcel.forEach(([nome, peso]) => {
  console.log(`${nome}: ${peso.toFixed(4)}`);
});

console.log('\n=== COMPARAÇÃO GEOMEAN vs EXCEL ===');
resultadosExcel.forEach(([nomeExcel, pesoExcel]) => {
  const itemCalculo = rankingGeomean.find(item => item.nome === nomeExcel);
  if (itemCalculo) {
    const diferenca = Math.abs(itemCalculo.peso - pesoExcel);
    console.log(`${nomeExcel}: Excel=${pesoExcel.toFixed(4)}, Geomean=${itemCalculo.peso.toFixed(4)}, Dif=${diferenca.toFixed(6)}`);
  }
});