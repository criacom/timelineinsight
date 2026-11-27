/* Microjogo CRIACOM Vol. 14 · lógica da interface */
"use strict";
const DATA = window.DATA, SPR = window.SPR;
const CONFIG = { hub: "https://criacom.github.io/microjogos/", vol: 14, key: "criacom-vol14-v1" };
/* ====================== paleta de base e caixas das figuras ======================
   As figuras são vetoriais (vetor.js). Aqui ficam só as cores-base, convertidas para a prancha
   por plate() em jogos.js, e a caixa de cada figura em unidades do palco (largura × altura). */
const ART_PAL = {k: "#07081a", w: "#f1efe6", g: "#9aa0c8", G: "#4a4f86", d: "#23264a", y: "#f5cf3b", Y: "#c98500", o: "#f2762e", r: "#e8442e", b: "#6e4321", B: "#c98a4b", p: "#9fb2e0", P: "#5d6fa8", n: "#3bb36a", N: "#1f7a45", t: "#e2c48a", T: "#b8955a", s: "#e0aa70", h: "#4d3220", H: "#8a5a34", c: "#7fd3ee", C: "#3987e5", m: "#e45a93", e: "#f09ab8", v: "#3a2a5e"};
const SPRDIM = {pombo: [11,9], pomboDorme: [11,9], pomboBica: [11,9], rato: [14,8], ratoSobe: [8,12], caixa: [10,7], cubo: [8,6], banana: [7,5], macaco: [11,12], chimpa: [12,16], arvore: [16,16], palmeira: [12,11], humano: [8,14], abelha: [16,9], bola: [6,6], florA: [7,6], flor: [3,6], corvo: [11,8], brilho: [5,5], z: [3,5], d2: [3,5], d0: [3,5], portalA: [3,7], portalB: [3,7], escada: [7,15], cao: [13,9], gato: [16,9], esquilo: [13,11], livro: [12,7], chama: [7,7], orang: [12,16]};

(function () {
'use strict';
/* ====================== utilidades ====================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const md = s => esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>');
const pad = (n, k = 2) => String(n).padStart(k, '0');
const fmt = (x, d = 1) => x.toFixed(d).replace('.', ',');
const REDUCE = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const ST = DATA.studies.slice().sort((a, b) => a.n - b.n);
const NST = ST.length;
/* Figuras: mescla a lista de img/figuras.js (window.FIGURAS) nas fichas. */
(function mergeFiguras() {
  const F = window.FIGURAS || {};
  ST.forEach(s => {
    const L = (F[s.n] || []).filter(f => f && f.arquivo && !(window.FIGURAS_OCULTAR_FECHADAS && /^©/.test(f.licenca || '')));
    if (L.length) s.media = L.map(f => ({ src: 'img/' + f.arquivo, thumb: 'img/t/' + f.arquivo, cap: f.legenda || '', alt: f.alt || f.legenda || s.ap,
      credit: f.credito || (s.ref + (f.figura ? ', ' + f.figura : '')), lic: f.licenca || s.lic }));
  });
})();
const byN = {}; ST.forEach(s => (byN[s.n] = s));
const ERAS = DATA.eras; const eraById = {}; ERAS.forEach((e, i) => { eraById[e.id] = e; e.idx = i; });
const ROMAN = ['I', 'II', 'III', 'IV', 'V'];

/* ====================== espécies e medalhões ilustrados (assets/esp/*.jpg) ====================== */
const SP = {
  'Pombo': { k: 'pombo', v: '--sp-pombo', pl: 'Pombos', sci: 'Columba livia' },
  'Rato': { k: 'rato', v: '--sp-rato', pl: 'Ratos', sci: 'Rattus norvegicus' },
  'Humano': { k: 'humano', v: '--sp-humano', pl: 'Humanos', sci: 'Homo sapiens' },
  'Macaco-prego': { k: 'macaco', v: '--sp-macaco', pl: 'Macacos-prego', sci: 'Sapajus spp.' },
  'Corvo': { k: 'corvo', v: '--sp-corvo', pl: 'Corvos', sci: 'Corvus moneduloides' },
  'Cão': { k: 'cao', v: '--sp-cao', pl: 'Cães', sci: 'Canis lupus familiaris' },
};
const SP_ORDER = ['Pombo', 'Rato', 'Humano', 'Macaco-prego', 'Corvo', 'Cão'];
const espImg = (k, cls = 'spi') => `<img class="${cls}" src="assets/esp/${k}.jpg" alt="" decoding="async" draggable="false">`;
const spIcon = sp => espImg(SP[sp].k);
const spVar = sp => `var(${SP[sp].v})`;

/* ====================== desfechos (matriz de sujeitos) ====================== */
const STATES = {
  I: { l: 'Resolveu com topografia de insight (critério dos autores)', f: 'ins' },
  C: { l: 'Codificado como insight só na Tabela 1 (autores não classificam)', f: 'ins' },
  S: { l: 'Resolveu, sem topografia de insight', f: 'res' },
  R: { l: 'Resolveu; a fonte não avalia a topografia', f: 'res' },
  T: { l: 'Resolveu só depois (reteste, treino extra ou ajuda)', f: 'tar' },
  P: { l: 'Resolveu antes do treino', f: 'tar' },
  A: { l: 'Chegou à consequência por outra via', f: 'tar' },
  N: { l: 'Não resolveu', f: 'nao' },
  X: { l: 'Não testado ou excluído', f: 'sem' },
  Q: { l: 'Sem desfecho individual nesta base', f: 'sem' },
};
const FAM = { ins: ['--o-ins', 'Insight'], res: ['--o-res', 'Resolveu'], tar: ['--o-tar', 'Depois, antes ou por outra via'], nao: ['--o-nao', 'Não resolveu'], sem: ['--o-sem', 'Sem dado ou não testado'] };
const tok = (st, label, note, sm) => `<span class="tok st-${st}${sm ? ' sm' : ''}" tabindex="0" data-tt="${esc(label)}" data-tb="${esc(STATES[st].l + (note ? ' · ' + note : ''))}">${sm ? '' : (st === 'Q' ? '?' : st)}</span>`;

/* ====================== estado salvo ====================== */
const DEF = { pts: 0, seen: {}, tabs: {}, ach: {}, quiz: {}, note: [], sound: true, cur: 'pro', terms: {}, misc: {}, spot: {}, games: {}, pre: {}, kh: {} };
let S;
function load() { let j = null; try { j = JSON.parse(localStorage.getItem(CONFIG.key)); } catch (e) { j = null; } S = Object.assign(JSON.parse(JSON.stringify(DEF)), j || {}); }
function save() { try { localStorage.setItem(CONFIG.key, JSON.stringify(S)); } catch (e) { /* armazenamento indisponível: segue sem salvar */ } }
load();

/* ====================== som (Web Audio, chiptune) ====================== */
let AC = null;
function beep(seq) {
  if (!S.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    let t = AC.currentTime;
    seq.forEach(([f, d, type, v]) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = type || 'square'; o.frequency.value = f; g.gain.setValueAtTime(v || 0.04, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d); t += d * 0.92; });
  } catch (e) { /* sem áudio */ }
}
const SFX = {
  step: () => beep([[196, 0.035, 'square', 0.018]]), open: () => beep([[392, 0.06], [523, 0.06], [659, 0.1]]), tab: () => beep([[880, 0.03, 'square', 0.02]]),
  ach: () => beep([[523, 0.08], [659, 0.08], [784, 0.08], [1046, 0.2]]), right: () => beep([[660, 0.07], [990, 0.14]]), wrong: () => beep([[220, 0.12, 'sawtooth', 0.03], [165, 0.2, 'sawtooth', 0.03]]), coin: () => beep([[988, 0.05], [1319, 0.12]])
};

/* ====================== pontos, níveis, conquistas ====================== */
const RANKS = [[0, 'Calouro(a)'], [100, 'Voluntário(a) de lab'], [300, 'Bolsista de IC'], [600, 'Mestrando(a)'], [1000, 'Doutorando(a)'], [1500, 'Pós-doc'], [2200, 'Orientador(a)'], [3100, 'Ultra Behaviorist']];
const rankOf = p => RANKS.reduce((r, [v, n]) => (p >= v ? n : r), RANKS[0][1]);
const nSeen = () => ST.filter(s => S.seen[s.n]).length;
const allSp = sp => ST.filter(s => s.sp === sp).every(s => S.seen[s.n]);
const eraDone = id => ST.filter(s => s.era === id).every(s => S.seen[s.n]);
const tabCount = t => Object.keys(S.tabs).filter(n => (S.tabs[n] || []).includes(t)).length;
const quizCorrect = () => Object.values(S.quiz).reduce((a, q) => a + (q.first || []).filter(Boolean).length, 0);
const albumOpen = a => a.ns.some(n => S.seen[n]);
const BASTN = ST.filter(s => s.bast.length).map(s => s.n);
const ACH = [
  { id: 'start', b: '▶', n: 'Início', d: 'Começou a jornada.', t: () => !!S.misc.started },
  { id: 'first', b: '1', n: 'Primeira anotação', d: 'Abriu a primeira ficha.', t: () => nSeen() >= 1 },
  { id: 'ten', b: '10', n: 'Dez fichas', d: 'Leu 10 estudos.', t: () => nSeen() >= 10 },
  { id: 'half', b: String(Math.ceil(NST / 2)), n: 'Metade dos estudos', d: `Leu ${Math.ceil(NST / 2)} estudos.`, t: () => nSeen() >= Math.ceil(NST / 2) },
  { id: 'all', b: String(NST), n: 'Todos os estudos', d: `Leu os ${NST} estudos.`, t: () => nSeen() >= NST },
  { id: 'sp-pombo', sp: 'Pombo', n: 'Estudos com pombos', d: 'Leu todos os estudos com pombos.', t: () => allSp('Pombo') },
  { id: 'sp-rato', sp: 'Rato', n: 'Estudos com ratos', d: 'Leu todos os estudos com ratos.', t: () => allSp('Rato') },
  { id: 'sp-humano', sp: 'Humano', n: 'Estudos com humanos', d: 'Leu todos os estudos com humanos.', t: () => allSp('Humano') },
  { id: 'sp-macaco', sp: 'Macaco-prego', n: 'Estudos com macacos-prego', d: 'Leu todos os estudos com macacos-prego.', t: () => allSp('Macaco-prego') },
  { id: 'sp-corvo', sp: 'Corvo', n: 'Estudos com corvos', d: 'Leu os dois estudos com corvos.', t: () => allSp('Corvo') },
  { id: 'sp-cao', sp: 'Cão', n: 'Estudo com cães', d: 'Leu o estudo com cães.', t: () => allSp('Cão') },
  ...ERAS.map((e, i) => ({ id: 'era-' + e.id, b: ROMAN[i], n: 'Era ' + ROMAN[i] + ' completa', d: e.nome + ' (' + e.de + '–' + e.ate + ').', t: () => eraDone(e.id) })),
  { id: 'prolog', b: 'K', n: 'Prólogo e epílogo', d: 'Visitou o prólogo e o epílogo.', t: () => S.seen.pro && S.seen.epi },
  { id: 'bast', b: '☼', n: 'Bastidores', d: 'Leu todas as notas de bastidores.', t: () => BASTN.every(n => (S.tabs[n] || []).includes('bast')) },
  { id: 'aud', b: '!', n: 'Auditor(a)', d: 'Abriu a aba "Insight?" de 10 estudos em que a Tabela 1 pede ressalva ou diverge da fonte.', t: () => ST.filter(s => s.flag !== 'ok' && (S.tabs[s.n] || []).includes('insight')).length >= 10 },
  { id: 'lim', b: '⚠', n: 'Leitor(a) de limitações', d: 'Leu a aba Limitações de 15 estudos.', t: () => tabCount('lim') >= 15 },
  { id: 'mx', b: '▦', n: 'Matrizes de sujeitos', d: 'Viu a matriz de sujeitos de 20 estudos.', t: () => tabCount('sujeitos') >= 20 },
  { id: 'quiz1', b: '?', n: 'Primeiro desafio', d: 'Terminou um desafio de era.', t: () => Object.values(S.quiz).some(q => q.done) },
  { id: 'quizall', b: '★', n: 'Todas as questões', d: 'Acertou as 15 perguntas na primeira tentativa.', t: () => quizCorrect() >= 15 },
  { id: 'jogo1', b: '▶', n: 'Primeiro teste', d: 'Resolveu o teste de um procedimento.', t: () => nProcDone() >= 1 },
  { id: 'jogo6', b: '6', n: 'Seis procedimentos', d: 'Resolveu o teste de seis procedimentos.', t: () => nProcDone() >= 6 },
  { id: 'jogoall', b: '11', n: 'Todos os procedimentos', d: 'Resolveu o teste dos 11 procedimentos.', t: () => nProcDone() >= 11 },
  { id: 'pre', b: '⌛', n: 'Pré-história', d: 'Abriu todos os momentos da pré-história.', t: () => nPre() >= PRE.length },
  { id: 'kohler', b: 'T', n: 'Diário de Tenerife', d: 'Abriu 50 registros da cronologia de Köhler.', t: () => nKh() >= 50 },
  { id: 'kjogo', b: 'S', n: '11 de maio de 1914', d: 'Resolveu o teste do minijogo de Tenerife.', t: () => ((S.games || {}).kohler || {}).lv >= 2 },
  { id: 'maier', b: 'M', n: 'Mesas de Maier', d: 'Resolveu o teste do minijogo bônus de Maier (1929).', t: () => ((S.games || {}).maier || {}).lv >= 2 },
  { id: 'pan', b: '∑', n: 'Panorama', d: 'Visitou o panorama da área.', t: () => !!S.misc.pan },
  { id: 'galeria', b: '⚙', n: 'Aparatos', d: 'Viu o aparato em destaque de 20 estudos.', t: () => Object.keys(S.spot || {}).length >= 20 },
  { id: 'babel', b: 'Ω', n: 'Terminologia', d: 'Registrou os 11 termos.', t: () => Object.keys(S.terms).length >= DATA.terms.length },
  { id: 'album', b: '♥', n: 'Álbum completo', d: 'Liberou todas as figurinhas.', t: () => DATA.album.every(albumOpen) },
  { id: 'cafe', b: '☕', n: 'Pausa', d: 'Ficou 40 s sem interagir com a página.', t: () => !!S.misc.cafe },
  { id: 'note', b: '✎', n: 'Caderno baixado', d: 'Baixou o caderno de pesquisa.', t: () => !!S.misc.nbdl },
  { id: 'ultra', b: 'U', n: 'Ultra Behaviorist', d: 'Chegou ao nível máximo.', t: () => S.pts >= 3100 },
];
function plus(k, at) {
  const el = document.createElement('div'); el.className = 'plus'; el.textContent = '+' + k;
  let x = innerWidth / 2, y = 90;
  if (at && at.getBoundingClientRect) { const r = at.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top; }
  el.style.left = x + 'px'; el.style.top = y + 'px'; document.body.appendChild(el); setTimeout(() => el.remove(), 1000);
}
function addPts(k, at) { S.pts += k; save(); if (at !== false) plus(k, at); checkAch(); hud(); }
function toast(img, k, n, d) {
  const el = document.createElement('div'); el.className = 'toast';
  el.innerHTML = `<img src="${SPR[img]}" alt=""><div><div class="k">${esc(k)}</div><div class="n">${esc(n)}</div><div class="d">${esc(d)}</div></div>`;
  const box = $('#toasts'), max = innerWidth < 760 ? 1 : 2; box.appendChild(el); while (box.children.length > max) box.firstChild.remove(); setTimeout(() => el.remove(), 3200);
}
let achBusy = false;
function checkAch() {
  if (achBusy) return; achBusy = true;
  let changed = true;
  while (changed) {
    changed = false;
    ACH.forEach(a => { if (!S.ach[a.id] && a.t()) { S.ach[a.id] = Date.now(); S.pts += 25; changed = true; toast('vibra', 'Conquista +25', a.n, a.d); SFX.ach(); boat.temp('vibra', 2600); } });
  }
  save(); achBusy = false; hud();
}
function hud() {
  $('#pts').textContent = pad(S.pts, 4); const k = nSeen();
  $('#prog').textContent = k + '/' + NST; $('#rank').textContent = rankOf(S.pts);
  $('#pbar').style.width = (k / NST * 100) + '%';
  $('#ctNote').textContent = S.note.length; $('#ctAlb').textContent = DATA.album.filter(albumOpen).length; $('#ctAch').textContent = Object.keys(S.ach).length;
  const b = $('#btnSound'); b.textContent = S.sound ? '♪ ON' : '♪ OFF'; b.setAttribute('aria-pressed', S.sound ? 'true' : 'false');
}

/* ====================== Boatacon e diálogo ====================== */
const boat = {
  el: null, base: 'pensa', t: 0,
  cur: null,
  set(p) { if (this.el && !this.el.classList.contains('walk')) this.el.src = SPR[p]; },
  temp(p, ms) { this.cur = p; this.set(p); clearTimeout(this.t); this.t = setTimeout(() => { this.cur = null; this.set(this.base); }, ms); },
};
let typeT = 0;
function say(txt, pose, ms) {
  if (pose) { boat.temp(pose, ms || 3800); const db = $('#dBoat'); if (db) db.src = SPR[pose]; }
  const el = $('#dlgTxt'); clearInterval(typeT);
  if (REDUCE) { el.textContent = txt; return; }
  el.textContent = ''; let i = 0;
  typeT = setInterval(() => { i += 2; el.textContent = txt.slice(0, i); if (i >= txt.length) clearInterval(typeT); }, 18);
}
let idleT = 0;
function poke() {
  clearTimeout(idleT);
  idleT = setTimeout(() => {
    if (!$('#s-jornada').classList.contains('on')) return;
    boat.set('cafe'); say('Pausa para o café. A leitura continua quando você voltar.');
    if (!S.misc.cafe) { S.misc.cafe = 1; save(); checkAch(); }
  }, 40000);
}
['pointerdown', 'keydown', 'wheel'].forEach(ev => addEventListener(ev, poke, { passive: true }));

/* ====================== cenas (diagramas próprios por tarefa) ====================== */
const CHAIN = {
  'Deslocamento de caixa': ['empurrar a caixa até o alvo', 'subir na caixa', 'alcançar o alvo'],
  'Uso de ferramenta': ['empurrar a caixa', 'bicar a placa'],
  'Remoção de obstáculo': ['empurrar o bloco', 'bicar a chave'],
  'Cavar e escalar': ['cavar a maravalha', 'atravessar a passagem', 'subir as escadas'],
  'Encaixe de ferramentas': ['encaixar as partes', 'puxar o alimento com a ferramenta'],
  'Metaferramentas': ['puxar a corda', 'pegar a vareta curta', 'tirar a vareta longa', 'alcançar o alimento'],
  'Plataformas e pedras': ['abrir a porta', 'pegar a pedra na caixa', 'voltar com a pedra', 'depositar no aparelho'],
  'Nadar para fugir': ['mergulhar perto da tampa', 'acionar a campainha', 'atravessar para o outro lado'],
  'Ambiente virtual': ['usar portais', 'redirecionar (cubo, laser, gel)', 'chegar à saída'],
  'Construção de bússola': ['magnetizar a agulha', 'fazer a agulha flutuar', 'relacionar com o norte'],
  'Jogo de tabuleiro': ['combinar cartas-ação', 'usar funções alternativas', 'descrever a solução'],
};
function scene(task, sp) {
  const P = PROCS.find(p => p.task === task); if (!P) return '';
  const l = P.lv[2](), k = SP[sp] && SP[sp].k, base = n => n.replace(/Bica|Dorme|Sobe/, '');
  l.E.forEach(e => { const q = Object.assign({}, (l.sol || {})[e.id] || {}); if (q.o === 0) delete q.o; Object.assign(e, q);
    if (k && e.spr && SP_KEYS.includes(base(e.spr)) && base(e.spr) !== k) { const bot = e.y + e.h, cx = e.x + e.w / 2; e.spr = k; entSize(e); e.y = bot - e.h; e.x = cx - e.w / 2; } });
  return stageSvg(l, 'isvg sc').replace('xMidYMid meet', 'xMidYMid slice');
}
const SP_KEYS = ['pombo', 'rato', 'humano', 'macaco', 'corvo', 'cao'];

/* ====================== prólogo e epílogo ====================== */
const SPECIAL = {
  pro: {
    tit: 'Prólogo: antes de 1983', chip: '1898–1945',
    html: `<p>A resolução de problemas é investigada experimentalmente desde o fim do século XIX. Thorndike pôs gatos em caixas-problema e descreveu um processo gradual de tentativa e erro, controlado pelo reforçamento diferencial das respostas bem-sucedidas.</p>
<p>Köhler (1917/1925) observou chimpanzés diante de alimento fora de alcance. Para alcançá-lo, eles encaixavam varas ou deslocavam caixas. Algumas soluções mostravam mudanças relativamente súbitas no desempenho, seguidas de respostas dirigidas ao objetivo, embora também houvesse tentativas malsucedidas e manipulações anteriores dos objetos. Köhler interpretou esses desempenhos pela organização perceptiva das relações entre os elementos da situação.</p>
<p>Ao revisar e replicar os experimentos de encaixe de varas, Birch (1945) e Windholz e Lamal (1985) destacaram as experiências anteriores e as tentativas sucessivas. O próprio Köhler (1959) reconheceu que identificar uma relação não explica por que o organismo passou a atentar justamente para ela: a aprendizagem faz parte do processo.</p>
<div class="note">Em 1983 e 1984, Robert Epstein e colaboradores retomaram o problema com pombos, no Columban Simulation Project. Os estudos aparecem à direita, na linha do tempo.</div><p><button class="btn hot" data-go="prehistoria">Pré-história completa, 1898–1984 ▶</button></p>`
  },
  epi: {
    tit: 'Epílogo: a linha brasileira aos vinte anos', chip: '2026 →',
    html: `<p>Em 2026, a linha brasileira completa vinte anos, contados das dissertações de Delage e de Tobias (2006, UFPA). Das ${NST} publicações da revisão, ${ST.filter(s => s.br).length} (${fmt(ST.filter(s => s.br).length / NST * 100)}%) têm participação institucional brasileira, com pesquisas na UFPA, USP, UFC, PUC-SP e UEL.</p>
<p>Histórias de treino, controle de estímulos e condições do teste alteraram a ocorrência e a organização das soluções. Adquirir os repertórios pré-requisito não garante sua recombinação, e resolver o problema não equivale a apresentar a topografia de insight. A revisão propõe tratar o insight como descrição de uma forma particular da solução, e não como processo comportamental distinto nem como desfecho privilegiado.</p>
<h4>Fora da revisão, no mesmo ano</h4>
<p>Em junho de 2026, depois do fechamento da coleta, Bhambore et al. publicaram na <em>Science</em> experimentos em que mamangavas (<em>Bombus terrestris</em>) deslocaram uma esfera até a posição de uma flor artificial elevada e subiram nela para alcançar o alimento, sem treino direto da sequência. Entre os antecedentes citados pelos autores está o estudo com macacos-prego de Neves Filho, Carvalho Neto, et al. (2016). <a href="https://doi.org/10.1126/science.ady1618" target="_blank" rel="noopener">Artigo na Science ↗</a></p>
<h4>Agenda proposta pela revisão</h4>
<ul><li>Distinguir três níveis: a recombinação de repertórios, a resolução do problema e o insight como descrição da topografia da solução.</li><li>Adotar um padrão mínimo de relato: repertórios treinados e critérios de aquisição; sujeitos em cada condição e no teste; resolução na primeira exposição e depois, com numerador e denominador explícitos; critérios operacionais; latências e organização das respostas.</li><li>Experimentar a estratégia de <em>signature testing</em> (Taylor et al., 2022): examinar padrões de desempenho, erros e limitações que permitam distinguir explicações concorrentes.</li></ul>
<div class="note">As fichas lidas ficam registradas no caderno do Boatacon, na aba Caderno.</div>`
  }
};

/* ====================== pista do tempo ====================== */
const Y0 = 1983, Y1 = 2026;
let ORDER = ['pro', ...ST.map(s => s.n), 'epi'];
let filt = { sp: '', task: '', q: '' };
const matchF = s => (!filt.sp || s.sp === filt.sp) && (!filt.task || s.task === filt.task) && (!filt.q || norm([s.ref, s.cit, s.st, s.teaser, s.tags.join(' '), s.para, s.mtx.groups.map(g => g.s.map(t => t.id).join(' ')).join(' ')].join(' ')).includes(norm(filt.q)));
const norm = t => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const POS = {};
const ERA_COL = ['#e8442e', '#f2762e', '#f6a530', '#f5cf3b', '#7fd3ee'];
const TL = { M: null, W: 0, items: [], segs: [], io: null, raf: 0, cam: 0, lastY: '', dragged: 0 };
const frac = v => { const m = String(v).match(/^(\d+)\s*\/\s*(\d+)/); return m ? [+m[1], +m[2]] : null; };
/* notação da Tabela 1 final: frações com qualificadores, nq, nr, NE e qual. */
const CODE = { nq: 'não quantificado', nr: 'não relatado', NE: 'medidas não equivalentes' };
const short = v => { const t = String(v || ''), m = t.match(/^\d+\s*\/\s*\d+/); if (m) return m[0]; const c = t.match(/^(nq|nr|NE)\b/); if (c) return c[1]; const k = t.match(/^(\d+) \(contagem/); return k ? k[1] : '—'; };
const codeOf = v => { const c = short(v); return CODE[c] ? `${c} = ${CODE[c]}` : (/qual\./.test(v) ? 'classificação qualitativa' : ''); };
const resFrac = s => frac(s.p1) || frac(s.rp);
function tlMetrics() {
  return innerWidth < 700
    ? { cw: 150, step: 84, th: 66, ch: 146, t2: 14, t1: 172, rail: 342, bh: 84, H: 452, era: 204, sc: 3, ypad: 34, lead: 20 }
    : { cw: 184, step: 102, th: 86, ch: 172, t2: 18, t1: 202, rail: 398, bh: 104, H: 530, era: 248, sc: 4, ypad: 40, lead: 48 };
}
const tthumb = s => s.media.length ? `<img src="${esc(s.media[0].thumb || s.media[0].src)}" data-full="${esc(s.media[0].src)}" data-fb="${s.n}" alt="" loading="lazy" decoding="async" draggable="false">` : scene(s.task, s.sp);
function meter(s) {
  const r = resFrac(s), i = frac(s.ins);
  const pr = r ? r[0] / r[1] * 100 : 0, pi = i ? i[0] / i[1] * 100 : 0;
  return `<span class="cmeta"><span>N ${s.N}</span><i class="mbar"><b style="width:${pr}%"></b><u style="width:${pi}%"></u></i><span>★ ${i ? i[0] : '–'}</span></span>`;
}
function bubText(s) {
  const r = resFrac(s), i = frac(s.ins);
  if (i && i[0]) return `★ ${i[0]} de ${i[1]} com insight`;
  if (r && r[0]) return `${r[0]} de ${r[1]} resolveram`;
  if (r) return 'Nenhum sujeito resolveu';
  return 'Hmm…';
}
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function buildTrack() {
  const M = TL.M = tlMetrics(), wrap = $('#trackwrap'), tr = $('#track');
  const stageH = M.t1 + M.ch - M.t2; let x = M.lead, h = '', k = 0;
  const items = [], segs = [];
  const stage = o => { const tag = o.btn ? 'button' : 'div';
    return `<${tag} class="stage pre ${o.cls || ''}" ${o.attrs || ''} style="left:${o.x}px;top:${M.t2}px;width:${M.era}px;height:${stageH}px;--ec:${o.col}"><span class="sk">${o.k}</span><span class="sn">${esc(o.n)}</span><span class="sart">${eraArt(o.art, M.sc)}</span><span class="sp">${esc(o.p)}</span><span class="sct">${o.foot}</span></${tag}>`; };
  { const emp = PRE.filter(e => e.lane !== 't').length, con = PRE.length - emp;
    h += `<button class="stage pre prehist" data-go="prehistoria" aria-label="Abrir a pré-história: ${PRE.length} momentos, ${emp} estudos empíricos" style="left:${x}px;top:${M.t2}px;width:${M.era}px;height:${stageH}px;--ec:#f5cf3b"><span class="ribbon">Nova aba</span><span class="sk">Pré-história · 1898–1984</span><span class="sn">Mais ${PRE.length} momentos antes de 1983</span><span class="sart">${preMini(M.sc)}</span><span class="sp">${emp} estudos empíricos e ${con} marcos conceituais, de Thorndike (1898) a Epstein e Skinner (1981): os antecedentes diretos da recombinação de repertórios.</span><span class="sct"><span>abrir a pré-história</span><b>▶</b></span></button>`;
    items.push({ x: x + M.era / 2, y: 1898, e: `Pré-história · ${PRE.length} momentos` }); x += M.era + 56; }
  h += stage({ x, btn: 1, cls: 'node', attrs: 'data-n="pro" aria-label="Prólogo: antes de 1983"', col: '#9aa0c8', k: 'Prólogo · 1898–1945', n: 'Antecedentes', art: 'pro', p: 'Thorndike estudou gatos em caixas-problema. Köhler observou chimpanzés que empilhavam caixas e encaixavam varas e chamou de insight a solução súbita.', foot: '<span>abrir o prólogo</span><b>▶</b>' });
  POS.pro = x + M.era / 2; items.push({ x: POS.pro, y: 1917, e: 'Prólogo · Köhler' }); x += M.era + 56;
  ERAS.forEach((e, ei) => {
    const col = ERA_COL[ei];
    if (ei === 1) {
      h += stage({ x, cls: 'gapc', col: '#5d6296', k: '1994–2005', n: 'Intervalo sem estudos', art: 'gap', p: 'Nenhum estudo experimental publicado entre 1994 e 2005 foi incluído na revisão. A produção é retomada em 2006, na Universidade Federal do Pará.', foot: '<span>sem estudos incluídos</span>' });
      items.push({ x: x + M.era / 2, y: 1994, e: 'Intervalo sem estudos' }); x += M.era + 56;
    }
    const x0 = x - 18, list = ST.filter(s => s.era === e.id);
    h += stage({ x, cls: 'era', attrs: `data-era-st="${e.id}"`, col, k: `Era ${ROMAN[ei]} · ${e.de}–${e.ate}`, n: e.nome, art: e.id, p: e.intro, foot: `<span>${list.length} estudos</span><b data-ecount="${e.id}">0/${list.length}</b><span class="sbtns"><button type="button" data-ejump="${e.id}">Explorar ▶</button><button type="button" data-quiz="${e.id}">★ Desafio</button></span>` });
    items.push({ x: x + M.era / 2, y: e.de, e: `Era ${ROMAN[ei]} · ${e.nome}` });
    x += M.era + 26;
    let ly = null, prevC = null;
    list.forEach(s => {
      if (s.y !== ly) x += M.ypad;
      const cx = x + M.cw / 2, hi = k++ % 2 === 0, top = hi ? M.t2 : M.t1;
      if (s.y !== ly) { h += `<span class="yp" style="left:${prevC == null ? cx - M.cw / 2 - 6 : (prevC + cx) / 2}px;top:${M.rail + 2}px;--ec:${col}">${s.y}</span>`; ly = s.y; }
      POS[s.n] = cx; items.push({ x: cx, y: s.y, e: `Era ${ROMAN[ei]} · ${e.nome}` });
      h += `<button class="node tcard pre" data-n="${s.n}" style="left:${cx - M.cw / 2}px;top:${top}px;width:${M.cw}px;height:${M.ch}px;--sp:${spVar(s.sp)};--stem:${M.rail - top - M.ch}px" aria-label="${esc(s.ref + ': ' + s.st + '. ' + s.sp + ', ' + s.task + ', N = ' + s.N)}" data-tt="${esc(s.ref)}" data-tb="${esc(s.st + '. ' + s.teaser + ' Resolveram: ' + s.rp + ' · insight: ' + s.ins + '.')}"><span class="cth" style="height:${M.th}px">${tthumb(s)}</span><span class="cbadge">${spIcon(s.sp)}</span><span class="cyr">${s.y}</span><span class="cbd"><span class="cref">${esc(s.ref)}</span><span class="ctit">${esc(s.st)}</span>${meter(s)}</span><span class="cstem"></span><span class="cnew">lido</span></button>`;
      h += `<span class="node rn" data-n="${s.n}" style="left:${cx}px;top:${M.rail + 2}px;--sp:${spVar(s.sp)}"></span>`;
      prevC = cx; x += M.step;
    });
    x += M.cw - M.step + 34;
    segs.push({ x0, x1: x - 14, col, ei });
  });
  h += stage({ x, btn: 1, cls: 'node', attrs: 'data-n="epi" aria-label="Epílogo: 2026 e depois"', col: '#7fd3ee', k: 'Epílogo · 2026 →', n: 'Agenda de pesquisa', art: 'epi', p: 'Em 2026, a linha brasileira completa vinte anos. No mesmo ano, um estudo com mamangavas descreveu uma versão do problema da caixa e da banana para insetos.', foot: '<span>abrir o epílogo</span><b>▶</b>' });
  POS.epi = x + M.era / 2; items.push({ x: POS.epi, y: 2026, e: 'Epílogo · agenda de pesquisa' }); x += M.era + M.lead;
  const W = TL.W = Math.max(x, wrap.clientWidth);
  const stops = ['#9aa0c8 0px', ...segs.flatMap(g => [`${g.col} ${g.x0 + 40}px`, `${g.col} ${g.x1 - 40}px`]), `#7fd3ee ${W}px`].join(',');
  const bg = segs.map(g => `<div class="seg" style="left:${g.x0}px;width:${g.x1 - g.x0}px;--ec:${g.col}"></div>`).join('')
    + `<div class="ground" style="top:${M.rail + 8}px"></div><div class="floor" style="top:${M.H - 16}px"></div><div class="rail" style="top:${M.rail}px;width:${W}px;background:linear-gradient(90deg,${stops})"></div>`;
  tr.style.width = W + 'px'; tr.style.height = M.H + 'px';
  tr.innerHTML = bg + h + `<img id="boat" alt="" draggable="false" style="top:${M.H - 16 - M.bh}px;height:${M.bh}px"><div id="bub" style="top:${M.H - 16 - M.bh + 6}px"></div>`;
  boat.el = $('#boat'); boat.set(boat.cur || boat.base); boat.el.style.transitionDuration = '0s';
  const bx = (POS[S.cur] != null ? POS[S.cur] : POS.pro); boat.el.style.left = bx + 'px'; $('#bub').style.left = (bx + M.bh * .34) + 'px';
  TL.items = items.sort((a, b) => a.x - b.x); TL.segs = segs; TL.lastY = '';
  buildBg(); buildMini(); observeTrack(); paintNodes(); onTlScroll();
}
/* miniatura da pré-história: um ponto por momento, nas três linhas */
function preMini(sc) {
  const X = y => 9 + (y - 1898) / (1984 - 1898) * 88, ly = { h: 21, n: 36, t: 51 }, seen = {};
  let g = `<rect width="104" height="68" fill="#f4efe3"/>` + [['h', 'história de treino'], ['n', 'problema novo'], ['t', 'conceitos e debates']].map(([k, l]) => `<path d="M6 ${ly[k]}H99" stroke="#ddd3bf" stroke-width=".5"/><text x="6" y="${ly[k] - 4.2}" style="font:italic 4.4px var(--serif);fill:${LANE[k][1]}">${l}</text>`).join('');
  PRE.forEach(e => { const key = e.lane + Math.round(X(e.y)), off = (seen[key] = (seen[key] || 0) + 1) - 1; g += `<circle cx="${(X(e.y) + off * 2.6).toFixed(1)}" cy="${ly[e.lane]}" r="2.1" fill="${LANE[e.lane][1]}" stroke="#f4efe3" stroke-width=".6"/>`; });
  g += `<text x="6" y="64" style="font:4.6px var(--serif);fill:#5c6272">1898</text><text x="99" y="64" text-anchor="end" style="font:4.6px var(--serif);fill:#5c6272">1984</text>`;
  return `<svg class="era-art" viewBox="0 0 104 68" width="${52 * sc}" height="${34 * sc}" aria-hidden="true">${g}</svg>`;
}
function buildBg() {
  const M = TL.M, vw = $('#trackwrap').clientWidth, f = .45, base = M.rail + 26, rnd = mulberry(11);
  const w2 = Math.ceil(TL.W * f + vw + 300); let sv = '';
  TL.segs.forEach(g => {
    const a = g.x0 * f, b = g.x1 * f + vw * .45, c = g.col;
    for (let x = a; x < b;) {
      const w = 26 + rnd() * 46, hh = 40 + rnd() * 110, y = base - hh;
      if (g.ei === 0) { sv += `<rect x="${x}" y="${y}" width="${w}" height="${hh}" fill="${c}" opacity=".13"/>`; for (let wy = y + 8; wy < base - 10; wy += 14) for (let wx = x + 6; wx < x + w - 6; wx += 12) if (rnd() > .45) sv += `<rect x="${wx}" y="${wy}" width="4" height="5" fill="${c}" opacity=".28"/>`; }
      else if (g.ei === 1) { const r = 14 + rnd() * 22; sv += `<rect x="${x + r - 3}" y="${base - hh * .6}" width="6" height="${hh * .6}" fill="${c}" opacity=".16"/><circle cx="${x + r}" cy="${base - hh * .6}" r="${r}" fill="${c}" opacity=".13"/><circle cx="${x + r * 1.6}" cy="${base - hh * .5}" r="${r * .7}" fill="${c}" opacity=".1"/>`; }
      else if (g.ei === 2) { sv += `<ellipse cx="${x + w}" cy="${base}" rx="${w * 1.4}" ry="${hh * .7}" fill="${c}" opacity=".1"/>`; if (rnd() > .6) { for (let ly = base - hh; ly < base; ly += 9) sv += `<rect x="${x + w * .4}" y="${ly}" width="14" height="2" fill="${c}" opacity=".22"/>`; sv += `<rect x="${x + w * .4}" y="${base - hh}" width="2" height="${hh}" fill="${c}" opacity=".22"/><rect x="${x + w * .4 + 12}" y="${base - hh}" width="2" height="${hh}" fill="${c}" opacity=".22"/>`; } }
      else if (g.ei === 3) { sv += `<rect x="${x}" y="${y}" width="${w * .45}" height="${hh}" fill="${c}" opacity=".12"/>`; if (rnd() > .5) sv += `<ellipse cx="${x + w * .2}" cy="${y - 22}" rx="7" ry="15" fill="none" stroke="${rnd() > .5 ? '#7fd3ee' : '#e45a93'}" stroke-width="3" opacity=".3"/>`; }
      else { sv += `<rect x="${x}" y="${y + 20}" width="${w}" height="${hh * .7}" rx="3" fill="none" stroke="${c}" stroke-width="3" opacity=".22"/><rect x="${x + 4}" y="${y + 24}" width="${w - 8}" height="${hh * .7 - 8}" fill="${c}" opacity=".06"/>`; }
      x += w + 10 + rnd() * 40;
    }
  });
  const l2 = $('#tlbg .l2'); l2.style.width = w2 + 'px'; l2.innerHTML = `<svg width="${w2}" height="${M.H}" viewBox="0 0 ${w2} ${M.H}">${sv}</svg>`;
  $('#tlbg .l1').style.width = (TL.W * .12 + vw + 500) + 'px';
}
function buildMini() {
  const W = TL.W;
  $('#mmIn').innerHTML = TL.segs.map(g => `<div class="me" style="left:${g.x0 / W * 100}%;width:${(g.x1 - g.x0) / W * 100}%;--ec:${g.col}"><span>${ROMAN[g.ei]}</span></div>`).join('')
    + ST.map(s => `<i class="mt" data-mn="${s.n}" style="left:${POS[s.n] / W * 100}%;--sp:${spVar(s.sp)}"></i>`).join('');
}
function observeTrack() {
  if (TL.io) TL.io.disconnect();
  const els = $$('#track .pre');
  if (REDUCE || !('IntersectionObserver' in window)) { els.forEach(e => e.classList.remove('pre')); return; }
  TL.io = new IntersectionObserver(ents => {
    let i = 0;
    ents.forEach(en => { if (!en.isIntersecting) return; const el = en.target, d = Math.min(i++ * 55, 440); el.style.setProperty('--d', d + 'ms'); el.classList.add('in'); TL.io.unobserve(el); setTimeout(() => el.classList.remove('pre', 'in'), 650 + d); });
  }, { root: $('#trackwrap'), rootMargin: '0px 120px', threshold: .02 });
  els.forEach(e => TL.io.observe(e));
}
function onTlScroll() {
  if (TL.raf) return;
  TL.raf = requestAnimationFrame(() => {
    TL.raf = 0; const wrap = $('#trackwrap'), sl = wrap.scrollLeft, vw = wrap.clientWidth, W = TL.W || 1;
    $('#tlbg .l1').style.transform = `translate3d(${-sl * .12}px,0,0)`; $('#tlbg .l2').style.transform = `translate3d(${-sl * .45}px,0,0)`;
    const v = $('#mmv'); v.style.left = (sl / W * 100) + '%'; v.style.width = (vw / W * 100) + '%';
    $('#mm').setAttribute('aria-valuenow', String(Math.round(sl / Math.max(1, W - vw) * 100)));
    $('.tlfade.l').style.opacity = sl > 8 ? 1 : 0; $('.tlfade.r').style.opacity = sl < W - vw - 8 ? 1 : 0;
    const cx = sl + vw / 2; let it = TL.items[0];
    for (const i of TL.items) { if (i.x <= cx + 60) it = i; else break; }
    if (it && TL.lastY !== it.y + it.e) {
      TL.lastY = it.y + it.e; const o = $('#odoY'); o.textContent = it.y; $('#odoE').textContent = it.e;
      if (!REDUCE) { o.classList.remove('tick'); void o.offsetWidth; o.classList.add('tick'); }
    }
  });
}
function paintNodes() {
  let k = 0; const cur = String(S.cur), cs = byN[S.cur];
  $$('#track .node').forEach(b => {
    const key = b.dataset.n, s = byN[key], ok = !s || matchF(s);
    b.classList.toggle('read', !!S.seen[key]); b.classList.toggle('cur', cur === key); b.classList.toggle('dim', !ok);
    if (s && ok && b.classList.contains('tcard')) k++;
  });
  $$('#mm .mt').forEach(t => { const s = byN[t.dataset.mn]; t.classList.toggle('read', !!S.seen[s.n]); t.classList.toggle('cur', cur === t.dataset.mn); t.classList.toggle('dim', !matchF(s)); });
  $$('#track [data-era-st]').forEach(b => b.classList.toggle('cur', !!cs && cs.era === b.dataset.eraSt));
  ERAS.forEach(e => { const el = $(`#track [data-ecount="${e.id}"]`); if (el) { const L = ST.filter(s => s.era === e.id); el.textContent = L.filter(s => S.seen[s.n]).length + '/' + L.length + ' lidos'; } });
  const any = filt.sp || filt.task || filt.q; $('#fCount').textContent = any ? `${k} de ${NST}` : '';
  $$('#spchips button').forEach(b => b.setAttribute('aria-pressed', String(filt.sp === b.dataset.sp)));
}
function hlNode(n) {
  $$('#track .rn.hl, #mm .mt.hl').forEach(e => e.classList.remove('hl'));
  if (n) { const a = $(`#track .rn[data-n="${n}"]`), b = $(`#mm .mt[data-mn="${n}"]`); a && a.classList.add('hl'); b && b.classList.add('hl'); }
}
const dOpen = () => document.body.classList.contains('dopen');
const dOff = () => dOpen() && innerWidth >= 900 ? $('#drawer').offsetWidth : 0;
function camera(x, dur) {
  const wrap = $('#trackwrap'), vw = wrap.clientWidth - dOff(), sl = wrap.scrollLeft;
  if (x > sl + vw * .3 && x < sl + vw * .7) return;
  const target = Math.max(0, Math.min(TL.W - vw, x - vw / 2));
  cancelAnimationFrame(TL.cam);
  if (REDUCE) { wrap.scrollLeft = target; return; }
  const t0 = performance.now(), from = sl, D = Math.max(380, dur * 1000);
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const f = t => { const p = Math.min(1, (t - t0) / D); wrap.scrollLeft = from + (target - from) * (dur ? p : ease(p)); if (p < 1) TL.cam = requestAnimationFrame(f); };
  TL.cam = requestAnimationFrame(f);
}
function dust(dir) {
  if (!boat.el) return; const tr = $('#track'), d = document.createElement('span');
  d.className = 'dust'; d.style.left = (parseFloat(getComputedStyle(boat.el).left) + dir * 16) + 'px'; d.style.top = (TL.M.H - 24) + 'px'; d.style.setProperty('--dx', dir * 12 + 'px');
  tr.appendChild(d); setTimeout(() => d.remove(), 650);
}
function burst(n) {
  if (REDUCE) return; const c = $(`#track .tcard[data-n="${n}"]`); if (!c) return;
  const tr = $('#track'), x = c.offsetLeft + c.offsetWidth / 2, y = c.offsetTop + 18, s = byN[n];
  for (let i = 0; i < 16; i++) {
    const p = document.createElement('span'), a = i / 16 * Math.PI * 2 + Math.random() * .3, r = 40 + Math.random() * 46;
    p.className = 'spark'; p.style.left = x + 'px'; p.style.top = y + 'px';
    p.style.setProperty('--dx', Math.cos(a) * r + 'px'); p.style.setProperty('--dy', Math.sin(a) * r * .8 + 'px'); p.style.setProperty('--c', i % 3 ? '#f5cf3b' : spVar(s.sp));
    tr.appendChild(p); setTimeout(() => p.remove(), 950);
  }
}
let bubT = 0;
function bubble(txt, delay, ms) {
  const b = $('#bub'); if (!b) return; clearTimeout(bubT); b.classList.remove('on');
  bubT = setTimeout(() => { b.textContent = txt; b.style.left = (parseFloat(boat.el.style.left) + TL.M.bh * .34) + 'px'; b.classList.add('on'); bubT = setTimeout(() => b.classList.remove('on'), ms || 2800); }, (delay || 0) * 1000 + 80);
}
function walkTo(key) {
  const x = POS[key]; if (x == null || !boat.el) return 0;
  const old = parseFloat(boat.el.style.left), dist = isNaN(old) ? 0 : Math.abs(x - old);
  let dur = 0; clearInterval(walkTo.d); clearTimeout(walkTo.t);
  if (dist > 2 && !REDUCE) {
    dur = Math.min(1.9, .3 + dist / 1500); const dir = x < old ? 1 : -1;
    boat.el.style.transitionDuration = dur + 's'; boat.el.src = SPR.aponta; boat.el.classList.toggle('flip', x < old); boat.el.classList.add('walk'); SFX.step();
    walkTo.d = setInterval(() => dust(dir), 110);
    walkTo.t = setTimeout(() => { clearInterval(walkTo.d); boat.el.classList.remove('walk', 'flip'); boat.set(boat.cur || boat.base); }, dur * 1000);
  } else boat.el.style.transitionDuration = '0s';
  boat.el.style.left = x + 'px';
  camera(x, dur);
  return dur;
}
function setupTrack() {
  const wrap = $('#trackwrap'); let st = null;
  wrap.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button !== 0) return; st = { x: e.clientX, sl: wrap.scrollLeft, moved: false }; });
  addEventListener('pointermove', e => { if (!st) return; const dx = e.clientX - st.x; if (!st.moved && Math.abs(dx) > 6) { st.moved = true; wrap.classList.add('drag'); cancelAnimationFrame(TL.cam); $('#tip').style.display = 'none'; } if (st.moved) wrap.scrollLeft = st.sl - dx; });
  addEventListener('pointerup', () => { if (!st) return; if (st.moved) TL.dragged = Date.now(); wrap.classList.remove('drag'); st = null; });
  wrap.addEventListener('click', e => { if (Date.now() - TL.dragged < 80) { e.stopPropagation(); e.preventDefault(); } }, true);
  wrap.addEventListener('scroll', onTlScroll, { passive: true });
  wrap.addEventListener('wheel', () => cancelAnimationFrame(TL.cam), { passive: true });
  wrap.addEventListener('touchstart', () => cancelAnimationFrame(TL.cam), { passive: true });
  const mm = $('#mm'); let md = false;
  const jump = (cx, smooth) => { const r = mm.getBoundingClientRect(); cancelAnimationFrame(TL.cam); wrap.scrollTo({ left: (cx - r.left) / r.width * TL.W - wrap.clientWidth / 2, behavior: smooth && !REDUCE ? 'smooth' : 'auto' }); };
  mm.addEventListener('pointerdown', e => { md = true; try { mm.setPointerCapture(e.pointerId); } catch (x) { /* sem captura */ } jump(e.clientX, true); });
  mm.addEventListener('pointermove', e => { if (md) jump(e.clientX, false); });
  ['pointerup', 'pointercancel'].forEach(ev => mm.addEventListener(ev, () => { md = false; }));
  mm.addEventListener('keydown', e => { if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; e.preventDefault(); e.stopPropagation(); wrap.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * wrap.clientWidth * .6, behavior: REDUCE ? 'auto' : 'smooth' }); });
  $('#track').addEventListener('mouseover', e => { const c = e.target.closest('.tcard'); hlNode(c ? c.dataset.n : null); });
  $('#track').addEventListener('mouseleave', () => hlNode(null));
  $('#spchips').innerHTML = SP_ORDER.map(sp => `<button type="button" data-sp="${sp}" style="--c:${spVar(sp)}" aria-pressed="false" aria-label="${esc(SP[sp].pl)}" data-tt="${esc(SP[sp].pl)}" data-tb="${ST.filter(x => x.sp === sp).length} estudos. Clique para filtrar; clique de novo para mostrar todos.">${spIcon(sp)}</button>`).join('');
  $('#spchips').onclick = e => { const b = e.target.closest('button'); if (!b) return; filt.sp = filt.sp === b.dataset.sp ? '' : b.dataset.sp; $('#fSp').value = filt.sp; SFX.tab(); paintNodes(); };
  $('#bUnread').onclick = () => {
    const keys = ST.map(s => s.n).filter(n => matchF(byN[n])), i0 = keys.indexOf(S.cur);
    const nx = [...keys.slice(i0 + 1), ...keys.slice(0, i0 + 1)].find(n => !S.seen[n]);
    if (nx) select(nx); else say('Todos os estudos deste recorte já foram lidos.', 'vibra');
  };
}

/* ====================== painéis de panorama (entrada das abas) ====================== */
function panoramas() {
  const yrs = {}; ST.forEach(s => { yrs[s.y] = (yrs[s.y] || 0) + 1; });
  const nSub = ST.reduce((a, s) => a + s.mtx.groups.reduce((b, g) => b + g.s.length, 0), 0);
  const br = ST.filter(s => s.br).length, tasks = new Set(ST.map(s => s.task)).size;
  const eraOfY = y => ERAS.findIndex(e => y >= e.de && y <= e.ate);
  let bars = ''; const bw = 10, gap = 2, H = 70;
  for (let y = 1983; y <= 2026; y++) { const i = y - 1983, c = yrs[y] || 0, x = i * (bw + gap), h = c ? 8 + c * 13 : 2, ei = eraOfY(y);
    bars += `<rect x="${x}" y="${H - h}" width="${bw}" height="${h}" fill="${c ? ERA_COL[ei] : '#2b2e55'}"><animate attributeName="height" from="0" to="${h}" dur=".7s" begin="${(i * .015).toFixed(3)}s" fill="freeze"/><animate attributeName="y" from="${H}" to="${H - h}" dur=".7s" begin="${(i * .015).toFixed(3)}s" fill="freeze"/></rect>`; }
  const W = 44 * (bw + gap);
  bars += [1983, 1993, 2006, 2017, 2026].map(y => `<text x="${(y - 1983) * (bw + gap) + (y === 1983 ? 0 : y === 2026 ? bw : bw / 2)}" y="${H + 14}" text-anchor="${y === 1983 ? 'start' : y === 2026 ? 'end' : 'middle'}" font-size="11" fill="#8a8db8" font-family="VT323, monospace">${y}</text>`).join('');
  const fams = { ins: 0, res: 0, tar: 0, nao: 0, sem: 0 }; const toks = [];
  ST.forEach(s => s.mtx.groups.forEach(g => g.s.forEach(t => { const f = STATES[t.st].f; fams[f]++; toks.push(f); })));
  const ordF = ['ins', 'res', 'tar', 'nao', 'sem'];
  const mos = toks.slice().sort((a, b) => ordF.indexOf(a) - ordF.indexOf(b)).map((f, i) => `<i style="background:var(${FAM[f][0]});--k:${i}"></i>`).join('');
  const maxSp = Math.max(...SP_ORDER.map(sp => ST.filter(s => s.sp === sp).length));
  const spRows = SP_ORDER.map(sp => { const L = ST.filter(s => s.sp === sp), n = L.reduce((a, s) => a + (+s.N || 0), 0);
    return `<span style="color:${spVar(sp)}">${spIcon(sp)}</span><span class="bar" style="--c:${spVar(sp)}"><b style="width:${L.length / maxSp * 100}%"></b></span><span class="v">${L.length} est. · ${n} suj.</span>`; }).join('');
  const pickN = [8, 13, 36, 40, 3, 27, 43, 11, 30, 17, 34, 24], th = [];
  pickN.concat(ST.map(s => s.n)).forEach(n => { const s = byN[n]; if (s && th.length < 8 && s.media.length && !th.some(x => x.n === n)) th.push(s); });
  const nFig = ST.reduce((a, s) => a + s.media.length, 0), nFigS = ST.filter(s => s.media.length).length;
  const fl = { ok: 0, ressalva: 0, diverge: 0 }; ST.forEach(s => fl[s.flag]++);
  const tabRows = [1, 2, 18, 40].map(n => byN[n]).map(s => `<tr><td>${esc(s.ref)}</td><td>${esc(s.sp)}</td><td>N ${s.N}</td><td>${esc(s.ins)}</td><td class="f" style="color:${s.flag === 'ok' ? 'var(--o-res)' : s.flag === 'diverge' ? 'var(--o-tar)' : 'var(--s4)'}">${FLAGL[s.flag]}</td></tr>`).join('');
  const eras = ERAS.map((e, i) => { const q = S.quiz[e.id] || {}; return `<span class="${q.done ? 'ok' : ''}">${eraArt(e.id, 2)}${ROMAN[i]}${q.done ? ' ✓' : ''}</span>`; }).join('');
  const nQ = Object.values(S.quiz).filter(q => q.done).length;
  const P = DATA.prisma, fun = [['identificados', P.total], ['triados', P.triados], ['texto completo', P.eleg], ['incluídos', P.incl]];
  const funH = fun.map(([l, v]) => `<div><b style="width:${Math.max(6, v / P.total * 62)}%"></b><em>${v}</em> ${l}</div>`).join('');
  const jn = {}; ST.forEach(s => { jn[s.jn] = (jn[s.jn] || 0) + 1; });
  const jnH = Object.entries(jn).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `<div><span>${esc(k)}</span><em>${v}</em></div>`).join('');
  const nAlb = DATA.album.filter(albumOpen).length, nAch = Object.keys(S.ach).length;
  const nextE = ERAS.find(e => !(S.quiz[e.id] || {}).done);
  const prow = (go, l, v, t) => `<button class="prow" data-pgo="${go}"><span>${l}</span><span class="bar"><b style="width:${v / t * 100}%"></b></span><span class="v">${v}/${t}</span></button>`;
  const card = (o) => `<div class="pcard ${o.w || ''}" data-pgo="${o.go}" role="link" tabindex="0" style="--ac:${o.ac}" aria-label="${esc(o.t)}. Abrir ${esc(o.tab)}"><div class="pk"><span>${o.tab}</span><span>${o.k || ''}</span></div><h3>${o.t}</h3>${o.d ? `<p class="pd">${o.d}</p>` : ''}${o.body}<div class="pcta">${o.cta} <i>▶</i></div></div>`;
  $('#pgrid').innerHTML = procCards();
  $('#pnums').innerHTML = [
    card({ w: 'w2', go: 'panorama', tab: 'Dados', ac: 'var(--s4)', t: 'A área em números', d: '',
      body: `<div class="pnums"><div><b>43</b><span>estudos</span></div><div><b>${nSub}</b><span>sujeitos (soma do N)</span></div><div><b>6</b><span>espécies</span></div><div><b>${br}</b><span>estudos brasileiros</span></div><div><b>${tasks}</b><span>tarefas</span></div></div><svg class="pyrs" viewBox="-2 0 ${W + 4} ${H + 18}" role="img" aria-label="Estudos por ano, 1983 a 2026">${bars}</svg>`, cta: 'Ver todos os dados' }),
    card({ go: 'panorama', tab: 'Dados', ac: 'var(--o-ins)', t: `Desfecho dos ${nSub} sujeitos`, d: '',
      body: `<div class="pmos" aria-hidden="true">${mos}</div><div class="pleg">${ordF.map(f => `<span><i style="background:var(${FAM[f][0]})"></i>${FAM[f][1].split(',')[0]} ${fams[f]}</span>`).join('')}</div>`, cta: 'Ver por estudo' }),
  ].join('');
  $$('#pnums .pcard[role="link"]').forEach(c => c.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); c.click(); } });
}
function gameStatus(k) { const g = (S.games || {})[k]; return g && g.lv >= 2 ? '<span class="pst ok">✓ resolvido</span>' : g && g.lv >= 0 ? `<span class="pst">${g.lv + 1}/3</span>` : ''; }
function procCards() {
  return PROCS.map(P => { const L = ST.filter(s => s.task === P.task), sps = [...new Set(L.map(s => s.sp))], l = P.lv[2]();
    return `<button class="prc" data-gproc="${P.k}" aria-label="${esc(P.task)}: ${L.length} estudos">${stageSvg(l, 'isvg' + (P.top ? ' top' : ''))}${gameStatus(P.k)}<span class="prb"><b>${esc(P.task)}</b><span class="prm"><span class="prsp">${sps.map(sp => `<i style="color:${spVar(sp)}">${spIcon(sp)}</i>`).join('')}</span>${L.length} ${L.length === 1 ? 'estudo' : 'estudos'}</span></span></button>`; }).join('');
}
/* ====================== tela de procedimentos ====================== */
let procCur = null;
function procedimentos() {
  const box = $('#procBox');
  if (!procCur) { box.innerHTML = `<div class="procgrid big">${procCards()}</div><p class="u-faint u-mt">Cada procedimento tem dois treinos e um teste. Nos treinos você aprende um repertório de cada vez; no teste, a situação só se resolve combinando os dois. As figuras dos artigos estão na <button class="lnk" data-go="aparatos">galeria de aparatos</button>.</p>`; return; }
  const P = PROC[procCur], L = ST.filter(s => s.task === P.task), ys = L.map(s => s.y), sps = [...new Set(L.map(s => s.sp))];
  const med = L.flatMap(s => s.media.map((m, i) => ({ s, m, i }))).slice(0, 12);
  box.innerHTML = `<button class="lnk back" data-gproc="">← Todos os procedimentos</button>
<div class="pdh"><div><div class="kick">Procedimento</div><h2>${esc(P.task)}</h2><div class="pdm">${sps.map(sp => `<span class="chip" style="border-color:${spVar(sp)}"><span style="color:${spVar(sp)}">${spIcon(sp)}</span>${esc(sp)}</span>`).join('')}<span class="vt">${L.length} ${L.length === 1 ? 'estudo' : 'estudos'} · ${Math.min(...ys)}${ys.length > 1 ? '–' + Math.max(...ys) : ''} · ${L.reduce((a, s) => a + s.N, 0)} sujeitos</span></div></div>
<div class="pdplay">${gameStatus(P.k)}<button class="btn hot big" data-game="${P.k}">▶ Resolva você mesmo</button></div></div>
<div class="panel pdill">${procIllus(P.k)}</div>
<div class="pdgrid"><div class="panel pdata"><h3>Resultados por estudo</h3><div class="pdleg"><span><i class="lres"></i>resolveram na 1ª exposição (Figura 4)</span><span><i class="lins"></i>com insight (Tabela 1)</span><span>auditoria: <i class="pdf ok"></i> conferido <i class="pdf ressalva"></i> com ressalva <i class="pdf diverge"></i> diverge</span><span>clique para abrir a ficha</span></div>
${L.map(s => `<button class="pdrow" data-go-n="${s.n}"><span class="pdy">${s.y}</span><span class="pdr"><b>${esc(s.ref)}</b><span class="pdsp" style="color:${spVar(s.sp)}">${spIcon(s.sp)}</span></span><span class="pdn">N ${s.N}</span><span class="pdb" title="Tabela 1: ${esc(s.rp)}"><span>${esc(s.p1 || short(s.rp))}</span>${numBar(s.p1 || s.rp, 'res')}</span><span class="pdb" title="Tabela 1: ${esc(s.ins)}"><span>${esc(short(s.ins))}</span>${numBar(s.ins, 'ins')}</span><span class="pdf ${s.flag}" title="Auditoria: ${FLAGL[s.flag]}"></span></button>`).join('')}</div>
${med.length ? `<div class="panel pdmed"><h3>Aparatos nos artigos</h3><div class="pdthumbs">${med.map(({ s, m, i }) => `<button data-spot="${s.n}" data-ctx="all" data-i="${i}" aria-label="${esc(s.ref)}"><img src="${esc(m.thumb)}" data-full="${esc(m.src)}" data-fb="${s.n}" alt="" loading="lazy"><span>${esc(s.ref)}</span></button>`).join('')}</div></div>` : ''}</div>`;
  illusRun(box);
}
function progresso() {
  const nG = nProcDone(), nA = DATA.album.filter(albumOpen).length, nC = Object.keys(S.ach).length, nQ = Object.values(S.quiz).filter(q => q.done).length;
  const row = (l, v, t, go) => `<button class="prow" data-go="${go}"><span>${l}</span><span class="bar"><b style="width:${v / t * 100}%"></b></span><span class="v">${v}/${t}</span></button>`;
  $('#progBox').innerHTML = `<div class="panel pgsum"><img src="${SPR.vibra}" alt=""><div><div class="kick">Nível</div><div class="pgr">${esc(rankOf(S.pts))}</div><div class="vt pgp">${pad(S.pts, 4)} pontos</div></div>
<div class="pgrows">${row('Fichas lidas', nSeen(), NST, 'caderno')}${row('Procedimentos resolvidos', nG, PROCS.length, 'procedimentos')}${row('Pré-história', nPre(), PRE.length, 'prehistoria')}${row('Tenerife (bônus)', nKh(), KH.length, 'kohler')}${row('Desafios por era', nQ, 5, 'desafios')}${row('Figurinhas do álbum', nA, DATA.album.length, 'album')}${row('Conquistas', nC, ACH.length, 'conquistas')}</div></div>`;
}

/* ====================== seleção e ficha ====================== */
let curTab = 'resumo';
function select(key, opts = {}) {
  key = (key === 'pro' || key === 'epi') ? key : +key;
  if (key !== 'pro' && key !== 'epi' && !byN[key]) key = 'pro';
  S.cur = key; save(); const dur = walkTo(key); paintNodes();
  if (opts.open === false) return;
  const first = !S.seen[key];
  if (key === 'pro' || key === 'epi') {
    renderSpecial(key); openDrawer(); if (first) { S.seen[key] = 1; addPts(20, $('#ficha')); }
    say(key === 'pro' ? 'Antes dos estudos com pombos, Köhler descreveu o insight em chimpanzés.' : 'Em 2026, a linha brasileira completa vinte anos; no mesmo ano, a Science publicou um estudo com mamangavas.', key === 'pro' ? 'pensa' : 'vibra');
    bubble(key === 'pro' ? 'Köhler, 1917' : '2026: mamangavas', dur); history.replaceState(null, '', '#jornada'); return;
  }
  const s = byN[key];
  curTab = opts.tab || 'resumo';
  renderFicha(s); openDrawer(); markTab(s.n, 'sujeitos');
  if (first) {
    S.seen[key] = 1; S.note.push(key); SFX.open();
    addPts(10, $('#ficha .head'));
    if (eraDone(s.era) && !S.note.includes(s.era)) { S.note.push(s.era); save(); addPts(50, false); const e = eraById[s.era]; setTimeout(() => toast('vibra', 'Era completa +50', 'Era ' + ROMAN[e.idx] + ' · ' + e.nome, 'O resumo da era foi anotado no caderno. O desafio está no cartão da era e na aba Desafios.'), 700); }
    paintNodes(); hud();
  }
  const lines = s.flag === 'diverge' ? ['A auditoria encontrou diferença entre a Tabela 1 e a fonte primária; veja a aba "Insight?".', 'celular']
    : s.bast.length ? ['Este estudo tem notas de bastidores, na aba marcada com estrela.', 'ideia']
    : [pick(['Qual é a unidade de análise deste estudo?', 'Anotado no caderno.', 'Verifique se houve resolução e se ela teve topografia de insight.', 'Observe a história de treino dos sujeitos.', 'Os valores mudam conforme a janela: primeiro teste, reteste ou estudo inteiro.']), 'pensa'];
  say(`${s.ref}: ${lines[0]}`, lines[1]);
  bubble(bubText(s), dur); const fi = frac(s.ins); if (fi && fi[0]) setTimeout(() => burst(s.n), dur * 1000 + 60);
  history.replaceState(null, '', '#estudo-' + s.n);
}
let dRet = null;
function openDrawer() {
  const d = $('#drawer'), was = dOpen();
  if (!was) { dRet = document.activeElement; d.classList.add('on'); d.setAttribute('aria-hidden', 'false'); document.body.classList.add('dopen'); }
  $('#ficha').scrollTop = 0; $('#dBoat').src = SPR[boat.cur || 'pensa'];
  if (!was) setTimeout(() => { camera(POS[S.cur], 0); const f = $('#drawer [data-dclose]'); f && f.focus({ preventScroll: true }); }, 60);
}
function closeDrawer() {
  if (!dOpen()) return; const d = $('#drawer'); d.classList.remove('on'); d.setAttribute('aria-hidden', 'true'); document.body.classList.remove('dopen');
  const c = $(`#track .tcard[data-n="${S.cur}"]`) || $('#trackwrap'); (c || dRet) && (c || dRet).focus({ preventScroll: true });
}
const pick = a => a[Math.floor(Math.random() * a.length)];
function step(d) {
  const keys = ORDER.filter(k => k === 'pro' || k === 'epi' || matchF(byN[k]));
  let i = keys.findIndex(k => String(k) === String(S.cur)); if (i < 0) i = 0;
  const j = Math.min(keys.length - 1, Math.max(0, i + d)); if (j !== i) select(keys[j], { open: dOpen() });
}
function chips(s) {
  const e = eraById[s.era];
  return `<span class="chip">Nº ${pad(s.ix)}</span><span class="chip">${s.y}</span><span class="chip">Era ${ROMAN[e.idx]}</span>`
    + `<span class="chip" style="border-color:${spVar(s.sp)}"><span style="color:${spVar(s.sp)}">${spIcon(s.sp)}</span>${esc(s.sp)}</span>`
    + `<span class="chip">${esc(s.task)}</span><span class="chip">${esc(s.doc)}</span>${s.br ? '<span class="chip" style="color:var(--s4)">Brasil</span>' : ''}`;
}
const FLAGL = { ok: 'Confere', ressalva: 'Com ressalva', diverge: 'Diverge' };
const TABS = [['resumo', 'Resumo'], ['metodo', 'Pergunta e método'], ['result', 'Resultados'], ['sujeitos', 'Sujeitos'], ['insight', 'Insight?'], ['lim', 'Limitações'], ['contexto', 'Contexto']];
const DET = [['resumo', 'Resumo dos resultados'], ['metodo', 'Pergunta e procedimento'], ['result', 'Resultados detalhados'], ['insight', 'Insight e auditoria'], ['lim', 'Limitações'], ['contexto', 'Contribuição e estudos relacionados']];
function numBar(v, cls) { const f = frac(v); const w = f ? f[0] / f[1] * 100 : 0; return `<i class="mb ${cls}"><u style="width:${w}%"></u></i>`; }
function renderFicha(s) {
  const P = procOf(s.task), e = eraById[s.era], seenT = S.tabs[s.n] || [];
  const det = DET.concat(s.bast.length ? [['bast', '★ Bastidores']] : []);
  $('#ficha').innerHTML = `<div class="head"><div class="chips"><span class="chip">${s.y}</span><span class="chip">Era ${ROMAN[e.idx]}</span><span class="chip" style="border-color:${spVar(s.sp)}"><span style="color:${spVar(s.sp)}">${spIcon(s.sp)}</span>${esc(s.sp)}</span><button class="chip chipb" data-gproc="${P.k}">${esc(s.task)} ▸</button><span class="chip">${esc(s.doc)}</span>${s.br ? '<span class="chip" style="color:var(--s4)">Brasil</span>' : ''}</div>
<h3 class="st">${esc(s.st)}</h3><p class="teaser">${md(s.teaser)}</p></div>
<div class="fx">
<div class="fnums"><div><b>${s.N}${s.nfn ? `<sup>${s.nfn}</sup>` : ''}</b><span>sujeitos</span></div><div><b>${esc(s.p1 || short(s.rp))}</b><span>${s.p1 ? 'resolveram na 1ª exposição' : 'resolveram'}</span>${numBar(s.p1 || s.rp, 'res')}${s.pa ? `<em>${esc(s.pa)} em algum momento</em>` : ''}</div><div><b>${esc(short(s.ins))}</b><span>com insight</span>${numBar(s.ins, 'ins')}${codeOf(s.ins) ? `<em>${esc(codeOf(s.ins))}</em>` : ''}</div>
<div class="faud ${s.flag}"><span class="flag ${s.flag}">${FLAGL[s.flag]}</span>${esc(s.aud)}</div><div class="ft1"><b>Tabela 1</b> RP: ${esc(s.rp)} · Insight: ${esc(s.ins)}${s.p1 ? `<br><b>Figura 4</b> ${esc(s.p1)} na primeira exposição elegível, ${esc(s.pa)} em algum momento` : ''}</div></div>
<div class="fbox">${matrix(s)}</div>
<div class="fproc"><div class="fph"><div><div class="kick">O procedimento</div><b>${esc(P.nome)}</b></div><button class="btn hot" data-game="${P.k}">▶ Resolva você mesmo</button></div>${procIllus(P.k, true)}</div>
${s.media.length ? `<div class="fmedia">${s.media.map((m, i) => `<button class="fthumb" data-spot="${s.n}" data-ctx="all" data-i="${i}" aria-label="Ampliar figura ${i + 1}"><img src="${esc(m.thumb)}" data-full="${esc(m.src)}" data-fb="${s.n}" alt="${esc(m.alt || '')}" loading="lazy"></button>`).join('')}</div>` : ''}
<div class="cit">${md(s.cit)}${s.fn ? `<sup>${s.fn}</sup>` : ''}</div>
<div class="links">${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">Acessar o estudo ↗</a>` : `<span class="chip">Sem link público</span>`}${s.ju ? `<a href="${esc(s.ju)}" target="_blank" rel="noopener">${esc(s.jn)} ↗</a>` : ''}${s.links.map(l => `<a href="${esc(l.u)}" target="_blank" rel="noopener">${esc(l.l)} ↗</a>`).join('')}<button data-copy="${s.n}">⧉ Copiar referência</button></div>
<div class="fmore">${det.map(([k, l]) => `<details data-det="${k}"><summary>${l}${seenT.includes(k) ? '' : '<span class="new"></span>'}</summary><div class="pane"></div></details>`).join('')}</div>
</div>
<div class="foot"><span class="noted">✎ Anotado no caderno do Boatacon</span><span class="u-row"><button class="btn" data-step="-1">◀ Anterior</button><button class="btn hot" data-step="1">Próximo ▶</button></span></div>`;
  illusRun($('#ficha'));
}
function renderSpecial(k) {
  const sp = SPECIAL[k];
  $('#ficha').innerHTML = `<div class="head"><div class="chips"><span class="chip">${sp.chip}</span><span class="chip">Fora dos ${NST}</span></div><h3 class="st">${sp.tit}</h3></div><div class="pane">${sp.html}</div>
<div class="foot"><span class="noted">${S.seen[k] ? '✓ Visitado' : ''}</span><span class="u-row"><button class="btn" data-step="-1">◀ Anterior</button><button class="btn hot" data-step="1">${k === 'pro' ? 'Começar em 1983 ▶' : 'Próximo ▶'}</button></span></div>`;
}
function markTab(n, k) {
  const arr = S.tabs[n] = S.tabs[n] || [];
  if (!arr.includes(k)) { arr.push(k); save(); const sm = $(`#ficha details[data-det="${k}"] summary`); addPts(k === 'bast' ? 15 : 5, sm); const t = sm && $('.new', sm); t && t.remove(); }
}
function pane(s, k) {
  const H = (t) => `<h4>${t}</h4>`;
  switch (k) {
    case 'resumo': return H('Resumo dos resultados') + `<p>${md(s.para)}</p>` + `<div class="note"><b class="px" style="font-size:8px;color:var(--s3)">ANOTAÇÃO DO BOATACON</b><br>${md(s.lesson)}</div>`;
    case 'metodo': return H('Pergunta de pesquisa') + `<p>${md(s.q)}</p>` + H('Aparato') + `<p>${md(s.ap)}</p>` + H('Procedimento') + `<p>${md(s.proc)}</p>`;
    case 'result': return H('Resultados') + `<p>${md(s.res)}</p>` + H('Unidade de análise') + `<p>${md(s.unit)}</p>` + H('Páginas conferidas na fonte') + `<p>${md(s.pages)}</p>`;
    case 'sujeitos': return matrix(s);
    case 'insight': return H('Como a fonte trata o insight') + `<p>${md(s.insI)}</p>` + H('Tabela 1 e fonte primária') + `<p><span class="flag ${s.flag}">${FLAGL[s.flag]}</span>${esc(s.aud)}</p>` + (s.dec ? H('Decisão da auditoria') + `<p>${md(s.dec)}</p>` : '') + `<p class="u-faint">Status: ${esc(s.audst)}</p>`;
    case 'lim': return H('Limitações e ressalvas') + `<p>${md(s.lim)}</p>` + (s.disc.length ? H('Inconsistências documentadas na fonte') + `<ul>${s.disc.map(d => `<li>${md(d)}</li>`).join('')}</ul>` : '');
    case 'contexto': return H('Contribuição') + `<p>${md(s.contrib)}</p>` + (s.eixo ? H('Eixo de leitura') + `<p>${md(s.eixo)}</p>` : '') + (s.perg ? H('Pergunta-guia') + `<p><em>${md(s.perg)}</em></p>` : '')
      + (s.rel.length ? H('Estudos relacionados') + `<div class="rel">${s.rel.map(n => `<button data-go-n="${n}">${esc(byN[n].ref)}</button>`).join('')}</div>` : '') + H('Temas') + `<div class="tags">${s.tags.map(t => `<span>${esc(t)}</span>`).join('')}</div>`;
    case 'bast': return s.bast.map(b => `<div class="bastbox"><div class="k">${{ depoimento: 'Depoimento pessoal', documento: 'Registro documental', biografia: 'Contexto biográfico', contexto: 'Contexto' }[b.tipo] || 'Bastidores'}</div><h5>${esc(b.tit)}</h5><p>${md(b.txt)}</p><small>Fonte: ${/^https?:/.test(b.fonte) ? `<a href="${esc(b.fonte)}" target="_blank" rel="noopener">${esc(b.fonte)}</a>` : esc(b.fonte)}</small></div>`).join('')
      + `<p class="u-faint">Bastidores são memórias e documentos sobre as pessoas e os laboratórios. Não são evidência experimental e não entram no artigo.</p>`;
  }
  return '';
}
function matrix(s) {
  const all = s.mtx.groups.flatMap(g => g.s);
  const present = Object.keys(STATES).filter(k => all.some(t => t.st === k));
  const cnt = k => all.filter(t => t.st === k).length;
  const big = all.length > 40;
  let h = `<h4>Desfecho de cada sujeito · janela: ${esc(s.mtx.jan)}</h4><div class="mx-legend">${present.map(k => `<span>${tok(k, k, '', false).replace('tabindex="0"', '')} ${esc(STATES[k].l)}</span>`).join('')}</div>`;
  h += s.mtx.groups.map(g => `<div class="mx-group"><div class="gl">${esc(g.g)} (${g.s.length})</div><div class="toks">${g.s.map((t, i) => tok(t.st, (t.id || 'Sujeito ' + (i + 1)) + ' · ' + g.g, t.nt, big)).join('')}</div></div>`).join('');
  h += `<div class="mx-sum">${present.map(k => `<span>${esc(STATES[k].l.split(' (')[0].split(';')[0])}: <b>${cnt(k)}</b></span>`).join(' · ')}</div>`;
  if (s.table) (Array.isArray(s.table) ? s.table : [s.table]).forEach(t => { h += `<h4>${esc(t.tit || 'Dados por grupo ou experimento')}</h4><div class="dtwrap"><table class="dt"><caption>${esc(t.cap)}</caption><thead><tr>${t.head.map(x => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r => `<tr>${r.map(x => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; });
  h += `<p class="u-note u-mt">Classificação feita para este microjogo a partir da auditoria das fontes primárias. Toque ou passe o mouse em cada quadrado. Sujeitos sem código no artigo aparecem como "Sujeito n".</p>`;
  return h;
}


/* ====================== aparatos: galeria e destaque ====================== */
const FAMS = DATA.familias;
const famOf = s => FAMS.find(f => f.tasks.includes(s.task));
let famCur = 'caixa';
const thumb = s => s.media.length ? `<img data-fb="${s.n}" src="${esc(s.media[0].thumb)}" data-full="${esc(s.media[0].src)}" alt="${esc(s.media[0].alt || s.media[0].cap || s.ap)}" loading="lazy">` : scene(s.task, s.sp);
function aparatos() {
  $('#famtabs').innerHTML = FAMS.map(f => `<button role="tab" data-fam="${f.id}" class="${f.id === famCur ? 'on' : ''}" aria-selected="${f.id === famCur}">${esc(f.nome)}<span class="ct">${ST.filter(s => f.tasks.includes(s.task)).length}</span></button>`).join('');
  const f = FAMS.find(x => x.id === famCur), list = ST.filter(s => f.tasks.includes(s.task));
  const sps = [...new Set(list.map(s => s.sp))], ys = list.map(s => s.y), reais = list.filter(s => s.media.length).length;
  $('#famintro').innerHTML = `<div>${scene(f.tasks[0], list[0].sp)}</div><div><h3>${esc(f.nome)}</h3><p>${esc(f.txt)}</p><div class="sps">${sps.map(sp => `<span class="chip" style="border-color:${spVar(sp)}"><span style="color:${spVar(sp)}">${spIcon(sp)}</span>${esc(sp)}</span>`).join('')}</div><p class="vt" style="font-size:20px;margin-top:10px">${list.length} estudos · ${Math.min(...ys)}–${Math.max(...ys)}${reais ? ` · ${reais} com figuras do artigo` : ''}</p></div>`;
  $('#gal').innerHTML = list.map(s => `<button class="gc" data-spot="${s.n}" data-ctx="fam" aria-label="${esc(s.ref + ': ' + s.ap)}"><div class="th">${thumb(s)}</div><span class="badge ${s.media.length ? 'real' : ''}">${s.media.length ? (s.media.length > 1 ? s.media.length + ' figuras' : '1 figura') : 'esquema'}</span>${S.spot[s.n] ? '<span class="seen" title="Já visto"></span>' : ''}<div class="bd"><span class="rf">${esc(s.ref)}</span><span class="chip" style="align-self:flex-start;border-color:${spVar(s.sp)}"><span style="color:${spVar(s.sp)}">${spIcon(s.sp)}</span>${esc(s.sp)} · ${esc(s.task)}</span><span class="ap">${esc(s.ap)}</span></div></button>`).join('');
}
let SPOT = { list: [], k: 0, i: 0 };
function openSpot(n, ctx, i) {
  const s = byN[n]; const f = famOf(s);
  SPOT.list = ctx === 'all' ? ST.map(x => x.n) : ST.filter(x => f.tasks.includes(x.task)).map(x => x.n);
  SPOT.k = SPOT.list.indexOf(n); SPOT.i = Math.min(i || 0, Math.max(0, s.media.length - 1)); SPOT.ctx = ctx;
  $('#spot').classList.add('on'); renderSpot(); $('#spot').scrollTop = 0;
}
function spotMove(kind, d) {
  const s = byN[SPOT.list[SPOT.k]];
  if (kind === 'auto' && s.media.length > 1) { const j = SPOT.i + d; if (j >= 0 && j < s.media.length) { SPOT.i = j; renderSpot(); return; } }
  if (kind === 'img') { SPOT.i = (SPOT.i + d + s.media.length) % s.media.length; renderSpot(); return; }
  const k = SPOT.k + d; if (k < 0 || k >= SPOT.list.length) return; SPOT.k = k; SPOT.i = 0; renderSpot(); $('#spot').scrollTop = 0;
}
function renderSpot() {
  const s = byN[SPOT.list[SPOT.k]], m = s.media, cur = m[SPOT.i];
  if (!S.spot[s.n]) { S.spot[s.n] = 1; save(); addPts(5, false); }
  const viewer = cur ? `<img data-fb="${s.n}" src="${esc(cur.src)}" alt="${esc(cur.alt || cur.cap || s.ap)}">${m.length > 1 ? `<button class="vnav l" data-sv="img" data-d="-1" aria-label="Imagem anterior">◀</button><button class="vnav r" data-sv="img" data-d="1" aria-label="Próxima imagem">▶</button>` : ''}` : scene(s.task, s.sp);
  const capt = cur ? `<div class="cap">${md(cur.cap || '')}</div><div class="cred">${esc(cur.credit || s.ref)}${cur.lic ? ' · ' + esc(cur.lic) : ''}${m.length > 1 ? ` · imagem ${SPOT.i + 1} de ${m.length}` : ''}</div>`
    : `<div class="cap">Esquema genérico da tarefa, desenhado para este microjogo. Os detalhes do aparato variam entre os estudos.</div>`;
  const prev = byN[SPOT.list[SPOT.k - 1]], next = byN[SPOT.list[SPOT.k + 1]];
  const e = eraById[s.era];
  $('#sbox').innerHTML = `<button class="btn x" data-close aria-label="Fechar">✕</button><div class="kick" id="spotTitle">Aparato em destaque · ${SPOT.ctx === 'all' ? 'todos os estudos' : esc(famOf(s).nome)} · ${SPOT.k + 1} de ${SPOT.list.length}</div>
<div class="sgrid"><div><div class="viewer">${viewer}</div>${capt}${m.length > 1 ? `<div class="thumbs">${m.map((x, i) => `<button data-si="${i}" class="${i === SPOT.i ? 'on' : ''}" aria-label="Imagem ${i + 1}"><img src="${esc(x.thumb)}" data-full="${esc(x.src)}" data-fb="${s.n}" alt=""></button>`).join('')}</div>` : ''}</div>
<div><div class="chips u-row"><span class="chip">Nº ${pad(s.ix)}</span><span class="chip">${s.y}</span><span class="chip">Era ${ROMAN[e.idx]}</span><span class="chip" style="border-color:${spVar(s.sp)}"><span style="color:${spVar(s.sp)}">${spIcon(s.sp)}</span>${esc(s.sp)}</span></div>
<h3 class="st">${esc(s.ref)}: ${esc(s.st)}</h3>
<h4>O aparato</h4><p>${md(s.ap)}</p>
<h4>Sequência exigida no teste</h4><div class="chain">${(CHAIN[s.task] || []).map((c, i) => (i ? '<i>▶</i>' : '') + `<span>${esc(c)}</span>`).join('')}</div>
<h4>No teste</h4><p style="font-size:15px">${md(s.teaser)}</p>
<div class="carts"><div class="cart"><div class="l">N</div><div class="v">${s.N}</div></div><div class="cart"><div class="l">Resolução</div><div class="v">${esc(s.rp)}</div></div><div class="cart"><div class="l">Insight</div><div class="v">${esc(s.ins)}</div></div></div>
<details class="u-mt"><summary>Procedimento completo</summary><p class="u-mt">${md(s.proc)}</p></details>
<div class="u-row u-mt"><button class="btn hot" data-go-n="${s.n}">Abrir a ficha completa</button>${s.url ? `<a class="btn" style="text-decoration:none" href="${esc(s.url)}" target="_blank" rel="noopener">Acessar o estudo ↗</a>` : ''}</div></div></div>
<div class="snav"><button class="btn" data-sv="study" data-d="-1" ${prev ? '' : 'disabled'}>◀ ${prev ? esc(prev.ref) : 'início'}</button><span class="vt" style="font-size:18px;color:var(--mute)">← → troca imagem ou estudo · Shift + ← → troca estudo · Esc fecha</span><button class="btn" data-sv="study" data-d="1" ${next ? '' : 'disabled'}>${next ? esc(next.ref) : 'fim'} ▶</button></div>`;
  if ($('#s-aparatos').classList.contains('on')) { const card = $(`.gc[data-spot="${s.n}"]`); if (card && !card.querySelector('.seen')) card.insertAdjacentHTML('beforeend', '<span class="seen" title="Já visto"></span>'); }
}

document.addEventListener('error', e => {
  const im = e.target; if (!im || im.tagName !== 'IMG' || !im.dataset.fb) return;
  if (im.dataset.full && !im.dataset.tried && !im.src.endsWith(im.dataset.full)) { im.dataset.tried = 1; im.src = im.dataset.full; return; }
  const s = byN[+im.dataset.fb]; if (!s) return;
  const holder = im.closest('.th, .viewer, .cth'); if (holder) holder.innerHTML = scene(s.task, s.sp);
}, true);
/* ====================== tooltip ====================== */
const tip = $('#tip'); let tipHold = 0;
function showTip(el, x, y) { tip.innerHTML = `<b>${el.dataset.tt}</b>${el.dataset.tb || ''}`; tip.style.display = 'block'; const r = tip.getBoundingClientRect(); tip.style.left = Math.min(innerWidth - r.width - 8, x + 14) + 'px'; tip.style.top = Math.max(8, y - r.height - 12) + 'px'; }
const HOVER = !window.matchMedia || matchMedia('(hover: hover)').matches;
document.addEventListener('mouseover', e => { const el = e.target.closest('[data-tt]'); if (el && HOVER) showTip(el, e.clientX, e.clientY); });
document.addEventListener('mousemove', e => { if (tip.style.display === 'block' && e.target.closest('[data-tt]')) showTip(e.target.closest('[data-tt]'), e.clientX, e.clientY); });
document.addEventListener('mouseout', e => { if (e.target.closest('[data-tt]') && !tipHold) tip.style.display = 'none'; });
document.addEventListener('focusin', e => { const el = e.target.closest('[data-tt]'); if (el && el.matches(':focus-visible')) { const r = el.getBoundingClientRect(); showTip(el, r.left, r.top); } });
document.addEventListener('focusout', () => { tip.style.display = 'none'; });
document.addEventListener('touchstart', e => { const el = e.target.closest('.tok,[data-hit]'); if (el && el.dataset.tt) { const t = e.touches[0]; showTip(el, t.clientX, t.clientY); clearTimeout(tipHold); tipHold = setTimeout(() => { tip.style.display = 'none'; tipHold = 0; }, 2600); } }, { passive: true });

/* ====================== telas ====================== */
const SCREENS = ['jornada', 'procedimentos', 'panorama', 'aparatos', 'tabela', 'bonus', 'prehistoria', 'kohler', 'progresso', 'desafios', 'caderno', 'album', 'conquistas', 'refs', 'sobre'];
const NAVOF = { kohler: 'bonus', aparatos: 'procedimentos', desafios: 'progresso', caderno: 'progresso', album: 'progresso', conquistas: 'progresso', refs: 'sobre' };
function go(name, push = true) {
  if (!SCREENS.includes(name)) name = 'jornada';
  $$('.screen').forEach(s => s.classList.toggle('on', s.id === 's-' + name));
  $$('.navb').forEach(b => b.setAttribute('aria-current', b.dataset.go === (NAVOF[name] || name) ? 'page' : 'false'));
  if (name !== 'procedimentos') procCur = null;
  if (name !== 'jornada') closeDrawer();
  if (name === 'jornada') { buildTrack(); select(S.cur || 'pro', { open: false }); panoramas(); }
  if (name === 'panorama') { panorama(); if (!S.misc.pan) { S.misc.pan = 1; addPts(10, false); } }
  if (name === 'aparatos') aparatos();
  if (name === 'procedimentos') procedimentos();
  if (name === 'progresso') progresso();
  if (name === 'bonus') bonusHub();
  if (name === 'prehistoria') prehistoria();
  if (name === 'kohler') kohler();
  if (name === 'tabela') table1();
  if (name === 'desafios') quizCards();
  if (name === 'caderno') notebook();
  if (name === 'album') album();
  if (name === 'conquistas') achievements();
  if (name === 'refs') refs();
  if (name === 'sobre') about();
  if (push && name !== 'jornada') history.replaceState(null, '', '#' + name);
  window.scrollTo({ top: 0 });
  checkAch();
}

/* ====================== panorama ====================== */
function panorama() {
  const Ns = ST.map(s => s.N).sort((a, b) => a - b); const sumN = Ns.reduce((a, b) => a + b, 0);
  const med = Ns.length % 2 ? Ns[(Ns.length - 1) / 2] : (Ns[Ns.length / 2 - 1] + Ns[Ns.length / 2]) / 2;
  const mean = sumN / Ns.length, sd = Math.sqrt(Ns.reduce((a, b) => a + (b - mean) ** 2, 0) / (Ns.length - 1));
  const br = ST.filter(s => s.br).length, tasks = new Set(ST.map(s => s.task)).size, teses = ST.filter(s => s.doc !== 'Artigo').length;
  const tiles = [[ST.length, 'Estudos incluídos', '1983–2026'], [new Set(ST.map(s => s.sp)).size, 'Espécies', 'pombos, ratos, humanos, macacos-prego, corvos e cães'],
    [sumN, 'Sujeitos (soma do N)', 'não são indivíduos únicos: há animais em mais de um estudo'], [String(med), 'Mediana de sujeitos por estudo', `M = ${fmt(mean)}; DP = ${fmt(sd)}; mín. ${Ns[0]}, máx. ${Ns[Ns.length - 1]}`],
    [tasks, 'Tarefas diferentes', 'deslocamento de caixa em ' + ST.filter(s => s.task === 'Deslocamento de caixa').length + ' estudos'],
    [br, 'Com participação brasileira', `${fmt(br / ST.length * 100)}% do total; ${br} de ${ST.filter(s => s.y >= 2006).length} desde 2006`], [teses, 'Dissertações e teses', `${ST.length - teses} artigos`],
    (() => { const L = ST.filter(s => s.p1), a = L.reduce((x, s) => x + frac(s.p1)[0], 0), b = L.reduce((x, s) => x + frac(s.p1)[1], 0), c = L.reduce((x, s) => x + frac(s.pa)[0], 0); return [`${fmt(a / b * 100)}%`, 'Resolveram na 1ª exposição', `${a} de ${b} registros elegíveis; ${c} (${fmt(c / b * 100)}%) em algum momento; ${L.length} publicações (Figura 4)`]; })()];
  $('#tiles').innerHTML = tiles.map(([v, l, s]) => `<div class="tile panel"><div class="v">${v}</div><div class="l">${l}</div><div class="s">${esc(s)}</div></div>`).join('');
  chartYear(); chartFig4(); chartBars('#chSpS', SP_ORDER.map(sp => [sp, ST.filter(s => s.sp === sp).length]), 'estudos');
  chartBars('#chSpN', SP_ORDER.map(sp => [sp, ST.filter(s => s.sp === sp).reduce((a, s) => a + s.N, 0)]), 'sujeitos');
  const tk = {}; ST.forEach(s => (tk[s.task] = (tk[s.task] || 0) + 1));
  chartBars('#chTask', Object.entries(tk).sort((a, b) => b[1] - a[1]), 'estudos', true);
  $('#brStrip').innerHTML = ST.map(s => `<i class="${s.br ? 'br' : ''}" data-tt="${esc(s.ref)}" data-tb="${s.br ? 'Autoria brasileira' : 'Autoria estrangeira'}" data-go-n="${s.n}"></i>`).join('');
  $('#brTxt').textContent = `${br} de ${ST.length} estudos. Antes de 2006, nenhum; a partir de 2006, ${ST.filter(s => s.br && s.y >= 2006).length} de ${ST.filter(s => s.y >= 2006).length}.`;
  $('#mosLeg').innerHTML = Object.entries(FAM).map(([k, [v, l]]) => `<span><i style="display:inline-block;width:12px;height:12px;background:var(${v});border:1px solid #3a3d63"></i>${l}</span>`).join('');
  const famOf = st => STATES[st].f;
  $('#mosaic').innerHTML = ST.map(s => `<div class="lb" data-go-n="${s.n}" title="${esc(s.ref)}">${esc(s.ref)}</div><div class="row">${s.mtx.groups.flatMap(g => g.s.map((t, i) => `<i style="background:var(${FAM[famOf(t.st)][0]})" data-tt="${esc((t.id || 'Sujeito') + ' · ' + s.ref)}" data-tb="${esc(STATES[t.st].l)}"></i>`)).join('')}</div>`).join('');
  prisma(); terms();
}
function svgEl(w, h, inner, label) { return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">${inner}</svg>`; }
function chartYear() {
  const W = 1000, H = 330, L = 44, R = 16, T = 14, mid = 170, B = 300;
  const yrs = []; for (let y = Y0; y <= Y1; y++) yrs.push(y);
  const by = {}; ST.forEach(s => (by[s.y] = by[s.y] || []).push(s));
  const bw = (W - L - R) / yrs.length, X = y => L + (y - Y0) * bw + bw / 2;
  let cum = 0; const pts = yrs.map(y => { cum += (by[y] || []).length; return [X(y), cum]; });
  const yC = v => mid - 18 - (v / 45) * (mid - 18 - T), yB = v => B - (v / 4) * (B - mid - 22);
  let g = '';
  [0, 10, 20, 30, 40].forEach(v => { g += `<line class="gridl" x1="${L}" x2="${W - R}" y1="${yC(v)}" y2="${yC(v)}"/><text x="${L - 6}" y="${yC(v) + 5}" text-anchor="end" font-size="16">${v}</text>`; });
  [0, 2, 4].forEach(v => { g += `<line class="gridl" x1="${L}" x2="${W - R}" y1="${yB(v)}" y2="${yB(v)}"/><text x="${L - 6}" y="${yB(v) + 5}" text-anchor="end" font-size="16">${v}</text>`; });
  [2006, 2017].forEach(y => { g += `<line x1="${X(y) - bw / 2}" x2="${X(y) - bw / 2}" y1="${T}" y2="${B}" stroke="var(--s4)" stroke-dasharray="4 5" opacity=".6"/>`; });
  g += `<text x="${X(2006) - bw / 2 + 6}" y="${T + 14}" font-size="16" fill="var(--s4)">2006 · Delage e Tobias</text><text x="${X(2017) - bw / 2 - 6}" y="${T + 36}" text-anchor="end" font-size="16" fill="var(--s4)">2017 · aumento da produção</text>`;
  g += `<polyline points="${pts.map(([x, v]) => x + ',' + yC(v)).join(' ')}" fill="none" stroke="var(--s3)" stroke-width="2"/>`;
  g += `<circle cx="${pts[pts.length - 1][0]}" cy="${yC(NST)}" r="4" fill="var(--s3)"/><text x="${pts[pts.length - 1][0] - 6}" y="${yC(NST) - 8}" text-anchor="end" font-size="18" fill="var(--ink)">N = ${NST}</text>`;
  g += `<text x="${L}" y="${mid - 4}" font-size="15">acumulado ↑ · por ano ↓</text>`;
  yrs.forEach(y => { const k = (by[y] || []).length; if (k) g += `<rect class="bar" x="${X(y) - bw / 2 + 2}" y="${yB(k)}" width="${bw - 4}" height="${B - yB(k)}" rx="2" fill="var(--s3)"/>`; });
  g += `<line class="axis" x1="${L}" x2="${W - R}" y1="${B}" y2="${B}"/>`;
  [1983, 1990, 1993, 2000, 2006, 2010, 2017, 2021, 2026].forEach(y => { g += `<text x="${X(y)}" y="${B + 22}" text-anchor="middle" font-size="16">${y}</text>`; });
  let c2 = 0;
  yrs.forEach(y => { c2 += (by[y] || []).length; const list = (by[y] || []).map(s => s.ref).join('; '); g += `<rect class="hit" data-hit="1" x="${X(y) - bw / 2}" y="${T}" width="${bw}" height="${B - T}" data-tt="${y}" data-tb="${esc((by[y] || []).length + ' estudo(s) no ano; ' + c2 + ' acumulados. ' + (list || 'Nenhum estudo incluído.'))}"/>`; });
  $('#chYear').innerHTML = svgEl(W, H, g, 'Publicações por ano e acumulado, 1983 a 2026') + `<details class="u-mt"><summary style="cursor:pointer;color:var(--ink2);font-size:13px">Ver em tabela</summary><table class="dt"><thead><tr><th>Ano</th><th>Estudos</th><th>Acumulado</th></tr></thead><tbody>${(() => { let c = 0; return yrs.filter(y => by[y]).map(y => { c += by[y].length; return `<tr><td>${y}</td><td>${by[y].map(s => esc(s.ref)).join('; ')}</td><td>${c}</td></tr>`; }).join(''); })()}</tbody></table></details>`;
}
/* Figura 4 do manuscrito: resolução na primeira exposição elegível, depois, ou não resolveu */
function chartFig4() {
  const L = ST.filter(s => s.p1), seg = s => { const [a, b] = frac(s.p1), c = frac(s.pa)[0]; return [a, c - a, b - c, b]; };
  const tot = L.reduce((t, s) => { const g = seg(s); return [t[0] + g[0], t[1] + g[1], t[2] + g[2], t[3] + g[3]]; }, [0, 0, 0, 0]);
  const K = [['var(--o-res)', 'Resolveu na primeira exposição elegível'], ['var(--o-tar)', 'Resolveu depois (reexposição, retreino ou ajuda)'], ['var(--o-nao)', 'Não resolveu']];
  const bar = (g, big) => `<span class="f4b${big ? ' big' : ''}">${g.slice(0, 3).map((v, i) => v ? `<i style="flex:${v};background:${K[i][0]}">${big ? `${v}<span class="pc"> (${fmt(v / g[3] * 100)}%)</span>` : ''}</i>` : '').join('')}</span>`;
  let h = `<div class="f4leg">${K.map(([c, l]) => `<span><i style="background:${c}"></i>${l}</span>`).join('')}</div>`
    + `<div class="f4tot">${bar(tot, 1)}<p>${tot[0] + tot[1]}/${tot[3]} (${fmt((tot[0] + tot[1]) / tot[3] * 100)}%) resolveram em algum momento · ${tot[3]} registros de sujeitos elegíveis em ${L.length} das ${NST} publicações</p></div>`
    + `<div class="f4g"><span class="f4h">Estudo</span><span class="f4h"></span><span class="f4h">1ª exp.</span><span class="f4h">Algum momento</span>`;
  SP_ORDER.slice().sort((a, b) => L.filter(s => s.sp === b).length - L.filter(s => s.sp === a).length).forEach(sp => {
    const G = L.filter(s => s.sp === sp); if (!G.length) return;
    const a = G.reduce((x, s) => x + frac(s.p1)[0], 0), b = G.reduce((x, s) => x + frac(s.p1)[1], 0);
    h += `<span class="f4sp" style="--c:${spVar(sp)}">${spIcon(sp)}<b>${esc(SP[sp].pl)}</b><em>${a}/${b} na primeira exposição</em></span>`;
    G.forEach(s => { const g = seg(s);
      h += `<button class="f4r" data-go-n="${s.n}" data-tt="${esc(s.ref)}" data-tb="${esc(`Primeira exposição: ${s.p1}. Em algum momento: ${s.pa}. Tabela 1: ${s.rp}.`)}"><span class="f4n">${esc(s.ref)}</span>${bar(g)}<span class="num">${esc(s.p1)}</span><span class="num">${esc(s.pa)}</span></button>`; });
  });
  $('#chFig4').innerHTML = h + '</div>';
}
function chartBars(sel, rows, unit, neutral) {
  const W = 520, rh = 34, L = neutral ? 190 : 150, R = 52, H = rows.length * rh + 10, max = Math.max(...rows.map(r => r[1]));
  let g = '';
  rows.forEach(([k, v], i) => {
    const y = 6 + i * rh, w = (W - L - R) * v / max, col = neutral ? 'var(--s3)' : spVar(k);
    g += `<text x="${L - 10}" y="${y + 21}" text-anchor="end" font-size="18" fill="var(--ink)">${esc(k)}</text>`;
    if (!neutral) g += `<image href="assets/esp/${SP[k].k}.jpg" x="2" y="${y + 3}" width="26" height="26" clip-path="url(#cp${sel.replace(/\W/g, '')})"/>`;
    g += `<rect class="bar" x="${L}" y="${y + 6}" width="${Math.max(3, w)}" height="${rh - 14}" rx="3" fill="${col}"/><text x="${L + w + 8}" y="${y + 22}" font-size="19" fill="var(--ink)">${v}</text>`;
    g += `<rect class="hit" data-hit="1" x="0" y="${y}" width="${W}" height="${rh}" data-tt="${esc(k)}" data-tb="${v} ${unit}"/>`;
  });
  if (!neutral) g = `<defs><clipPath id="cp${sel.replace(/\W/g, '')}" clipPathUnits="objectBoundingBox"><circle cx=".5" cy=".5" r=".5"/></clipPath></defs>` + g;
  $(sel).innerHTML = svgEl(W, H, g, `Barras: ${unit} por categoria`);
}
function prisma() {
  const p = DATA.prisma, sum = a => a.reduce((x, y) => x + y[1], 0);
  $('#prisma').innerHTML = `<div class="prisma">
<div class="ph">IDENTIFICAÇÃO</div><div class="bx">Registros nas fontes pesquisadas: <b>${sum(p.bases)}</b><br>${p.bases.map(([k, v]) => `${k} (${v})`).join(' · ')}</div><div class="bx out">Outras fontes: <b>${sum(p.outras)}</b><br>${p.outras.map(([k, v]) => `${k} (${v})`).join(' · ')}</div>
<div class="ph">TRIAGEM</div><div class="bx">Registros identificados: <b>${p.total}</b><br>Duplicatas removidas: ${p.dup}<br>Registros triados: <b>${p.triados}</b></div><div class="bx out">Excluídos na triagem: <b>${p.exc_tri}</b><br>Título e resumo (${p.exc_tit}) · publicações redundantes (${p.exc_der})</div>
<div class="ph">ELEGIBILIDADE</div><div class="bx">Textos completos avaliados: <b>${p.eleg}</b></div><div class="bx out">Excluídos, com justificativa: <b>${p.exc_eleg}</b><br>${p.exc_motivos.map(([k, v]) => `${esc(k)} (${v})`).join('<br>')}</div>
<div class="ph">INCLUSÃO</div><div class="bx">Incluídos a partir das buscas: <b>${p.buscas}</b></div><div class="bx out">Identificados por busca retroativa: <b>${p.retro}</b><br>${p.retro_quais.map(esc).join('; ')}</div>
<div class="ph"></div><div class="bx fin">Estudos incluídos na revisão: <b>${p.incl}</b></div><div></div></div>`;
}
function terms() {
  $('#terms').innerHTML = DATA.terms.map((t, i) => `<button data-term="${i}" class="${S.terms[i] ? 'on' : ''}">${esc(t)}</button>`).join('');
}

/* ====================== Tabela 1 ====================== */
let tsort = { k: 'ix', d: 1 };
const T1COLS = [['ix', 'Nº'], ['ref', 'Estudo'], ['sp', 'Espécie'], ['N', 'N'], ['task', 'Tarefa'], ['rp', 'RP'], ['ins', 'Insight'], ['p1', '1ª exposição'], ['pa', 'Em algum momento'], ['flag', 'Auditoria']];
function table1() {
  const sp = $('#tSp').value, tk = $('#tTask').value, fl = $('#tFlag').value, q = norm($('#tQ').value || '');
  let rows = ST.filter(s => (!sp || s.sp === sp) && (!tk || s.task === tk) && (!fl || s.flag === fl) && (!q || norm(s.ref + ' ' + s.cit + ' ' + s.aud).includes(q)));
  rows.sort((a, b) => { const x = a[tsort.k], y = b[tsort.k]; return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'pt')) * tsort.d; });
  $('#t1').innerHTML = `<thead><tr>${T1COLS.map(([k, l]) => `<th data-sort="${k}">${l}${tsort.k === k ? (tsort.d > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('')}</tr></thead><tbody>`
    + rows.map(s => `<tr data-go-n="${s.n}"><td class="num">${pad(s.ix)}</td><td>${esc(s.ref)}${s.fn ? `<sup>${s.fn}</sup>` : ''}<br><span class="u-faint">${esc(s.doc)}${S.seen[s.n] ? ' · lido' : ''}</span></td><td><span style="color:${spVar(s.sp)};display:inline-block;width:16px;vertical-align:-2px">${spIcon(s.sp)}</span> ${esc(s.sp)}</td><td class="num">${s.N}${s.nfn ? `<sup>${s.nfn}</sup>` : ''}</td><td>${esc(s.task)}</td><td class="t1v">${esc(s.rp)}</td><td class="t1v">${esc(s.ins)}</td><td class="num">${esc(s.p1 || '—')}</td><td class="num">${esc(s.pa || '—')}</td><td><span class="flag ${s.flag}">${FLAGL[s.flag]}</span><span style="font-size:13px">${esc(s.aud)}</span></td></tr>`).join('') + '</tbody>';
}
function csv() {
  const head = ['n', 'ano', 'estudo', 'especie', 'N', 'tarefa', 'RP_tabela1', 'insight_tabela1', 'primeira_exposicao_fig4', 'em_algum_momento_fig4', 'auditoria', 'nota_auditoria', 'referencia', 'link'];
  const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
  const lines = [head.join(';')].concat(ST.map(s => [s.ix, s.y, s.ref, s.sp, s.N, s.task, s.rp, s.ins, s.p1, s.pa, FLAGL[s.flag], s.aud, s.cit, s.url || ''].map(q).join(';')));
  dl(`insight_recombinacao_${NST}_estudos.csv`, '﻿' + lines.join('\n'), 'text/csv');
}
function dl(name, text, type) { const b = new Blob([text], { type: type + ';charset=utf-8' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }

/* ====================== desafios ====================== */
function quizCards() {
  $('#quizcards').innerHTML = ERAS.map((e, i) => { const q = S.quiz[e.id] || {}; const ok = (q.first || []).filter(Boolean).length; const read = ST.filter(s => s.era === e.id && S.seen[s.n]).length, tot = ST.filter(s => s.era === e.id).length;
    return `<div class="qc panel"><div class="kick">Era ${ROMAN[i]} · ${e.de}–${e.ate}</div><div class="t">${esc(e.nome)}</div><div class="s">${q.done ? `Acertos de primeira: ${ok}/3` : 'Ainda não jogado'}</div><div class="s" style="font-size:17px">Fichas lidas na era: ${read}/${tot}</div><p class="u-note">${esc(e.intro)}</p><button class="btn hot" data-quiz="${e.id}">${q.done ? 'Jogar de novo' : '★ Jogar'}</button></div>`; }).join('');
}
let QZ = null;
function openQuiz(eid) { QZ = { e: eid, i: 0, ok: 0 }; S.quiz[eid] = S.quiz[eid] || { first: [] }; renderQ(); $('#modal').classList.add('on'); }
function renderQ() {
  const e = eraById[QZ.e], qs = DATA.quiz[QZ.e], q = qs[QZ.i];
  QZ.ord = q.o.map((_, i) => i); for (let i = QZ.ord.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [QZ.ord[i], QZ.ord[j]] = [QZ.ord[j], QZ.ord[i]]; }
  $('#mbox').innerHTML = `<button class="btn x" data-close>✕</button><div class="kick" id="mTitle">Desafio · Era ${ROMAN[e.idx]} · ${esc(e.nome)} · pergunta ${QZ.i + 1}/3</div><div class="q">${esc(q.q)}</div><div class="opts">${QZ.ord.map((i, pos) => `<button data-opt="${i}">${String.fromCharCode(65 + pos)}) ${esc(q.o[i])}</button>`).join('')}</div><div id="qfb"></div>`;
  $('#mbox [data-opt]') && $('#mbox [data-opt]').focus();
}
function answer(i) {
  const qs = DATA.quiz[QZ.e], q = qs[QZ.i], right = i === q.a; const rec = S.quiz[QZ.e];
  $$('#mbox [data-opt]').forEach(b => { const k = +b.dataset.opt; b.disabled = true; if (k === q.a) b.classList.add('right'); else if (k === i) b.classList.add('wrong'); });
  if (right) QZ.ok++;
  if (rec.first[QZ.i] === undefined) { rec.first[QZ.i] = right; save(); if (right) addPts(20, $('#mbox')); }
  right ? SFX.right() : SFX.wrong();
  const last = QZ.i === qs.length - 1;
  $('#qfb').innerHTML = `<div class="fb"><img src="${SPR[right ? 'ok' : 'ombros']}" alt=""><div><b class="px" style="font-size:10px;color:${right ? 'var(--ok)' : 'var(--bad)'}">${right ? 'ISSO!' : 'QUASE.'}</b><p style="margin:6px 0 10px">${esc(q.e)}</p><div class="u-row"><button class="btn" data-qgo="${q.s}">Abrir ficha de ${esc(byN[q.s].ref)}</button><button class="btn hot" data-qnext>${last ? 'Ver resultado' : 'Próxima ▶'}</button></div></div></div>`;
  $('#qfb [data-qnext]').focus();
}
function nextQ() {
  const qs = DATA.quiz[QZ.e];
  if (QZ.i < qs.length - 1) { QZ.i++; renderQ(); return; }
  S.quiz[QZ.e].done = 1; save(); checkAch();
  const img = QZ.ok === 3 ? 'vibra' : QZ.ok === 2 ? 'ok' : QZ.ok === 1 ? 'uhmm' : 'ombros';
  $('#mbox').innerHTML = `<button class="btn x" data-close>✕</button><div class="kick" id="mTitle">Resultado</div><div style="display:flex;gap:18px;align-items:center;margin-top:12px"><img src="${SPR[img]}" alt="" style="height:150px;image-rendering:pixelated"><div><div class="vt" style="font-size:54px;line-height:1">${QZ.ok}/3</div><p>${QZ.ok === 3 ? 'Três acertos em três perguntas.' : QZ.ok >= 1 ? 'Parte das respostas está correta. Releia as fichas da era e tente novamente.' : 'Nenhuma resposta correta. Leia as fichas da era antes de tentar novamente.'}</p><div class="u-row"><button class="btn" data-quiz="${QZ.e}">Jogar de novo</button><button class="btn hot" data-close>Fechar</button></div></div></div>`;
  quizCards();
}
function closeModal() { $('#modal').classList.remove('on', 'wide'); $('#spot').classList.remove('on'); PRECUR = null; KHCUR = null; }

/* ====================== caderno ====================== */
function notebook() {
  const nb = $('#nb');
  if (!S.note.length) { nb.innerHTML = `<h3>Caderno de pesquisa · Boatacon</h3><p class="empty">O caderno ainda está em branco. Abra uma ficha na Jornada e a primeira anotação aparece aqui.</p>`; return; }
  let k = 0;
  nb.innerHTML = `<h3>Caderno de pesquisa · Boatacon</h3><p style="margin:0 0 26px;line-height:32px">${nSeen()} de ${NST} estudos anotados · ${rankOf(S.pts)} · ${pad(S.pts, 4)} pontos</p>` + S.note.map(x => {
    if (typeof x === 'string') { const e = eraById[x]; return `<div class="entry era"><div class="k">FIM DA ERA ${ROMAN[e.idx]} · ${e.de}–${e.ate}</div><div class="t">${esc(e.nome)}</div><p>${esc(e.fecho)}</p></div>`; }
    const s = byN[x]; k++;
    return `<div class="entry"><div class="k">ANOTAÇÃO ${pad(k)} · ${esc(s.ref)} · ${esc(s.sp)}</div><div class="t">${esc(s.st)}</div><p>${md(s.lesson)}</p>${s.perg ? `<p class="pq">Para pensar: ${md(s.perg)}</p>` : ''}<button data-go-n="${s.n}">abrir a ficha</button></div>`;
  }).join('');
}
function nbText() {
  let t = `CADERNO DE PESQUISA DO BOATACON\nInsight e recombinação de repertórios · Microjogo CRIACOM Vol. 14\n${location.href.split('#')[0]}\n\n${nSeen()} de ${NST} estudos · ${rankOf(S.pts)} · ${S.pts} pontos\n\n`;
  let k = 0;
  S.note.forEach(x => { if (typeof x === 'string') { const e = eraById[x]; t += `== FIM DA ERA ${ROMAN[e.idx]}: ${e.nome} (${e.de}–${e.ate}) ==\n${e.fecho}\n\n`; } else { const s = byN[x]; k++; t += `[${pad(k)}] ${s.ref} · ${s.sp}\n${s.st}\n${s.lesson}\n${s.perg ? 'Para pensar: ' + s.perg + '\n' : ''}Ref.: ${s.cit.replace(/\*/g, '')}\n\n`; } });
  return t;
}
async function card() {
  try { await document.fonts.load('20px PS2P'); await document.fonts.load('20px VT'); } catch (e) { /* segue com fonte padrão */ }
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d');
  x.fillStyle = '#0d0e1f'; x.fillRect(0, 0, 1080, 1350);
  ['#e8442e', '#f2762e', '#f6a530', '#f5cf3b'].forEach((col, i) => { x.fillStyle = col; x.fillRect(0, 760 + i * 34, 1080, 34); });
  x.fillStyle = '#ece6d6'; x.font = '28px PS2P'; x.fillText('CRIACOM · MICROJOGO VOL. 14', 70, 110);
  x.fillStyle = '#ffffff'; x.font = '112px PS2P'; x.fillText('INSIGHT', 70, 270);
  x.fillStyle = '#f5cf3b'; x.font = '34px PS2P'; x.fillText('E RECOMBINAÇÃO DE REPERTÓRIOS', 70, 340);
  const im = new Image(); im.src = SPR.vibra; await new Promise(r => { im.onload = r; im.onerror = r; });
  x.imageSmoothingEnabled = false; const h = 560, w = im.width * h / im.height; x.drawImage(im, 1080 - w - 60, 520, w, h);
  x.fillStyle = '#ece6d6'; x.font = '64px VT';
  [[`PONTOS ${pad(S.pts, 4)}`], [`NÍVEL ${rankOf(S.pts).toUpperCase()}`], [`ESTUDOS ${nSeen()}/${NST}`], [`CONQUISTAS ${Object.keys(S.ach).length}/${ACH.length}`], [`FIGURINHAS ${DATA.album.filter(albumOpen).length}/${DATA.album.length}`]].forEach(([t], i) => x.fillText(t, 70, 450 + i * 64));
  x.fillStyle = '#05060f'; x.fillRect(0, 1196, 1080, 154); x.fillStyle = '#b9b6d3'; x.font = '40px VT';
  x.fillText('Recombinação de repertórios, 1983–2026', 70, 1262); x.fillText('Material suplementar de Roque et al.', 70, 1306);
  x.fillStyle = '#7f7ea0'; x.font = '36px VT'; x.fillText(`${NST} estudos · 6 espécies · ${ST.reduce((a, s) => a + s.N, 0)} sujeitos na Tabela 1`, 70, 1000);
  c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'boatacon_insight_vol14.png'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 600); });
}

/* ====================== álbum e conquistas ====================== */
function album() {
  $('#albumCards').innerHTML = DATA.album.map((a, i) => { const open = albumOpen(a); const s0 = byN[a.ns[0]];
    return `<div class="fig panel ${open ? '' : 'lock'}"><span class="no">${pad(i + 1)}</span><div class="ic" style="background:${open ? spVar(a.sp) : 'var(--o-sem)'}">${spIcon(a.sp)}</div><div class="nm">${open ? esc(a.nm) : '???'}</div><div class="from">${open ? a.ns.map(n => esc(byN[n].ref)).join(' · ') : 'Leia ' + esc(s0.ref) + ' para liberar'}</div>${open ? `<div class="ft">${esc(a.feat)}</div><button class="btn ghost" style="margin-top:auto;font-size:8px;padding:6px" data-go-n="${a.ns[0]}">Ver ficha</button>` : ''}</div>`; }).join('');
}
function achievements() {
  $('#ranks').innerHTML = RANKS.map(([v, n]) => `<span class="${S.pts >= v ? 'on' : ''} ${rankOf(S.pts) === n ? 'cur' : ''}">${esc(n)} · ${v}</span>`).join('');
  $('#achCards').innerHTML = ACH.map(a => { const on = !!S.ach[a.id];
    const b = a.sp ? spIcon(a.sp) : esc(a.b);
    return `<div class="ach panel ${on ? '' : 'lock'}"><div class="b">${b}</div><div><div class="n">${esc(a.n)}</div><div class="d">${esc(a.d)}${on ? ' +25' : ''}</div></div></div>`; }).join('');
}

/* ====================== referências e sobre ====================== */
const OTHER_REFS = [
  "Nota. O asterisco (*) identifica as 42 publicações que compõem o corpus da revisão.",
  "Baxley, N. (Diretor). (1982). Cognition, creativity, and behavior: The Columban simulations [Filme]. Research Press Company. Recuperado de https://archive.org/details/cognition-creativity-and-behavior-the-columban-simulations-1982",
  "Bhambore, A. A., Akmeşe, E. N., Häkkinen, E., Jussila, M. K., Kantola, J.-H., & Loukola, O. J. (2026). Spontaneous problem-solving in bumble bees. Science, 392(6802), 1046–1049. https://doi.org/10.1126/science.ady1618",
  "Birch, H. G. (1945). The relation of previous experience to insightful problem-solving. Journal of Comparative Psychology, 38(6), 367–383. https://doi.org/10.1037/h0056104",
  "Carvalho Neto, M. B., Barbosa, J. I., Neves Filho, H. B., Delage, P. E. G. A., & Borges, R. P. (2016). Behavior analysis, creativity and insight. In J. C. Todorov (Ed.), Trends in behavior analysis (Vol. 1, pp. 48–80). Technopolitik.",
  "de Oliveira, M. A., Mazza, L. C., & Neves Filho, H. B. (2026). Behavior analysis and game design: The contingencies of video game genres. Perspectives on Behavior Science, online first. https://doi.org/10.1007/s40614-026-00528-x",
  "de Waal, F. (2001). The ape and the sushi master: Cultural reflections by a primatologist. Basic Books.",
  "Epstein, R. (1981). On pigeons and people: A preliminary look at the Columban Simulation Project. The Behavior Analyst, 4(1), 43–55. https://doi.org/10.1007/BF03391851",
  "Epstein, R. (1984). Simulation research in the analysis of behavior. Behaviorism, 12(2), 41–59. https://doi.org/10.2307/27759043",
  "Epstein, R. (1985a). Animal cognition as the praxist views it. Neuroscience & Biobehavioral Reviews, 9(4), 623–630. https://doi.org/10.1016/0149-7634(85)90009-0",
  "Epstein, R. (2006). Giving psychology away: A personal journey. Perspectives on Psychological Science, 1(4), 389–400. https://doi.org/10.1111/j.1745-6916.2006.00023.x",
  "Epstein, R. [drrobertepstein]. (2007, 24 de dezembro). A pigeon solves the classic box-and-banana problem [Video]. YouTube. https://www.youtube.com/watch?v=mDntbGRPeEU",
  "Epstein, R., Lanza, R. P., & Skinner, B. F. (1981). “Self-awareness” in the pigeon. Science, 212(4495), 695–696. https://doi.org/10.1126/science.212.4495.695",
  "Epstein, R., & Skinner, B. F. (1981). The spontaneous use of memoranda by pigeons. Behaviour Analysis Letters, 1, 241–246.",
  "Ettlinger, G. (1984). Humans, apes and monkeys: The changing neuropsychological viewpoint. Neuropsychologia, 22(6), 685–696. https://doi.org/10.1016/0028-3932(84)90095-2",
  "Ferreira, P. A. (2019). Variáveis paramétricas da resolução de problemas no procedimento de deslocamento de caixa em Rattus norvegicus: Efeitos de esquemas de razão (FR1 e FR2) e de sequência alternada e sucessiva no treino de habilidades pré-requisito [Dissertação de mestrado, Universidade Federal do Pará]. Repositório Institucional UFPA. https://repositorio.ufpa.br/items/9e815b7f-1220-4384-87d5-37948e7be964",
  "França Filho, S. A. R. (2016). Recombinação de repertórios: Um estudo experimental com humanos e videogame [Trabalho de conclusão de curso não publicado]. Pontifícia Universidade Católica de Goiás.",
  "Galvão, O. F., Goulart, P. R. K., Brino, A. L. F., Jiménez, E. L. O., Espírito Santo, R. R. B., Lacerda, L. R., & Costa, L. A. A. (2025). Reflexões sobre um laboratório de pesquisa comportamental de primatas platirrinos (Platyrrhini): Lições da Escola Experimental de Primatas. Cadernos de Psicologia, 5(2), 1–30. https://cadernosdepsicologia.org.br/index.php/cadernos/article/view/322",
  "Holth, P. (2008). What is a problem? Theoretical conceptions and methodological approaches to the study of problem solving. European Journal of Behavior Analysis, 9(2), 157–172. https://doi.org/10.1080/15021149.2008.11434302",
  "Kieta, A. R., Cihon, T. M., & Abdel-Jalil, A. (2019). Problem solving from a behavioral perspective: Implications for behavior analysts and educators. Journal of Behavioral Education, 28(2), 275–300. https://doi.org/10.1007/s10864-018-9296-9",
  "Köhler, W. (1925). The mentality of apes (E. Winter, Trans.). Harcourt, Brace & Company. (Trabalho original publicado em 1917)",
  "Köhler, W. (1959). Gestalt psychology today. American Psychologist, 14(12), 727–734. https://doi.org/10.1037/h0042492",
  "Leonardi, J. L., Andery, M. A. P. A., & Rossger, N. (2011). O estudo do insight pela análise do comportamento. Perspectivas em Análise do Comportamento, 2(2), 166–178. https://doi.org/10.18761/perspectivas.v2i2.63",
  "Martin Neira, V., & Parra Cruz, C. (2025). Insight en rata albina Wistar: Interconexión espontánea de dos repertorios. Laberinto, 21(1), 12–20. https://revistas.unal.edu.co/index.php/lab/article/view/120398",
  "Moraes, A. T. P., Bovo, A. C. L., Guimarães, A. C. A., Lira, L. K. O., Farias, M. R. P., França Filho, S. A. R., & Pires, I. T. R. (2020). A resolução súbita de um problema: O “insight” de W. Köhler e a sua desconstrução em habilidades pré-requisito para a solução de um problema. In H. B. Neves Filho, M. R. P. Farias, M. L. B. S. Couto, P. Eiterer, & Y. C. Knaus (Eds.), Re-Search: Recriando experimentos da psicologia em videogame (pp. 41–58). Imagine Publicações. Recuperado de https://www.researchgate.net/publication/341611340_Re-Search_Recriando_experimentos_da_Psicologia_em_videogames",
  "Nascimento Júnior, F. E. (2021). A influência do álcool na recombinação de repertórios [Trabalho de conclusão de curso, Universidade Federal do Ceará]. Repositório Institucional UFC. https://repositorio.ufc.br/handle/riufc/59205",
  "Neves Filho, H. B. (2016). Recombinação de repertórios: Criatividade e a integração de aprendizagens isoladas. In P. G. Soares, J. H. de Almeida, & C. R. X. Cançado (Orgs.), Experimentos clássicos em análise do comportamento (Vol. 1, pp. 284–296). Instituto Walden4. https://www.walden4.com.br/livros/pdfs/soares_etal_2016.pdf",
  "Neves Filho, H. B. (2018a). Columban simulation project: Quando computadores foram substituídos por pombos. Perspectivas Em Análise Do Comportamento, 9(1), 127–140. https://doi.org/10.18761/PAC.2017.016",
  "Neves Filho, H. B. (2018b). Criatividade: Suas origens e produtos sob uma perspectiva comportamental. Imagine Publicações.",
  "Neves Filho, H. B., Leite, F. L., Araripe, N. B., & Picanço, C. R. F. (2019). Uma proposta conceitual para o estudo comportamental do desenvolvimento e criatividade individual: A árvore de comportamentos. Revista Brasileira de Terapia Comportamental e Cognitiva, 21(3), 350–371. https://doi.org/10.31505/rbtcc.v21i3.1341",
  "Oliveira, M. P. (2019). Influência da cafeína na resolução de problemas com uma nova cadeia de respostas [Trabalho de conclusão de curso, Universidade Federal do Ceará]. Repositório Institucional UFC. https://repositorio.ufc.br/handle/riufc/40428",
  "Roque, I. N. (2024). Insight e recombinação de repertórios: uma revisão de escopo de estudos experimentais desde Epstein, Kirshnit, Lanza e Rubin, 1984 [Dissertação de mestrado, Universidade Estadual de Londrina]. Repositório UEL. https://www.uel.br/pos/pgac/wp-content/uploads/biblioteca/Dissertacao%20Isabella%20Nataly%20Roque.pdf",
  "Santos, D. G. (2017). Efeitos da topografia da resposta sobre a resolução de problemas do tipo insight em ratos [Dissertação de mestrado, Universidade Federal do Pará]. Repositório Institucional UFPA. https://repositorio.ufpa.br/server/api/core/bitstreams/8471856f-2331-4478-8ab2-02c848bc4dc7/content",
  "Schultz-Figueroa, B. (2023). The celluloid specimen: Moving image research into animal life. University of California Press. https://doi.org/10.1525/luminos.145",
  "Shettleworth, S. J. (2012). Do animals have insight, and what is insight anyway? Canadian Journal of Experimental Psychology, 66(4), 217–226. https://doi.org/10.1037/a0030674",
  "Taylor, A. H., Bastos, A. P. M., Brown, R. L., & Allen, C. (2022). The signature-testing approach to mapping biological and artificial intelligences. Trends in Cognitive Sciences, 26(9), 738–750. https://doi.org/10.1016/j.tics.2022.06.002",
  "Tricco, A. C., Lillie, E., Zarin, W., O’Brien, K. K., Colquhoun, H., Levac, D., Moher, D., Peters, M. D. J., Horsley, T., Weeks, L., Hempel, S., Akl, E. A., Chang, C., McGowan, J., Stewart, L., Hartling, L., Aldcroft, A., Wilson, M. G., Garritty, C., … Straus, S. E. (2018). PRISMA extension for scoping reviews (PRISMA-ScR): Checklist and explanation. Annals of Internal Medicine, 169(7), 467–473. https://doi.org/10.7326/M18-0850",
  "Van Dormael, J. (Diretor). (2009). Mr. Nobody [Filme]. Pan-Européenne; Integral Film; Lago Film; Christal Films; Toto & Co Films.",
  "Windholz, G., & Lamal, P. A. (1985). Köhler’s insight revisited. Teaching of Psychology, 12(3), 165–167. https://doi.org/10.1207/s15328023top1203_14",
  "Zarzoso, A. (2018). Efectos del enriquecimiento ambiental en el insight en ratas Wistar [Dissertação de mestrado, Universidad de Guadalajara]. Repositorio Institucional de la Universidad de Guadalajara. https://riudg.udg.mx/handle/20.500.12104/83054",
  "Zarzoso, A. (2022). Mecanismos ontogenéticos de resolución de problemas en ratas [Tese de doutorado, Universidad de Guadalajara]. https://www.researchgate.net/publication/369439035_Mecanismos_ontogeneticos_de_resolucion_de_problemas_en_ratas",
];
const linkify = t => esc(t).replace(/(https?:\/\/[^\s<]+[^\s<.,;)])/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
function allRefs() { return ST.map(s => ({ t: s.cit, star: 1, n: s.n })).concat(OTHER_REFS.map(t => ({ t, star: 0 }))).sort((a, b) => a.t.localeCompare(b.t, 'pt', { sensitivity: 'base' })); }
function refs() { $('#refs').innerHTML = allRefs().map(r => `<p>${r.star ? '<span class="star">*</span>' : ''}${linkify(r.t)}${r.star ? ` <button class="btn ghost" style="font-size:7px;padding:3px 6px" data-go-n="${r.n}">ficha</button>` : ''}</p>`).join(''); }
function about() {
  const url = 'https://criacom.github.io/timelineinsight/'; /* endereço indicado no manuscrito (Material Suplementar 1) */
  $('#about').innerHTML = `<div class="card panel"><div class="kick">O artigo</div><h3 style="margin:8px 0 10px">Insight e recombinação de repertórios: uma revisão de escopo de estudos experimentais</h3>
<p>Isabella Nataly Roque, Bruno Teixeira Silva, Lucas Caldeira de Oliveira, Gabriella Oliveira Molina, Giovanna Melo Monteverde, Yulla Christoffersen Knaus e Hernando Borges Neves Filho (Universidade Estadual de Londrina).</p>
<p>A revisão de escopo segue o PRISMA-ScR e reúne ${NST} publicações, de 1983 a maio de 2026 (${ST.filter(s => s.doc === 'Artigo').length} artigos e ${ST.filter(s => s.doc !== 'Artigo').length} teses ou dissertações), em que repertórios foram treinados em separado e testados numa situação cuja solução exigia combiná-los numa sequência nunca treinada como tal. Este microjogo é o Material Suplementar 1 do artigo: cada ficha resume uma publicação incluída, com referência, link de acesso, procedimento, resultados, unidade de análise, limitações e o que a auditoria das fontes primárias encontrou.</p>
<p><button class="btn" data-go="refs">Ver as referências completas</button></p>
<div class="kick u-mt">Como ler os números</div>
<p><b>RP e Insight (Tabela 1)</b> são os valores da versão final do manuscrito, com a condição ou fase de cada fração. Códigos: nr = não relatado; nq = descrito, mas não quantificado; NE = medidas não equivalentes; qual. = classificação qualitativa. <b>Primeira exposição e em algum momento (Figura 4)</b> recodificam 37 publicações com uma regra comum: só entram os sujeitos que receberam o treino de todos os repertórios e chegaram ao teste. <b>Auditoria</b> diz se a fonte primária confirma o valor (confere), confirma com uma condição de janela ou denominador (com ressalva) ou mostra outra coisa (diverge). A <b>matriz de sujeitos</b> classifica cada indivíduo a partir da auditoria; não substitui a classificação dos autores.</p>
<p>A soma do N (${ST.reduce((a, s) => a + s.N, 0)}) não é o número de indivíduos únicos. Alguns animais reaparecem: o pombo 282 WP participou de Epstein e Medalie (1983) e de Epstein et al. (1984), e macacos-prego como Tico, Jujuba e Negão participaram de diferentes procedimentos (Delage, 2011; Neves Filho, Carvalho Neto, et al., 2016; Galvão et al., 2025).</p>
<div class="kick u-mt">Bastidores</div>
<p>As notas de bastidores reúnem memórias pessoais e registros documentais sobre pessoas e laboratórios. Estão separadas da evidência científica e não fazem parte do artigo.</p>
<div class="kick u-mt">Como citar este microjogo</div>
<p class="vt" style="font-size:20px;line-height:1.3">CRIACOM. (2026). <em>Insight e recombinação de repertórios: linha do tempo interativa</em> [Microjogo CRIACOM Vol. 14; material suplementar de Roque et al.]. Universidade Estadual de Londrina. ${esc(url)}</p>
<p class="u-note">Links diretos para uma ficha: acrescente <code>#estudo-N</code> ao endereço (por exemplo, <code>#estudo-17</code> abre Neves Filho et al., 2015).</p></div>
<div class="u-col"><div class="card panel"><div class="kick">CRIACOM</div><img src="${SPR.mini}" alt="" style="float:right;height:110px;image-rendering:pixelated;margin-left:10px">
<p><b>CRIAtividade &amp; COMportamento</b> é o grupo de pesquisa coordenado por Yulla Christoffersen Knaus e Hernando Borges Neves Filho no Departamento de Psicologia Geral e Análise do Comportamento da UEL. Nasceu na USP (2011–2014), passou por Belém e Fortaleza (2014–2020) e está na UEL desde 2021.</p>
<p><a href="${CONFIG.hub}">Ver todos os microjogos do CRIACOM ↗</a></p></div>
<div class="card panel"><div class="kick">Seu progresso</div><p>Pontos, fichas lidas, desafios e figurinhas ficam salvos só neste navegador.</p><p class="vt" style="font-size:22px">${pad(S.pts, 4)} pts · ${nSeen()}/${NST} estudos · ${Object.keys(S.ach).length}/${ACH.length} conquistas</p><button class="btn" id="btnReset">Apagar progresso</button></div>
<div class="card panel"><div class="kick">Créditos</div><p style="font-size:14px">Boatacon: mascote do CRIACOM. Fontes: Press Start 2P e VT323 (SIL Open Font License). Dados: Tabela 1 e Figura 4 da versão final do manuscrito e base de auditoria das ${NST} fontes, atualizada em ${esc(DATA.updated || '')}. Os esquemas das tarefas foram desenhados para este microjogo. Nos cartões da linha do tempo, as imagens do prólogo e das eras I a IV vêm de Köhler (1917/1925), Epstein et al. (1984), uma foto de Carvalho Neto e Delage no laboratório da UFPA, com a caixa experimental da dissertação de Delage (2006), Neves Filho et al. (2015, Figura 2) e uma captura de tela do Portal 2 (Valve, 2011), com o crédito sobre cada imagem. ${ST.some(s => s.media.length) ? 'As figuras e fotos dos artigos aparecem com a fonte e a licença indicadas em cada imagem.' : 'As figuras dos artigos ainda não foram incluídas.'} Os PDFs do acervo de pesquisa não são distribuídos: os links levam ao DOI, ao repositório ou à revista.</p></div></div>`;
}

/* ====================== figuras dos palcos ======================
   Animais e vários objetos foram adaptados do Noto Emoji (Google Inc., licença Apache 2.0;
   ver assets/LICENCA-NOTO-EMOJI.txt). Alterações: cores do pombo, do corvo, do rato albino e do
   chimpanzé, boné do macaco-prego, cauda removida no chimpanzé, poses (bicar, dormir, subir) e
   orientação. Caixa, cubo, bola e portais foram desenhados para este microjogo no mesmo estilo.
   Cada figura vira um <symbol> definido uma vez na página; os palcos usam <use> dentro da mesma
   caixa (SPRDIM, em art.js) que a lógica dos jogos, então trocar um desenho não muda as regras. */
const FIGURAS = {
  pombo: ["5.25 20.41 117.89 98.94", "xMidYMax meet", "<g transform=\"matrix(-1 0 0 1 128 0)\"><path fill=\"#e7909b\" d=\"M44.57 93.84s2.67 7.18 1.13 9.71c-1.55 2.53-7.74 2.04-9.64 3.24c-1.36.86-1.34 3.24-.49 4.22c.84.99 13.09.14 15.49-4.5s-.86-13.52-.86-13.52zm19.56-.85l-5.21 1.13s2.25 9.43.42 12.53s-8.39 6.41-9.57 9.01c-1.06 2.32 1.55 4.22 5.63 1.69s8.7-6.31 9.57-8.17c2.12-4.5-.84-16.19-.84-16.19\"/><path fill=\"#a9b2c3\" d=\"M28.52 21.9C17.44 24.39 8.81 33.73 12.05 47.94c1.92 8.43 3.1 11.4 3.8 15.2c1.48 7.99 1.08 11.5 4.46 18.82c3.59 7.79 16.8 17.79 33.27 15.39s23.09-4.65 23.09-4.65l5.91-5.21l5.63-1.41l.84-4.08s4.21-.19 5.07-1.55c1.36-2.16.56-3.94-1.83-4.79c-2.39-.84-3.8-1.55-3.8-1.55s23.23-15.35 26.04-17.03s7.18-4.58 7.39-5.63c.53-2.67-6.69-8.59-16.12-11.4c-9.43-2.82-17.53-3.59-18.86-2.53c-1.77 1.39-9.57 16.05-14.78 15.35c-6.76-.92-11.4-7.25-12.67-10.84c-1.44-4.07-10.09-24.82-30.97-20.13\"/><path d=\"M13 47 C12 33 22 22 34 22 C42 22 47 28 47 36 C42 40 34 42 26 44 C20 45 16 46 13 47 Z\" fill=\"#8f98ab\"/><defs><linearGradient id=\"f-pombo-pesc\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#6fb59a\"/><stop offset=\".55\" stop-color=\"#7f8fc4\"/><stop offset=\"1\" stop-color=\"#9a76b0\"/></linearGradient></defs><path d=\"M17 56 C22 52 30 50 38 52 C44 54 48 60 47 67 C42 70 33 70 26 67 C21 64 18 60 17 56 Z\" fill=\"url(#f-pombo-pesc)\" opacity=\".9\"/><path fill=\"#55545e\" d=\"M14.3 43.86c-1.69-.28-6.01 4.32-6.85 5.44s-2.17 2.73-1.69 3.94c.75 1.88 4.6 1.98 6.85 2.16c2.35.19 6.85.56 7.6-.84c.75-1.41-.84-4.97-2.16-7.13c-1.22-2.01-1.99-3.27-3.75-3.57\"/><path fill=\"#7d879b\" d=\"M45.41 73.71c-1.95.71.61 7.6 3.24 10.7c2.77 3.26 9.47 10.58 19.71 11.54c6.95.66 10.04-1.31 11.68-3.1c1.22-1.33 2.53-2.87 3.43-3.57c1.31-1.03 2.63-.14 4.88-1.78c1.62-1.18 1.97-3.14 2.82-3.85c.84-.7 2.27-.54 3-1.22c1.31-1.22 1.13-4.79.19-4.97s-1.03 2.53-1.97 2.91s-2.19.14-3.94 1.13c-1.5.84-1.03 2.53-2.06 3.28s-2.91-.28-5.44 1.13c-1.37.76-2.53 4.41-6.48 5.26c-4.9 1.05-12.25-2.52-15.77-5.07c-8.17-5.92-9.96-13.61-13.29-12.39\"/><path d=\"M58 66 C66 64 76 66 84 70\" stroke=\"#4d5262\" stroke-width=\"3.6\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M56 74 C64 72 74 74 82 78\" stroke=\"#4d5262\" stroke-width=\"3.6\" fill=\"none\" stroke-linecap=\"round\"/><ellipse cx=\"32.19\" cy=\"43.61\" rx=\"5.6\" ry=\"5.9\" fill=\"#e9862f\"/><ellipse cx=\"32.19\" cy=\"43.61\" fill=\"#2a2d2f\" rx=\"4.02\" ry=\"4.36\" transform=\"rotate(-6.87 32.197 43.616)\"/><ellipse cx=\"13.2\" cy=\"46.2\" rx=\"2.6\" ry=\"1.6\" fill=\"#f2efe8\"/></g>"],
  pomboBica: ["5.25 20.41 117.89 98.94", "xMidYMax meet", "<g transform=\"matrix(-1 0 0 1 128 0)\"><g transform=\"rotate(-28 52 116)\"><path fill=\"#e7909b\" d=\"M44.57 93.84s2.67 7.18 1.13 9.71c-1.55 2.53-7.74 2.04-9.64 3.24c-1.36.86-1.34 3.24-.49 4.22c.84.99 13.09.14 15.49-4.5s-.86-13.52-.86-13.52zm19.56-.85l-5.21 1.13s2.25 9.43.42 12.53s-8.39 6.41-9.57 9.01c-1.06 2.32 1.55 4.22 5.63 1.69s8.7-6.31 9.57-8.17c2.12-4.5-.84-16.19-.84-16.19\"/><path fill=\"#a9b2c3\" d=\"M28.52 21.9C17.44 24.39 8.81 33.73 12.05 47.94c1.92 8.43 3.1 11.4 3.8 15.2c1.48 7.99 1.08 11.5 4.46 18.82c3.59 7.79 16.8 17.79 33.27 15.39s23.09-4.65 23.09-4.65l5.91-5.21l5.63-1.41l.84-4.08s4.21-.19 5.07-1.55c1.36-2.16.56-3.94-1.83-4.79c-2.39-.84-3.8-1.55-3.8-1.55s23.23-15.35 26.04-17.03s7.18-4.58 7.39-5.63c.53-2.67-6.69-8.59-16.12-11.4c-9.43-2.82-17.53-3.59-18.86-2.53c-1.77 1.39-9.57 16.05-14.78 15.35c-6.76-.92-11.4-7.25-12.67-10.84c-1.44-4.07-10.09-24.82-30.97-20.13\"/><path d=\"M13 47 C12 33 22 22 34 22 C42 22 47 28 47 36 C42 40 34 42 26 44 C20 45 16 46 13 47 Z\" fill=\"#8f98ab\"/><defs><linearGradient id=\"f-pomboBica-pesc\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#6fb59a\"/><stop offset=\".55\" stop-color=\"#7f8fc4\"/><stop offset=\"1\" stop-color=\"#9a76b0\"/></linearGradient></defs><path d=\"M17 56 C22 52 30 50 38 52 C44 54 48 60 47 67 C42 70 33 70 26 67 C21 64 18 60 17 56 Z\" fill=\"url(#f-pomboBica-pesc)\" opacity=\".9\"/><path fill=\"#55545e\" d=\"M14.3 43.86c-1.69-.28-6.01 4.32-6.85 5.44s-2.17 2.73-1.69 3.94c.75 1.88 4.6 1.98 6.85 2.16c2.35.19 6.85.56 7.6-.84c.75-1.41-.84-4.97-2.16-7.13c-1.22-2.01-1.99-3.27-3.75-3.57\"/><path fill=\"#7d879b\" d=\"M45.41 73.71c-1.95.71.61 7.6 3.24 10.7c2.77 3.26 9.47 10.58 19.71 11.54c6.95.66 10.04-1.31 11.68-3.1c1.22-1.33 2.53-2.87 3.43-3.57c1.31-1.03 2.63-.14 4.88-1.78c1.62-1.18 1.97-3.14 2.82-3.85c.84-.7 2.27-.54 3-1.22c1.31-1.22 1.13-4.79.19-4.97s-1.03 2.53-1.97 2.91s-2.19.14-3.94 1.13c-1.5.84-1.03 2.53-2.06 3.28s-2.91-.28-5.44 1.13c-1.37.76-2.53 4.41-6.48 5.26c-4.9 1.05-12.25-2.52-15.77-5.07c-8.17-5.92-9.96-13.61-13.29-12.39\"/><path d=\"M58 66 C66 64 76 66 84 70\" stroke=\"#4d5262\" stroke-width=\"3.6\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M56 74 C64 72 74 74 82 78\" stroke=\"#4d5262\" stroke-width=\"3.6\" fill=\"none\" stroke-linecap=\"round\"/><ellipse cx=\"32.19\" cy=\"43.61\" rx=\"5.6\" ry=\"5.9\" fill=\"#e9862f\"/><ellipse cx=\"32.19\" cy=\"43.61\" fill=\"#2a2d2f\" rx=\"4.02\" ry=\"4.36\" transform=\"rotate(-6.87 32.197 43.616)\"/><ellipse cx=\"13.2\" cy=\"46.2\" rx=\"2.6\" ry=\"1.6\" fill=\"#f2efe8\"/></g></g>"],
  pomboDorme: ["5.25 20.41 117.89 98.94", "xMidYMax meet", "<g transform=\"matrix(-1 0 0 1 128 0)\"><path fill=\"#e7909b\" d=\"M44.57 93.84s2.67 7.18 1.13 9.71c-1.55 2.53-7.74 2.04-9.64 3.24c-1.36.86-1.34 3.24-.49 4.22c.84.99 13.09.14 15.49-4.5s-.86-13.52-.86-13.52zm19.56-.85l-5.21 1.13s2.25 9.43.42 12.53s-8.39 6.41-9.57 9.01c-1.06 2.32 1.55 4.22 5.63 1.69s8.7-6.31 9.57-8.17c2.12-4.5-.84-16.19-.84-16.19\"/><path fill=\"#a9b2c3\" d=\"M28.52 21.9C17.44 24.39 8.81 33.73 12.05 47.94c1.92 8.43 3.1 11.4 3.8 15.2c1.48 7.99 1.08 11.5 4.46 18.82c3.59 7.79 16.8 17.79 33.27 15.39s23.09-4.65 23.09-4.65l5.91-5.21l5.63-1.41l.84-4.08s4.21-.19 5.07-1.55c1.36-2.16.56-3.94-1.83-4.79c-2.39-.84-3.8-1.55-3.8-1.55s23.23-15.35 26.04-17.03s7.18-4.58 7.39-5.63c.53-2.67-6.69-8.59-16.12-11.4c-9.43-2.82-17.53-3.59-18.86-2.53c-1.77 1.39-9.57 16.05-14.78 15.35c-6.76-.92-11.4-7.25-12.67-10.84c-1.44-4.07-10.09-24.82-30.97-20.13\"/><path d=\"M13 47 C12 33 22 22 34 22 C42 22 47 28 47 36 C42 40 34 42 26 44 C20 45 16 46 13 47 Z\" fill=\"#8f98ab\"/><defs><linearGradient id=\"f-pomboDorme-pesc\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#6fb59a\"/><stop offset=\".55\" stop-color=\"#7f8fc4\"/><stop offset=\"1\" stop-color=\"#9a76b0\"/></linearGradient></defs><path d=\"M17 56 C22 52 30 50 38 52 C44 54 48 60 47 67 C42 70 33 70 26 67 C21 64 18 60 17 56 Z\" fill=\"url(#f-pomboDorme-pesc)\" opacity=\".9\"/><path fill=\"#55545e\" d=\"M14.3 43.86c-1.69-.28-6.01 4.32-6.85 5.44s-2.17 2.73-1.69 3.94c.75 1.88 4.6 1.98 6.85 2.16c2.35.19 6.85.56 7.6-.84c.75-1.41-.84-4.97-2.16-7.13c-1.22-2.01-1.99-3.27-3.75-3.57\"/><path fill=\"#7d879b\" d=\"M45.41 73.71c-1.95.71.61 7.6 3.24 10.7c2.77 3.26 9.47 10.58 19.71 11.54c6.95.66 10.04-1.31 11.68-3.1c1.22-1.33 2.53-2.87 3.43-3.57c1.31-1.03 2.63-.14 4.88-1.78c1.62-1.18 1.97-3.14 2.82-3.85c.84-.7 2.27-.54 3-1.22c1.31-1.22 1.13-4.79.19-4.97s-1.03 2.53-1.97 2.91s-2.19.14-3.94 1.13c-1.5.84-1.03 2.53-2.06 3.28s-2.91-.28-5.44 1.13c-1.37.76-2.53 4.41-6.48 5.26c-4.9 1.05-12.25-2.52-15.77-5.07c-8.17-5.92-9.96-13.61-13.29-12.39\"/><path d=\"M58 66 C66 64 76 66 84 70\" stroke=\"#4d5262\" stroke-width=\"3.6\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M56 74 C64 72 74 74 82 78\" stroke=\"#4d5262\" stroke-width=\"3.6\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M27.5 44.5 Q32.2 48 37 44\" stroke=\"#2a2d2f\" stroke-width=\"2.2\" fill=\"none\" stroke-linecap=\"round\"/><ellipse cx=\"13.2\" cy=\"46.2\" rx=\"2.6\" ry=\"1.6\" fill=\"#f2efe8\"/></g>"],
  corvo: ["5.25 20.41 117.89 98.94", "xMidYMax meet", "<g transform=\"matrix(-1 0 0 1 128 0)\"><path fill=\"#1c1c22\" d=\"M44.57 93.84s2.67 7.18 1.13 9.71c-1.55 2.53-7.74 2.04-9.64 3.24c-1.36.86-1.34 3.24-.49 4.22c.84.99 13.09.14 15.49-4.5s-.86-13.52-.86-13.52zm19.56-.85l-5.21 1.13s2.25 9.43.42 12.53s-8.39 6.41-9.57 9.01c-1.06 2.32 1.55 4.22 5.63 1.69s8.7-6.31 9.57-8.17c2.12-4.5-.84-16.19-.84-16.19\"/><path fill=\"#2d2e36\" d=\"M28.52 21.9C17.44 24.39 8.81 33.73 12.05 47.94c1.92 8.43 3.1 11.4 3.8 15.2c1.48 7.99 1.08 11.5 4.46 18.82c3.59 7.79 16.8 17.79 33.27 15.39s23.09-4.65 23.09-4.65l5.91-5.21l5.63-1.41l.84-4.08s4.21-.19 5.07-1.55c1.36-2.16.56-3.94-1.83-4.79c-2.39-.84-3.8-1.55-3.8-1.55s23.23-15.35 26.04-17.03s7.18-4.58 7.39-5.63c.53-2.67-6.69-8.59-16.12-11.4c-9.43-2.82-17.53-3.59-18.86-2.53c-1.77 1.39-9.57 16.05-14.78 15.35c-6.76-.92-11.4-7.25-12.67-10.84c-1.44-4.07-10.09-24.82-30.97-20.13\"/><path fill=\"#1c1c22\" d=\"M14.3 43.86c-1.69-.28-6.01 4.32-6.85 5.44s-2.17 2.73-1.69 3.94c.75 1.88 4.6 1.98 6.85 2.16c2.35.19 6.85.56 7.6-.84c.75-1.41-.84-4.97-2.16-7.13c-1.22-2.01-1.99-3.27-3.75-3.57\"/><ellipse cx=\"32.19\" cy=\"43.61\" rx=\"4.02\" ry=\"4.36\" transform=\"rotate(-6.87 32.197 43.616)\"/><path d=\"M45.41 73.71c-1.95.71.61 7.6 3.24 10.7c2.77 3.26 9.47 10.58 19.71 11.54c6.95.66 10.04-1.31 11.68-3.1c1.22-1.33 2.53-2.87 3.43-3.57c1.31-1.03 2.63-.14 4.88-1.78c1.62-1.18 1.97-3.14 2.82-3.85c.84-.7 2.27-.54 3-1.22c1.31-1.22 1.13-4.79.19-4.97s-1.03 2.53-1.97 2.91s-2.19.14-3.94 1.13c-1.5.84-1.03 2.53-2.06 3.28s-2.91-.28-5.44 1.13c-1.37.76-2.53 4.41-6.48 5.26c-4.9 1.05-12.25-2.52-15.77-5.07c-8.17-5.92-9.96-13.61-13.29-12.39\"/><path d=\"M52 66 C62 62 76 64 86 72 C80 80 66 82 56 78 C52 75 50 70 52 66 Z\" fill=\"#3d4256\"/><circle cx=\"31\" cy=\"42.4\" r=\"1.3\" fill=\"#ffffff\" opacity=\".8\"/></g>"],
  rato: ["13.84 22.41 103.5 101.66", "xMidYMax meet", "<g transform=\"matrix(-1 0 0 1 128 0)\"><path fill=\"#fff7ea\" d=\"M26.05 70.79s.33 3.83 1.94 4.54c1.62.71 3.09.6 3.86-.05s1.92-4.03 1.92-4.03L29.92 71z\"/><path fill=\"#d8d0c6\" d=\"M24.26 62.78c-.12 0-.25-.02-.37-.07c-.02-.01-2.51-.93-5.49-1.39c-2.84-.44-5.25-.39-5.27-.39c-.57.03-1.08-.45-1.09-1.04s.45-1.08 1.04-1.09c.11 0 2.61-.05 5.64.41c3.2.49 5.8 1.46 5.91 1.5c.55.21.83.82.63 1.38c-.16.42-.57.69-1 .69m-11.72 5.37c-.38 0-.75-.21-.95-.57c-.28-.52-.08-1.17.44-1.45c.11-.06 2.72-1.44 5.55-2.1c2.8-.66 5.71-.75 5.83-.75c.58-.02 1.08.45 1.1 1.04s-.45 1.08-1.04 1.1c-.03 0-2.82.09-5.4.69c-2.56.6-5.02 1.9-5.04 1.91c-.15.09-.32.13-.49.13m2.25 6.02a1.07 1.07 0 0 1-.67-1.9c.09-.07 2.15-1.73 4.41-3.26c2.27-1.54 5.65-3.35 5.79-3.43c.52-.28 1.17-.08 1.45.44s.08 1.17-.44 1.45c-.03.02-3.43 1.84-5.6 3.31a71 71 0 0 0-4.26 3.16c-.21.16-.44.23-.68.23m44.2-38.36c0 6.87-4.13 12.42-11.05 12.42s-13.58-3.74-13.77-11.98c-.16-6.87 3.71-12.1 10.96-12.94c8.31-.97 13.86 5.63 13.86 12.5\"/><path fill=\"#feacab\" d=\"M94.85 91.45s6.38 1.44 9.39 5.18c1.76 2.19 2.53 7.67-.12 10.19c-2.65 2.53-6.26 4.37-17.1 4.13s-16.25-.6-21.31-.24c-3.09.22-8.19.84-11.44 5.06c-2 2.59-3.72 6.82-2.17 7.46c1.44.6 3.59-5.72 8.19-7.1c6.38-1.93 18.82.45 24.68.9c8.49.66 19.34 1.4 25.24-6.36c2.44-3.21 3.08-6.68 3.15-9.77c.12-5.15-2.57-9.77-6.48-12.71c-6.26-4.7-9.63-4.58-9.63-4.58z\"/><path fill=\"#feacab\" d=\"M78.56 98.83s-6.38.6-8.79 1.69c-2.41 1.08-3.97 3.13-3.01 4.45s4.09-.36 7.83-.48c3.73-.12 9.15.48 12.4-.24s4.21-3.49 4.7-4.7c.48-1.2-13.13-.72-13.13-.72m-30.9.32l-2.29.96s-1.83.4-2.69 2.01c-.96 1.81 1.85 1.97 3.41 1.97s2.21-.32 2.21-.32s.8.92 2.61 1.04s3.97-.12 5.06-.84c1.08-.72.96-2.77.96-2.77z\"/><path fill=\"#d8d0c6\" d=\"M48.14 82.3s-2.77-2.05-2.77.24s1.57 9.39 1.57 10.59s-1.87 3.04-2.21 5.02c-.32 1.89.44 3.01 2.81 3.09c2.29.08 4.09-1 4.09-1l3.85-11.68z\"/><path fill=\"#fbf8f3\" d=\"M50.87 41.56s.88-12.84 12.64-13.4c10.1-.48 15.77 7.99 14.33 17.02s-9.87 10.47-9.87 10.47s6.5-.06 9.81.3c3.55.39 14.03 1.99 18.84 9.93c4.82 7.95 5.66 16.49 2.89 23.72c-2.41 6.29-6.02 8.43-7.95 9.15s-7.22 1.69-9.51 1.69s-7.1-3.13-7.1-3.13l-11.32.6s-4.08 3.15-5.41 3.75c-1.32.6-7.44 1.41-9.78-.1c-1.34-.86.14-2.57.62-5.58s.68-3.61.6-4.78c-.08-1.16-3.97-4.62-5.42-8.95c-.89-2.66-1.93-6.74-1.93-6.74l-.36-1.93l-7.22-1.93s-3.13 1.2-5.78.6s-4.09-2.65-4.94-4.45c-.84-1.81-1.03-5.29-.9-6.43c.17-1.43 3.52-6.56 8.82-11.51c4.32-4.03 8.53-6.3 12.62-7.26s6.32-1.04 6.32-1.04\"/><path fill=\"#ffa7a6\" d=\"M70.94 35.74c-2.77-2.89-8.67-3.37-12.4.96c-3.12 3.62-2.71 8.96 0 11.68c2.89 2.89 9.28 3.16 12.76-1.08c2.77-3.37 2.17-8.91-.36-11.56\"/><path fill=\"#d8d0c6\" d=\"M62.83 96.38s-1.99 1.92-3.45 2.85c-3.09 1.97-5.78 1.81-5.7 2.93c.03.48 3.69.52 6.46-.92c2.42-1.26 3.53-2.33 3.53-2.33l12.32-.12s3.37 2.29 7.54 2.41c7.46.22 10.43-2.77 12.12-4.45c1.69-1.69 3.49-5.02 2.05-4.05c-1.44.96-6.43 5.33-11.24 5.58c-3.68.19-7.22-.28-9.66-3.33c-1.46-1.83-1.71-4.65-.9-8.31c1.24-5.58 5.79-7.63 8.07-7.1c4.13.96 4.13-1.61-.04-3.05c-4.53-1.57-9.76 1.28-11.72 8.71c-1.68 6.37 1.09 10.7 1.09 10.7s-9.03 0-10.47.48\"/><path fill=\"#2a2a2a\" d=\"M45.77 58.98c-.63 1.82-2.69 2.7-4.17 2.17c-1.49-.53-2.04-2.55-1.39-4.37s2.38-2.86 3.87-2.32c1.49.53 2.58 1.95 1.69 4.52\"/><path fill=\"#ffa7a6\" d=\"m23.32 65.41l2.63-.01l3.29-2.97s-1.69-1.77-3.13-2.25s-2.36-.34-2.36-.34s-.86 1.15-.93 2.75c-.06 1.42.5 2.82.5 2.82\"/><path fill=\"#d8d0c6\" d=\"M48.26 72.12c4.45-.54 8.67-2.53 10.51-5.12c1.35-1.9 2.49-3.85 3.69-3.05s-.66 3.68-2.93 5.66c-2.19 1.91-6.34 4.68-11.52 4.78c-4.44.09-8.65-.18-11.16-.84c-2.29-.6-4.82-1.73-4.82-1.73s-1.85 1.12-3.13.56s-4.09-1.57-4.82-3.61c-.26-.75-1.37-3.07-.48-3.29c1.44-.36 1.4.52 1.69 1.2c.28.68.72 2.09 1.36 2.57s2.33 1.93 3.29 1.93s5.46-.72 5.46-.72s7.47 2.32 12.86 1.66\"/><path fill=\"#434b55\" d=\"M29.72 62.27c-.8-.52-1.57.32-2.57 1.08s-1.93 1.28-2.65 1.32s-2.05.04-1.93 1.16s1.28 1 2.13.92c.84-.08 2.69-.76 3.53-1.44c.85-.67 2.8-2.19 1.49-3.04m-4.98 6.26c-.81.69-.16 1.44.88 2.49c1.2 1.2 3.05 1.91 4.41 1.97c1.81.08 3.85-.56 5.58-2.25c1.63-1.59-.04-2.93-1.53-2.17s-3.41 1.89-4.09 1.85c-1-.06-2.69-1.2-3.21-1.53c-.51-.32-1.23-1.04-2.04-.36\"/></g>"],
  ratoSobe: ["3.93 10.66 101.66 103.5", "xMidYMax meet", "<g transform=\"rotate(90 64 64)\"><path fill=\"#fff7ea\" d=\"M26.05 70.79s.33 3.83 1.94 4.54c1.62.71 3.09.6 3.86-.05s1.92-4.03 1.92-4.03L29.92 71z\"/><path fill=\"#d8d0c6\" d=\"M24.26 62.78c-.12 0-.25-.02-.37-.07c-.02-.01-2.51-.93-5.49-1.39c-2.84-.44-5.25-.39-5.27-.39c-.57.03-1.08-.45-1.09-1.04s.45-1.08 1.04-1.09c.11 0 2.61-.05 5.64.41c3.2.49 5.8 1.46 5.91 1.5c.55.21.83.82.63 1.38c-.16.42-.57.69-1 .69m-11.72 5.37c-.38 0-.75-.21-.95-.57c-.28-.52-.08-1.17.44-1.45c.11-.06 2.72-1.44 5.55-2.1c2.8-.66 5.71-.75 5.83-.75c.58-.02 1.08.45 1.1 1.04s-.45 1.08-1.04 1.1c-.03 0-2.82.09-5.4.69c-2.56.6-5.02 1.9-5.04 1.91c-.15.09-.32.13-.49.13m2.25 6.02a1.07 1.07 0 0 1-.67-1.9c.09-.07 2.15-1.73 4.41-3.26c2.27-1.54 5.65-3.35 5.79-3.43c.52-.28 1.17-.08 1.45.44s.08 1.17-.44 1.45c-.03.02-3.43 1.84-5.6 3.31a71 71 0 0 0-4.26 3.16c-.21.16-.44.23-.68.23m44.2-38.36c0 6.87-4.13 12.42-11.05 12.42s-13.58-3.74-13.77-11.98c-.16-6.87 3.71-12.1 10.96-12.94c8.31-.97 13.86 5.63 13.86 12.5\"/><path fill=\"#feacab\" d=\"M94.85 91.45s6.38 1.44 9.39 5.18c1.76 2.19 2.53 7.67-.12 10.19c-2.65 2.53-6.26 4.37-17.1 4.13s-16.25-.6-21.31-.24c-3.09.22-8.19.84-11.44 5.06c-2 2.59-3.72 6.82-2.17 7.46c1.44.6 3.59-5.72 8.19-7.1c6.38-1.93 18.82.45 24.68.9c8.49.66 19.34 1.4 25.24-6.36c2.44-3.21 3.08-6.68 3.15-9.77c.12-5.15-2.57-9.77-6.48-12.71c-6.26-4.7-9.63-4.58-9.63-4.58z\"/><path fill=\"#feacab\" d=\"M78.56 98.83s-6.38.6-8.79 1.69c-2.41 1.08-3.97 3.13-3.01 4.45s4.09-.36 7.83-.48c3.73-.12 9.15.48 12.4-.24s4.21-3.49 4.7-4.7c.48-1.2-13.13-.72-13.13-.72m-30.9.32l-2.29.96s-1.83.4-2.69 2.01c-.96 1.81 1.85 1.97 3.41 1.97s2.21-.32 2.21-.32s.8.92 2.61 1.04s3.97-.12 5.06-.84c1.08-.72.96-2.77.96-2.77z\"/><path fill=\"#d8d0c6\" d=\"M48.14 82.3s-2.77-2.05-2.77.24s1.57 9.39 1.57 10.59s-1.87 3.04-2.21 5.02c-.32 1.89.44 3.01 2.81 3.09c2.29.08 4.09-1 4.09-1l3.85-11.68z\"/><path fill=\"#fbf8f3\" d=\"M50.87 41.56s.88-12.84 12.64-13.4c10.1-.48 15.77 7.99 14.33 17.02s-9.87 10.47-9.87 10.47s6.5-.06 9.81.3c3.55.39 14.03 1.99 18.84 9.93c4.82 7.95 5.66 16.49 2.89 23.72c-2.41 6.29-6.02 8.43-7.95 9.15s-7.22 1.69-9.51 1.69s-7.1-3.13-7.1-3.13l-11.32.6s-4.08 3.15-5.41 3.75c-1.32.6-7.44 1.41-9.78-.1c-1.34-.86.14-2.57.62-5.58s.68-3.61.6-4.78c-.08-1.16-3.97-4.62-5.42-8.95c-.89-2.66-1.93-6.74-1.93-6.74l-.36-1.93l-7.22-1.93s-3.13 1.2-5.78.6s-4.09-2.65-4.94-4.45c-.84-1.81-1.03-5.29-.9-6.43c.17-1.43 3.52-6.56 8.82-11.51c4.32-4.03 8.53-6.3 12.62-7.26s6.32-1.04 6.32-1.04\"/><path fill=\"#ffa7a6\" d=\"M70.94 35.74c-2.77-2.89-8.67-3.37-12.4.96c-3.12 3.62-2.71 8.96 0 11.68c2.89 2.89 9.28 3.16 12.76-1.08c2.77-3.37 2.17-8.91-.36-11.56\"/><path fill=\"#d8d0c6\" d=\"M62.83 96.38s-1.99 1.92-3.45 2.85c-3.09 1.97-5.78 1.81-5.7 2.93c.03.48 3.69.52 6.46-.92c2.42-1.26 3.53-2.33 3.53-2.33l12.32-.12s3.37 2.29 7.54 2.41c7.46.22 10.43-2.77 12.12-4.45c1.69-1.69 3.49-5.02 2.05-4.05c-1.44.96-6.43 5.33-11.24 5.58c-3.68.19-7.22-.28-9.66-3.33c-1.46-1.83-1.71-4.65-.9-8.31c1.24-5.58 5.79-7.63 8.07-7.1c4.13.96 4.13-1.61-.04-3.05c-4.53-1.57-9.76 1.28-11.72 8.71c-1.68 6.37 1.09 10.7 1.09 10.7s-9.03 0-10.47.48\"/><path fill=\"#2a2a2a\" d=\"M45.77 58.98c-.63 1.82-2.69 2.7-4.17 2.17c-1.49-.53-2.04-2.55-1.39-4.37s2.38-2.86 3.87-2.32c1.49.53 2.58 1.95 1.69 4.52\"/><path fill=\"#ffa7a6\" d=\"m23.32 65.41l2.63-.01l3.29-2.97s-1.69-1.77-3.13-2.25s-2.36-.34-2.36-.34s-.86 1.15-.93 2.75c-.06 1.42.5 2.82.5 2.82\"/><path fill=\"#d8d0c6\" d=\"M48.26 72.12c4.45-.54 8.67-2.53 10.51-5.12c1.35-1.9 2.49-3.85 3.69-3.05s-.66 3.68-2.93 5.66c-2.19 1.91-6.34 4.68-11.52 4.78c-4.44.09-8.65-.18-11.16-.84c-2.29-.6-4.82-1.73-4.82-1.73s-1.85 1.12-3.13.56s-4.09-1.57-4.82-3.61c-.26-.75-1.37-3.07-.48-3.29c1.44-.36 1.4.52 1.69 1.2c.28.68.72 2.09 1.36 2.57s2.33 1.93 3.29 1.93s5.46-.72 5.46-.72s7.47 2.32 12.86 1.66\"/><path fill=\"#434b55\" d=\"M29.72 62.27c-.8-.52-1.57.32-2.57 1.08s-1.93 1.28-2.65 1.32s-2.05.04-1.93 1.16s1.28 1 2.13.92c.84-.08 2.69-.76 3.53-1.44c.85-.67 2.8-2.19 1.49-3.04m-4.98 6.26c-.81.69-.16 1.44.88 2.49c1.2 1.2 3.05 1.91 4.41 1.97c1.81.08 3.85-.56 5.58-2.25c1.63-1.59-.04-2.93-1.53-2.17s-3.41 1.89-4.09 1.85c-1-.06-2.69-1.2-3.21-1.53c-.51-.32-1.23-1.04-2.04-.36\"/></g>"],
  macaco: ["4.55 3.81 119.49 120.37", "xMidYMax meet", "<path fill=\"#845a54\" d=\"M71.45 84.59L62.06 67.6l-23.18 8.87s-1.13 1.45-.89 3.99c.1 1.13.61 4.32.61 4.32l-4.32.66s-6.19 5.16-4.22 13.23c1.5 6.13 3.1 9.39 3.1 9.39l-.84 6.01s13.8 6 27.22 5.63c17.18-.47 23.65-9.57 23.65-9.57L78.5 88.92z\"/><path fill=\"#b5885e\" d=\"M31.66 86.57c-1.99 1.87-2.32 4.83-2.16 5.87c.38 2.44 4.13 9.15 8.26 8.87s2.16-8.54.84-11.54s-3.75-6.21-6.94-3.2m-11.17 32.37c-.14 2.05 2.16 1.97 6.48 1.97s14.73-.75 14.73-.75l-.84-5.73s-2.61.18-6.19-1.78c-1.45-.8-1.92-1.83-1.92-1.83s-11.98 4-12.26 8.12\"/><path fill=\"#ffcd88\" d=\"M51.61 80.46s-4.6-.18-8.03 3.81c-2.18 2.53-6.66 14.69-3.38 16.38s5.53-4.27 6.76-7.04c1.13-2.53 3.19-5.44 4.97-6.38s3.28-1.97 3.28-1.97zm-7.65 32.85s-1.6 0-3.19.56c-1.6.56-10.51 4.88-10.42 7.23s5.54 2.35 12.29 2.25c6.76-.09 8.54-1.41 9.1-1.97s2.72-3.47 1.97-3.85c-.74-.37-9.75-4.22-9.75-4.22\"/><path fill=\"#b5885d\" d=\"M69.01 70.23s5.26-4.6 7.32-9.01s1.97-8.63 1.97-8.63s9.97-2.63 7.46-14.96c-2.12-10.44-10.56-8.22-10.56-8.22s-5.73-11.92-21.12-15.2s-28.87 4.32-34.54 12.01c-6.57 8.92-5.44 20.37-5.44 20.37s-5.07-.47-7.41 4.04C4.26 55.3 5.09 62.92 9.6 66.4c4.5 3.47 11.54 2.53 11.54 2.53s4.88 5.26 10.51 7.6c5.78 2.41 11.26 2.72 17.93 2.06s12.01-4.13 12.01-4.13s-.28 1.88.94 4.32c.76 1.51 3.38 4.41 3.38 4.41s-4.27-2.25-7.7-2.86c-3.72-.66-6.1-.42-7.51.42c-1.07.64.31 5.73 1.88 6.01c1.6.28 4.22-.47 8.82 1.31s10.51 6.01 12.01 6.95s4.55 2.53 4.79 4.6c.18 1.59-2.39 3.66-6.9-.94c-4.32-4.41-8.49-8.63-13.19-9.2c-4.69-.56-7.6.66-9.76 5.35c-2.77 6.03-5.07 13.33-5.54 15.2c-.47 1.88-1.78 2.91-.75 4.69c.72 1.24 8.67 5.87 10.51 5.73c2.35-.19 4.22-4.97 4.79-5.82c.56-.84 1.78-2.63 1.78-2.63s4.13 9.76 12.86 8.92s9.95-6.29 9.95-6.29s6.79.34 13.98-1.71c9.64-2.75 16.23-11.56 18.3-25.69c1.5-10.23-.38-25.15-5.16-37.64c-1.76-4.58-3.83-10.01-5.16-13.8c-3.41-9.66-4.6-16.64.94-18.68c2.82-1.04 4.63.19 5.45 1.8c1.12 2.21 1.31 4.95 4.87 6.36c2.54 1 5.73.19 7.13-2.16c1.76-2.94 1.14-7.24-2.63-12.11c-6.48-8.35-17.27-7.56-23.18-3.1c-6.32 4.76-9.01 11.1-5.91 22.99c2.91 11.17 9.31 25.39 10.7 32.29c1.88 9.29 3.58 32.13-7.98 36.79c-5.35 2.16-9.29 1.31-9.29 1.31s-.94-10.68-4.32-18.4c-3.85-8.81-10.68-12.65-10.68-12.65\"/><path d=\"M17 40 C18 24 32 14 48 13 C62 12 74 18 79 30 C72 27 64 28 58 33 C52 29 44 28 38 33 C31 31 23 34 17 40 Z\" fill=\"#4a3022\"/><path fill=\"#ffcf8c\" d=\"M71.36 35.28c-.16.2.91 3.13 1.31 6.19c.45 3.39.59 6.67.88 6.77c.56.19 8.88-1.89 7.85-9.59s-9.66-3.84-10.04-3.37m-56.78 16c-.74-.56-5.55.79-4.97 6.29c.75 7.13 7.79 7.13 8.45 6.66c.34-.24-1-3.49-1.88-6.66c-.85-3.05-1.23-6.02-1.6-6.29m26.65-14.93c-4.5 1.5-10.79-5.73-16.24 0c-6.67 7.01 1.26 13.31 1.88 18.21c.38 3-1.31 5.26.38 10.32c1.41 4.22 9.24 10.5 23.48 7.61c13.33-2.71 16.46-11.15 16.11-16.46c-.39-5.92-3.17-6.26-3.73-9.26s2.59-14.82-6.57-17.27c-9.49-2.53-10.46 5.24-15.31 6.85\"/><path fill=\"#000504\" d=\"M56.88 43.58c.56 3.38.21 5.63-2.18 6.19c-2.86.67-4.72-1.27-5.28-4.72c-.69-4.21.16-6.19 2.35-6.6c2.7-.5 4.41.88 5.11 5.13m-19 3.31c.64 3.22.75 6.1-1.83 6.76c-2.47.63-4.52-.95-5.42-4.43c-1.06-4.08-.71-6.44 1.62-7.11c2.4-.7 4.64-.22 5.63 4.78m3.38 5.64c.06 1.62 2.81 3.58 4.42 3.33c1.74-.28 3.38-3.72 2.81-4.74c-.74-1.32-7.28-.07-7.23 1.41\"/><path fill=\"#ff6b19\" d=\"M34.68 62.87c.28 2.25 5.07 5.65 13.8 3.94c9.01-1.76 10.35-7.25 10.21-8.59s-4.72-2.04-12.53-.7c-6.13 1.05-11.71 3.55-11.48 5.35\"/>"],
  chimpa: ["4.55 3.81 119.49 120.37", "xMidYMax meet", "<defs><clipPath id=\"f-chimpa-semcauda\"><path d=\"M0 0 H86.5 V52 H93 V98 L89 128 H0 Z\"/></clipPath></defs><g clip-path=\"url(#f-chimpa-semcauda)\"><path fill=\"#24201f\" d=\"M71.45 84.59L62.06 67.6l-23.18 8.87s-1.13 1.45-.89 3.99c.1 1.13.61 4.32.61 4.32l-4.32.66s-6.19 5.16-4.22 13.23c1.5 6.13 3.1 9.39 3.1 9.39l-.84 6.01s13.8 6 27.22 5.63c17.18-.47 23.65-9.57 23.65-9.57L78.5 88.92z\"/><path fill=\"#3f3835\" d=\"M31.66 86.57c-1.99 1.87-2.32 4.83-2.16 5.87c.38 2.44 4.13 9.15 8.26 8.87s2.16-8.54.84-11.54s-3.75-6.21-6.94-3.2m-11.17 32.37c-.14 2.05 2.16 1.97 6.48 1.97s14.73-.75 14.73-.75l-.84-5.73s-2.61.18-6.19-1.78c-1.45-.8-1.92-1.83-1.92-1.83s-11.98 4-12.26 8.12\"/><path fill=\"#d8b8a2\" d=\"M51.61 80.46s-4.6-.18-8.03 3.81c-2.18 2.53-6.66 14.69-3.38 16.38s5.53-4.27 6.76-7.04c1.13-2.53 3.19-5.44 4.97-6.38s3.28-1.97 3.28-1.97zm-7.65 32.85s-1.6 0-3.19.56c-1.6.56-10.51 4.88-10.42 7.23s5.54 2.35 12.29 2.25c6.76-.09 8.54-1.41 9.1-1.97s2.72-3.47 1.97-3.85c-.74-.37-9.75-4.22-9.75-4.22\"/><path fill=\"#35302e\" d=\"M69.01 70.23s5.26-4.6 7.32-9.01s1.97-8.63 1.97-8.63s9.97-2.63 7.46-14.96c-2.12-10.44-10.56-8.22-10.56-8.22s-5.73-11.92-21.12-15.2s-28.87 4.32-34.54 12.01c-6.57 8.92-5.44 20.37-5.44 20.37s-5.07-.47-7.41 4.04C4.26 55.3 5.09 62.92 9.6 66.4c4.5 3.47 11.54 2.53 11.54 2.53s4.88 5.26 10.51 7.6c5.78 2.41 11.26 2.72 17.93 2.06s12.01-4.13 12.01-4.13s-.28 1.88.94 4.32c.76 1.51 3.38 4.41 3.38 4.41s-4.27-2.25-7.7-2.86c-3.72-.66-6.1-.42-7.51.42c-1.07.64.31 5.73 1.88 6.01c1.6.28 4.22-.47 8.82 1.31s10.51 6.01 12.01 6.95s4.55 2.53 4.79 4.6c.18 1.59-2.39 3.66-6.9-.94c-4.32-4.41-8.49-8.63-13.19-9.2c-4.69-.56-7.6.66-9.76 5.35c-2.77 6.03-5.07 13.33-5.54 15.2c-.47 1.88-1.78 2.91-.75 4.69c.72 1.24 8.67 5.87 10.51 5.73c2.35-.19 4.22-4.97 4.79-5.82c.56-.84 1.78-2.63 1.78-2.63s4.13 9.76 12.86 8.92s9.95-6.29 9.95-6.29s6.79.34 13.98-1.71c9.64-2.75 16.23-11.56 18.3-25.69c1.5-10.23-.38-25.15-5.16-37.64c-1.76-4.58-3.83-10.01-5.16-13.8c-3.41-9.66-4.6-16.64.94-18.68c2.82-1.04 4.63.19 5.45 1.8c1.12 2.21 1.31 4.95 4.87 6.36c2.54 1 5.73.19 7.13-2.16c1.76-2.94 1.14-7.24-2.63-12.11c-6.48-8.35-17.27-7.56-23.18-3.1c-6.32 4.76-9.01 11.1-5.91 22.99c2.91 11.17 9.31 25.39 10.7 32.29c1.88 9.29 3.58 32.13-7.98 36.79c-5.35 2.16-9.29 1.31-9.29 1.31s-.94-10.68-4.32-18.4c-3.85-8.81-10.68-12.65-10.68-12.65\"/><path fill=\"#e7c7ae\" d=\"M71.36 35.28c-.16.2.91 3.13 1.31 6.19c.45 3.39.59 6.67.88 6.77c.56.19 8.88-1.89 7.85-9.59s-9.66-3.84-10.04-3.37m-56.78 16c-.74-.56-5.55.79-4.97 6.29c.75 7.13 7.79 7.13 8.45 6.66c.34-.24-1-3.49-1.88-6.66c-.85-3.05-1.23-6.02-1.6-6.29m26.65-14.93c-4.5 1.5-10.79-5.73-16.24 0c-6.67 7.01 1.26 13.31 1.88 18.21c.38 3-1.31 5.26.38 10.32c1.41 4.22 9.24 10.5 23.48 7.61c13.33-2.71 16.46-11.15 16.11-16.46c-.39-5.92-3.17-6.26-3.73-9.26s2.59-14.82-6.57-17.27c-9.49-2.53-10.46 5.24-15.31 6.85\"/><path fill=\"#000504\" d=\"M56.88 43.58c.56 3.38.21 5.63-2.18 6.19c-2.86.67-4.72-1.27-5.28-4.72c-.69-4.21.16-6.19 2.35-6.6c2.7-.5 4.41.88 5.11 5.13m-19 3.31c.64 3.22.75 6.1-1.83 6.76c-2.47.63-4.52-.95-5.42-4.43c-1.06-4.08-.71-6.44 1.62-7.11c2.4-.7 4.64-.22 5.63 4.78m3.38 5.64c.06 1.62 2.81 3.58 4.42 3.33c1.74-.28 3.38-3.72 2.81-4.74c-.74-1.32-7.28-.07-7.23 1.41\"/><path fill=\"#8a4f4f\" d=\"M34.68 62.87c.28 2.25 5.07 5.65 13.8 3.94c9.01-1.76 10.35-7.25 10.21-8.59s-4.72-2.04-12.53-.7c-6.13 1.05-11.71 3.55-11.48 5.35\"/></g>"],
  orang: ["4.07 2.92 117.79 121.37", "xMidYMax meet", "<path fill=\"#6b4d42\" d=\"M19.8 92.7L7 92.8s-3.4 7.4-1.6 9.2s5.8 1.2 9.5 1.1s6.1.2 6.9-.8s.1-7.9.1-7.9zm45-80.9s-1.3 3.2-2.5 4.1s-6.2 4.6-4.5 7.1s6.9 2.1 6.9 2.1l11.4-9.5z\"/><path fill=\"#8d5f55\" d=\"M66.6 5.6a5.25 5.25 0 0 0-2.6 5.1c.2 3.6 3.2 5.9 8.4 7.7s10 5 13.5 6.3c2.91 1.02 5.93 1.69 9 2c2.34.18 4.7.05 7-.4c0 0-3.2 2.6-6.2 5.4a37.8 37.8 0 0 0-5.4 6.7l-.8 4.7s12.2-.6 12.3-1.1s11-21.5 11-21.5z\"/><path fill=\"#8d5e50\" d=\"M47 91.2c-.1-.3-2.5-4.1-1.4-8.6s4.5-9.2 5-10.2s.3-14.2.3-14.2l40.7-8.9s1.9 10.3 4.3 15.8s8.4 14.4 9.5 18.9c.63 3.23.66 6.55.1 9.8l-18.2 8.7L77 117.2l-11.3 4.5s-4.4-3.1-5.6-5.3c-.8-1.5-.2-4.1.9-4.5s1.6.1 2.8 1.2c1.5 1.4 3.8 3.8 4.1 3.5s3.5-4.9 3.5-4.9c-.72-.69-1.53-1.3-2.4-1.8c-.4 0-2.5 1.1-3.9.5s-1.5-2.6-1.5-2.6l-11.1-1.1z\"/><path fill=\"#ff5d15\" d=\"M86.8 31.1s-3-6.9-6.7-10.1a15.5 15.5 0 0 0-9.9-3.6c-3.9.1-7.3 3-9 4.6c-2.2 2.2-6.2 9.1-6.2 9.1z\"/><linearGradient id=\"f-orang-SVGrOtrhNRI\" x1=\"17.218\" x2=\"56.258\" y1=\"-2275.991\" y2=\"-2213.51\" gradientTransform=\"matrix(1 0 0 -1 0 -2176)\" gradientUnits=\"userSpaceOnUse\"><stop offset=\"0\" stop-color=\"#d47755\"/><stop offset=\".44\" stop-color=\"#e66d37\"/><stop offset=\".89\" stop-color=\"#fb6113\"/></linearGradient><path fill=\"url(#f-orang-SVGrOtrhNRI)\" d=\"M52.4 35.1a16.87 16.87 0 0 0-7.1 4.8c-3 3.3-5.6 11.2-5.9 12.6c-.5 2.3-4.4 6.5-12.3 15.2c-6.6 7.2-10.9 11.4-14.2 15.4c-2.4 2.9-6.6 7.7-5.9 9.7s4.3 3.4 7.9 3.6s6.2.1 7.3-.8s5.3-5.1 8.2-6.8c6.1-3.7 19-11.7 22-20.7c2.9-8.5 6.6-16.8 6.6-16.8z\"/><path fill=\"#fb6113\" d=\"M79.1 7.6s-7-7.1-12.7-2.1S71 16 72.5 16.3s3.7.7 3.7.7s6.9 5.3 13.7 7c6 1.5 12.7.2 14.9-.4s3.7-1.3 3.9-.2s-1.2 1.5-3.6 2.5s-12.5 12.5-12.5 12.5L91.1 48s1.3 6.1 2.4 10.5a38.4 38.4 0 0 0 3.1 8.3s2.1.5 5.3-1.9c5.3-3.9 4.3-14.8 4.3-14.8s3 1 5.1-1s7.6-19 8.3-21.7s2.4-7.2.8-8.6a34.7 34.7 0 0 0-10.9-6.7C105.8 10.8 96.8 9 91 8.2c-4.5-.4-11.9-.6-11.9-.6\"/><radialGradient id=\"f-orang-SVGhoA42c9J\" cx=\"-1961.549\" cy=\"-483.743\" r=\"24.43\" gradientTransform=\"matrix(.17 -.99 2.42 .41 1601.07 -1740.2)\" gradientUnits=\"userSpaceOnUse\"><stop offset=\".61\" stop-color=\"#fb6113\" stop-opacity=\"0\"/><stop offset=\"1\" stop-color=\"#d47755\"/></radialGradient><path fill=\"url(#f-orang-SVGhoA42c9J)\" d=\"M120.4 18.9a34.7 34.7 0 0 0-10.9-6.7c-3.7-1.3-12.7-3.1-18.5-3.9c-4.5-.5-12-.7-12-.7S72 .5 66.3 5.5S71 16 72.5 16.3s3.7.7 3.7.7s6.9 5.3 13.7 7c6 1.5 12.7.2 14.9-.4s3.7-1.3 3.9-.2z\"/><radialGradient id=\"f-orang-SVGsqnOBdEI\" cx=\"-1999.859\" cy=\"-466.743\" r=\"24.43\" gradientTransform=\"matrix(.17 -.99 2.42 .41 1527.99 -1767.91)\" gradientUnits=\"userSpaceOnUse\"><stop offset=\".61\" stop-color=\"#fb6113\" stop-opacity=\"0\"/><stop offset=\"1\" stop-color=\"#d47755\"/></radialGradient><path fill=\"url(#f-orang-SVGsqnOBdEI)\" d=\"M120.4 18.9a34.7 34.7 0 0 0-10.9-6.7c-3.7-1.3-12.7-3.1-18.5-3.9c-4.5-.5-12-.7-12-.7S72 .5 66.3 5.5S71 16 72.5 16.3s3.7.7 3.7.7s6.9 5.3 13.7 7c6 1.5 12.7.2 14.9-.4s3.7-1.3 3.9-.2z\"/><linearGradient id=\"f-orang-SVGXB5AMc7g\" x1=\"95.86\" x2=\"110.93\" y1=\"518.711\" y2=\"525.971\" gradientTransform=\"translate(0 -482)\" gradientUnits=\"userSpaceOnUse\"><stop offset=\".01\" stop-color=\"#fb6113\" stop-opacity=\"0\"/><stop offset=\".83\" stop-color=\"#d47755\"/></linearGradient><path fill=\"url(#f-orang-SVGXB5AMc7g)\" d=\"M108.8 23.4c.1 1.1-1.2 1.5-3.6 2.5S92.7 38.4 92.7 38.4L91.1 48s1.3 6.1 2.4 10.5a38.4 38.4 0 0 0 3.1 8.3s2.1.5 5.3-1.9c5.3-3.9 4.3-14.8 4.3-14.8s3 1 5.1-1s7.6-19 8.3-21.7s2.4-7.2.8-8.6z\"/><path fill=\"#50362d\" d=\"M53.7 50.8s-5.7-4-4.9-10.7s5.6-9.9 8.1-11.5s7.3-3.1 9.6-4.1s3.1-2.8 4.2-2.8s3.1 2.5 6.3 3.8s10 3.2 13.8 7.3s4.7 8.2 3.3 12.4s-3.1 5.5-3.1 5.5s.9 10-1.3 16.5C87.2 74.3 78.1 81.6 67.2 78a17.64 17.64 0 0 1-9.4-6.6c-4.1-5.4-3.8-12-4-15.1c-.18-1.83-.21-3.67-.1-5.5\"/><path fill=\"#8d5f55\" d=\"M70.8 23.8a69 69 0 0 1-8.9 4.9c-3.4 1.4-12.1 5.3-11 13.8c1 7.3 12.2 13.7 15 14.4s13.3-1 14.8-2s11-5.2 11.7-12.4s-7.7-12.4-13.5-14.3c-6.6-2.4-7.4-4.5-8.1-4.4\"/><path fill=\"#ba957e\" d=\"M61.6 35.3c.7.6 1.5-.1 2.1-.8s2-2.6 3.2-2.8c1.4-.1 2.4 1.5 4.1 1.5s1.9-1.5 3.7-1.5s3.1 2.5 3.4 3s.9 1.4 1.7.8s.1-1.4-.1-1.7s-2.4-4-4.9-4.1s-2.4 1.4-3.8 1.4s-1.2-1.6-3.8-1.5s-4 2.3-4.5 3s-1.9 2-1.1 2.7\"/><ellipse cx=\"75.15\" cy=\"35.21\" fill=\"#010103\" rx=\"2.5\" ry=\"1.7\" transform=\"rotate(-87.599 75.147 35.21)\"/><ellipse cx=\"67.5\" cy=\"35.2\" fill=\"#010103\" rx=\"1.8\" ry=\"2.5\" transform=\"rotate(-5.06 67.5 35.199)\"/><path fill=\"#fe5e12\" d=\"M70.9 41c-1.6 0-6.6-.2-8.5 3.8s-1.3 11.8-.9 12.9c.7 1.8 4.7 4.8 10.8 4.5s8.4-2.9 8.9-4.5c.5-1.4-.5-12.5-2.5-14.5c-3-3.1-7.8-2.2-7.8-2.2\"/><path fill=\"#ba957e\" d=\"M70.6 39.2c-3.9 0-6.7 3.2-6.8 7.3c-.1 5.3.4 6.8 2.8 8c2 1.1 7.6.9 9.7-.5s2.3-5.7 2-8.3s-1.2-6.5-7.7-6.5\"/><path fill=\"#543527\" d=\"M71 46.6c2.3 0 2.8 1.4 4.6 1.5s2.5-1.1 2.6.1s-1.4 1.7-2.7 1.8s-3-1.3-4.6-1.4s-2.4 1.6-4.4 1.5s-3.2-1.3-2.6-2.1s1 .5 2.6.4s2-1.8 4.5-1.8m-3.1-3.9c.42.61 1.2.86 1.9.6c.5-.2.5-1.1-.2-1.9s-1.2-1-1.7-.6s-.9 1 0 1.9m3.7-1.6c-.51.55-.59 1.36-.2 2c.3.4 1.2.3 1.8-.6c.5-.7.7-1.4.2-1.8s-1-.7-1.8.4\"/><path fill=\"#fe5e12\" d=\"M56.7 93.1c-.7-2.7-6.9-8-11.3-8.7c-5.1-.8-9.4 3.5-10.3 5.2c-.89 1.43-1.47 3.03-1.7 4.7c-.2 2 8.5 4.1 8.5 4.1zm13.8 10.6c1.98-2 4.08-3.87 6.3-5.6c2.2-1.7 5.9-4.5 8.6-5.4c2.38-.6 4.85-.81 7.3-.6c4.5.5 9.3 1.5 10.3.7c1.8-1.4-.9 4.4-.9 4.4l-18.9 2.2l-9 5.4zm39.3-12.8c0-.1-2-3.1-7-3.2c-3.3-.1-7.6 1.3-7.1 2.6c1.9.5 4.7 1.1 4.7 1.1z\"/><path fill=\"#d27856\" d=\"M76.5 108.3s-1.9 3.8 4.4 3.1s8.6-1 13.2-1.6c4.89-.87 9.61-2.49 14-4.8c2.4-1.5 5.2-3.9 4.8-8.4c-.12-3.85-3.07-7.02-6.9-7.4c-5.1-.7-8.9 1.4-8.1 1.7c1.4.6 4.4.8 3.8 2.4s-3.4 1-6.3.8s-8.3-.2-10.9 1.1s-11 8.7-11 8.7zM33.1 96c-.3 3.9.4 6.2 3.4 8.5s6.7 2.3 9.6 2.4s7.4.1 7.4.1s2.4-13.3 2.3-13.5s-7.6-6.3-11.4-6.6S33.7 88 33.1 96\"/><path fill=\"#6b4c42\" d=\"M50 101.3c-.1 4.2 2.3 8 6.2 8.5s6.4 0 7.1-.5c.62-.51 1.19-1.08 1.7-1.7c-.99-.71-2.02-1.34-3.1-1.9c-1.6-.8-3.6-.8-3.1-1.7s2.8.3 3.5.7s3.2 2.4 3.2 2.4l.7.4l2.4-2.9s-3-1.9-4.2-2.6s-4-1.8-3.5-2.5s2.9.7 4.2 1.4s4.8 3.4 4.8 3.4l1.8-1.8s-2-2.2-3.8-3.8s-5.2-1.8-4.9-2.7c.5-1.5 4.8.6 5.9 1.5s4 3.9 4 3.9s2.2-1.7 2.2-1.8s-3.1-5.6-6-6.8c-3.8-1.29-7.88-1.53-11.8-.7c-2.8.7-7.2 5.1-7.3 9.2\"/><path fill=\"#6b4c42\" d=\"M79.7 119.4c-1.8 1.9-10.4 4.6-12.3 4s-6.2-4.9-6.1-5.5s3.5 2.5 6 2.1c1.94-.35 3.76-1.17 5.3-2.4c.3-.4 1.2-1.8-.9-.8s-4.8 2.4-5.8 1.8s-4.1-2.4-4.5-3.3s-.6-3.7.7-3.5s3.3 2.2 3.3 2.2s4.3-1.7 4.4-2.8s-.3-2.2-1.3-2.2s-2 .5-2.6 0q-.645-.555-1.2-1.2l4.4-3.7a5.21 5.21 0 0 1 5.3-.7c2.7 1.1 5.8 4.1 6.4 6.8c.8 2.5.6 7.4-1.1 9.2\"/>"],
  humano: ["41.85 3.16 44.29 121.67", "xMidYMax meet", "<path fill=\"#62453b\" d=\"M70.45 7.61s-.21-3.53-6.01-3.65s-7.9 4.41-10.21 3.86c-2.43-.57-1.43-2.35-1.97-2.52s-2.27.92-2.31 2.73s.29 2.02.29 2.02s-2.48.4-3.4 3.65c-1.18 4.16 1.26 6.05 1.26 6.05s-2.26 1.9-1 5.88c.86 2.73 2.56 2.62 2.52 4.17s-1.22 1.58-1.18 2.26s.72 1.24 1.55 1.64c1.24.6 2.23.17 2.23.17s.77 1.42 2.69 1.89c3.87.94 5.86-.84 5.86-.84l1.33-1.29s3.48 2.14 7.38 2.22s5.34-1.06 5.34-1.27s-.71-.97-.71-.97s1.26.34 2.69-.38s1.3-1.81 1.09-2.18s-1.91-.51-1.72-2.18c.29-2.6 2.76-2.46 2.73-6.85c-.03-3.45-2.1-4.54-2.1-4.54s2.27-2.94-.67-7.01c-2.59-3.59-5.67-2.86-5.67-2.86z\"/><path fill=\"#ffca26\" d=\"M49.97 60c-.09.87-.15 1.59-.16 2.09c-.08 4-.8 11.04-.75 11.35c.11.64 1.32 1.86 1.63 5.32c.1 1.09-.06 2.34-.24 2.51c-.5.45-1.1-.07-1.37-1.54c-.16-.88-.67-1.21-.87-.67c-.3.82-.17 1.45.19 2.94c.32 1.32.73 1.91.56 2.68c-.09.4-.74 1.11-1.07.4c-.23-.5-.36-.71-.36-.71s-.33.38-1.04-.21c-1.64-1.35-3.6-3.07-3.69-4.84c-.14-2.68.8-4.8.87-5.78s-.6-5.6-.36-9.49c.07-1.11.65-3.99.79-5.91c.05-.64.13-1.35.24-2.09c2.56 2.07 3.93 2.94 5.64 3.96h-.01zm27.54-13.92s-2.03-2.13-4.65-.96c-.64.29 3.24 12.5 3.75 16.65c.49 3.97 1.93 10.9 1.91 11.22c-.04.65-1.12 1.99-1.08 5.46c.01 1.09.3 2.32.5 2.47c.54.39 1.09-.19 1.21-1.68c.07-.9.54-1.27.79-.76c.39.78.32 1.43.11 2.95c-.18 1.34-.53 1.98-.29 2.72c.13.39.85 1.03 1.11.29c.18-.52.28-.74.28-.74s.36.34 1.02-.32c1.5-1.51 3.27-3.43 3.17-5.19c-.14-2.68-1.28-4.7-1.46-5.66c-.17-.97.03-5.64-.62-9.47c-.18-1.1-1.05-3.91-1.39-5.8c-1.09-6.07-4.37-11.17-4.37-11.17z\"/><path fill=\"#f09e00\" d=\"m44.14 56.93l-.16 2.29s1.43 1.7 3.35 2.74c1.25.67 1.5 2.54 1.44 3.47s-.6 7.13-.44 7.73s1.31 1.46 1.58 2.23s-.82-2.61-.82-2.61s.6-6.81.71-8.55s.22-5.06.22-5.06l-5.88-2.23zm33.16 9.25s-.13-3.4.35-4.49c.53-1.22 1.86-1.89 2.64-2.3s1.85-.89 1.85-.89l-.59-2.89l-5.57 3.7s.53 2.04.63 2.46s.42 3.56.69 4.41\"/><path fill=\"#bb6117\" d=\"M47.29 83.95s-2.23-2.84-1.96-3.66c.09-.27.59-.18.72.25c.3.99 1.23 3.41 1.24 3.41m-1.7-.57s-2.45-2.66-1.86-2.95c.25-.13.57.81.89 1.38s.97 1.57.97 1.57m35.75-.13s1.93-3.05 1.57-3.84c-.12-.26-.61-.12-.69.32c-.2 1.02-.88 3.52-.88 3.52m1.63-.74s2.17-2.89 1.54-3.13c-.26-.1-.49.86-.74 1.47s-.8 1.66-.8 1.66m-33.3-1.31c0-.09-.29-1.48-.33-1.85s-.24-1.29-.78-1.17c-.66.14-1 .71-.87 1.51c.28 1.68.87 3.26 1.03 3.53s-.51-2.15-.56-2.98c-.05-.89.03-1.36.3-1.42c.43-.1.53.99.81 1.75c.23.62.39.62.39.62zm29.22-.79s.14-.32.19-.75s.19-1.36.5-1.4s.56.54.6 1.02s-.16 2.54-.41 3.48s-.03 1.55.15 1.68c.05-.34.11-1.11.24-1.69c.19-.85.55-2.76.41-3.72s-.54-1.5-1.24-1.28c-.56.17-.57 1.2-.57 1.61s.12 1.07.12 1.07z\"/><path fill=\"#359\" d=\"M53.57 110s.33 2.66-.47 4.62c-.71 1.76-2.69 3.73-3.05 6.37c-.15 1.12 1.37 2.08 1.8 2.32c2.73 1.52 6.09.52 7.01-1.92c.54-1.44.73-2.4 1.16-3.17s1.06-1.69 1.06-2.56s.02-6.06.02-6.06l-7.55.39zm21.25-.26s-.33 2.66.47 4.62c.71 1.76 2.69 3.73 3.05 6.37c.15 1.12-1.37 2.08-1.8 2.32c-2.73 1.52-6.09.52-7.01-1.92c-.54-1.44-.73-2.4-1.16-3.17s-1.06-1.69-1.06-2.56s-.02-6.06-.02-6.06l7.55.39z\"/><path fill=\"#7c7c7c\" d=\"M51.91 68.9s-.47 6.56-.18 21.93c.19 10.18.79 19.87.89 20.25s2.12.88 4.14.87c2.69-.02 4.68-.54 4.82-1.05s1.15-6.94 1.25-13.39c.04-2.63.06-4.92.11-6.99c.1-4.09.35-6.91 1.18-6.87c.67.03.79 3.19.93 6.49c.12 2.88.29 5.87.29 7.02c0 2.46 1.18 12.95 1.2 13.32s2.27 1.31 4.7 1.22s4.41-.52 4.45-.92s.6-11.68.6-19.88s-.48-22.61-.48-22.61l-14.22-3.94l-9.69 4.55z\"/><path fill=\"#686868\" d=\"m63.48 62.1l-11.6 7.34l-.13 2.84s6.62 2.52 11.96 2.31c7.94-.3 12.21-2.65 12.21-2.65l-.09-3.2l-12.35-6.65z\"/><path fill=\"#f09e00\" d=\"m54.91 38.19l3.88-1.61s.07-.58.05-1.24c-.05-1.54-.04-3.07-.04-3.07l8.4.04s-.01.93 0 2.63c0 .44.06 1.12.05 1.53l3.88.88l-8.45 4.12l-7.77-3.3z\"/><path fill=\"#f06e00\" d=\"M74.53 38.35c-2.14-1.33-7.25-2.02-7.25-2.02s-.08 3.1-4.07 3.22c-3.56.11-4.47-3.09-4.47-3.09s-4.31.73-7.46 2.25c-2.63 1.27-3.54 3.31-4.81 7.03c-1.26 3.73-4.07 9.67-3.8 10.13c.38.65 1.21 1.27 2.86 2.53s3.3 1.89 3.3 1.89l1.89-1.14l1.14 2.15s.06 1.86 0 2.68s-.41 5.35.09 5.66s5.55 2.94 12.12 2.69s11.47-2.36 11.75-3.22c.19-.6-.06-4.69-.09-5.67c-.06-1.9-.19-3.15-.19-3.15l1.14-2.97l1.83 1.52s1.29-.65 3-1.91s2.56-2.01 2.56-2.57s-3.38-6.78-5.14-9.58c-1.71-2.72-2.12-5.02-4.39-6.42h-.01z\"/><path fill=\"#da4c00\" d=\"M75.54 60.29s-.26-4.08-.3-5.7s-.7-5.76.33-6.13c1.23-.44 1.63 3.24 1.86 4.91s1.08 5.47 1.08 5.47s-.75.44-1.5.81c-.68.33-1.47.65-1.47.65zm-26.71 0s.61-3.42.83-5.57s.48-5.17.82-5.74s1.19-.53 1.34.35s0 6.74 0 7.93s.08 4.21.08 4.21s-.62-.24-1.43-.52c-1.03-.35-1.63-.66-1.63-.66z\"/><path fill=\"#e59502\" d=\"M50.47 21.76s-2.35.37-1.78 3.55c.68 3.76 4.25 2.79 4.25 2.79l-1.73-2.16s-.37-1.1-.53-2.26s-.22-1.92-.21-1.92m24.38.27c.4-.17 2.17.16 1.97 2.88c-.25 3.44-2.54 3.51-3.1 3.51s-1.85-1.55-1.85-1.55s2.4-.84 2.62-1.43s.36-3.41.36-3.41\"/><path fill=\"#ffca26\" d=\"M52.64 18.26c-.37.4-.29 7.1-.72 7.56c-.37.4-.74-.03-.74-.03s1.71 9.98 11.72 9.98c4.45 0 6.99-1.75 8.69-3.81c2.52-3.06 2.91-6.52 2.91-6.52s-.14.41-.51.36c-.22-.03-.45-.05-.54-.62c-.11-.66-.5-7.15-2.09-8.65c-1.78-1.67-3.24-1.36-3.24-1.36s-.65-1.73-3.39-2.16c-2.16-.34-3.85 1.21-7.32 3.32c-2.01 1.22-4.77 1.92-4.77 1.92z\"/><path fill=\"#e59700\" d=\"M62.84 26.13c-1.07.02-1.47-.34-1.85.04c-.35.35-.04.85.54 1.3c.78.61 1.99.59 2.62.03s.89-1.03.49-1.37s-.71-.02-1.8 0\"/><path fill=\"#6d4c3f\" d=\"M54.23 19.51c.28.45 1.22-.26 2.71-.3c1.22-.03 2.29.84 2.54.04c.3-.94-.71-1.35-2.52-1.26s-3.11.92-2.74 1.52z\"/><path fill=\"#785446\" d=\"M66 19.46c.62.17 1.09-.28 2.35-.19c1.18.08 2.33.6 2.67.21s-.54-1.31-2.48-1.5c-1.75-.17-2.82.3-2.95.68s.15.72.41.79z\"/><path fill=\"#3f4040\" d=\"M56.92 20.79c-1.43-.02-1.99 1.22-1.9 2.09s.75 1.71 2.01 1.69s1.86-.81 1.86-1.86s-.64-1.9-1.97-1.92m11.47-.04c-1.07-.11-2.05.64-2.01 1.92c.05 1.43 1.3 1.88 1.99 1.88c.98 0 1.78-.73 1.79-1.77c.02-1.18-.58-1.9-1.77-2.03\"/><path fill=\"#785447\" d=\"M62.92 29.61c-1.58 0-3.09-.59-3.37.03c-.42.92 1.15 1.97 3.43 1.97c2.92 0 3.88-1.47 3.51-1.99s-1.74 0-3.57 0z\"/>"],
  cao: ["9.94 3.68 114.78 121.25", "xMidYMax meet", "<g transform=\"matrix(-1 0 0 1 128 0)\"><path fill=\"#ffd2b1\" d=\"M28.94 63.15s-2.39 6.9-.99 14.22c1.41 7.32 3.38 14.08 3.38 14.08s.42 14.36 0 15.91s-3.66 3.52-3.66 6.34s1.03 6.38 6.24 7.23s9.43-.89 11.17-3c2.51-3.05 2.02-5.21 2.02-7.46s.14-15.2.7-17.18c.56-1.97 1.41-3.1 2.96-2.96s3.24 2.53 3.38 7.04c.14 4.5.28 12.39.14 13.94s-1.55 6.76-.42 8.87s6.24 4.16 10.18 3.94c5.16-.28 8.26-3.52 8.54-6.05s-1.41-8.31-1.41-10s1.97-13.23 2.53-13.94c.56-.7 2.28-.55 6.05-2.25c3.43-1.55 5.26-3.1 5.26-3.1s.09 10-.05 11.12c-.14 1.13-3.52 4.65-2.96 7.32s3.86 4.23 6.8 4.5c4.97.47 9.81-3.38 11.07-6.76c1.27-3.38.7-7.6.42-9.85s-.28-10.14 0-12.25s.74-3.39.92-4.5c.28-1.83.21-3.87.21-3.87s4.86 0 7.74-1.9s5.91-5.21 7.25-9.29c1.31-3.99.99-5.21-.14-5.35s-6.19 6.96-10.49 7.18c-6.83.35-6.15-6.97-11.36-11.4c-5.87-5-15.02-5.63-15.02-5.63s1.58-5.91 1.6-10.28c.07-19.08-9.22-25.55-9.22-25.55S60.61 3.95 47.94 4.51S25.98 15.14 25.98 15.14L19.01 45.9s1.76 5.91 4.58 10.21c2.96 4.5 5.35 7.04 5.35 7.04\"/><path fill=\"#865b52\" d=\"M20.14 8.32C9.79 8.53 4.32 17.35 4.16 22.75c-.09 3.17-1.34 26.21 11.4 26.68c5.11.19 8.91-5.74 10.84-12.46c2.43-8.47 2.32-16.96 2.6-19.22c.45-3.61 1.2-6.26 1.2-6.26s-1.26-3.35-10.06-3.17m55.4-3.52c11.26.42 15.1 5.41 16.19 8.31c1.2 3.17 2.25 14.48.49 22.03c-1.43 6.16-3.59 9.29-8.66 9.08c-4.64-.19-6.99-6.88-10.49-15.98c-3.38-8.8-5.97-16.68-6.41-17.81c-.56-1.48-1.76-2.11-1.76-2.11s2.25-3.84 10.64-3.52\"/><path fill=\"#d27856\" d=\"M62.66 27.67c-5.56.35-8.22 6.53-7.04 12.74c1.27 6.69 5.66 9.86 11.19 9.15c6.05-.77 7.88-7.67 7.11-12.88c-.71-4.74-3.39-9.51-11.26-9.01\"/><path fill=\"#060401\" d=\"M69.2 39c0 2.92-1.62 5.36-4.19 5.29c-3.49-.1-4.4-3.19-4.33-5.79c.08-3.04 1.9-4.48 4.5-4.41c2.32.05 4.02 1.99 4.02 4.91m-29.35 1.61c0 3.04-1.62 5.58-4.19 5.5c-3.49-.1-4.4-3.32-4.33-6.03c.08-3.17 2.25-4.52 4.29-4.37c2.31.17 4.23 1.86 4.23 4.9m13.37 16.98s6.12-.63 5.84-5.07c-.28-4.43-4.43-4.72-7.67-4.65s-7.88 1.76-7.39 5.49s5.77 4.22 5.77 4.22s-.01 2.76-1.83 2.96c-1.97.21-4.79-2.82-5.56-3.59s-1.97-.49-2.39.14s-.14 2.04 1.06 3.24s4.01 4.22 6.83 3.94s2.89-1.76 4.01-1.83c1.13-.07 1.06 1.62 3.87 1.55c1.98-.05 5.97-3.53 6.69-4.15c1.62-1.41 2.04-2.82 1.34-3.73s-2.67.42-3.73 1.2c-1.06.77-2.77 2.59-4.43 2.89c-2.76.49-2.41-2.61-2.41-2.61\"/><path fill=\"#d27856\" d=\"M78.21 50.99s-1.33 2.92-2.44 5.26c-1.34 2.82-3.26 5.28-3.26 5.28s2.17 14.84 15.08 13.56c4.62-.46 8.12-4.08 8.45-7.92c.56-6.48-1.9-9.51-5.72-12.47c-6.19-4.78-12.11-3.71-12.11-3.71M69.27 74.2c-2.29 2.1-1.06 6.05 1.97 6.48c3.03.42 4.66-2.1 4.43-4.01c-.34-2.96-3.79-4.86-6.4-2.47m-29.91-3.9s-2.02 5.54 2.25 12.48c1.82 2.95 5.87 4.61 8.73 4.5c3.02-.11 5.75-1.16 8.09-4.08c3.73-4.65 2.67-12.39 2.67-12.39s-5.91 2.43-11.33 2.25C44 72.88 39.36 70.3 39.36 70.3m-7.37 42.4c-1.47-.45-2.06 1.83-2.16 3.28s-.09 3.33 1.22 3.8s1.05-2.32 1.17-3.24c.24-1.77 1.32-3.37-.23-3.84m5.77.85c-.88-.04-1.81.85-1.92 3.43c-.09 2.16 0 3.94 1.22 4.04c1.64.13 1.18-1.97 1.27-3.71c.04-.99 1.26-3.67-.57-3.76m22.39 2.81c-1.41 0-1.45 1.6-1.45 3.33c0 1.74-.36 3.89 1.22 4.08c1.92.23 1.55-2.35 1.55-3.8c-.01-1.26.22-3.61-1.32-3.61m6.38-.32c-1.13.23-1.03 1.78-.99 3.66c.05 1.88-.23 3.87 1.36 3.71c1.36-.14 1.27-2.35 1.22-4.04c-.04-1.46.15-3.7-1.59-3.33m19.33-12.23c-.97-.19-2.07.63-2.35 2.82c-.23 1.88-.14 3.53 1.5 3.89c.84.19.99-1.97 1.03-3.52c.05-1.34 1.04-2.95-.18-3.19m5.3 1.14c-.93-.15-1.84.42-2.08 2.75c-.14 1.36-.64 3.8 1.05 3.89c1.31.06 1.21-2.09 1.33-3.21c.19-1.77 1.23-3.17-.3-3.43\"/></g>"],
  gato: ["9.42 2.99 109.7 122.03", "xMidYMax meet", "<g transform=\"matrix(-1 0 0 1 128 0)\"><path fill=\"#888071\" d=\"M19.7 45.67c-.04 0-.08 0-.12-.01c-.06-.01-1.56-.18-4.11-.64c-2.78-.51-4.61-.72-4.63-.72c-.6-.07-1.04-.61-.97-1.22c.07-.6.62-1.04 1.22-.97c.08.01 1.92.22 4.78.74c2.47.45 3.95.62 3.96.62c.6.07 1.04.61.97 1.22c-.07.56-.55.98-1.1.98m-8.92 4.41c-.55 0-1.03-.41-1.09-.97a1.1 1.1 0 0 1 .97-1.22c.03 0 2.81-.33 4.22-.56c1.46-.23 4.74-.75 4.74-.75l.34 2.17l-4.73.75c-1.46.24-4.2.56-4.32.57c-.05 0-.09.01-.13.01m1.73 4.6c-.48 0-.92-.31-1.06-.8c-.17-.58.17-1.19.76-1.36l7.88-2.25a1.102 1.102 0 0 1 .6 2.12l-7.88 2.25c-.09.02-.2.04-.3.04\"/><path fill=\"#b85c3e\" d=\"m53.29 84.41l-10.84 8.31s.42 17.32.14 18.02s-4.08 5.07-3.66 7.6c.33 1.97 1.83 2.67 5.91 2.82s12.39-1.69 12.39-1.69zm31.82 6.61l-8.02 4.5s1.13 3.38 1.13 8.17s-.42 7.79-.7 8.78s-2.63 2.86-2.39 5.58c.11 1.26 1.69 2.25 4.5 2.11s6.9-.42 6.9-.42l4.08-26.61z\"/><path fill=\"#fb8b02\" d=\"M33.26 27.81s-1.31-4.6-.19-11.92c1.13-7.32 3-11.17 4.79-11.36c1.78-.19 5.16 3.19 7.79 7.23s4.79 11.17 4.79 11.17zm30.59 69.45s.09 8.45.28 12.2s.01 12.08-.75 13c-1.17 1.41-2.35 1.45-4.88 1.55c-1.51.06.47-9.29.47-9.67s.09-22.81.09-22.81z\"/><path fill=\"#ffb800\" d=\"M38.79 68.08s-2.25 7.13-1.69 12.48s3.66 12.11 6.76 14.83s5.91 4.13 6.19 4.79s1.41 9.95 1.03 11.92s-3.1 7.04-2.63 9.01s2.33 3.21 7.13 3.1c6.24-.14 5.91-1.08 6.38-4.97c.32-2.62-.09-20.74-.09-20.74s3.85.38 9.29 0s12.2-2.82 12.2-2.82s3.85 12.01 2.53 15.67c-1.31 3.66-3.47 5.73-3.1 8.26c.38 2.53 3.66 3.66 7.7 3.28s7.13-3 7.32-6.48c.19-3.47.09-22.71.66-24.21c.56-1.5 2.63-6.66 2.44-11.83s-.56-7.23-.56-7.23s4.85-1.85 9.34-5.25c3.42-2.59 5.99-6 7.36-11.08c2.25-8.35-.84-16.61-7.04-19.43c-5.96-2.71-11.83-1.69-12.01 2.63s3.66 3.38 6.57 4.5c2.91 1.13 6.19 6.29 2.72 11.36s-9.57 6.66-11.45 6.85s-5.35-2.72-12.58-2.91s-17.64 5.07-17.93 4.41c-.28-.66 10.32-7.51 11.07-16.42c.7-8.26-1.03-12.11-1.03-12.11s-1.31-13.98-3.19-20.55S67.7 3.69 66.01 3.79c-1.69.09-7.13 6.01-9.1 8.92s-4.13 7.6-4.13 7.6s-8.4-.31-12.11 1.03c-3.38 1.22-7.23 3.28-9.67 7.13s-3.19 6.1-4.32 6.66s-6.48 1.69-6.95 2.35s-1.69 9.39-1.41 10.7s.5 4.37 2.06 6.1c1.78 1.97 6.71 5.3 10.61 7.79c3.77 2.4 7.43 4.32 7.8 6.01\"/><path fill=\"#ff9b31\" d=\"M73.38 77.27c3.47-.05 3.38-4.22 3.43-9.39c.04-4.52-.14-7.18-.14-7.18s-1.99.27-3.75.94c-1.74.66-3.24 1.27-3.24 1.27v7.27c-.01 2.49.27 7.14 3.7 7.09m6.1-17.22s0 4.36.05 8.07c.05 3.99-.33 8.31 3.66 8.26c3.43-.04 3.43-4.41 3.47-9.34c.02-2.58.09-6.99.09-6.99s-1.69-.33-3.71-.28c-1.59.04-3.56.28-3.56.28\"/><path fill=\"#2c312c\" d=\"M44.81 41.02c-.73 1.77-2.3 4.3-4.89 3.64c-1.66-.42-1.78-3.99-.81-6.11c1.15-2.5 2.68-3.63 4.47-3.42c1.97.24 2.16 3.62 1.23 5.89m-17.14-.54c-.05-1.13-2.96-1.92-5.21-2.77c-1.91-.71-2.96-.75-3.47-.28s-1.13 1.69-1.41 3.57s-.18 5.06.28 7.04c.47 2.02 1.22 4.55 4.55 5.87c2.86 1.13 4.55-.42 5.77-1.27c1.55-1.07.88-3.61-1.31-2.3c-1.64.99-2.77 1.27-4.04.33c-1.74-1.29-2.16-5.11-2.02-5.44c.61-1.43 3.05-1.78 4.04-2.16s2.87-1.6 2.82-2.59\"/><path fill=\"#888071\" d=\"M47.34 50.45h-.08c-.03 0-3.19-.23-5.16-.28l-5.63-.14s-1.18.1-1.18-1.06c0-1.23 1.23-1.04 1.23-1.04l5.63.14c2.02.05 5.13.27 5.26.28c.58.04 1.01.55.97 1.12c-.04.56-.5.98-1.04.98m-1.79 6.85c-.15 0-.31-.03-.45-.1c-.02-.01-2.51-1.2-4.76-1.97c-2.34-.79-4.96-1.64-4.96-1.64c-.55-.18-.86-.77-.68-1.32s.77-.86 1.32-.68c0 0 2.64.85 4.99 1.65c2.38.81 4.89 2.01 5 2.07c.52.25.74.88.49 1.4c-.18.37-.56.59-.95.59m-5.11 3.9c-.2 0-.41-.06-.59-.18c-.02-.01-1.78-1.21-2.96-1.94c-1.23-.75-3.44-2.17-3.44-2.17s-.99-.58-.35-1.5s1.48-.28 1.48-.28s2.2 1.4 3.41 2.15c1.23.75 2.97 1.95 3.05 2c.48.33.6.98.27 1.46c-.21.3-.54.46-.87.46\"/><path fill=\"#fed0ab\" d=\"M64.35 12.33c-.48-.17-3.59 3.45-5.14 7.04s-2.11 5.56-1.97 6.19c.06.28 1.85 1.83 4.5 3.94c2.75 2.18 4.5 3.52 5.28 3.45c.77-.07.99-6.05.35-11.47s-2.25-8.87-3.02-9.15\"/></g>"],
  esquilo: ["3.22 17.85 121.39 102.92", "xMidYMax meet", "<g transform=\"matrix(-1 0 0 1 128 0)\"><path fill=\"#865b52\" d=\"M32.11 27.88c.81-1.96-1.62-8.94-4.01-9.22c-2.68-.32-6.26 5.07-5.91 11.12c.23 4.09 9.07.14 9.92-1.9m.91 46.67s-1.55 2.82-4.22 4.36c-2.67 1.55-9.43 4.79-9.43 4.79l3.1 4.65l19.01-2.25c-.01 0-3.81-16.19-8.46-11.55m11.69-29.56l6.34-10.56s1.83 8.73 2.96 11.12s3.52 7.04 5.77 7.74s7.18-1.27 15.2 2.82s17.03 15.49 17.6 26.61s-1.97 13.37-.7 15.06s8.31 0 9.85-6.19s-.42-14.92-3.38-21.26s-6.9-12.67-3.52-22.24s15.2-12.81 20.98-11.83c5.77.99 8.11 3.65 8.17 7.04c.14 8.45-10.84 5.49-10.7 14.78s8.63 19.01 7.32 31.96c-1.41 13.94-11.12 20.98-24.5 21.82c-12.64.8-24.5-2.82-24.5-2.82l-8.87-39.7l-17.46-12.67z\"/><path fill=\"#fee5c1\" d=\"M59.25 55.88c0 3.38 12.79 7.56 18.49 13.51c10.51 10.98 9.67 23.74 11.54 22.24c.43-.34 2.87-13.2-7.6-25.43c-7.78-9.1-22.43-10.87-22.43-10.32\"/><path fill=\"#c49166\" d=\"M12.05 83.66s-4.05 4.45-.94 8.63c3.58 4.83 10.61.94 10.61.94z\"/><path fill=\"#ad3421\" d=\"M12.43 81.17s-2.71 3.54.36 7.7c3.19 4.32 6.15 6.66 9.95 6.15c3.8-.52 4.93-2.82 4.97-5.54c.06-2.73-15.28-8.31-15.28-8.31\"/><path fill=\"#d97755\" d=\"M17.21 78.02c-2.07 0-4.46.99-5.3 3.75c-1.13 3.7 2.06 6.38 2.82 7.23s2.16 2.02 4.69 2.02s6.66-4.74 6.66-4.74s-.43-3.6-3.3-5.99c-2.41-2.01-4.31-2.27-5.57-2.27\"/><path fill=\"#865b52\" d=\"M11.15 88.54c-.23 1.17-.09 2.06.61 2.21s.56-.94.7-1.64s.28-1.7-.23-1.83c-.78-.21-.97.7-1.08 1.26m2.26 2.72c-.09 1.08-.19 1.83.52 1.88s.59-1.04.62-1.62c.04-.73.11-1.55-.15-1.71c-.73-.47-.92.61-.99 1.45\"/><path fill=\"#c49166\" d=\"M34.48 92.34s-.38 3.94 1.97 7.41s5.54 5.82 5.35 6.19s-4.04.84-9.01 1.22s-7.04.19-8.54 1.69s-3.85 4.79-2.06 5.91s8.07.75 10.14.56s7.6-.84 7.6-.84s-2.91 3-1.31 4.32c1.6 1.31 5.54 1.03 8.45.94s15.67-.84 20.93-1.03s9.48.28 10.79-1.88s-.47-3.47-.47-3.47s6.85-3 6.76-15.39s-4.88-22.01-14.83-29.85c-7.45-5.87-15.2-7.7-19.33-14.17s-3.38-9.2-3.38-9.2s3.94-5.26 4.22-11.26c.28-6.01-.49-12.74-4.22-13.51c-2.6-.54-6.66 2.82-8.73 6.29c-2.06 3.47-7.13 10.89-7.13 10.89l-.94 29.09l6.85 14.08s-.56 1.69-1.41 2.06c-.84.38-9.48 0-11.17.09s-5.95 1.47-6.16 4.32c-.19 2.55-.13 2.63 2.03 3.1c2.15.47 13.6 2.44 13.6 2.44\"/><path fill=\"#865b52\" d=\"M19.2 85.8c0 .48 1.41.38 2.63.05s2.86-.56 2.82-1.31c-.05-.75-1.83-.59-2.86-.19c-1.32.51-2.59.75-2.59 1.45m4.3 1.47c0 .86-1.37.68-2.3.89c-.84.19-2.35.61-2.35-.05s1.27-.89 2.16-1.08c.89-.18 2.49-.65 2.49.24\"/><path fill=\"#fdc397\" d=\"m38.51 92.71l8.94-3.1l7.6-11.26l5.28 4.08s-3.66 3.73-4.08 7.25c-.56 4.64.63 9.43 2.67 12.32s5.35 7.67 5.35 7.67s-3.59.92-7.6.28c-3.57-.56-10.17-3.91-13.55-8.06c-2.18-2.67-3.69-4.74-4.61-9.18\"/><path fill=\"#865b52\" d=\"m53.48 77.18l2.21 1.64s-2.49 8.4-9.1 12.15c-4.59 2.6-9.18 2.67-17.93 1.36c-7.23-1.08-8.95-2.44-9.47-2.86c-.6-.49.88.38 3.18.61s9.29 1.22 12.06 1.45s6.73-.25 9.76-1.92c2.63-1.45 4.88-3.99 7.04-7.56c1-1.64 2.25-4.87 2.25-4.87m-28.76 32.57c-.51-.21-1.45 1.24-2.18 2.57c-.54 1-1.04 2.11-.48 2.45s1.48-1.23 1.93-2.08c.45-.86 1.72-2.54.73-2.94m.65 2.49c-.68 1.02-1.76 2.84-1.16 3.22s1.65-1.26 2.25-2.15c.6-.88 1.83-2.53 1.16-2.87s-1.58.79-2.25 1.8m17.14 1.8c-.9-.27-2.18 1.16-2.71 2.18s-.74 2.86-.18 3.2c.81.49.99-1.72 1.79-2.82c.61-.8 2.26-2.21 1.1-2.56m.02 2.76c-.55 1.41-.67 3.05.04 3.16c.8.12.78-1.45 1.46-2.72s2.08-2.62 1.46-2.9c-.72-.34-2.13.35-2.96 2.46\"/><path fill=\"#fdc397\" d=\"M39.92 58.96c3.52 2.02 4.72 4.54 4.72 4.54s-1.27 2.18-2.67 4.36c-1.41 2.18-2.69 8.31-3.1 10.07c-.92 3.91-2.7 4.6-2.7 4.6s-1.98-3.33-2.97-5.02c-.88-1.5-2.36-5.14-2.99-5.35s-6.46 2.15-10.37 2.49c-4.27.37-7.32-2.06-7.32-2.06l-3.14-4.15l2.25-4.65l5.56-3.73l13.94-4.15c-.01-.01 4.32.48 8.79 3.05\"/><path fill=\"#9f7157\" d=\"m34.85 46.89l1.06-1.69s-1.71-5.22-.53-10.24c1.23-5.21 3.06-7.95 3.06-7.95s-8.24-3.27-19.64 4.82S8.24 50.97 7.96 54s-.41 4.73-1.48 5.63c-2.01 1.69-2.5 3.24-2.22 4.5c.28 1.27 4.82.35 4.82.35l2.53-.7l12.67-7.53z\"/><path fill=\"#ffd2b2\" d=\"M45.6 27.3c-.65-.11-3.85 2.83-4.74 6.34c-1.08 4.27-.44 7.15 1.69 7.6c2.21.47 3.98-3.09 4.5-5.68c.52-2.54-.04-8.03-1.45-8.26\"/><path fill=\"#f69c9c\" d=\"M7.31 62.82c-1.74.21-3.33.56-3.05 1.88c.28 1.31 1.88 2.63 2.35 3.1s2.77.63 2.77.63s2.87-3.88 2.85-4.75c-.04-1.31-1.87-1.24-4.92-.86\"/><path fill=\"#ffeac6\" d=\"M35.91 45.2c-.13-.79-11.16-1.41-15.32 3.54c-3.71 4.41-2.73 7.67-3.86 9.44c-1.99 3.12-3.79 4.68-3.65 4.87c.16.22 2.21-.54 4.46-1.17c1.87-.53 4.33-.17 6.69-.14c2.71.04 7.37-.51 9.96-5.06c2.98-5.28 1.98-9.86 1.72-11.48\"/><path fill=\"#100d0f\" d=\"M23.73 52.17c-1.21 1.08-1.59 3.01-1.13 4.46c.39 1.22 1.94 2.83 4.41 2.49c3.43-.47 4.41-4.18 2.82-6.57c-.84-1.27-3.47-2.73-6.1-.38\"/><path fill=\"#494949\" d=\"M8.35 67.58s2.48-5 3.88-3.68c.9.84-1.56 4.53-1.56 4.53s1.67 2.73 3.74 2.91c2.08.18 4.35-1.61 4.99-2.06c.63-.46 1.62-1.37 2.46-1.06s1.15 1.25-.06 2.44c-1.13 1.1-4.96 3.73-8.39 2.77c-2.85-.8-4.86-3.41-5.77-4.12c-.92-.7-4.27-3.1-3.24-4.19c.69-.72 3.95 2.46 3.95 2.46\"/></g>"],
  abelha: ["3.53 7.87 121.25 114.62", "xMidYMax meet", "<g transform=\"matrix(-1 0 0 1 128 0)\"><path fill=\"#5c6063\" d=\"M111.81 64.6s11.48-1.47 11.83-.66c.56 1.31-7.79 10.14-7.79 10.14z\"/><path fill=\"#fcd41e\" d=\"M70.05 68.08s6.01-7.13 17.18-9.57S112 60.57 115 68.17c3.24 8.21 2.07 17.42-3.38 24.03c-5.73 6.95-14.55 14.36-29.38 13.23c-11.77-.89-15.49-5.82-15.49-5.82z\"/><path fill=\"#414340\" d=\"M99.05 76.34c2.94 7.73 3.57 15.39 3.47 19.24c-.09 3.85-.38 5.16-.38 5.16s3.94-2.53 6.38-4.88c2.11-2.03 3.66-4.22 3.66-4.22s1.03-11.17-3-20.55s-12.38-13.1-12.38-13.1s-2.86-.61-6.1-.23c-3.2.37-7.13 1.78-7.13 1.78s10.69 4.22 15.48 16.8M74.83 63.85s6.85 3.66 11.26 14.08c4.69 11.07 3.75 27.41 3.75 27.41s-2.91.45-6.1.38c-2.06-.05-5.73-.8-5.73-.8S79.06 91.73 75.3 83c-1.67-3.87-5.91-8.73-5.91-8.73L70 67.7z\"/><path fill=\"#5a6066\" d=\"M39.92 89.57s-4.97 2.16-9.48 3.1c-4.5.94-8.26 1.03-9.57 1.13c-1.31.09-3 .66-2.72 3.57c.24 2.53 3.94 2.27 6.19 2.16c3.66-.19 8.82-1.13 13.33-2.72s9.1-4.04 9.1-4.04z\"/><path fill=\"#6da3af\" d=\"M66.25 65.26s21.68-27.59 24.64-31.53s7.32-10.98 12.25-11.12s9.43 4.36 11.68 10.98s2.39 13.29-1.13 17.74c-4.79 6.05-18.02 15.35-28.44 18.02s-16.47 3.38-16.47 3.38z\" opacity=\".7\"/><path fill=\"#a1c5cb\" d=\"M65.4 63.29s15.2-26.47 18.44-32.8c3.24-6.34 6.19-12.25 5.35-16.26c-.68-3.22-7.04-6.55-15.77-5.28S57.17 13.79 56.11 21.9c-1.13 8.59-.56 33.22-.56 33.22l-1.27 12.11l11.26 1.69z\" opacity=\".7\"/><path d=\"M14.09 47.45s-5.84-4.08-7.95 4.65c-2.45 10.09 5.06 8.3 5.06 8.3z\"/><path fill=\"#848484\" d=\"M30.91 37.53s-1.41-6.97-3.8-11.9s-5.62-8.26-7.18-9.08c-1.62-.84-5.95-1.35-10.21-1.48c-2.89-.09-5.7-.14-5.7 2.04c0 2.54 3.24 2.87 5.49 3.1c3.24.33 6.67.75 7.88 1.06c2.25.56 5.14 6.19 6.05 8.73c.92 2.53 2.6 9.08 2.6 9.08z\"/><path fill=\"#fe8d00\" d=\"m58.64 59.21l2.53 4.36s4.22-3.52 4.86-3.45c.63.07 1.76 5.91 1.76 5.91s3.94-.99 4.5-.63c.56.35.28 4.58.28 4.58s4.93.28 5.07.7s-2.18 4.36-2.18 4.36s3.94 2.39 3.87 3.03c-.07.63-3.38 3.24-3.38 3.24s3.1 3.52 2.82 4.43s-4.72 1.13-4.72 1.13s1.06 4.58.77 5c-.28.42-5.21.35-5.21.35s2.39 3.87 2.04 4.29s-7.63 1.92-7.63 1.92s-3.66 4.08-6.31 4.62c-2.62.53-3.82-.07-3.82-.07l-3.07-3.03s-6.83.63-7.46.21s-.77-8.45-.77-8.45s-4.36.33-4.65-.21s.63-5 .63-5l11.4-18.16z\"/><path fill=\"#848484\" d=\"M49.42 94.54c-2.72-1.93-5.85 1.86-7.53 3.17c-2.53 1.97-4.93 5.42-13.16 7.6c-4.84 1.28-4.58 3.03-4.08 4.65c.62 2.04 3.59 1.83 7.18.84s7.77-3.23 9.43-4.43c2.04-1.48 6.9-6.05 7.81-6.9c.92-.84 2.53-3.38.35-4.93m7.6 2.18c-2.29-.93-3.8.7-5 4.08s-3.45 9.64-4.5 12.04c-1.06 2.39-3.77 6.88-.77 8.38c3.24 1.62 4.72-1.27 5.63-3.24s3.66-8.52 4.43-11.12s1.2-4.01 1.55-5c.35-.98 1.27-4.08-1.34-5.14m7.82-.35c-3.2.43-2.6 4.22-2.39 6.97s.63 11.61.49 13.44s0 4.93 3.24 4.86s3.1-3.66 3.17-4.79s-.49-11.97-.56-13.66c-.08-1.68.2-7.38-3.95-6.82\"/><path fill=\"#febb00\" d=\"M15.71 43.51c-5.04 5.23-8.46 20.64-5.28 29.63c3.24 9.15 9.85 15.42 21.68 15.91s22.17-6.9 25.9-19.64c3.57-12.2-.97-27.23-13.94-31.82c-10.34-3.65-20.9-1.82-28.36 5.92\"/><path d=\"M44.57 59.35c0 5.33-4.19 9.65-9.36 9.65s-9.36-3.38-9.36-9.65c0-5.33 4.19-9.71 9.36-9.65c5.77.07 9.36 4.32 9.36 9.65\"/><path fill=\"#fe8d00\" d=\"M13.24 74.67c.74-.74 2.46-3.45 4.22-1.62s-1.34 4.15-1.9 4.65c-.75.66-2.25 1.06-3.03-.07c-.53-.78-.2-2.05.71-2.96\"/><path fill=\"#848484\" d=\"M27.25 12.75c-.26 1.95.73 2.55 3.31 3.24c2.34.62 7.1 1.75 8.24 2.53c.92.63 3.17 6.41 3.73 13.51c.29 3.68.14 7.18 0 9.92c-.12 2.28.35 3.8 2.18 4.08c1.66.26 3-.87 3.24-4.08c.28-3.87.5-5.94 0-10.98c-.38-3.83-1.03-6.99-2.25-11.12c-1-3.38-2.57-5.19-4.15-6.34c-1.91-1.37-6.05-2.18-9.43-2.53c-2.84-.28-4.59-.32-4.87 1.77\"/></g>"],
  banana: ["-14.98 -15.92 159.14 154.81", "xMidYMid meet", "<g transform=\"rotate(-58 64 64)\"><path fill=\"#ff8e00\" d=\"M119.22 95.12c-1.14 2.36-5.91 2.21-8.54 1.38c-6.72-2.12-10.9-7.9-10.9-7.9L65.14 73.9l-10.61-5.57s-2.06-3.5 2.06-6.17s7.01-2.87 7.01-2.87l11.94 7.6s7.71-6 15.54-6.91c7.48-.86 16.79 5.22 19.24 16.7c1.99 9.31 5.14 12.59 6.09 13.8c.95 1.22 3.79 2.62 2.81 4.64\"/><path fill=\"#ffe4b4\" d=\"M77.72 32.15C74.65 21.99 70.77 10.1 64.91 6.03c-5.19-3.6-10.24-2.95-12.64-1.38c0 0-4.33 1.77-5.47 6.24c-1.88 7.34.59 16.15 2.2 25.25s2.45 15.36 3.18 22.67c.07.66 12.16 22.18 12.16 22.18l9.65 5.17s7.37-15.94 7.26-18.19c-.1-2.26-1.29-28.4-3.53-35.82\"/><path fill=\"#ffe265\" d=\"M52.55 66.94c-.13 2.43 5.73 21.8 5.73 21.8L74 86.14s11.15-6.6 11.46-18.57c.48-18.05-2.61-26.55-4.85-33.97c-3.08-10.14-9.94-23.5-15.75-27.64c-3.41-2.43-7.19-2.79-8.74-2.49c0 0 10.32 8.08 15.54 21.9s6.45 29.79 6.45 29.79s-3.84 2.83-12.9 4.13c-7 1.01-13.04-.7-13.04-.7s.55 5.27.38 8.35\"/><path fill=\"#ffa726\" d=\"m85.33 83.75l-6.29-13.14l.34-4.68s1.34-3.93-7.03 2.42c-3.88 2.94-6.22 8.36-6.22 8.36s-1.18-2.92-5.32-6.78c-3.68-3.42-8.63-5.08-8.63-5.08s-10.28-2-11.4-1.13c-7.25 5.66-12.55 12.55-12.55 12.55L22.9 96.42l-8.86 5.43s2.42 3.54 5.92 2.22c2.73-1.03 6.11-4.12 7.93-8.01c2.5-5.35 7.75-15.47 10.42-18.67c5.16-6.16 10.22-8.41 13.99-6.62c4.29 2.03.86 22.29.86 22.29l-27.58 23.21l-.47 3.16s4.01 3.85 15.06 3.49s25.83-4.45 35.18-17.2c8.25-11.24 9.98-21.97 9.98-21.97\"/><path fill=\"#ffb803\" d=\"M63.58 84.96c.24 5.55-3.22 13.96-11.22 20.97c-7.99 7.01-16.43 9.33-21.67 9.73c-3.8.29-4.93-1.88-4.93-1.88s7.66-7.05 13.35-12.7c5.4-5.37 11.28-16.65 12.56-21.84s.12-8.68.12-8.68s2.48.69 6.13 4.35c3.54 3.55 5.53 6.97 5.66 10.05\"/><path fill=\"#875b54\" d=\"M29.45 118.74c-.83 1.93-3.68 2.01-4.92.94c-1.17-1.01-2.31-3.02-1.13-5.27c.78-1.48 3.34-1.89 4.78-.74s2.02 3.32 1.27 5.07\"/><path fill=\"#fee4b4\" d=\"M23.76 97.84c-3.28 4.55-6.57 5.24-7.93 5.39c-1.19.14-2.49-1.38-2.34-2.78s2.45-3.37 2.73-7.67s-.06-20.07 8.69-29.13c6.17-6.38 13.73-4.18 18.61-2.49c5.5 1.9 8.67 3.7 8.67 3.7s-4.5-.31-12.26 5.81c-4.51 3.56-7.16 8.45-9.66 14.06c-1.8 4.06-4.2 9.91-6.51 13.11\"/><path fill=\"#feb804\" d=\"M111 109.58c-.92 1.84-3.17 2.98-5.16 2.89c-4.21-.18-8.05-2.35-12.3-7.83c-6.01-7.76-11.24-26.38-15.16-31.34c-2.65-3.35-5.95-5.01-5.95-5.01s1.82-1.54 3.64-2.49s6.22-.5 6.22-.5l18.78 30.18z\"/><path fill=\"#ffe4b4\" d=\"M100.39 68.46c4.12 5.89 4.66 11.06 5.28 16.34c.56 4.77 1.71 14.8 3.44 18.07c1.74 3.27 3.43 5.4 1.56 7.39s-7.37 1.28-11.32-3.02c-3.18-3.47-4.94-7.25-7.33-12.8s-5.91-18.65-10.48-24.57c-2.92-3.78-5.83-3.89-5.83-3.89s3.85-3.14 11.2-3.22c6.59-.07 10.05.8 13.48 5.7\"/></g>"],
  arvore: ["8.47 2.37 110.05 122.52", "xMidYMax meet", "<path fill=\"#5b9821\" d=\"M32 24.66s2.43-7.3 8.16-11.88s58.85 15.04 58.85 15.04s9.28 3.31 14.77 12.08c3.69 5.9 5.75 14.62 1.84 25.15c-9.32 25.08-33.5 22.18-39.8 20.75c-2.96-.67-10.17-2.58-10.17-2.58s-16.47 13.6-36.29 3.17c-15.09-7.94-13.22-19.81-13.22-19.81S5.98 56.42 10.38 42.27C15.68 25.23 32 24.66 32 24.66\"/><path fill=\"#8bc02b\" d=\"M66.37 55.01c13.75-2.29 18.04-8.16 21.77-13.6c4.11-6 3.01-11.03 5.87-11.17s5.14 5.02 2 14.03c-4.44 12.74-13.57 14.61-13.75 18.04c-.14 2.72 9.72 2.91 18.62-1.43c12.89-6.3 12.89-21.05 12.89-21.05s-2.29-4.73-6.73-8.02s-7.74-5.01-7.74-5.01S94 6.9 69.95 3.6S36.01 17.07 36.01 17.07s.86 5.44 5.01 11.74c3.31 5.03 6.73 4.87 6.44 7.73c-.19 1.86-6.16 2.43-12.46-.29c-5.74-2.48-7.16-5.87-8.73-5.87S11.68 37.63 17.11 53c4.3 12.17 18.51 14.45 21.05 14.89c7.45 1.29 11.74-3.58 6.44-7.45s-11.17-6.16-9.88-10.02c1.39-4.18 6.35.18 12.31 2.76c5.89 2.55 13.02 2.89 19.34 1.83\"/><path fill=\"#6d4b41\" d=\"M39.03 70.97s3.3-.19 4.66-.58s3.2-1.55 3.2-1.55S59.64 82.18 60.96 83.3c1.29 1.09 2.81-15.53 2.81-15.53s2.91.45 5.63.02c3.58-.57 6.02-1.71 6.02-1.71S73.68 76.31 73 80.19c-.43 2.49-.58 9.41-.58 9.41l-9.32 7.76l-7.09-4.76s-.02-1.87-1.07-3.14c-3.26-3.94-15.91-18.49-15.91-18.49m32.51 22.81l7.09-8.54s2.52.19 4.37.19c1.84 0 5.05-.39 5.05-.39s-5.82 7.86-8.93 11.74s-7.18 8.74-7.18 8.74l-3.88-11.26z\"/><path fill=\"#865b50\" d=\"M66.5 86.98c-2.9.26-10.48 5.63-10.48 5.63s.39 9.12.1 14.27s-2.32 13.56-.45 15.69c1.62 1.84 15.24 2.19 17.27.05c2.04-2.14.06-10.98.06-16.71s-.58-16.31-.58-16.31s-2.62-2.91-5.92-2.62\"/>"],
  palmeira: ["11.94 3.63 103.39 121.66", "xMidYMax meet", "<path fill=\"#dc8124\" d=\"m72.05 51.72l-10.38 6.95s8.25 9.59 10.63 22.8c1.54 8.52 2.75 16.12 1.74 23.34c-.41 2.95-3.26 8.9-4.08 10.9s-2 6.71 1.65 7.65s15.54 1.3 17.31 1.06s3.86-1.52 2.91-5.79c-.59-2.65-1.59-10.94-2.18-16.59s-.95-16.53-5.87-29.89c-4.79-13-11.73-20.43-11.73-20.43\"/><path fill=\"#c0711f\" d=\"M81.6 109.06c5.36.31 8.76-.72 8.76-.72l.73 5.43s-3.28.93-9.45.54c-5.39-.34-10.26-1.81-10.26-1.81l2.01-5.13c-.01-.01 2.81 1.38 8.21 1.69m-7.4-14.73s.1 1.51.15 2.46c.05.96.07 2.44.07 2.44s4.05.47 7.25.34c5.24-.21 7.6-1.46 7.6-1.46s-.09-1.17-.24-2.55c-.14-1.39-.31-2.53-.31-2.53s-2.57 1.27-7.97 1.62c-3.85.25-6.55-.32-6.55-.32m-2.07-13.76s2.46.5 7.04-.49c4.45-.97 6.36-2.66 6.36-2.66s.42 1.3.67 2.3c.23.93.59 2.29.59 2.29s-1.8 1.77-6.68 2.73c-4.79.95-7.17.3-7.17.3s-.23-1.28-.39-2.23c-.19-1.08-.42-2.24-.42-2.24\"/><path fill=\"#a2672b\" d=\"M69.6 72.12s2.27.15 6.68-1.51c3.85-1.45 5.5-3.39 5.5-3.39l-5.42-11.9l-12.99 4.72z\"/><path fill=\"#728137\" d=\"M69.37 57.5s10.04 3.21 14.47 4.69s7.96 2.22 7.96 2.22s1.39-2.76 1.88-5.14c.33-1.58.26-4.06.94-4.01c1.12.08 1.93 1.98 1.98 4.56c.04 2.22-.54 5.52-.54 5.52l4.69 1.28s1.21-1.74 1.89-4.51c.71-2.9.35-4 1.06-4.2c.79-.22 2.28.81 2 5.39c-.17 2.79-.64 4.38-.5 4.49c.23.18 2.49 1.02 4.54 1.6c2.05.57 4.15.94 4.15.94s3.71-16.72-6.65-23.47c-12.96-8.45-29.62-.9-29.62-.9l12.21-9.64s-.88-2.18-1.95-3.84c-1.22-1.9-2.85-3.11-2.54-3.54c.42-.6 2.94-.6 5.09 1.4c1.81 1.69 3.18 3.44 3.24 3.49l3.59-2.59s-.35-2.35-1.3-3.84c-.92-1.45-2.32-2.8-1.97-3c.74-.42 3.04.31 4.49 1.72c1.25 1.22 2.26 3.11 2.26 3.11l7.3-5s-5.33-8.45-16.57-8.04s-17.31 7.63-19.2 9.76s-4.02 6.73-4.02 6.73l.21-12.75s-1.75-.4-3.43-.6c-2.53-.3-4.29.22-4.33-.03c-.13-.89 1.45-2.19 3.94-2.72c2.44-.51 4.41-.21 4.41-.21l2.06-11.92s-4.59-.37-9.71 2.06c-3.31 1.57-7.15 4.29-9.7 8.7c-5.65 9.75-.2 20.25-.2 20.25s-7.98-8.3-21.25-5.17c-14.55 3.43-18.22 19.4-17.4 19.4c2.22 0 10.32.38 10.73.05c.21-.16.77-2.41 2.1-4.44c1.32-2.03 3.09-3.74 4.54-3.74c.75 0-.26 1.51-1.15 3.69c-.9 2.22-1.4 4.69-1.4 4.69h7.22s1.52-7.31 4.06-7.83c1.09-.22.35 2.13.08 3.93c-.28 1.86-.44 3.91-.44 3.91l9.14.29s-11.75.71-19.9 8.15c-8.43 7.68-9.31 18.36-8.57 23.69s1.48 7.79 1.97 8.04s7.3-7.3 7.55-7.88c.25-.57-1.07-3.04-1.07-6.32s.74-4.92 1.39-5c.66-.08.49 2.3.98 4.35c.52 2.15 1.31 3.94 1.64 4.1s4.33-4.91 4.33-4.91s-.68-1.92-.9-3.79s-.03-3.89.51-4.26c.59-.41 1.09 1.73 1.79 3.56c.56 1.46.83 1.96 1.15 2.35l7.24-6.89S40 74.76 40.76 84.05c.84 10.39 8.04 14.28 8.45 14.19c.41-.08 5.25-11.16 5.25-11.16s-1.71-1.57-2.98-3.94c-1.6-2.99-1.56-5.28-.96-5.66c.84-.53 2.05 2.79 3.28 4.27s1.97 2.3 2.22 2.3s3.82-7.8 3.82-7.8s-1.04-.61-1.82-1.82c-.66-1.02-1.25-2.78-.69-3.84c.6-.56 1.21.89 2.14 1.65s1.64 1.14 1.64 1.14s3.77-6.48 5.25-9.52c1.49-3.07 3.01-6.36 3.01-6.36\"/><path fill=\"#bdcf47\" d=\"M71.74 61.84c.46-.3 1.39-6.53 1.83-9.64c.4-2.8 1.38-6.99-.75-7.4c-1.46-.28-2.07 1.79-2.55 4.01c-.42 1.98-1.04 4.67-1.04 4.67s-1.89-3.63-3.16-5.84c-.92-1.6-2.9-4.97-4.48-3.96c-1.81 1.16.15 4.87 1.26 6.92s2.36 4.44 2.36 4.44s-3.34-1.14-5.29-1.74c-2.14-.66-4.99-1.24-5.39-.09c-.7 2 1.94 3 7.06 5.09c5.09 2.07 9.37 4.05 10.15 3.54M52.13 23.18c-.23 4.08.49 10.02 3.39 9.36c2.51-.56-.4-4.41-.37-9.28c.04-6.83 4.46-8.46 3.07-9.93c-1.13-1.2-5.72 3.22-6.09 9.85M35.24 34.21c2.75-.62 4.48-.53 4.54-1.19c.07-.85-.77-1.45-4.33-1.27c-3.27.16-6.57 1.02-9.77 3.19a26 26 0 0 0-4.89 4.3c-3.06 3.52-3.52 6.49-1.69 6.86c1.89.38 2.77-1.75 4.2-4.02c3.44-5.49 8.67-7.13 11.94-7.87M23.47 84.5c1.56-.06 1.51-1.55 1.55-5.4c.03-2.51-.08-5.77.98-8.99c1.43-4.33 3.64-7.08 6.17-9.4c2.78-2.55 5.71-4.08 7.36-4.82c3.15-1.43 1.68-2.7-.41-1.8c-2.08.9-9.16 3.47-13.78 10.51c-3.01 4.58-3.76 8.2-3.89 13.03c-.09 3.64.96 6.91 2.02 6.87m23.88-14.8c-1.27 0-3.6 6.01-3.43 12.06c.16 6.05 2.15 9.92 3.92 10.63c1.43.57 2.45-.94 1.92-3.27c-.35-1.52-2.25-3.97-2.62-7.93c-.37-3.97.33-8.3.53-9.36c.21-1.07.53-2.13-.32-2.13\"/>"],
  escada: ["26.44 3.19 75.12 121.62", "none", "<linearGradient id=\"f-escada-SVGVOZcOdnA\" x1=\"41.441\" x2=\"39.066\" y1=\"113.507\" y2=\"116.674\" gradientUnits=\"userSpaceOnUse\"><stop offset=\".083\"/><stop offset=\"1\" stop-opacity=\"0\"/></linearGradient><path fill=\"url(#f-escada-SVGVOZcOdnA)\" d=\"m35.54 113.91l7.22 5.45v-6l-6.59-.43z\" opacity=\".6\"/><linearGradient id=\"f-escada-SVGvkdhVcUk\" x1=\"41.441\" x2=\"39.066\" y1=\"83.465\" y2=\"86.632\" gradientUnits=\"userSpaceOnUse\"><stop offset=\".083\"/><stop offset=\"1\" stop-opacity=\"0\"/></linearGradient><path fill=\"url(#f-escada-SVGvkdhVcUk)\" d=\"m35.54 83.87l7.22 5.45v-6l-6.59-.44z\" opacity=\".6\"/><linearGradient id=\"f-escada-SVGAwBX2dDw\" x1=\"41.441\" x2=\"39.066\" y1=\"53.423\" y2=\"56.59\" gradientUnits=\"userSpaceOnUse\"><stop offset=\".083\"/><stop offset=\"1\" stop-opacity=\"0\"/></linearGradient><path fill=\"url(#f-escada-SVGAwBX2dDw)\" d=\"m35.54 53.83l7.22 5.45v-6l-6.59-.44z\" opacity=\".6\"/><linearGradient id=\"f-escada-SVGbrzApbRM\" x1=\"41.441\" x2=\"39.066\" y1=\"23.382\" y2=\"26.549\" gradientUnits=\"userSpaceOnUse\"><stop offset=\".083\"/><stop offset=\"1\" stop-opacity=\"0\"/></linearGradient><path fill=\"url(#f-escada-SVGbrzApbRM)\" d=\"m35.54 23.79l7.22 5.45v-6l-6.59-.44z\" opacity=\".6\"/><path fill=\"#9e673c\" d=\"M95.206 124.011h-9.97V3.991h9.97z\"/><path fill=\"#e6a467\" d=\"M100.755 3.991v120h-6.61v-120z\"/><path fill=\"#784d30\" d=\"m92.46 113.91l-7.22 5.45v-6l6.6-.43zm0-30.04l-7.22 5.45v-6l6.6-.44zm0-30.04l-7.22 5.45v-6l6.6-.44zm0-30.04l-7.22 5.45v-6l6.6-.44z\" opacity=\".6\"/><path fill=\"#ffcc80\" d=\"m92.63 19.25l-57.51.21l.62-1.54l4.99-3.67c.21-.16.47-.25.73-.25l43.39.38c.28 0 .56.1.78.28l6.52 3.3z\"/><path fill=\"#e6a467\" d=\"M91.61 24.03H36.17c-.58 0-1.04-.47-1.04-1.04v-4.13c0-.58.47-1.04 1.04-1.04h55.44c.58 0 1.04.47 1.04 1.04v4.13c0 .58-.47 1.04-1.04 1.04\"/><path fill=\"#ffcc80\" d=\"m92.63 109.18l-57.51.21l.62-1.54l4.99-3.67c.22-.16.47-.24.73-.24l43.39.38c.28 0 .56.1.78.28l6.52 3.3z\"/><path fill=\"#e6a467\" d=\"M91.61 113.97H36.17c-.58 0-1.04-.47-1.04-1.04v-4.13c0-.58.47-1.04 1.04-1.04h55.44c.58 0 1.04.47 1.04 1.04v4.13c0 .58-.47 1.04-1.04 1.04\"/><path fill=\"#ffcc80\" d=\"m92.63 79.21l-57.51.21l.62-1.54l4.99-3.67c.22-.16.47-.24.73-.24l43.39.38c.28 0 .56.1.78.28l6.52 3.3z\"/><path fill=\"#e6a467\" d=\"M91.61 83.99H36.17c-.58 0-1.04-.47-1.04-1.04v-4.13c0-.58.47-1.04 1.04-1.04h55.44c.58 0 1.04.47 1.04 1.04v4.13c0 .58-.47 1.04-1.04 1.04\"/><path fill=\"#ffcc80\" d=\"m92.63 49.23l-57.51.21l.62-1.54l4.99-3.67c.22-.16.47-.24.73-.24l43.39.38c.28 0 .56.1.78.28l6.52 3.3z\"/><path fill=\"#e6a467\" d=\"M91.61 54.01H36.17c-.58 0-1.04-.47-1.04-1.04v-4.13c0-.58.47-1.04 1.04-1.04h55.44c.58 0 1.04.47 1.04 1.04v4.13c0 .58-.47 1.04-1.04 1.04\"/><path fill=\"#9e673c\" d=\"M37.207 124.011h-9.97V3.991h9.97z\"/><path fill=\"#e6a467\" d=\"M42.755 3.991v120h-6.61v-120z\"/>"],
  livro: ["2.67 20.83 122.66 86.33", "xMidYMid meet", "<path fill=\"#01579b\" d=\"m70.24 100.79l48.55 4.62c4.57.44 5.74-2.11 5.74-4.27l-.05-2.62l-59.71-8.42c0 2.99 2.43 10.69 5.47 10.69\"/><path fill=\"#0091ea\" d=\"m72.01 98.51l7.64.67l40.91 3.95c2.2 0 3.97-1.75 3.97-3.91l-2.17-66.26c0-2.16-1.78-3.91-3.97-3.91l-46.38-4.38c-3.04 0-5.51 2.43-5.51 5.42v63c0 2.99 2.46 5.42 5.51 5.42\"/><path fill=\"#01579b\" d=\"m57.76 100.79l-48.55 4.62c-4.57.44-5.74-2.11-5.74-4.27l.05-2.62l59.71-8.43c0 3-2.43 10.7-5.47 10.7\"/><path fill=\"#0091ea\" d=\"m55.99 98.51l-7.58.67l-40.97 3.96c-2.2 0-3.97-1.75-3.97-3.91l2.17-66.26c0-2.16 1.78-3.91 3.97-3.91l46.38-4.38c3.04 0 5.51 2.43 5.51 5.42v63c0 2.98-2.46 5.41-5.51 5.41\"/><path fill=\"#424242\" d=\"M78.75 83.68H49.27l-.9 15.53l9.2.86s1.97 4.92 6.43 4.92s6.43-4.92 6.43-4.92l9.2-.86z\"/><path fill=\"none\" stroke=\"#616161\" stroke-miterlimit=\"10\" stroke-width=\"2.5\" d=\"m79.54 100.43l-8.57-.74m-22.51.74l8.57-.74\"/><path fill=\"#94c6d6\" d=\"m119.65 32.82l-4-5.5L64 86.02l-51.65-58.7l-4 5.5l-.56 65.35s10.62 1.33 24.81-.11c12.36-1.25 18.18-4.45 22.31-3.62c4.96 1 5.86 4.05 6.02 4.57c.45 1.44 1.34 2.56 3.07 2.56s2.5-.6 3.03-2.38c.16-.52 1.1-3.74 6.06-4.74c4.13-.83 9.95 2.37 22.31 3.62c14.19 1.44 24.81.11 24.81.11z\"/><linearGradient id=\"f-livro-SVGPYPUDbbv\" x1=\"50.884\" x2=\"50.637\" y1=\"39.799\" y2=\"57.102\" gradientTransform=\"matrix(-1 0 0 -1 168.128 128)\" gradientUnits=\"userSpaceOnUse\"><stop offset=\".267\" stop-color=\"#82aec0\"/><stop offset=\"1\" stop-color=\"#82aec0\" stop-opacity=\"0\"/></linearGradient><path fill=\"url(#f-livro-SVGPYPUDbbv)\" d=\"m114.3 91.87l.16-26.39h5.47l.28 32.69s-4.35-1.69-5.91-6.3\"/><path fill=\"#566b7a\" d=\"m114.55 76.49l-.25 15.39s-11.96-.62-31.01-3.92C70.83 85.8 64 92.72 64 92.72l-.11-16.23z\"/><path fill=\"#566b7a\" d=\"m13.45 76.49l.25 15.39s11.96-.62 31.01-3.92C57.17 85.8 64 92.72 64 92.72l-.11-16.23z\"/><linearGradient id=\"f-livro-SVGpaOdKcYc\" x1=\"10.756\" x2=\"10.509\" y1=\"39.799\" y2=\"57.102\" gradientTransform=\"matrix(1 0 0 -1 0 128)\" gradientUnits=\"userSpaceOnUse\"><stop offset=\".267\" stop-color=\"#82aec0\"/><stop offset=\"1\" stop-color=\"#82aec0\" stop-opacity=\"0\"/></linearGradient><path fill=\"url(#f-livro-SVGpaOdKcYc)\" d=\"m13.7 91.87l-.16-26.39H8.06l-.27 32.69s4.34-1.69 5.91-6.3\"/><path fill=\"#f5f5f5\" d=\"M115.65 27.32s-26.54-4.99-38.19-5.64c-10.96-.61-13.21 4.97-13.43 5.64h-.04c-.23-.67-2.48-6.24-13.44-5.64c-11.65.65-38.19 5.64-38.19 5.64l-1.18 64.4s31.6-6.62 39.25-5.76S64 92.72 64 92.72v-.01v.01s5.93-5.9 13.58-6.76s39.25 5.76 39.25 5.76z\"/><path fill=\"#94c6d6\" d=\"m53.62 21.69l-5.4 64.2c.85-.02 1.6 0 2.2.07c7.64.85 13.58 6.76 13.58 6.76l-.17-65.4s-1.3-5.12-10.21-5.63\" opacity=\".26\"/><path fill=\"#779fbc\" d=\"M25.31 30.18c-2.7.47-4.91.87-6.17 1.09c0 .62 0 1.3-.01 2.03c1.11-.2 3.37-.61 6.18-1.1zm24.34-3.22v1.99c5.33-.01 8.28 1.33 9.25 1.87c0-.83.01-1.57.01-2.22c-1.65-.74-4.67-1.65-9.26-1.64m-4.34.25c-4.33.44-10.36 1.36-15.66 2.24v2.03c5.26-.87 11.3-1.8 15.66-2.26zm-10.65 8.63c-6.46 1-12.94 2.16-15.54 2.63v2.03c2.26-.41 8.89-1.61 15.54-2.64zm12.03-1.56c-2.11.17-4.8.51-7.69.91v2.02c2.95-.42 5.71-.76 7.85-.94c7.18-.59 10.97 1.17 12.03 1.77v-2.23c-1.96-.87-5.89-2.05-12.19-1.53M26.38 44.39c-3.16.54-5.8 1.01-7.26 1.28v2.03c1.31-.24 3.99-.72 7.26-1.28zm32.5-1.35c-1.95-.88-5.89-2.08-12.25-1.55c-4.07.33-10.3 1.26-15.91 2.18v2.03c5.66-.93 11.98-1.87 16.08-2.21c7.3-.6 11.1 1.23 12.08 1.8zm.01 7.23c-1.93-.88-5.89-2.11-12.3-1.58c-.65.05-1.35.12-2.09.2v2.01c.81-.09 1.56-.16 2.26-.22c7.44-.61 11.24 1.3 12.14 1.84c-.01-.75-.01-1.5-.01-2.25m-18.74-.84c-7.82 1.07-17.56 2.8-21.02 3.43v2.03c3.05-.56 13.02-2.35 21.02-3.45zm-11.9 9.04c-3.93.66-7.33 1.27-9.12 1.59v2.03c1.62-.3 5.07-.92 9.12-1.6zm30.65-.96c-1.91-.88-5.89-2.14-12.36-1.61c-3.6.3-8.88 1.05-13.94 1.86v2.02c5.11-.82 10.48-1.59 14.1-1.89c7.63-.63 11.44 1.41 12.2 1.87zm.02 14.47c-1.82-.87-5.76-2.18-12.26-1.69v2.01c8.29-.67 12.05 1.81 12.26 1.96zm-32.54 1.2c-3.08.53-5.7.99-7.23 1.27v2.03c1.41-.26 4.05-.73 7.23-1.28zm4.34-.72v2.03c3.88-.63 8.05-1.27 11.6-1.72v-2.02c-3.53.44-7.7 1.07-11.6 1.71m6.95 6.12c-7.16 1.04-15.21 2.47-18.51 3.07v2.03c2.99-.55 11.19-2.01 18.51-3.08zm21.26.64c-1.81-.88-5.84-2.25-12.56-1.7c-1.27.1-2.75.27-4.36.47V80c1.67-.21 3.21-.38 4.52-.49c8.56-.71 12.32 1.95 12.36 1.97l.05-.06c0-.69 0-1.42-.01-2.2M36.18 64.4c-6.82 1.02-14.05 2.31-17.04 2.86v2.03c2.68-.49 10.05-1.81 17.04-2.87zm22.73.34c-1.88-.88-5.87-2.18-12.43-1.64c-1.68.14-3.73.38-5.95.68v2.02c2.29-.31 4.4-.56 6.12-.7c7.88-.65 11.69 1.54 12.27 1.91c-.01-.74-.01-1.5-.01-2.27m29.5-35.03c8.28 1.1 19.1 3.06 22.04 3.59c0-.74 0-1.41-.01-2.03c-3.44-.63-13.97-2.51-22.04-3.58v2.02zm-4.35-2.52c-.43-.04-.84-.08-1.23-.11c-6.27-.52-10.19.65-12.16 1.52c0 .65.01 1.4.01 2.22c1.12-.62 4.91-2.33 11.99-1.75c.44.04.91.08 1.39.13zm18.3 11.89a673 673 0 0 1 8.1 1.43v-2.03c-1.57-.29-4.55-.82-8.1-1.42zm-4.34-2.75c-5.41-.87-11.25-1.73-15.13-2.05c-6.3-.52-10.23.66-12.2 1.53v2.23c1.06-.6 4.85-2.36 12.03-1.77c3.91.32 9.84 1.2 15.29 2.08v-2.02zm-.84 7.06v2.02c5.81.93 11.22 1.91 13.28 2.29v-2.03c-2.33-.42-7.64-1.37-13.28-2.28M88.4 49.3c-2.01-.26-3.87-.48-5.41-.6c-6.41-.53-10.37.7-12.3 1.58v2.25c.9-.53 4.71-2.45 12.14-1.84c1.58.13 3.5.35 5.57.63zm4.35.61v2.02c7.25 1.08 15.06 2.49 17.7 2.97v-2.03c-2.98-.55-10.63-1.91-17.7-2.96m.88 7.33c-3.95-.6-7.78-1.11-10.58-1.34c-6.48-.53-10.46.73-12.36 1.61v2.26c.76-.47 4.57-2.5 12.2-1.87c2.83.23 6.74.76 10.75 1.37v-2.03zm4.34.68v2.03c5.44.88 10.42 1.78 12.47 2.15v-2.03c-2.28-.42-7.18-1.3-12.47-2.15m7.07 8.38v2.03c2.36.41 4.29.76 5.39.96v-2.03c-1.2-.22-3.1-.56-5.39-.96m-15.75 4.71c-2.29-.31-4.41-.56-6.13-.7c-6.64-.55-10.65.79-12.49 1.67v2.28c.21-.15 3.99-2.65 12.34-1.96c1.76.14 3.94.4 6.3.72v-2.01zm4.34.62v2.02c6.88 1.04 14.1 2.34 16.8 2.83v-2.03c-3-.54-10.08-1.8-16.8-2.82m3.55 7.75c-5.07-.81-10.37-1.57-13.97-1.87c-6.73-.55-10.75.83-12.56 1.7v2.2l.05.06c.03-.02 3.79-2.68 12.36-1.97c3.63.3 9.02 1.08 14.14 1.9v-2.02zm4.35.72v2.03c3.89.65 7.21 1.25 8.89 1.56v-2.03c-1.83-.34-5.11-.93-8.89-1.56m-18.6-17.01c-6.46-.51-10.4.78-12.26 1.65v2.27c.58-.37 4.38-2.56 12.26-1.91zm4.35.46v2.01c4.12.52 9.07 1.3 13.42 2.02v-2.03c-4.38-.72-9.33-1.49-13.42-2m-7.56-22.18c-4.48.03-7.43.95-9.02 1.67v2.24c.84-.48 3.71-1.87 9.02-1.92zm4.34.22v2.01c2.49.25 5.58.67 8.77 1.14v-2.02c-3.2-.48-6.28-.89-8.77-1.13\"/><path fill=\"#616161\" d=\"M71.16 98.45c-1.12-.1-2.15.59-2.51 1.66c-.54 1.63-1.8 3.76-4.65 3.76c-2.88 0-4.15-2.14-4.7-3.77a2.415 2.415 0 0 0-2.48-1.64l-.39.03l.01.32c0 4.17 3.38 7.55 7.55 7.55s7.55-3.38 7.55-7.55c0-.1-.01-.33-.01-.33z\"/>"],
  chama: ["16.14 3.2 95.7 121.6", "xMidYMax meet", "<radialGradient id=\"f-chama-SVGfaBQpeoC\" cx=\"68.884\" cy=\"124.296\" r=\"70.587\" gradientTransform=\"rotate(-179.751 65.907 -39.816)scale(1 -1.64082)\" gradientUnits=\"userSpaceOnUse\"><stop offset=\".314\" stop-color=\"#ff9800\"/><stop offset=\".662\" stop-color=\"#ff6d00\"/><stop offset=\".972\" stop-color=\"#f44336\"/></radialGradient><path fill=\"url(#f-chama-SVGfaBQpeoC)\" d=\"M35.56 40.73c-.57 6.08-.97 16.84 2.62 21.42c0 0-1.69-11.82 13.46-26.65c6.1-5.97 7.51-14.09 5.38-20.18c-1.21-3.45-3.42-6.3-5.34-8.29c-1.12-1.17-.26-3.1 1.37-3.03c9.86.44 25.84 3.18 32.63 20.22c2.98 7.48 3.2 15.21 1.78 23.07c-.9 5.02-4.1 16.18 3.2 17.55c5.21.98 7.73-3.16 8.86-6.14c.47-1.24 2.1-1.55 2.98-.56c8.8 10.01 9.55 21.8 7.73 31.95c-3.52 19.62-23.39 33.9-43.13 33.9c-24.66 0-44.29-14.11-49.38-39.65c-2.05-10.31-1.01-30.71 14.89-45.11c1.18-1.08 3.11-.12 2.95 1.5\"/><radialGradient id=\"f-chama-SVGVfNAiblG\" cx=\"64.921\" cy=\"54.062\" r=\"73.86\" gradientTransform=\"rotate(90.579 18.654 7.312)scale(1 -.7525)\" gradientUnits=\"userSpaceOnUse\"><stop offset=\".214\" stop-color=\"#fff176\"/><stop offset=\".328\" stop-color=\"#fff27d\"/><stop offset=\".487\" stop-color=\"#fff48f\"/><stop offset=\".672\" stop-color=\"#fff7ad\"/><stop offset=\".793\" stop-color=\"#fff9c4\"/><stop offset=\".822\" stop-color=\"#fff8bd\" stop-opacity=\".804\"/><stop offset=\".863\" stop-color=\"#fff6ab\" stop-opacity=\".529\"/><stop offset=\".91\" stop-color=\"#fff38d\" stop-opacity=\".209\"/><stop offset=\".941\" stop-color=\"#fff176\" stop-opacity=\"0\"/></radialGradient><path fill=\"url(#f-chama-SVGVfNAiblG)\" d=\"M76.11 77.42c-9.09-11.7-5.02-25.05-2.79-30.37c.3-.7-.5-1.36-1.13-.93c-3.91 2.66-11.92 8.92-15.65 17.73c-5.05 11.91-4.69 17.74-1.7 24.86c1.8 4.29-.29 5.2-1.34 5.36c-1.02.16-1.96-.52-2.71-1.23a16.1 16.1 0 0 1-4.44-7.6c-.16-.62-.97-.79-1.34-.28c-2.8 3.87-4.25 10.08-4.32 14.47C40.47 113 51.68 124 65.24 124c17.09 0 29.54-18.9 19.72-34.7c-2.85-4.6-5.53-7.61-8.85-11.88\"/>"],
  brilho: ["3.62 5.09 120.26 115.82", "xMidYMid meet", "<path fill=\"#fdd835\" d=\"m121.59 60.83l-13.93-4.49c-8.91-2.94-14.13-10.15-16.58-19.21L84.95 7.27c-.16-.59-.55-1.38-1.75-1.38c-1.01 0-1.59.79-1.75 1.38l-6.13 29.87c-2.46 9.06-7.67 16.27-16.58 19.21l-13.93 4.49c-1.97.64-2 3.42-.04 4.09l14.03 4.83c8.88 2.95 14.06 10.15 16.52 19.17l6.14 29.53c.16.59.49 1.65 1.75 1.65c1.33 0 1.59-1.06 1.75-1.65l6.14-29.53c2.46-9.03 7.64-16.23 16.52-19.17l14.03-4.83c1.94-.68 1.91-3.46-.06-4.1\"/><path fill=\"#ffee58\" d=\"M122.91 62.08c-.22-.55-.65-1.03-1.32-1.25l-13.93-4.49c-8.91-2.94-14.13-10.15-16.58-19.21L84.95 7.27c-.09-.34-.41-.96-.78-1.14l1.98 29.97c1.47 13.68 2.73 20.12 13.65 22c9.38 1.62 20.23 3.48 23.11 3.98\"/><path fill=\"#f4b400\" d=\"m122.94 63.64l-24.16 5.54c-8.51 2.16-13.2 7.09-13.2 19.99l-2.37 30.94c.81-.08 1.47-.52 1.75-1.65l6.14-29.53c2.46-9.03 7.64-16.23 16.52-19.17l14.03-4.83c.66-.24 1.08-.73 1.29-1.29\"/><path fill=\"#fdd835\" d=\"M41.81 86.81c-8.33-2.75-9.09-5.85-10.49-11.08l-3.49-12.24c-.21-.79-2.27-.79-2.49 0L22.97 74.8c-1.41 5.21-4.41 9.35-9.53 11.04l-8.16 3.54c-1.13.37-1.15 1.97-.02 2.35l8.22 2.91c5.1 1.69 8.08 5.83 9.5 11.02l2.37 10.82c.22.79 2.27.79 2.48 0l2.78-10.77c1.41-5.22 3.57-9.37 10.5-11.07l7.72-2.91c1.13-.39 1.12-1.99-.02-2.36z\"/><path fill=\"#ffee58\" d=\"M28.49 75.55c.85 7.86 1.28 10.04 7.65 11.67l13.27 2.59c-.14-.19-.34-.35-.61-.43l-7-2.57c-7.31-2.5-9.33-5.68-10.7-12.04s-2.83-10.51-2.83-10.51c-.51-1.37-1.24-1.3-1.24-1.3z\"/><path fill=\"#f4b400\" d=\"M28.73 102.99c0-7.41 4.05-11.08 10.49-11.08l10.02-.41s-.58.77-1.59 1.01l-6.54 2.13c-5.55 2.23-8.08 3.35-9.8 10.94c0 0-2.22 8.83-2.64 9.76c-.58 1.3-1.27 1.57-1.27 1.57z\"/><path fill=\"#f4b400\" stroke=\"#f4b400\" stroke-miterlimit=\"10\" d=\"M59.74 28.14c.56-.19.54-.99-.03-1.15l-7.72-2.08a4.77 4.77 0 0 1-3.34-3.3L45.61 9.06c-.15-.61-1.02-.61-1.17.01l-2.86 12.5a4.73 4.73 0 0 1-3.4 3.37l-7.67 1.99c-.57.15-.61.95-.05 1.15l8.09 2.8c1.45.5 2.57 1.68 3.01 3.15l2.89 11.59c.15.6 1.01.61 1.16 0l2.99-11.63a4.77 4.77 0 0 1 3.04-3.13z\"/>"],
  z: ["3.2 15.69 121.55 96.61", "xMidYMid meet", "<g fill=\"#176bc6\"><path d=\"M59.01 92.53c-1.16-3.05-4.71-4.54-7.91-3.32l-16.78 6.38L44.5 59.35c.36-1.27.3-2.58-.16-3.8c-1.23-3.23-4.99-4.81-8.39-3.51L8.1 62.62c-1.54.58-2.77 1.7-3.48 3.13c-.73 1.48-.82 3.13-.25 4.64c1.16 3.06 4.73 4.56 7.95 3.34l16.23-6.17l-10.27 36.04c-.37 1.3-.32 2.64.15 3.88c.95 2.5 3.4 4.02 6.04 4.02c.82 0 1.66-.15 2.48-.46l28.36-10.78c3.2-1.22 4.86-4.69 3.7-7.73\"/><path d=\"M92.6 61.82c-.56-3.29-3.83-5.48-7.28-4.9L67.21 60L84.6 25.63c.61-1.21.81-2.54.59-3.85c-.59-3.49-4.06-5.81-7.73-5.19L47.4 21.72c-1.66.28-3.12 1.15-4.12 2.46c-1.03 1.35-1.44 2.98-1.17 4.61c.56 3.31 3.85 5.51 7.32 4.92l17.52-2.98L49.5 64.88a6.25 6.25 0 0 0-.61 3.93c.46 2.7 2.62 4.71 5.27 5.23c.82.16 1.69.18 2.58.03l30.61-5.21c3.45-.59 5.81-3.75 5.25-7.04m31.34 12.64c-.18-2.13-2.15-3.71-4.39-3.52l-11.74.99l12.97-21.01c.46-.74.66-1.58.59-2.42c-.19-2.26-2.28-3.93-4.65-3.73L97.25 46.4a4.2 4.2 0 0 0-2.76 1.35c-.73.8-1.08 1.83-.99 2.88c.18 2.14 2.16 3.73 4.41 3.54l11.35-.96l-13 20.86c-.47.75-.68 1.61-.6 2.47c.15 1.75 1.42 3.15 3.08 3.63c.52.15 1.07.21 1.64.16l19.83-1.67c2.24-.18 3.91-2.07 3.73-4.2\"/></g>"],
  florA: ["3.71 4.67 120.38 118.43", "xMidYMid meet", "<radialGradient id=\"f-florA-SVG5oLCwdoC\" cx=\"63.917\" cy=\"63.865\" r=\"58.902\" gradientUnits=\"userSpaceOnUse\"><stop offset=\".393\" stop-color=\"#ffd655\"/><stop offset=\".452\" stop-color=\"#ffd450\"/><stop offset=\".521\" stop-color=\"#ffd042\"/><stop offset=\".596\" stop-color=\"#fec82b\"/><stop offset=\".673\" stop-color=\"#febe0a\"/><stop offset=\".692\" stop-color=\"#febb01\"/></radialGradient><path fill=\"url(#f-florA-SVG5oLCwdoC)\" d=\"M88.49 37.39s8.02-8.17 8.31-15.63c.28-7.46-2.46-9.85-6.12-11.4S83 12.05 83 12.05s-.14-4.5-4.93-6.19s-10.7 2.25-12.25 8.17s-1.88 16.8-1.88 16.8S63 19.1 59.2 12.9s-7.46-7.46-12.53-5.91s-4.79 7.74-4.79 7.74s-4.79-4.93-10.42-2.53s-3.87 11.19-3.03 13.94c.56 2.25 6.41 13.94 6.41 13.94s-8.92-6.03-16.12-7.39c-6.34-1.2-10.77 2.18-10.77 6.83s3.52 6.9 3.52 6.9s-5.66 1.52-6.76 6.9c-.77 3.8.75 6.68 3.45 8.73c4.65 3.52 19.36 4.5 19.36 4.5s-10.7.7-16.19 4.08c-5.62 3.46-6.34 8.73-5.07 11.54s7.32 4.22 7.32 4.22s-5.07 6.34-.99 11.4s10.14 4.93 13.94 3.1s12.81-9.71 12.81-9.71s-7.4 11.7-7.88 18.02c-.47 6.19 2.64 8.51 6.48 8.87c3.47.33 6.05-2.67 6.05-2.67s1.41 6.05 5.91 6.76s9.15-1.27 11.97-7.46c2.71-5.96 3.94-16.66 3.94-16.66s2.67 16.94 8.59 21.3c5.91 4.36 10.18 2.53 12.53.14c2.25-2.67 1.83-8.59 1.83-8.59s5.07 4.08 9.01 1.55s3.1-7.74 1.83-12.39S92 87.66 92 87.66s9.43 9.43 17.03 9.15s9.44-3.48 9.85-7.32c.42-3.94-2.96-7.18-2.96-7.18s6.62-.7 7.32-7.46s-6.34-9.01-9.29-9.85s-11.4-1.13-11.4-1.13s12.81-3.52 16.33-7.46s3.73-7.81 2.18-10.63c-1.48-2.69-7.11-3.73-7.11-3.73s2.53-3.38.7-8.31s-9.43-5.07-13.37-3.8c-3.92 1.25-12.79 7.45-12.79 7.45\"/><path fill=\"#f2a05b\" d=\"M53.15 48.6s-3.1-6.19-5.35-13.84c-.84-2.86-3.45-11.35-2.82-11.87c.73-.61 6.38 9.38 7.84 12.95c1.26 3.09 5.54 10.98 5.54 10.98l10.7-1.83s3.71-8.31 4.83-10.56c1.13-2.25 5.44-10.79 6.19-10.42c.89.44-1.13 8.21-2.82 13S73.41 47.8 73.41 47.8l9.01 6.71s6.34-2.35 10-3.75c3.66-1.41 10.28-3.38 10.56-2.53c.28.84-3.85 3.75-9.2 6.29s-10.14 5.3-10.14 5.3l.75 8.4s7.7 3.89 11.22 5.73c3.52 1.83 10.32 5.54 10.18 6.52c-.14.99-9.85-1.92-12.39-2.63c-2.53-.7-12.11-3.99-12.11-3.99l-5.35 6.9s3.43 7.93 4.55 10.46c1.13 2.53 5.16 13.19 4.46 13.61s-6.15-7.98-7.88-11.12c-1.74-3.14-7.04-11.83-7.04-11.83l-9.85 3.24s-3.24 7.18-5.21 11.26s-6.48 11.31-7.18 10.89s2.58-11.45 3.71-14.83s4.04-10.84 4.04-10.84L47.8 75.4s-8.17 3.38-12.95 4.93c-4.79 1.55-11.26 3.94-11.26 2.82c0-1.13 4.19-3.49 10.98-6.95c7.84-3.99 11.4-5.58 11.4-5.58l-1.41-9.57s-6.29-2.16-10.79-3.85s-12.86-6.15-12.58-7.41c.28-1.27 7.6 1.41 12.25 2.82s13.66 4.08 13.66 4.08z\"/><path fill=\"#ed6c31\" d=\"M47.8 52.73s-5.21-5.07-6.62-6.48s-4.36-4.36-3.66-5.35s6.48 3.8 7.88 5.07c1.41 1.27 6.48 4.93 6.48 4.93l10.7-5.35s.14-4.79.28-7.18s0-6.76 1.13-6.76s1.55 6.05 1.69 8.17c.14 2.11.56 6.19.56 6.19l10.84 3.52s3.52-4.08 4.65-5.35s3.66-5.07 4.79-4.22c1.13.84-3.24 6.76-4.08 8.02c-.84 1.27-3.66 4.93-3.66 4.93l4.65 9.57s5.21-.14 8.17-.28s8.02 0 8.02.84s-4.32 2.02-8.26 2.44s-8.07.52-8.07.52l-1.64 9.57s1.92 2.53 4.69 5.02c2.47 2.22 4.46 4.88 3.89 5.73c-.56.84-4.55-2.02-6.38-3.71s-5.21-4.65-5.21-4.65L67.8 84.11v6.48c0 1.41-.56 7.18-1.97 6.76s-1.27-5.77-1.27-7.46c0-2.92-.01-6.61.05-6.15l-12.29-3s-3.05 2.67-4.46 4.22s-5.26 5.35-6.24 4.22s2.25-4.5 3.66-6.05s4.79-4.93 4.79-4.93l-5.49-9.15s-5.35.14-7.04.14s-7.74.56-7.74-1.13s5.35-1.69 7.88-1.83s8.63-.52 8.63-.52z\"/><path fill=\"#ed6c31\" d=\"M44.99 54c-2.92 5.29-5.02 23.37 9.06 30.27s27.26-1.55 31.07-12.67s-2.67-22.52-13.37-26.89S49.49 45.83 44.99 54\"/><path fill=\"#f2a05b\" d=\"M58.08 49.21C51.1 51.37 44.8 61.27 49.96 72.2c4.45 9.43 15.2 11.45 23.46 6.01c8.37-5.52 9.53-15.3 4.6-22.62c-4.92-7.32-12.2-8.77-19.94-6.38\"/><path fill=\"#fccd87\" d=\"M54.83 52.6c-1.89 2.01-2.36 4.73-1.04 6.23s4.9.8 6.5-1.41s1.6-4.63.38-5.83c-1.57-1.55-4.33-.59-5.84 1.01m8.08-1.61c-.51 1.27-.94 4.41 1.6 5.26c2.4.8 3.43-.66 4.22-2.11c.84-1.53.66-4.08-1.13-4.83c-2.32-.99-4.12.28-4.69 1.68m6.43 3.06c-.67.99-1.31 4.08 1.78 4.69c3.25.64 4.13-3.47 2.67-4.97c-1.18-1.23-3.37-1.32-4.45.28m5.4 3.94c-.62.55-1.31 2.39.19 3.47s2.77.23 3.24-.7c.27-.55.47-1.69-.38-2.53c-.84-.85-2.21-.99-3.05-.24m-14.56.62c-.86 1.97-.43 4.44 1.67 5.08c2.43.74 4.4-.69 4.45-4c.02-1.25-.76-2.57-2.63-2.91c-1.88-.34-3.05.81-3.49 1.83m-2.24 4.22c-1.61-.14-2.86 1.59-2.86 3.14c0 1.54 1.2 3.17 2.65 3.14c2.08-.05 3.12-1.29 3.07-3.34c-.05-1.85-1.09-2.79-2.86-2.94m-5.68-3.67c-1.69-.05-3.38 1.36-3.33 4.18s1.27 4.18 2.82 4.08c1.55-.09 3.28-1.31 3.47-4.32c.19-3-1.41-3.89-2.96-3.94m-1 9.56c-1.75 1.42-.59 3.9.39 5.24c.98 1.33 3 2.62 4.58.74c1.57-1.88.39-4.2-.44-5.24c-.84-1.04-2.47-2.42-4.53-.74\"/><path fill=\"#fccd87\" d=\"M56.44 76.66c.35 1.71 1.5 2.39 3.1 2.35s2.49-1.74 2.44-2.91s-1.03-2.55-2.72-2.67c-1.98-.14-3.2 1.4-2.82 3.23\"/>"],
  flor: ["20.75 3.46 86.1 122.84", "xMidYMax meet", "<path fill=\"#7cb342\" d=\"M65.33 114.77c-3.62-.34-9.05-.1-14.82-3.67c-13.73-8.48-21.79-28.39-27.42-40.59c-1.14-2.48-.15-2.91 1.61-2.43c2.95.8 8.1 4.02 9.01 4.64c23.46 15.89 38.21 31.15 39.94 36.49c1.84 5.63-6.09 5.77-8.32 5.56\"/><defs><path id=\"f-flor-SVGcbtIObRi\" d=\"M65.33 114.77c-3.62-.34-9.05-.1-14.82-3.67c-13.73-8.48-21.79-28.39-27.42-40.59c-1.14-2.48-.15-2.91 1.61-2.43c2.95.8 8.1 4.02 9.01 4.64c23.46 15.89 38.21 31.15 39.94 36.49c1.84 5.63-6.09 5.77-8.32 5.56\"/></defs><clipPath id=\"f-flor-SVGbnzuXd8r\"><use href=\"#f-flor-SVGcbtIObRi\"/></clipPath><path fill=\"#bdcf46\" d=\"M77.22 116.12c0-13.6-6.92-17.32-6.92-17.32c-22.28-27.22-48.5-35.38-48.5-35.38l-.25 5.44c5.71.21 35.37 26.97 43.48 38.33c3.15 4.41 3.75 7.5 3.75 7.5z\" clip-path=\"url(#f-flor-SVGbnzuXd8r)\"/><path fill=\"#eb4e9d\" d=\"M44.34 24.64c.6-3.94 6.74-18.47 16.12-19.07c6.44-.42 13.98 5.47 15.88 14.56c1.83 8.77 4.26 17.9.08 26.15c-3.48 6.86-11.37 14.96-19.78 9.94c-9.44-5.63-14.13-19.84-12.3-31.58\"/><path fill=\"#f387ab\" d=\"M50.52 24.5c.38-2.48 4.24-11.6 10.13-11.99c4.05-.26 8.79 3.43 9.98 9.16c1.15 5.52 2.67 11.26.05 16.44c-2.19 4.32-7.16 9.41-12.44 6.26c-5.93-3.55-8.86-12.49-7.72-19.87\"/><path fill=\"#7cb342\" d=\"M68.22 111.32c-.12.44-.28.87-.45 1.29c-.31.78-.62 1.56-.95 2.34c-.28.64-.56 1.43-1.29 1.7c-.91.35-2.05.19-2.96-.08c-3.78-1.11-2.45-4.65-1.84-7.4c1.22-5.54 2.38-11.15 2.78-16.81c.41-5.84.02-11.7.02-17.55c0-.11.01-2.49-.08-2.49h7.46v2.74c0 4.24.01 8.47-.08 12.7c-.19 7.84-.34 15.95-2.61 23.56\"/><path fill=\"#7cb342\" d=\"M53.94 118.6c1.74-5.34 16.48-20.6 39.94-36.49c.91-.62 6.07-3.85 9.01-4.64c1.76-.48 2.76-.05 1.61 2.43c-5.63 12.2-13.69 32.11-27.42 40.59c-5.77 3.56-11.2 3.33-14.82 3.67c-2.22.2-10.15.06-8.32-5.56\"/><defs><path id=\"f-flor-SVGQyc1mCgd\" d=\"M53.94 118.6c1.74-5.34 16.48-20.6 39.94-36.49c.91-.62 6.07-3.85 9.01-4.64c1.76-.48 2.76-.05 1.61 2.43c-5.63 12.2-13.69 32.11-27.42 40.59c-5.77 3.56-11.2 3.33-14.82 3.67c-2.22.2-10.15.06-8.32-5.56\"/></defs><clipPath id=\"f-flor-SVG04yqHeTu\"><use href=\"#f-flor-SVGQyc1mCgd\"/></clipPath><path fill=\"#bdcf46\" d=\"M58.82 124.07s.6-3.09 3.75-7.5c8.1-11.36 37.77-38.12 43.48-38.33l-.25-5.44s-26.22 8.16-48.5 35.38c0 0-6.92 3.71-6.92 17.32z\" clip-path=\"url(#f-flor-SVG04yqHeTu)\"/><path fill=\"#ea4e9c\" d=\"M75.62 12.39c2.49-2.55 7.2-6.78 12.1-1.85c-1.6-2.43-3.16-4.05-4.5-5.02c-2.04-1.49-4.27-1.74-6.4-.31c-9.75 6.54-16.44 24.38-18.1 40.3c-.05.49-.1 1.62-.1 3.18c.79-6.08 2.19-11.22 2.65-12.59c3.23-9.51 9.38-18.61 14.35-23.71\"/><path fill=\"#f387ab\" d=\"M96.85 43.02c-1.58-16.83-5.44-26.85-9.14-32.48c-4.9-4.93-9.61-.7-12.1 1.85c-4.8 4.93-10.71 13.63-14.01 22.81c-5.52-7.93-12.86-16.41-19.29-17.83c-2.35-.52-5.16-1.03-7.91 3.14c-1 1.51-2.04 3.82-2.82 7.02c-.6 5.87-.55 13.34.69 22.75c1.13 8.6 3.69 13.74 4.58 15.53c6.37 12.92 19.59 14.16 21.96 14.16C70 81.32 77.46 77.9 77.57 77.85h.02c2.31-.53 14.92-4.67 18.26-18.69c.45-1.92 1.81-7.51 1-16.14\"/><path fill=\"#ea4e9c\" d=\"M42.31 17.37c10.74 2.36 24.05 24.46 27.11 30.77c.27.56.98 2.56 1.69 5.3c-.83-4.38-1.88-7.8-2.22-8.73c-3.07-8.24-14.54-31.55-25.49-35.75c-2.4-.92-4.52-.18-6.17 1.73c-2.19 2.52-4.71 7.75-5.65 16.84c.78-3.2 1.82-5.51 2.82-7.02c2.75-4.17 5.56-3.65 7.91-3.14\"/>"],
  caixa: ["0 0 100 70", "none", "<rect x=\"2\" y=\"4\" width=\"96\" height=\"64\" rx=\"4\" fill=\"#b8763f\"/><rect x=\"10\" y=\"12\" width=\"80\" height=\"48\" rx=\"2\" fill=\"#dc9d5b\"/><path d=\"M10 28H90M10 44H90\" stroke=\"#c4834a\" stroke-width=\"2.4\"/><path d=\"M14 56 L86 16\" stroke=\"#b8763f\" stroke-width=\"8\" stroke-linecap=\"round\"/><path d=\"M14 56 L86 16\" stroke=\"#cf8f50\" stroke-width=\"3.5\" stroke-linecap=\"round\"/><rect x=\"2\" y=\"4\" width=\"96\" height=\"5\" rx=\"2.5\" fill=\"#e6b27a\"/><circle cx=\"6\" cy=\"13\" r=\"2.2\" fill=\"#7d4a22\"/><circle cx=\"94\" cy=\"13\" r=\"2.2\" fill=\"#7d4a22\"/><circle cx=\"6\" cy=\"63\" r=\"2.2\" fill=\"#7d4a22\"/><circle cx=\"94\" cy=\"63\" r=\"2.2\" fill=\"#7d4a22\"/>"],
  cubo: ["0 0 80 60", "none", "<rect x=\"2\" y=\"4\" width=\"76\" height=\"54\" rx=\"6\" fill=\"#9aa7b6\"/><rect x=\"2\" y=\"4\" width=\"76\" height=\"46\" rx=\"6\" fill=\"#c9d3de\"/><rect x=\"11\" y=\"12\" width=\"58\" height=\"30\" rx=\"4\" fill=\"#e6ecf2\"/><circle cx=\"40\" cy=\"27\" r=\"9\" fill=\"#f2b33d\"/><circle cx=\"37\" cy=\"24\" r=\"3\" fill=\"#fff3d0\"/>"],
  bola: ["2.2 2.2 55.6 55.6", "xMidYMax meet", "<circle cx=\"30\" cy=\"30\" r=\"27\" fill=\"#e0563f\"/><path d=\"M30 3a27 27 0 0 1 0 54a21 27 0 0 0 0-54\" fill=\"#c4432f\"/><ellipse cx=\"21\" cy=\"17\" rx=\"8\" ry=\"5\" fill=\"#f59a85\" transform=\"rotate(-30 21 17)\"/>"],
  portalA: ["0 0 30 70", "none", "<ellipse cx=\"15\" cy=\"35\" rx=\"13\" ry=\"32\" fill=\"#4f9be6\"/><ellipse cx=\"15\" cy=\"35\" rx=\"8.5\" ry=\"26\" fill=\"#cfe7fb\"/><ellipse cx=\"13\" cy=\"33\" rx=\"3\" ry=\"15\" fill=\"#ffffff\" opacity=\".8\"/>"],
  portalB: ["0 0 30 70", "none", "<ellipse cx=\"15\" cy=\"35\" rx=\"13\" ry=\"32\" fill=\"#f29a3a\"/><ellipse cx=\"15\" cy=\"35\" rx=\"8.5\" ry=\"26\" fill=\"#fde4c6\"/><ellipse cx=\"13\" cy=\"33\" rx=\"3\" ry=\"15\" fill=\"#ffffff\" opacity=\".8\"/>"]
};
/* os animais aparecem maiores que a caixa lógica (ancorados pela base, no centro), para serem legíveis */
const FIG_ZOOM = { pombo: 1.35, pomboBica: 1.35, pomboDorme: 1.35, corvo: 1.45, rato: 1.45, ratoSobe: 1.35, macaco: 1.4, chimpa: 1.6, orang: 1.5, humano: 1.2,
  cao: 1.35, gato: 1.3, esquilo: 1.3, abelha: 1.35, banana: 1.7, florA: 1.2, flor: 1.2, brilho: 1.2 };
if (!document.getElementById('figsheet')) document.body.insertAdjacentHTML('afterbegin', `<svg id="figsheet" aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;overflow:hidden">${Object.entries(FIGURAS).map(([k, [vb, par, b]]) => `<symbol id="fg-${k}" viewBox="${vb}" preserveAspectRatio="${par}" overflow="visible">${b}</symbol>`).join('')}</svg>`);

/* ====================== minijogos de procedimento ======================
   Cada procedimento tem três níveis: dois treinos (um repertório cada) e o teste,
   em que a situação exige combinar os repertórios. O leitor arrasta os materiais
   com o mouse ou o dedo. Palco em unidades de pixel: 128 × 80, piso em y = 72. */
const GW = 128, GH = 80, FL = 72;
/* Prancha: as cores pensadas para o fundo escuro viram tinta sobre papel. PLATE vale para
   formas; PTXT, para textos (fill: em style). Os alvos não repetem chaves, então reaplicar é inócuo. */
const PLATE = {
  '#0e1030': '#f4efe3', '#161a44': '#e8e0ce', '#2b2e55': '#ddd0b4', '#4a4f86': '#8a7b62', '#23264a': '#d4c8ae', '#07081a': '#2b2b33',
  '#9aa0c8': '#6b7282', '#c0c6e8': '#8a92a3', '#5d6296': '#9098a8', '#7fd3ee': '#5fa3c9', '#3987e5': '#3f78b5', '#1d3f8a': '#b8d4e4',
  '#f5cf3b': '#e0aa2e', '#c98500': '#b07a14', '#e8442e': '#c8553d', '#ff4b4b': '#d0473a', '#e45a93': '#c4577f', '#9b2d5d': '#8d3456',
  '#6e4321': '#7a5232', '#c98a4b': '#c99a64', '#8a5a34': '#8c6440', '#3bb36a': '#4f9a63', '#1f7a45': '#3d7a4e', '#5fcf7a': '#5aa86c',
  '#f1efe6': '#fffdf8', '#ece6d6': '#fffdf7', '#e2c48a': '#dcc391', '#b8955a': '#b08d55', '#3a2a1c': '#c9ad84', '#4a3626': '#b8996c',
  '#2a2440': '#eee8de', '#332c4e': '#e0d8ca', '#33416e': '#c9d6e3', '#efe7cf': '#fffdf6', '#1d1a12': '#2b2b34', '#3e4682': '#4f5b8f',
  '#6f7bb8': '#7c88bd', '#f2762e': '#d9772f', '#f09ab8': '#e29aa8', '#3a2a5e': '#5b4a86', '#1b3a2a': '#dfe8d8',
};
const PTXT = { '#ece6d6': '#2b2b33', '#9aa0c8': '#5c6272', '#c0c6e8': '#4a5060', '#f5cf3b': '#8f6208', '#07081a': '#2b2b32', '#c98500': '#8f6209',
  '#e8442e': '#b0402b', '#d55181': '#b03d6a', '#2f8fd0': '#2a6fa8', '#7fd3ee': '#2a6fa9', '#3bb36a': '#3d7a4f', '#5fcf7a': '#3d7a50', '#f1efe6': '#2b2b31' };
const plate = s => String(s)
  .replace(/fill:(#[0-9a-fA-F]{6})/g, (m, c) => 'fill:' + (PTXT[c.toLowerCase()] || PLATE[c.toLowerCase()] || c))
  .replace(/#[0-9a-fA-F]{6}\b/g, c => PLATE[c.toLowerCase()] || c)
  .replace(/([\d.]+)px var\(--vt\),monospace/g, (m, n) => `${+(n * .74).toFixed(2)}px var(--serif)`);
const PC = c => plate(ART_PAL[c] || c);
const wait = ms => new Promise(r => setTimeout(r, ms));
function sprInner(k, flip) {
  const [w, h] = sprDim(k), z = FIG_ZOOM[k] || 1, u = `<use href="#fg-${k}" x="${+(-w * (z - 1) / 2).toFixed(2)}" y="${+(-h * (z - 1)).toFixed(2)}" width="${+(w * z).toFixed(2)}" height="${+(h * z).toFixed(2)}"/>`;
  return flip ? `<g transform="translate(${w} 0) scale(-1 1)">${u}</g>` : u;
}
const sprDim = k => SPRDIM[k];
function entSize(e) { if (e.spr) { const [w, h] = sprDim(e.spr); e.w = w * (e.s || 1); e.h = h * (e.s || 1); } return e; }
/* objetos pequenos recebem desenho próprio (pelotas, fruta, botão, pedra) no lugar do retângulo */
const FIG = {
  pel: e => { const r = Math.min(e.h * .46, e.w * .22); return [[.24, .64], [.52, .6], [.78, .66], [.4, .26], [.66, .28]].map(([x, y]) => `<circle cx="${(e.w * x).toFixed(2)}" cy="${(e.h * y).toFixed(2)}" r="${r.toFixed(2)}" fill="#d99a3a" stroke="#7a4e1c" stroke-width=".22"/>`).join(''); },
  fr: e => `<circle cx="${e.w / 2}" cy="${e.h / 2 + .3}" r="${Math.min(e.w, e.h) / 2}" fill="#c8553d" stroke="#2b2b33" stroke-width=".3"/><path d="M${e.w / 2} ${.6} q1.2 -1 2.2 -.4 q-1 .9 -2.2 .4" fill="#4f9a63" stroke="#2b2b33" stroke-width=".15"/><circle cx="${e.w / 2 - .9}" cy="${e.h / 2 - .4}" r=".55" fill="#fff" opacity=".6"/>`,
  meat: e => `<rect width="${e.w}" height="${e.h}" rx="${e.h / 2}" fill="#b84a3c" stroke="#2b2b33" stroke-width=".25"/><path d="M${e.w * .25} ${e.h * .5}H${e.w * .7}" stroke="#e8a59a" stroke-width=".35" stroke-linecap="round"/>`,
  key: e => `<circle cx="${e.w / 2}" cy="${e.h / 2}" r="${e.w / 2}" fill="#8a92a3" stroke="#2b2b33" stroke-width=".3"/><circle cx="${e.w / 2}" cy="${e.h / 2}" r="${e.w / 2 - 1}" fill="#c8553d"/><circle cx="${e.w / 2 - .5}" cy="${e.h / 2 - .5}" r=".5" fill="#fff" opacity=".6"/>`,
  stone: e => `<path d="M.4 ${e.h * .55} L${e.w * .2} ${e.h * .1} L${e.w * .7} 0 L${e.w} ${e.h * .4} L${e.w * .85} ${e.h} L${e.w * .15} ${e.h} Z" fill="#a49d8f" stroke="#2b2b33" stroke-width=".3" stroke-linejoin="round"/><path d="M${e.w * .3} ${e.h * .35} l.8 -.4" stroke="#fff" stroke-width=".3" opacity=".6"/>`,
};
const FIG_ID = { cer: 'pel', food: 'pel', fr: 'fr', meat: 'meat', key: 'key', stone: 'stone' };
function entInner(e) {
  let g = '';
  if (e.spr) g = `<g transform="scale(${e.s || 1})">${sprInner(e.spr, e.flip)}</g>`;
  else if (FIG_ID[e.id] && !e.svg && e.fill) g = FIG[FIG_ID[e.id]](e);
  else if (e.svg) g = plate(typeof e.svg === 'function' ? e.svg(e) : e.svg);
  else if (e.path != null) g = `<path d="${e.path}" fill="none" stroke="${PC(e.stroke || 'r')}" stroke-width="${e.sw || 1.2}" stroke-linecap="round" stroke-linejoin="round"/>`;
  else g = `<rect width="${e.w}" height="${e.h}" fill="${PC(e.fill || 'g')}"${e.stroke ? ` stroke="${PC(e.stroke)}" stroke-width=".6"` : e.op ? '' : ' stroke="#000" stroke-width=".3" stroke-opacity=".2"'}${e.op ? ` fill-opacity="${e.op}"` : ''}/>`;
  if (e.label) g += `<text x="${e.w / 2}" y="${e.h + 5}" text-anchor="middle" class="glab">${e.label}</text>`;
  if (e.rot != null) g = `<g class="grot" style="transform-origin:${e.ox ?? e.w / 2}px ${e.oy ?? e.h / 2}px;transform:rotate(${e.rot}deg)">${g}</g>`;
  return g;
}
const entTf = e => `transform:translate(${e.x}px,${e.y}px);opacity:${e.o == null ? 1 : e.o}`;
function entSvg(e) {
  return `<g class="ge${e.drag ? ' gdrag' : ''}${e.dig ? ' gdig' : ''}${e.tap ? ' gtap' : ''}" data-id="${e.id}" style="${entTf(e)}">${entInner(e)}${e.drag || e.tap ? `<rect class="ghit" x="-3" y="-3" width="${e.w + 6}" height="${e.h + 6}"/>` : ''}</g>`;
}
const BGBASE = `<rect width="128" height="80" fill="#0e1030"/><path d="M0 8H128M0 16H128M0 24H128M0 32H128M0 40H128M0 48H128M0 56H128M0 64H128M8 0V72M16 0V72M24 0V72M32 0V72M40 0V72M48 0V72M56 0V72M64 0V72M72 0V72M80 0V72M88 0V72M96 0V72M104 0V72M112 0V72M120 0V72" stroke="#161a44" stroke-width=".25"/><rect y="72" width="128" height="8" fill="#2b2e55"/><path d="M0 72.3H128" stroke="#4a4f86" stroke-width=".6"/><path d="M0 75H128M0 78H128" stroke="#4a4f86" stroke-width=".15" opacity=".5"/>`;
const spot = (x, w) => `<rect x="${x}" y="62" width="${w}" height="10" fill="#3bb36a" opacity=".1"/><path d="M${x} 72.3H${x + w}" stroke="#3bb36a" stroke-width="1.4"/><path d="M${x} 63V72M${x + w} 63V72" stroke="#3bb36a" stroke-width=".35" stroke-dasharray="1 1"/>`;
const fio = (x, y0, y1) => `<path d="M${x + .3} ${y0}V${y1}" stroke="#9aa0c8" stroke-width=".45"/>`;
const E = (id, o) => entSize(Object.assign({ id, x: 0, y: 0, w: 8, h: 8 }, o));
const sit = (e, top = FL) => (e.y = top - e.h, e);

/* ---------- definições dos procedimentos ---------- */
const birdPeck = async (G, b, t, txt) => {
  for (let i = 0; i < 2; i++) { G.set(b, { spr: 'pomboBica' }); await wait(160); G.set(b, { spr: 'pombo' }); await wait(120); }
  G.set(b, { spr: 'pomboBica' }); if (t) G.anim(t, { o: 0 }, 300); G.pop(G.E[b].x + G.E[b].w, G.E[b].y - 2, txt || '+1'); G.win();
};
const reach = (G, e, t, d = 9) => Math.abs(G.cx(e) - G.cx(G.E[t])) < d;

const PROCS = [
 { k: 'caixa', task: 'Deslocamento de caixa', nome: 'Caixa e banana', sp: 'pombo', rep: ['Empurrar a caixa até o alvo', 'Subir e bicar'], lv: [
  () => ({ hint: 'Arraste a caixa até a marca verde.', bg: BGBASE + spot(86, 20),
    E: [sit(E('bird', { spr: 'pombo', x: 6 })), sit(E('box', { spr: 'caixa', s: 2, x: 28, drag: 'x', solid: 1 }))], sol: { box: { x: 86 }, bird: { x: 70 } },
    drop(e, G) { if (e.id === 'box' && Math.abs(G.cx(e) - 96) < 5) { G.anim('bird', { x: e.x - 13 }, 500).then(() => { G.pop(e.x + 10, e.y - 4, '+1'); G.win(); }); } } }),
  () => ({ hint: 'Arraste o pombo até a banana.', bg: BGBASE + fio(89, 0, 40),
    E: [sit(E('box', { spr: 'caixa', s: 2, x: 78, solid: 1 })), E('ban', { spr: 'banana', x: 85, y: 40 }), sit(E('bird', { spr: 'pombo', x: 14, drag: 'xy', fall: 1 }))],
    sol: { bird: { x: 82, y: 49 }, ban: { o: 0 } },
    drop(e, G) { if (e.id !== 'bird') return; if (e.on === 'box' && reach(G, e, 'ban')) birdPeck(G, 'bird', 'ban'); else if (reach(G, e, 'ban')) G.say('Alto demais: falta um apoio.'); } }),
  () => ({ hint: 'A banana está no alto e não há marca no chão. Resolva.', bg: BGBASE + fio(99, 0, 40),
    E: [sit(E('box', { spr: 'caixa', s: 2, x: 22, drag: 'x', solid: 1 })), E('ban', { spr: 'banana', x: 95, y: 40 }), sit(E('bird', { spr: 'pombo', x: 52, drag: 'xy', fall: 1 }))],
    sol: { box: { x: 88 }, bird: { x: 92, y: 49 }, ban: { o: 0 } },
    drop(e, G) { const b = G.E.bird; if (b.on === 'box' && reach(G, b, 'ban')) birdPeck(G, 'bird', 'ban'); else if (e.id === 'bird' && reach(G, b, 'ban')) G.say('Alto demais: falta um apoio.'); } }),
 ] },
 { k: 'ferramenta', task: 'Uso de ferramenta', nome: 'Placa fora de alcance', sp: 'pombo', rep: ['Empurrar a caixa', 'Bicar a placa'], lv: [
  () => ({ hint: 'Arraste a caixa até a marca verde.', bg: BGBASE + spot(70, 26),
    E: [sit(E('bird', { spr: 'pombo', x: 4 })), sit(E('box', { w: 26, h: 8, fill: 'B', stroke: 'b', x: 22, drag: 'x', solid: 1 }))], sol: { box: { x: 70 } },
    drop(e, G) { if (e.id === 'box' && Math.abs(G.cx(e) - 83) < 5) { G.pop(e.x + 13, e.y - 4, '+1'); G.win(); } } }),
  () => ({ hint: 'Arraste o pombo até a placa metálica.', bg: BGBASE + '<rect x="124" y="60" width="4" height="12" fill="#c0c6e8"/>',
    E: [sit(E('bird', { spr: 'pombo', x: 20, drag: 'xy', fall: 1 }))], sol: { bird: { x: 112 } },
    drop(e, G) { if (e.x + e.w >= 120 && e.y + e.h >= FL - 1) birdPeck(G, 'bird', null, '♪'); } }),
  () => ({ hint: 'Uma parede transparente separa o pombo da placa. Resolva.', bg: BGBASE + '<rect x="124" y="60" width="4" height="12" fill="#c0c6e8"/><rect x="98" y="0" width="2" height="62" fill="#7fd3ee" opacity=".55"/>',
    E: [sit(E('box', { w: 26, h: 8, fill: 'B', stroke: 'b', x: 26, drag: 'x', solid: 1, b: [0, 124] })), sit(E('bird', { spr: 'pombo', x: 6, drag: 'xy', fall: 1 }))],
    sol: { box: { x: 98 }, bird: { x: 85 } },
    move(e, G, x, y) { if (e.id === 'bird') x = Math.min(x, 98 - e.w); return [x, y]; },
    drop(e, G) { const b = G.E.bird, bx = G.E.box; const near = b.on === 'box' || b.x + b.w >= bx.x - 3;
      if (near && bx.x >= 97) birdPeck(G, 'bird', null, '♪'); else if (e.id === 'bird' && near) G.say('O pombo bica a caixa, mas ela ainda não toca a placa.'); } }),
 ] },
 { k: 'obstaculo', task: 'Remoção de obstáculo', nome: 'Bloco na frente da chave', sp: 'pombo', rep: ['Empurrar o bloco', 'Bicar a chave'], lv: [
  () => ({ hint: 'Arraste o bloco até a marca verde.', bg: BGBASE + spot(68, 16),
    E: [sit(E('bird', { spr: 'pombo', x: 4 })), sit(E('blk', { w: 12, h: 12, fill: 'k', stroke: 'w', x: 24, drag: 'x' }))], sol: { blk: { x: 70 } },
    drop(e, G) { if (e.id === 'blk' && Math.abs(G.cx(e) - 76) < 5) { G.pop(e.x + 6, e.y - 4, '+1'); G.win(); } } }),
  () => ({ hint: 'Arraste o pombo até a chave vermelha.', bg: BGBASE + '<rect x="124" y="56" width="4" height="9" fill="#2b2e55"/>',
    E: [E('key', { w: 5, h: 5, fill: 'r', x: 121, y: 58 }), sit(E('bird', { spr: 'pombo', x: 16, drag: 'xy', fall: 1 }))], sol: { bird: { x: 108 } },
    drop(e, G) { if (e.x + e.w >= 116 && e.y + e.h >= FL - 1) birdPeck(G, 'bird', null, '+1'); } }),
  () => ({ hint: 'Um bloco branco cobre a chave. Resolva.', bg: BGBASE + '<rect x="124" y="56" width="4" height="9" fill="#2b2e55"/>',
    E: [E('key', { w: 5, h: 5, fill: 'r', x: 121, y: 58 }), sit(E('blk', { w: 12, h: 12, fill: 'w', stroke: 'g', x: 106, drag: 'x', solid: 1, b: [0, 124] })), sit(E('bird', { spr: 'pombo', x: 10, drag: 'xy', fall: 1 }))],
    sol: { blk: { x: 46 }, bird: { x: 108 } },
    move(e, G, x, y) { const k = G.E.blk, b = G.E.bird, low = b.y + b.h > FL - 12;
      if (e.id === 'bird' && y + e.h > FL - 12 && k.x > 96 && k.x > G.cx(e) - 4) x = Math.min(x, k.x - e.w);
      if (e.id === 'blk' && low) { if (G.cx(b) > e.x + 6) x = Math.min(x, b.x - e.w); else x = Math.max(x, b.x + b.w); } return [x, y]; },
    drop(e, G) { const b = G.E.bird; if (b.x + b.w >= 116 && b.y + b.h >= FL - 1) birdPeck(G, 'bird', null, '+1'); else if (e.id === 'bird' && (b.on === 'blk' || b.x + b.w >= G.E.blk.x - 1) && G.E.blk.x > 96) G.say('O bloco impede o acesso à chave.'); } }),
 ] },
 { k: 'cavar', task: 'Cavar e escalar', nome: 'Cavar e escalar', sp: 'rato', rep: ['Cavar a maravalha', 'Subir as escadas'], lv: [
  () => { const t = tiles(50, 78); return { hint: 'Esfregue a maravalha para encontrar o cereal.', bg: BGBASE,
    E: [sit(E('rat', { spr: 'rato', x: 6 })), E('cer', { w: 5, h: 3, fill: 'y', x: 62, y: 69 }), ...t], sol: Object.fromEntries(t.map(x => [x.id, { o: 0 }]).concat([['rat', { x: 46 }]])),
    dig(G) { if (G.clear(56, 70)) { G.anim('rat', { x: 47 }, 500).then(() => { G.anim('cer', { o: 0 }, 250); G.pop(64, 60, '+1'); G.win(); }); } } }; },
  () => ({ hint: 'Arraste o rato até o cereal no alto.', bg: BGBASE + `<g transform="translate(88 42) scale(2)">${sprInner('escada')}</g>`,
    E: [E('plat', { w: 30, h: 3, fill: 'G', x: 98, y: 40, solid: 1 }), E('cer', { w: 5, h: 3, fill: 'y', x: 118, y: 37 }), sit(E('rat', { spr: 'rato', x: 10, drag: 'xy', fall: 1 }))],
    sol: { rat: { x: 104, y: 32 }, cer: { o: 0 } },
    drop(e, G) { if (e.id === 'rat' && e.on === 'plat') G.anim('cer', { o: 0 }, 300).then(() => { G.pop(116, 30, '+1'); G.win(); }); } }),
  () => { const t = tiles(52, 76); return { hint: 'Uma barreira transparente separa o rato do cereal. Resolva.', bg: BGBASE + `<rect x="62" y="0" width="2" height="62" fill="#7fd3ee" opacity=".55"/><g transform="translate(88 42) scale(2)">${sprInner('escada')}</g>`,
    E: [E('plat', { w: 30, h: 3, fill: 'G', x: 98, y: 40, solid: 1 }), E('cer', { w: 5, h: 3, fill: 'y', x: 118, y: 37 }), ...t, sit(E('rat', { spr: 'rato', x: 8, drag: 'xy', fall: 1 }))],
    sol: Object.fromEntries(t.filter(x => x.x >= 56 && x.x < 70).map(x => [x.id, { o: 0 }]).concat([['rat', { x: 104, y: 32 }], ['cer', { o: 0 }]])),
    drop(e, G) { if (e.id !== 'rat') return; if (G.cx(e) > 63 && !G.clear(56, 70)) { G.anim('rat', { x: 30, y: FL - e.h }, 400); e.on = null; G.say('A barreira é transparente, mas não deixa passar. E por baixo da maravalha?'); return; }
      if (e.on === 'plat') G.anim('cer', { o: 0 }, 300).then(() => { G.pop(116, 30, '+1'); G.win(); }); } }; },
 ] },
 { k: 'encaixe', task: 'Encaixe de ferramentas', nome: 'Varetas encaixáveis', sp: 'macaco', rep: ['Encaixar as peças', 'Puxar com a vareta'], lv: [
  () => ({ hint: 'Encaixe uma vareta na outra.', bg: grade(),
    E: [sit(E('mac', { spr: 'macaco', x: 4 })), E('pa', { w: 28, h: 2, fill: 'b', x: 30, y: 40, drag: 'xy', svg: vara }), E('pb', { w: 26, h: 2, fill: 'b', x: 74, y: 56, drag: 'xy', svg: vara })],
    sol: { pb: { x: 58, y: 40 } }, drop(e, G) { if (G.join()) G.win(); } }),
  () => ({ hint: 'Use a vareta longa para puxar a banana.', bg: grade(),
    E: [sit(E('mac', { spr: 'macaco', x: 4 })), E('ban', { spr: 'banana', x: 80, y: 67 }), E('pa', { w: 54, h: 2, fill: 'b', x: 30, y: 40, drag: 'xy', svg: vara })],
    sol: { pa: { x: 30, y: 69 } }, drop(e, G) { G.puxar(e); } }),
  () => ({ hint: 'Duas varetas curtas e a banana fora de alcance. Resolva.', bg: grade(),
    E: [sit(E('mac', { spr: 'macaco', x: 4 })), E('ban', { spr: 'banana', x: 80, y: 67 }), E('pa', { w: 28, h: 2, fill: 'b', x: 28, y: 36, drag: 'xy', svg: vara }), E('pb', { w: 26, h: 2, fill: 'b', x: 48, y: 52, drag: 'xy', svg: vara })],
    sol: { pa: { x: 30, y: 69 }, pb: { x: 58, y: 69 } }, drop(e, G) { if (G.join()) { G.say('Encaixou. Agora use a vareta.'); return; } G.puxar(e); } }),
 ] },
 { k: 'meta', task: 'Metaferramentas', nome: 'Ferramenta para ferramenta', sp: 'corvo', rep: ['Puxar o barbante', 'Usar uma vareta para obter outra'], lv: [
  () => ({ hint: 'Puxe a vareta pendurada até o poleiro.', bg: metaBg(false),
    E: [E('cor', { spr: 'corvo', x: 6, y: 32 }), E('cord', { path: 'M48 43 L48 56', stroke: '#9aa0c8', sw: .6 }), E('st', { w: 2, h: 12, fill: 'B', x: 47, y: 56, drag: 'y', b: [0, 128, 28, 56] })],
    sol: { st: { y: 28 }, cord: { o: 0 } }, move(e, G, x, y) { if (e.id === 'st') G.set('cord', { path: `M48 43 L48 ${Math.max(43, y)}` }); return [x, y]; },
    drop(e, G) { if (e.id === 'st' && e.y <= 32) { G.set('cord', { o: 0 }); G.pop(50, 24, '+1'); G.win(); } } }),
  () => ({ hint: 'Use a vareta curta para tirar a longa da caixa; com a longa, alcance a carne.', bg: metaBg(true),
    E: [E('cor', { spr: 'corvo', x: 6, y: 32 }), E('lg', { w: 22, h: 2, fill: 'B', x: 67, y: 64, rot: 0 }), E('meat', { w: 4, h: 3, fill: 'r', x: 111, y: 68 }), E('st', { w: 2, h: 12, fill: 'B', x: 34, y: 28, drag: 'xy' })],
    sol: { st: { x: 72, y: 50 }, lg: { x: 112, y: 40, rot: 90 }, meat: { y: 36 } }, drop(e, G) { G.meta(e); } }),
  () => ({ hint: 'A carne está no fundo do buraco. Resolva.', bg: metaBg(true),
    E: [E('cor', { spr: 'corvo', x: 6, y: 32 }), E('lg', { w: 22, h: 2, fill: 'B', x: 67, y: 64, rot: 0 }), E('meat', { w: 4, h: 3, fill: 'r', x: 111, y: 68 }), E('cord', { path: 'M48 43 L48 56', stroke: '#9aa0c8', sw: .6 }), E('st', { w: 2, h: 12, fill: 'B', x: 47, y: 56, drag: 'y', b: [0, 128, 28, 56] })],
    sol: { st: { x: 72, y: 50 }, cord: { o: 0 }, lg: { x: 112, y: 40, rot: 90 }, meat: { y: 36 } },
    move(e, G, x, y) { if (e.id === 'st' && e.drag === 'y') G.set('cord', { path: `M48 43 L48 ${Math.max(43, y)}` }); return [x, y]; },
    drop(e, G) { if (e.id === 'st' && e.drag === 'y') { if (e.y <= 32) { G.set('cord', { o: 0 }); e.drag = 'xy'; G.redraw('st'); G.say('A vareta curta está livre.'); } return; } G.meta(e); } }),
 ] },
 { k: 'pedras', task: 'Plataformas e pedras', nome: 'Pedra no aparelho', sp: 'corvo', rep: ['Abrir a porta de pano', 'Soltar a pedra no tubo'], lv: [
  () => ({ hint: 'Puxe a argola para abrir a porta de pano.', bg: pedrasBg(),
    E: [sit(E('cor', { spr: 'corvo', x: 72 })), E('door', { w: 4, h: 16, fill: 'v', x: 58, y: 6 }), E('ring', { w: 4, h: 4, fill: 'y', x: 58, y: 24, drag: 'y', b: [0, 128, 24, 40] })],
    sol: { ring: { y: 38 }, door: { o: 0 } }, drop(e, G) { if (e.id === 'ring' && e.y >= 34) { G.anim('door', { o: 0 }, 300); G.pop(60, 20, '+1'); G.win(); } } }),
  () => ({ hint: 'Leve a pedra até o tubo do aparelho.', bg: pedrasBg(),
    E: [sit(E('cor', { spr: 'corvo', x: 72 })), E('food', { w: 5, h: 3, fill: 'y', x: 105, y: 64 }), sit(E('stone', { w: 4, h: 4, fill: 'G', stroke: 'k', x: 84, drag: 'xy' }))],
    sol: { stone: { x: 105, y: 52 }, food: { x: 118, y: 69 } }, drop(e, G) { G.pedra(e); } }),
  () => ({ hint: 'As pedras estão na outra gaiola, atrás da tela. Resolva.', bg: pedrasBg(true),
    E: [sit(E('cor', { spr: 'corvo', x: 72 })), E('food', { w: 5, h: 3, fill: 'y', x: 105, y: 64 }), E('door', { w: 4, h: 16, fill: 'v', x: 58, y: 6 }), E('ring', { w: 4, h: 4, fill: 'y', x: 58, y: 24, drag: 'y', b: [0, 128, 24, 40] }), E('stone', { w: 4, h: 4, fill: 'G', stroke: 'k', x: 22, y: 63, drag: 'xy' })],
    sol: { ring: { y: 38 }, door: { o: 0 }, stone: { x: 105, y: 52 }, food: { x: 118, y: 69 } },
    drop(e, G) { if (e.id === 'ring') { if (e.y >= 34 && G.E.door.o !== 0) { G.anim('door', { o: 0 }, 300); G.say('A porta está aberta.'); } return; }
      if (e.id === 'stone' && G.cx(e) > 58 && G.E.door.o !== 0) { G.anim('stone', { x: 22, y: 63 }, 400); G.say('A tela separa as gaiolas. Por onde a pedra passaria?'); return; } G.pedra(e); } }),
 ] },
 { k: 'nadar', task: 'Nadar para fugir', nome: 'Fuga da água', sp: 'rato', rep: ['Puxar a tampa', 'Mergulhar'], lv: [
  () => ({ hint: 'Leve o rato até o cano e puxe a tampa.', bg: aguaBg(),
    E: [E('lid', { w: 8, h: 3, fill: 'r', x: 36, y: 27 }), E('plat', { w: 26, h: 2, fill: 'G', x: 100, y: 8 }), E('rat', { spr: 'rato', x: 6, y: 20, drag: 'x', b: [0, 90] })],
    sol: { rat: { x: 26 }, plat: { y: 26 } }, drop(e, G) { if (e.id === 'rat' && G.cx(e) > 30 && G.cx(e) < 48) G.sino().then(() => G.win()); } }),
  () => ({ hint: 'Uma parede bloqueia a superfície. Leve o rato até a plataforma.', bg: aguaBg() + '<rect x="62" y="0" width="4" height="58" fill="#4a4f86"/>',
    E: [E('plat', { w: 26, h: 2, fill: 'G', x: 100, y: 26 }), E('rat', { spr: 'rato', x: 8, y: 20, drag: 'xy', b: [0, 114, 20, 64] })],
    sol: { rat: { x: 104, y: 18 } }, move(e, G, x, y) { if (y < 58 && x + e.w > 62 && x < 66) x = e.x + e.w <= 62 ? 62 - e.w : 66; return [x, y]; },
    drop(e, G) { if (G.cx(e) > 72) G.anim('rat', { x: 104, y: 18 }, 600).then(() => { G.pop(112, 12, '+1'); G.win(); }); } }),
  () => ({ hint: 'A tampa agora está no fundo do tanque. Resolva.', bg: aguaBg(),
    E: [E('lid', { w: 8, h: 3, fill: 'r', x: 36, y: 68 }), E('plat', { w: 26, h: 2, fill: 'G', x: 100, y: 8 }), E('rat', { spr: 'rato', x: 6, y: 20, drag: 'xy', b: [0, 114, 20, 64] })],
    sol: { rat: { x: 104, y: 18 }, plat: { y: 26 } },
    drop(e, G) { const up = G.E.plat.y > 20; if (!up && e.y > 54 && Math.abs(G.cx(e) - 40) < 12) { G.sino(); return; }
      if (!up && Math.abs(G.cx(e) - 40) < 12) { G.say('A tampa está no fundo.'); return; }
      if (G.cx(e) > 96) { if (up) G.anim('rat', { x: 104, y: 18 }, 400).then(() => { G.pop(112, 12, '+1'); G.win(); }); else G.say('A plataforma está alta demais.'); } } }),
 ] },
 { k: 'virtual', task: 'Ambiente virtual', nome: 'Laser e portais', sp: 'humano', rep: ['Redirecionar o laser com o cubo', 'Atravessar por portais'], lv: [
  () => ({ hint: 'Coloque o cubo no caminho do laser para acender o receptor.', bg: vBg(false),
    E: [E('beam', { path: '', stroke: '#ff4b4b' }), sit(E('cube', { spr: 'cubo', x: 22, drag: 'x', b: [10, 118] }))], sol: { cube: { x: 96 } },
    after(G) { G.laser(null, 100); }, onwin: 1 }),
  () => ({ hint: 'Arraste os dois portais para as marcas da parede.', bg: vBg(true, true),
    E: [sit(E('man', { spr: 'humano', x: 30 })), E('pa', { spr: 'portalA', x: 6, y: 4, drag: 'xy' }), E('pb', { spr: 'portalB', x: 14, y: 4, drag: 'xy' })],
    sol: { pa: { x: 57, y: 64 }, pb: { x: 66, y: 64 }, man: { x: 100 } }, drop(e, G) { if (G.portal(e) && !G.busy) { G.busy = 1; G.anim('man', { x: 50 }, 500).then(() => G.anim('man', { o: 0 }, 150)).then(() => { G.place('man', 70, G.E.man.y); return G.anim('man', { o: 1 }, 150); }).then(() => G.anim('man', { x: 104 }, 500)).then(() => { G.pop(110, 52, '+1'); G.win(); }); } } }),
  () => ({ hint: 'A parede bloqueia o laser e o receptor está do outro lado. Resolva.', bg: vBg(true, true),
    E: [E('beam', { path: '', stroke: '#ff4b4b' }), sit(E('cube', { spr: 'cubo', x: 72, drag: 'x', b: [68, 118] })), E('pa', { spr: 'portalA', x: 6, y: 4, drag: 'xy' }), E('pb', { spr: 'portalB', x: 14, y: 4, drag: 'xy' })],
    sol: { pa: { x: 57, y: 64 }, pb: { x: 66, y: 64 }, cube: { x: 96 } }, drop(e, G) { G.portal(e); }, after(G) { G.laser(60, 100); } }),
 ] },
 { k: 'bussola', task: 'Construção de bússola', nome: 'Bússola improvisada', sp: 'humano', top: 1, rep: ['Magnetizar a agulha', 'Fazer a agulha flutuar'], lv: [
  () => ({ hint: 'Esfregue a agulha no ímã: arraste uma sobre o outro.', bg: mesaBg(),
    E: [E('ima', { w: 12, h: 10, x: 50, y: 30, svg: ima }), E('ag', { w: 16, h: 2, x: 12, y: 60, drag: 'xy', svg: agulha, rot: 0 })],
    sol: { ag: { x: 48, y: 34, mag: 1 } }, drop(e, G) { if (e.id === 'ag' && G.over(e, G.E.ima, 2)) G.magnetiza().then(() => G.win()); } }),
  () => ({ hint: 'Ponha a rolha na água e a agulha sobre a rolha.', bg: mesaBg(true),
    E: [E('rol', { w: 10, h: 6, fill: 't', stroke: 'T', x: 30, y: 58, drag: 'xy' }), E('ag', { w: 16, h: 2, x: 12, y: 20, drag: 'xy', svg: agulha, rot: 0 })],
    sol: { rol: { x: 95, y: 37 }, ag: { x: 92, y: 39 } }, drop(e, G) { G.boia(e); if (G.flutua()) { G.pop(100, 18, '+1'); G.win(); } } }),
  () => ({ hint: 'Monte uma bússola e indique o norte.', bg: mesaBg(true),
    E: [E('ima', { w: 12, h: 10, x: 74, y: 22, drag: 'xy', svg: ima }), E('rol', { w: 10, h: 6, fill: 't', stroke: 'T', x: 30, y: 58, drag: 'xy' }), E('ag', { w: 16, h: 2, x: 12, y: 20, drag: 'xy', svg: agulha, rot: 0 }),
       ...['N', 'L', 'S', 'O'].map((c, i) => E('dir' + c, { w: 6, h: 6, x: [97, 119, 97, 75][i], y: [10, 37, 64, 37][i], o: 0, tap: 1, svg: `<rect width="6" height="6" fill="#0e1030" stroke="#f5cf3b" stroke-width=".5"/><text x="3" y="5" text-anchor="middle" class="glab" style="font-size:5px;fill:#f5cf3b">${c}</text>` }))],
    sol: { ima: { x: 14, y: 8 }, rol: { x: 95, y: 37 }, ag: { x: 92, y: 39, mag: 1, rot: -90 }, dirN: { o: 1 } },
    drop(e, G) { if (e.id === 'ag' && !e.mag && G.over(e, G.E.ima, 2)) { G.magnetiza(); return; } G.boia(e); G.norte(); },
    tap(e, G) { if (e.o === 0) return; if (e.id === 'dirN') { G.pop(100, 6, '+1'); G.win(); } else G.say('A agulha não aponta para essa direção.'); } }),
 ] },
 { k: 'cartas', task: 'Jogo de tabuleiro', nome: 'Cartas e problemas', sp: 'humano', rep: ['Usar o objeto na função de sempre', 'Usar o objeto em outra função'], lv: [
  () => cartas('Levar água até o jardim.', 1, ['balde']),
  () => cartas('Recolher a água que pinga do teto.', 1, ['chuva']),
  () => cartas('Um cano vaza água sobre uma obra de arte. Proteja a obra e leve a água embora.', 2, ['chuva', 'balde']),
 ] },
];
const PROC = Object.fromEntries(PROCS.map(p => [p.k, p]));
/* jogos fora dos 11 procedimentos (modos bônus) registram-se aqui */
const BGAMES = {};
const gdef = k => PROC[k] || BGAMES[k];
function nProcDone() { return PROCS.filter(p => ((S.games || {})[p.k] || {}).lv >= 2).length; }
const procOf = task => PROCS.find(p => p.task === task) || PROCS[0];

/* ---------- peças auxiliares de cenário ---------- */
const lasca = v => `<ellipse cx="2" cy="2.6" rx="${v ? 2.9 : 2.6}" ry="3.2" fill="${v ? '#e0c898' : '#d3b67f'}"/><path d="M.6 ${v ? 1.6 : 2.4} q.9 -1 2 -.2 q.6 .5 .2 1 M1.4 ${v ? 4 : 4.4} q1 .6 1.9 -.3" stroke="#a88650" stroke-width=".28" fill="none" stroke-linecap="round"/>`;
function tiles(x0, x1) { const out = []; let k = 0; for (let x = x0; x < x1; x += 4) for (let y = 62; y < 72; y += 5) out.push(E('t' + (k++), { w: 4, h: 5, x, y, svg: lasca(((x + y) / 4 | 0) % 2), dig: 1 })); return out; }
const grade = () => BGBASE + Array.from({ length: 6 }, (_, i) => `<rect x="${24 + i * 3}" y="30" width="1" height="42" fill="#5d6296"/>`).join('') + '<rect x="22" y="30" width="20" height="1" fill="#5d6296"/>';
const vara = e => `<rect width="${e.w}" height="2" fill="${PC('B')}"/><rect width="2" height="2" fill="${PC('b')}"/><rect x="${e.w - 2}" width="2" height="2" fill="${PC('b')}"/>`;
const metaBg = box => BGBASE + '<rect x="0" y="40" width="52" height="3" fill="#6e4321"/>' + (box ? '<rect x="66" y="58" width="24" height="14" fill="none" stroke="#9aa0c8" stroke-width=".6"/><path d="M70 58V72M74 58V72M78 58V72M82 58V72M86 58V72" stroke="#5d6296" stroke-width=".4"/><rect x="104" y="44" width="20" height="28" fill="#23264a" stroke="#9aa0c8" stroke-width=".6"/><rect x="110" y="44" width="6" height="28" fill="#0e1030"/>' : '');
const pedrasBg = box => BGBASE + Array.from({ length: 12 }, (_, i) => `<rect x="${59 + (i % 2)}" y="${22 + i * 4}" width="1" height="2" fill="#9aa0c8"/>`).join('') + '<rect x="58" y="0" width="4" height="6" fill="#4a4f86"/>'
  + '<rect x="96" y="56" width="24" height="16" fill="#23264a" stroke="#9aa0c8" stroke-width=".6"/><rect x="104" y="40" width="6" height="16" fill="#0e1030" stroke="#9aa0c8" stroke-width=".6"/>'
  + (box ? '<rect x="14" y="60" width="20" height="12" fill="#7fd3ee" opacity=".25" stroke="#7fd3ee" stroke-width=".5"/><rect x="18" y="67" width="4" height="4" fill="#4a4f86"/><rect x="27" y="67" width="4" height="4" fill="#4a4f86"/>' : '');
const aguaBg = () => '<rect width="128" height="80" fill="#0e1030"/><rect y="28" width="128" height="52" fill="#3987e5" opacity=".35"/><rect y="28" width="128" height=".6" fill="#7fd3ee"/><rect x="38" y="4" width="4" height="64" fill="#9aa0c8"/><rect x="35" y="2" width="10" height="4" fill="#f5cf3b"/>';
const vBg = (wall, slots) => BGBASE + '<rect x="0" y="64" width="6" height="8" fill="#9aa0c8"/><rect x="2" y="68" width="4" height="2" fill="#ff4b4b"/><rect x="94" y="0" width="12" height="4" fill="#4a4f86"/><rect x="98" y="3" width="4" height="2" fill="#2b2e55"/><rect x="124" y="50" width="4" height="22" fill="#23264a" stroke="#5d6296" stroke-width=".5"/>'
  + (wall ? '<rect x="60" y="0" width="6" height="72" fill="#c9cde6"/>' : '') + (slots ? '<rect x="56.5" y="63" width="4" height="9" fill="none" stroke="#7fd3ee" stroke-dasharray="1 1" stroke-width=".5"/><rect x="65.5" y="63" width="4" height="9" fill="none" stroke="#e45a93" stroke-dasharray="1 1" stroke-width=".5"/>' : '');
const mesaBg = bowl => '<rect width="128" height="80" fill="#3a2a1c"/><path d="M0 20H128M0 40H128M0 60H128" stroke="#4a3626" stroke-width=".6"/>' + (bowl ? '<circle cx="100" cy="40" r="17" fill="#c0c6e8"/><circle cx="100" cy="40" r="15" fill="#3987e5" opacity=".75"/>' : '');
const ima = '<path d="M0 0H4V6H8V0H12V10H0Z" fill="#e8442e"/><rect y="0" width="4" height="3" fill="#c0c6e8"/><rect x="8" y="0" width="4" height="3" fill="#c0c6e8"/>';
const agulha = e => `<rect width="16" height="2" fill="#c0c6e8"/>${e.mag ? '<rect x="12" width="4" height="2" fill="#e8442e"/>' : ''}`;
const CARTAS = {
  balde: ['BALDE', 'carregar água', '<path d="M9.5 3.4H16.5L15.6 9.6H10.4Z" fill="#6f7bb8"/><rect x="9" y="2.6" width="8" height="1" fill="#3e4682"/><path d="M10 3 Q13 -.4 16 3" fill="none" stroke="#3e4682" stroke-width=".5"/><rect x="11" y="5" width="1" height="3" fill="#9fb0f0"/>'],
  chuva: ['GUARDA-CHUVA', 'proteger da chuva', '<path d="M7 7.4 A6 5.4 0 0 1 19 7.4Z" fill="#e45a93"/><path d="M11 7.4 A2 5.4 0 0 1 15 7.4" fill="none" stroke="#9b2d5d" stroke-width=".4"/><rect x="12.7" y="7.4" width=".6" height="3" fill="#1d1a12"/><path d="M13 10.3 q0 1 -1.2 .9" stroke="#1d1a12" stroke-width=".6" fill="none"/>'],
  fita: ['FITA', 'colar e vedar', '<circle cx="12" cy="6" r="3.6" fill="#c8a24a"/><circle cx="12" cy="6" r="1.5" fill="#efe7cf"/><rect x="14.4" y="8.3" width="5" height="1.3" fill="#c8a24a"/>'],
  faca: ['FACA', 'cortar', '<rect x="6" y="5.2" width="6" height="2.2" fill="#6e4321"/><path d="M12 5.2H18.6L20.4 6.1L12 7.4Z" fill="#c0c6e8"/>'] };
function cartas(prob, nslot, sol) {
  const ks = ['balde', 'chuva', 'fita', 'faca'];
  const card = (k, i) => E('c_' + k, { w: 26, h: 18, x: 4 + i * 31, y: 58, drag: 'xy', key: k, svg: `<rect width="26" height="18" fill="#efe7cf" stroke="#1d1a12" stroke-width=".5"/>${CARTAS[k][2]}<text x="13" y="13.4" text-anchor="middle" style="font:800 2.8px system-ui,sans-serif;fill:#1d1a12;letter-spacing:.05px">${CARTAS[k][0]}</text><text x="13" y="16.4" text-anchor="middle" style="font:2.5px system-ui,sans-serif;fill:#5a4a2a">${CARTAS[k][1]}</text>` });
  const slotsX = nslot === 1 ? [51] : [36, 66];
  return { hint: nslot === 1 ? 'Arraste para a mesa a carta que resolve o problema.' : 'Arraste para a mesa as duas cartas que, juntas, resolvem o problema.',
    bg: '<rect width="128" height="80" fill="#1b3a2a"/>' + slotsX.map(x => `<rect x="${x}" y="30" width="26" height="18" fill="none" stroke="#f5cf3b" stroke-dasharray="1.5 1" stroke-width=".6"/>`).join(''),
    E: [E('prob', { w: 120, h: 22, x: 4, y: 3, svg: `<rect width="120" height="22" fill="#23264a" stroke="#e45a93" stroke-width=".6"/><foreignObject x="3" y="2" width="114" height="19"><div xmlns="http://www.w3.org/1999/xhtml" class="gprob">${prob}</div></foreignObject>` }), ...ks.map(card)],
    sol: Object.fromEntries(sol.map((k, i) => ['c_' + k, { x: slotsX[i], y: 30 }])),
    drop(e, G) { slotsX.forEach(sx => ks.forEach(k => { const c = G.E['c_' + k]; if (Math.abs(c.x - sx) < 12 && Math.abs(c.y - 30) < 12) G.place(c.id, sx, 30); }));
      const inS = ks.filter(k => { const c = G.E['c_' + k]; return c.y === 30 && slotsX.includes(c.x); });
      if (inS.length < nslot) return;
      if (inS.length === nslot && sol.every(k => inS.includes(k))) { G.pop(64, 26, '+1'); G.win(); }
      else G.say(nslot === 1 ? 'Essa carta não resolve. Tente outra.' : 'Essa combinação não resolve as duas partes do problema.'); } };
}

/* ---------- motor ---------- */
function gameApi(lvl, svg, onWin, onSay) {
  const G = { E: {}, lvl, done: false };
  lvl.E.forEach(e => (G.E[e.id] = e));
  const el = id => svg.querySelector(`.ge[data-id="${id}"]`);
  G.cx = e => e.x + e.w / 2;
  G.over = (a, b, p = 0) => a.x < b.x + b.w + p && a.x + a.w > b.x - p && a.y < b.y + b.h + p && a.y + a.h > b.y - p;
  G.redraw = id => { const n = el(id); if (n) n.outerHTML = entSvg(G.E[id]); };
  G.set = (id, p) => { Object.assign(G.E[id], p); entSize(G.E[id]); G.redraw(id); };
  G.place = (id, x, y) => { const e = G.E[id]; e.x = x; e.y = y; const n = el(id); if (n) n.style.transform = `translate(${x}px,${y}px)`; };
  G.anim = (id, p, ms = 500) => new Promise(res => { const e = G.E[id], n = el(id); if (!n) return res();
    n.style.transition = `transform ${ms}ms ease, opacity ${ms}ms`; Object.assign(e, p); n.style.transform = `translate(${e.x}px,${e.y}px)`; n.style.opacity = e.o == null ? 1 : e.o;
    if (p.rot != null) { const r = n.querySelector('.grot'); if (r) { r.style.transition = `transform ${ms}ms ease`; r.style.transform = `rotate(${p.rot}deg)`; } }
    setTimeout(() => { n.style.transition = ''; res(); }, ms + 20); });
  G.say = t => onSay(t);
  G.pop = (x, y, t) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'text'); s.setAttribute('x', x); s.setAttribute('y', y); s.setAttribute('class', 'gpop'); s.textContent = t; svg.appendChild(s); setTimeout(() => s.remove(), 1100); };
  G.win = () => { if (G.done) return; G.done = true; onWin(); };
  G.supports = e => Object.values(G.E).filter(s => s.solid && s !== e && s.o !== 0);
  G.settle = (e, ms = 220) => { let top = FL, on = null;
    G.supports(e).forEach(s => { if (G.cx(e) >= s.x - 1 && G.cx(e) <= s.x + s.w + 1 && s.y >= e.y + e.h - 6 && s.y < top) { top = s.y; on = s.id; } });
    e.on = on; return G.anim(e.id, { y: top - e.h }, ms); };
  G.clear = (a, b) => Object.values(G.E).filter(t => t.dig && t.x + t.w > a && t.x < b).every(t => t.o === 0);
  /* específicos */
  G.join = () => { const a = G.E.pa, b = G.E.pb; if (!a || !b || b.o === 0) return false;
    for (const [p, q] of [[a, b], [b, a]]) if (Math.abs(q.x - (p.x + p.w)) < 8 && Math.abs(q.y - p.y) < 8) { const x = p.x, y = p.y, w = a.w + b.w;
      G.set('pb', { o: 0, drag: null }); G.set('pa', { x, y, w }); SFX.coin(); return true; }
    return false; };
  G.puxar = e => { if (!['pa', 'pb'].includes(e.id) || e.o === 0 || e.y < 58) return; const x = Math.min(e.x, 30); G.anim(e.id, { x, y: 69 }, 200).then(() => {
    const ban = G.E.ban; if (x + e.w >= ban.x - 1) { G.anim(e.id, { x: 12 }, 700); G.anim('ban', { x: 12 + e.w - 4 }, 700).then(() => { G.pop(20, 56, '+1'); G.win(); }); }
    else G.say('A vareta não alcança a banana.'); }); };
  G.meta = e => { const st = G.E.st, lg = G.E.lg;
    if (e.id === 'st' && Math.abs(G.cx(e) - 78) < 14 && e.y > 40) { if (!lg.drag) { G.anim('st', { x: 72, y: 50 }, 250); G.anim('lg', { x: 70, y: 52 }, 500).then(() => { lg.drag = 'xy'; G.redraw('lg'); G.say('A vareta longa saiu da caixa.'); }); } return; }
    if (Math.abs(G.cx(e) - 113) < 10 && e.y < 52) { if (e.id === 'st') { G.say('Curta demais para alcançar a carne.'); return; }
      if (e.id === 'lg') G.anim('lg', { x: 102, y: 54, rot: 90 }, 300).then(() => G.anim('meat', { y: 36 }, 600)).then(() => { G.pop(114, 32, '+1'); G.win(); }); } };
  G.pedra = e => { if (e.id === 'stone' && Math.abs(G.cx(e) - 107) < 8 && e.y < 48) G.anim('stone', { x: 105, y: 52 }, 400).then(() => G.anim('stone', { o: 0 }, 150)).then(() => G.anim('food', { x: 118, y: 69 }, 400)).then(() => { G.pop(118, 60, '+1'); G.win(); }); };
  G.sino = async () => { for (let i = 0; i < 3; i++) setTimeout(() => G.pop(36 + i * 4, 10, '♪'), i * 150); SFX.coin(); await G.anim('plat', { y: 26 }, 600); return true; };
  G.laser = (wall, rx) => { const c = G.E.cube; let d = 'M6 69', x = 6, hit = false; const ok = G.E.pa && G.E.pa.slot && G.E.pb.slot && G.E.pa.slot !== G.E.pb.slot;
    if (wall != null && !(ok)) { d += ` L${wall} 69`; }
    else { if (wall != null) { d += ` L${wall - 3} 69 M${wall + 9} 69`; x = wall + 9; } if (c && c.x + c.w / 2 > x) { const cx = c.x + c.w / 2; d += ` L${cx} 69 L${cx} 4`; hit = Math.abs(cx - rx) < 5; } else d += ' L128 69'; }
    G.set('beam', { path: d }); if (hit && !G.done) { G.pop(rx, 12, '+1'); G.win(); } };
  G.portal = e => { if (!['pa', 'pb'].includes(e.id)) return false; const sl = [['A', 57], ['B', 66]].find(([, sx]) => Math.abs(e.x - sx) < 8 && e.y > 50);
    const other = G.E[e.id === 'pa' ? 'pb' : 'pa'];
    if (sl && other.slot !== sl[0]) { e.slot = sl[0]; G.anim(e.id, { x: sl[1], y: 64 }, 150); } else e.slot = null;
    return G.E.pa.slot && G.E.pb.slot; };
  G.magnetiza = async () => { const a = G.E.ag; for (let i = 0; i < 3; i++) { await G.anim('ag', { x: a.x + 3 }, 110); await G.anim('ag', { x: a.x - 3 }, 110); } G.set('ag', { mag: 1 }); await G.anim('ag', { y: G.E.ima.y + G.E.ima.h + 4 }, 250); G.say('A agulha está magnetizada.'); };
  G.boia = e => { const bc = [100, 40];
    if (e.id === 'rol' && Math.hypot(G.cx(e) - bc[0], e.y + 3 - bc[1]) < 16) G.anim('rol', { x: 95, y: 37 }, 200);
    if (e.id === 'ag' && G.flutuaRolha() && G.over(e, G.E.rol, 3)) G.anim('ag', { x: 92, y: 39 }, 200); };
  G.flutuaRolha = () => { const r = G.E.rol; return r && Math.abs(r.x - 95) < 1 && Math.abs(r.y - 37) < 1; };
  G.flutua = () => { const a = G.E.ag; return G.flutuaRolha() && Math.abs(a.x - 92) < 4 && Math.abs(a.y - 39) < 4; };
  G.norte = () => { setTimeout(() => { const a = G.E.ag; if (!G.flutua()) return; if (!a.mag) { G.say('A agulha flutua, mas não aponta para nenhum lado.'); return; }
    const m = G.E.ima, d = Math.hypot(G.cx(m) - 100, m.y + 5 - 40);
    if (d < 40) { const ang = Math.atan2(m.y + 5 - 40, G.cx(m) - 100) * 180 / Math.PI; G.anim('ag', { rot: ang }, 600); G.say('A agulha aponta para o ímã, não para o norte.'); ['N', 'L', 'S', 'O'].forEach(c => G.set('dir' + c, { o: 0 })); }
    else { G.anim('ag', { rot: -90 }, 800).then(() => { ['N', 'L', 'S', 'O'].forEach(c => G.anim('dir' + c, { o: 1 }, 300)); G.say('Para que lado fica o norte? Toque na letra.'); }); } }, 260); };
  return G;
}
function stageSvg(lvl, cls) { return `<svg class="${cls}" viewBox="0 0 128 80" preserveAspectRatio="xMidYMid meet">${plate(lvl.bg)}${lvl.E.map(entSvg).join('')}</svg>`; }
function gameScene(lvl, svg, onWin, onSay) {
  const G = gameApi(lvl, svg, onWin, onSay);
  const pt = ev => { const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  let drag = null, scrub = false;
  const digAt = q => { let hit = false; Object.values(G.E).forEach(t => { if (t.dig && t.o !== 0 && q.x >= t.x - 1 && q.x <= t.x + t.w + 1 && q.y >= t.y - 1 && q.y <= t.y + t.h + 1) { G.anim(t.id, { o: 0 }, 120); hit = true; } }); if (hit && lvl.dig) lvl.dig(G); };
  /* entidades invisíveis (opacidade 0) não capturam o toque */
  const pick = ev => { for (const n of document.elementsFromPoint(ev.clientX, ev.clientY)) { const g = n.closest && n.closest('.ge'); if (g && svg.contains(g) && G.E[g.dataset.id] && G.E[g.dataset.id].o !== 0) return g; } return null; };
  svg.addEventListener('pointerdown', ev => { if (G.done || G.busy) return; const g = pick(ev); const q = pt(ev);
    if (g && g.classList.contains('gtap') && lvl.tap) { lvl.tap(G.E[g.dataset.id], G); return; }
    if (g && g.classList.contains('gdrag')) { const e = G.E[g.dataset.id]; drag = { e, dx: q.x - e.x, dy: q.y - e.y, x0: e.x, riders: Object.values(G.E).filter(r => r.on === e.id) }; g.classList.add('gon'); svg.setPointerCapture(ev.pointerId); ev.preventDefault(); return; }
    if (Object.values(G.E).some(t => t.dig)) { scrub = true; svg.setPointerCapture(ev.pointerId); digAt(q); ev.preventDefault(); } });
  svg.addEventListener('pointermove', ev => { const q = pt(ev);
    if (scrub) { digAt(q); return; } if (!drag) return; const e = drag.e, b = e.b || [];
    const x0 = b[0] ?? 0, x1 = (b[1] ?? GW) - e.w, y0 = b[2] ?? 0, y1 = b[3] ?? (FL - e.h);
    let x = e.drag === 'y' ? e.x : Math.max(x0, Math.min(x1, q.x - drag.dx)), y = e.drag === 'x' ? e.y : Math.max(y0, Math.min(y1, q.y - drag.dy));
    if (lvl.move) [x, y] = lvl.move(e, G, x, y);
    const dx = x - e.x; G.place(e.id, x, y); drag.riders.forEach(r => G.place(r.id, r.x + dx, r.y));
    if (lvl.after) lvl.after(G); });
  const up = async () => { if (scrub) { scrub = false; return; } if (!drag) return; const { e } = drag; drag = null;
    const n = svg.querySelector(`.ge[data-id="${e.id}"]`); n && n.classList.remove('gon');
    if (e.fall) await G.settle(e); if (lvl.drop) lvl.drop(e, G); if (lvl.after) lvl.after(G); };
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
  if (lvl.after) lvl.after(G);
  return G;
}

/* ---------- janela do jogo ---------- */
const NIV = ['Treino 1', 'Treino 2', 'Teste'];
let GAME = null;
function openGame(k, i = 0) {
  const P = gdef(k); if (!P) return; S.games = S.games || {};
  const st = S.games[k] = S.games[k] || { lv: -1 };
  i = Math.min(i, st.lv + 1, 2);
  const lvl = P.lv[i]();
  const rep = i < 2 ? P.rep[i] : P.rep.join(' + ');
  $('#gbox').innerHTML = `<div class="ghead"><div><div class="kick">${P.fim ? 'Bônus' : 'Procedimento'} · ${esc(P.task)}</div><h3 id="gTitle">${esc(P.nome)}</h3></div>
<div class="gsteps">${NIV.map((n, j) => `<button data-glv="${j}" class="${j === i ? 'cur' : ''} ${j <= st.lv ? 'ok' : ''}" ${j > st.lv + 1 ? 'disabled' : ''}>${j <= st.lv ? '✓ ' : ''}${n}</button>`).join('')}</div>
<button class="btn x" data-gclose aria-label="Fechar">✕</button></div>
<div class="gtask"><span class="gtag ${i === 2 ? 'test' : ''}">${NIV[i]}</span><b>${esc(rep)}</b></div>
<div class="gwrap"><div id="gstage"></div><div class="gover" id="gover" hidden></div></div>
<div class="gfoot"><span class="ghint" id="ghint">${esc(lvl.hint)}</span><span class="u-row"><button class="btn" data-greset>↺ Recomeçar</button><button class="btn ghost" data-gsolve>Ver a solução</button></span></div>`;
  $('#gstage').innerHTML = stageSvg(lvl, 'gsvg' + (P.top ? ' top' : ''));
  let solved = false;
  const say = t => { const h = $('#ghint'); h.textContent = t; h.classList.remove('flash'); void h.offsetWidth; h.classList.add('flash'); };
  const G = gameScene(lvl, $('#gstage svg'), () => setTimeout(() => winLevel(k, i, solved), 450), say);
  GAME = { k, i, G, lvl, solve: () => { solved = true; applySol(G, lvl); setTimeout(() => G.win(), 900); } };
  $('#game').classList.add('on'); document.body.classList.add('gopen');
}
function applySol(G, lvl) { Object.entries(lvl.sol || {}).forEach(([id, p]) => { const e = G.E[id]; if (!e) return; if (p.mag) G.set(id, { mag: 1 }); G.anim(id, p, 800); }); if (lvl.after) setTimeout(() => lvl.after(G), 820); }
function winLevel(k, i, solved) {
  const P = gdef(k), st = S.games[k]; const first = i > st.lv && !solved;
  if (i > st.lv) st.lv = i; save();
  if (first) addPts(i === 2 ? 40 : 15, $('#gstage')); SFX[i === 2 ? 'ach' : 'right']();
  const ov = $('#gover'); ov.hidden = false;
  if (i < 2) { ov.innerHTML = `<div class="gwin"><b>✓ ${NIV[i]} concluído</b><span>${esc(P.rep[i])}: repertório aprendido.</span><button class="btn hot" data-glv="${i + 1}">${i === 0 ? 'Treino 2 ▶' : 'Ir para o teste ▶'}</button></div>`; }
  else if (P.fim) { ov.innerHTML = `<div class="gwin big"><b>★ Situação nova resolvida</b><span>${P.fim}</span>
<div class="u-row"><button class="btn hot" data-go="${P.volta || 'bonus'}">${esc(P.voltaTxt || 'Voltar ▶')}</button><button class="btn" data-glv="0">Jogar de novo</button></div></div>`; }
  else { const L = ST.filter(s => s.task === P.task);
    ov.innerHTML = `<div class="gwin big"><b>★ Situação nova resolvida</b><span>Você combinou <em>${esc(P.rep[0].toLowerCase())}</em> e <em>${esc(P.rep[1].toLowerCase())}</em>, que foram treinados em separado. ${L.length === 1 ? 'Um estudo usou' : L.length + ' estudos usaram'} esta tarefa.</span>
<div class="u-row"><button class="btn hot" data-gproc="${k}">Ver os estudos ▶</button><button class="btn" data-glv="0">Jogar de novo</button></div></div>`; }
  checkAch(); hud();
}
function closeGame() { $('#game').classList.remove('on'); document.body.classList.remove('gopen'); GAME = null; }

/* ---------- ilustração do processo: três quadros animados ---------- */
function procIllus(k, small) {
  const P = gdef(k);
  return `<div class="pill${small ? ' sm' : ''}" data-ill="${k}">${P.lv.map((f, j) => { const l = f();
    return `${j === 1 ? '<i class="pplus">+</i>' : j === 2 ? '<i class="parr">=</i>' : ''}<figure class="pfig ${j === 2 ? 'test' : ''}">${stageSvg(l, 'isvg' + (P.top ? ' top' : ''))}<figcaption><span>${NIV[j]}</span>${esc(j < 2 ? P.rep[j] : 'situação nova')}</figcaption></figure>`; }).join('')}</div>`;
}
const ILL = new Set();
function illusRun(root) {
  $$('[data-ill]', root).forEach(box => {
    if (box._on) return; box._on = 1; ILL.add(box);
    const P = gdef(box.dataset.ill), lv = P.lv.map(f => f()); let st = 0;
    const tick = () => { if (!document.body.contains(box)) { clearInterval(box._t); ILL.delete(box); return; } st = 1 - st;
      $$('.pfig', box).forEach((fg, j) => { const l = lv[j], svg = $('svg', fg);
        l.E.forEach(e => { const p = st ? Object.assign({}, e, l.sol[e.id] || {}) : e, n = svg.querySelector(`.ge[data-id="${e.id}"]`); if (!n) return;
          n.style.transform = `translate(${p.x}px,${p.y}px)`; n.style.opacity = p.o == null ? 1 : p.o; const r = n.querySelector('.grot'); if (r) r.style.transform = `rotate(${p.rot || 0}deg)`; });
        if (l.E.some(e => e.id === 'beam')) { const n = svg.querySelector('.ge[data-id="beam"] path'); if (n) n.setAttribute('d', st ? beamSol(P.k, j) : ''); }
      }); };
    if (!REDUCE) box._t = setInterval(tick, 1700); else tick();
  });
}
const beamSol = (k, j) => j === 0 ? 'M6 69 L100 69 L100 4' : 'M6 69 L57 69 M69 69 L100 69 L100 4';

/* ====================== cenas das eras (pranchas vetoriais, 104 × 68, piso em y = 62) ====================== */
const vs = (k, cx, bot, s = 1, flip) => { const [w, h] = sprDim(k); return `<g transform="translate(${(cx - w * s / 2).toFixed(2)} ${(bot - h * s).toFixed(2)}) scale(${s})">${sprInner(k, flip)}</g>`; };
const PLG = (w, h, fl, st = 6.5) => { let d = ''; for (let y = st; y < fl; y += st) d += `M0 ${y}H${w}`; for (let x = st; x < w; x += st) d += `M${x} 0V${fl}`; return d; };
const plateBg = (w = 104, h = 68, fl = 62, chao = true) => `<rect width="${w}" height="${h}" fill="#f4efe3"/><path d="${PLG(w, h, fl)}" stroke="#e8e0ce" stroke-width=".22"/>`
  + (chao ? `<rect y="${fl}" width="${w}" height="${h - fl}" fill="#ddd0b4"/><path d="M0 ${fl + .3}H${w}" stroke="#8a7b62" stroke-width=".55"/><path d="M0 ${fl + 3}H${w}" stroke="#8a7b62" stroke-width=".12" opacity=".6"/>` : '');
const LN = (d, c = '#2b2b33', w = .6, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const fioV = (x, y0, y1) => LN(`M${x} ${y0}V${y1}`, '#6b7282', .45);
const seta = (x0, x1, y, c = '#6b7282') => LN(`M${x0} ${y}H${x1}`, c, .55, 'stroke-dasharray="1.4 1.2"') + `<path d="M${x1 + 2.6} ${y} L${x1} ${y - 1.6} L${x1} ${y + 1.6} Z" fill="${c}"/>`;
const ERA_ART = {
  pro: () => plateBg()
    + `<g>${vs('gato', 18, 61.6, 1.05)}</g><rect x="6" y="40" width="24" height="22" fill="none" stroke="#7a5232" stroke-width="1.1"/>`
    + [10, 14, 18, 22, 26].map(x => `<rect x="${x - .5}" y="40" width="1" height="22" fill="#a07448"/>`).join('') + LN('M6 40 L30 40', '#7a5232', 1.6)
    + LN('M30 47 L35 44', '#6b7282', .4) + `<circle cx="35.4" cy="43.7" r=".8" fill="#6b7282"/>`
    + vs('caixa', 44, 62, 1.4) + vs('caixa', 67, 62, 1.7) + vs('caixa', 69, 50.1, 1.7) + vs('chimpa', 68, 38.2, 1.25)
    + fioV(78.4, 0, 11.4) + `<g transform="translate(70 9.8) scale(1.3)">${sprInner('banana')}</g>` + vs('brilho', 90, 14, 1.1),
  e1: () => plateBg()
    + `<rect x="14" y="48" width="20" height="14" fill="none" stroke="#9098a8" stroke-width=".5" stroke-dasharray="1.2 1"/>` + seta(36, 46, 55)
    + vs('caixa', 60, 62, 2) + vs('pombo', 60, 48, 1.15) + fioV(77.6, 0, 32.4) + `<g transform="translate(69 30.8) scale(1.3)">${sprInner('banana')}</g>` + vs('brilho', 90, 22, 1.1),
  e2: () => plateBg(104, 68, 60, false)
    + `<rect y="60" width="104" height="8" fill="#b8d4e4"/>` + LN('M0 60.3H104', '#5f87a3', .5) + LN('M4 63 q3 -1 6 0 t6 0 M30 65.5 q3 -1 6 0 t6 0 M62 63 q3 -1 6 0 t6 0 M86 65.5 q3 -1 6 0 t6 0', '#7fa6c0', .35)
    + `<rect y="57" width="104" height="3.4" fill="#ddd0b4"/>` + LN('M0 57.2H104', '#8a7b62', .5)
    + vs('arvore', 17, 57.5, 2.1) + vs('palmeira', 91, 57.5, 1.8) + vs('cubo', 57, 57.5, 2)
    + Array.from({ length: 9 }, (_, i) => `<ellipse cx="57" cy="${2 + i * 3.6}" rx=".9" ry="1.5" fill="none" stroke="#6b7282" stroke-width=".45"/>`).join('')
    + vs('rato', 58, 45.6, 1.2),
  e3: () => plateBg()
    + `<path d="M0 62 L0 56 C4 52 8 55 11 53 C14 51 16 56 18 58 C19 54 24 52 27 54 C31 52 36 55 40 62 Z" fill="#dcc391" stroke="#b08d55" stroke-width=".4"/>`
    + LN('M4 58 l1 -.6 M9 57 l1 .5 M14 59 l.8 -.8 M25 57 l1 .4 M31 58 l.9 -.5 M35 60 l1 -.4', '#b08d55', .35) + vs('rato', 24, 54.6, 1.25)
    + `<rect x="44" y="14" width="1.6" height="48" fill="#5fa3c9" opacity=".45"/>` + LN('M44.3 16V60', '#ffffff', .3)
    + vs('escada', 62, 62, 2.13) + `<rect x="68" y="28.6" width="36" height="2.6" fill="#c99a64" stroke="#7a5232" stroke-width=".4"/>`
    + `<path d="M84 28.4 C84 24 98 24 98 28.4 Z" fill="#fffdf8" stroke="#2b2b33" stroke-width=".5"/>` + [[87, 25.8], [89.5, 25], [92, 25.5], [94.5, 25.9], [90.8, 23.9]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1" fill="#d9772f" stroke="#8a4a1c" stroke-width=".2"/>`).join('')
    + vs('brilho', 98, 18, 1),
  e4: () => plateBg()
    + vs('humano', 12, 62, 1.75)
    + `<rect x="24" y="55" width="78" height="2" fill="#c99a64" stroke="#7a5232" stroke-width=".4"/>` + LN('M28 57V62 M98 57V62', '#7a5232', 1.2)
    + `<rect x="57" y="45" width="10" height="9" fill="#8a92a3"/><rect x="50" y="53.4" width="24" height="1.8" rx=".6" fill="#6b7282"/>`
    + `<rect x="27" y="3" width="70" height="43" rx="1.6" fill="#2b2b33"/><rect x="29.4" y="5.4" width="65.2" height="38.2" fill="#eef2f4"/>`
    + LN('M29.4 38 H94.6 M29.4 12 H94.6', '#c6ccd4', .45) + LN('M45 38V12 M78 38V12', '#dde1e6', .3)
    + `<g transform="translate(33 22) scale(2)">${sprInner('portalA')}</g><g transform="translate(86 13) scale(2)">${sprInner('portalB')}</g>`
    + LN('M89 20 H62', '#c8553d', .7) + `<circle cx="61" cy="20" r="1.6" fill="#fff" stroke="#c8553d" stroke-width=".6"/>` + LN('M36 30 H40', '#c8553d', .7)
    + vs('cubo', 70, 38, .8),
  e5: () => plateBg()
    + `<rect x="29" y="13" width="68" height="45" rx="1.6" fill="#2b2b33"/><rect x="31.4" y="15.4" width="63.2" height="40.2" fill="#eef2f4"/>`
    + LN('M36 20 H88 V30 H52 V40 H80 V50 H40', '#6b7282', 1.2) + `<circle cx="40" cy="50" r="2.4" fill="#c4577f"/>` + `<g transform="translate(84 41) scale(1.1)">${sprInner('banana')}</g>`
    + `<circle cx="30.6" cy="56.8" r="1.4" fill="none" stroke="#3f78b5" stroke-width=".35"/><circle cx="30.6" cy="56.8" r="2.8" fill="none" stroke="#3f78b5" stroke-width=".25" opacity=".6"/>`
    + vs('pomboBica', 18, 62, 1.15) + LN('M97 58 L97 62 M29 58 L29 62', '#2b2b33', 1),
  gap: () => plateBg()
    + vs('caixa', 50, 62, 2) + vs('pomboDorme', 50, 48, 1.1)
    + `<use href="#fg-z" x="61" y="22" width="18" height="16"/>`
    + LN('M104 0 L84 0 M104 0 L104 20 M104 0 L88 12 M104 0 L95 17', '#9098a8', .3) + LN('M99 0 Q100 4 104 5 M93 0 Q96 8 104 10 M88 0 Q92 12 104 15', '#9098a8', .25),
  epi: () => plateBg()
    + LN('M93 62 V7 H68 V13', '#7a5232', 1.1) + `<rect x="88" y="60.5" width="10" height="1.6" fill="#7a5232"/>` + `<g transform="translate(61 13) scale(2)">${sprInner('florA')}</g>`
    + vs('bola', 68, 62, 1.6) + vs('abelha', 52, 61.4, 1.2) + seta(8, 38, 58.8)
    + vs('flor', 10, 62, 1.4) + vs('flor', 17, 62, 1.1) + vs('brilho', 82, 28, 1),
};
/* fotografias e figuras dos estudos no lugar dos desenhos (prólogo e eras I a IV) */
const ERA_FOTO = {
  pro: { fit: 'contain', mat: '#1b1b1e', alt: 'Chimpanzé sobre três caixas empilhadas alcança uma fruta pendurada; outro chimpanzé observa sentado.', cred: 'Köhler (1917/1925)' },
  e1: { fit: 'contain', mat: '#2a2a2c', alt: 'Quatro quadros de um pombo que empurra uma caixa até sob uma banana suspensa, sobe na caixa e bica a banana.', cred: 'Epstein et al. (1984)' },
  e2: { fit: 'cover', mat: '#222226', alt: 'Carvalho Neto (à esquerda) e Delage (à direita) no laboratório da UFPA, com a caixa experimental usada na dissertação de Delage (2006).', cred: 'Carvalho Neto e Delage, UFPA' },
  e3: { fit: 'contain', mat: '#ffffff', alt: 'Quatro quadros da solução de cavar e escalar por um rato, de 00m01s a 01m23s.', cred: 'Neves Filho et al. (2015), Figura 2' },
  e4: { fit: 'cover', mat: '#3a3a3a', alt: 'Captura de tela do Portal 2: um cubo redireciona o laser até o receptor.', cred: 'Portal 2 (Valve, 2011)' },
};
function eraArt(key, scale, cls) {
  const F = ERA_FOTO[key];
  if (F) return `<span class="era-foto" style="background:${F.mat}"><img src="assets/eras/${key}.jpg" width="${52 * scale}" height="${34 * scale}" alt="${F.alt}" title="${F.cred}" loading="lazy" decoding="async" style="object-fit:${F.fit}"><small>${F.cred}</small></span>`;
  return `<svg class="${cls || 'era-art'}" viewBox="0 0 104 68" width="${52 * scale}" height="${34 * scale}" aria-hidden="true">${ERA_ART[key]()}</svg>`;
}

/* ====================== modo bônus: pré-história (dados) ======================
   Fonte principal: introdução de Neves Filho (2015), tese de doutorado (USP).
   Cada momento tem: ano, linha de pesquisa (h = história de treino; n = problema
   novo, sem treino; t = conceitos e debates), ato, título, autores, espécies,
   dados, texto (o), por que importa (i), referências (r) e uma vinheta (v)
   desenhada no mesmo palco dos minijogos (128 × 80). */
const PRE_FONTE = 'Neves Filho, H. B. (2015). *Efeito de variáveis de treino e teste sobre a recombinação de repertórios em pombos (Columba livia), ratos (Rattus norvegicus) e corvos da Nova Caledônia (Corvus moneduloides)* [Tese de doutorado, Universidade de São Paulo].';
const PRE_ACTS = {
  1: { t: 'Antes de Tenerife', y: '1898–1911' },
  2: { t: 'Os antropoides e o Einsicht', y: '1913–1925' },
  3: { t: 'A década do insight', y: '1929–1937' },
  4: { t: 'A história importa', y: '1941–1959' },
  5: { t: 'Rumo ao laboratório operante', y: '1967–1984' },
};

/* ---------- peças de cenário das vinhetas ---------- */
const BTXT = (x, y, txt, fs = 5, c = '#9aa0c8', a = 'start') => `<text x="${x}" y="${y}" text-anchor="${a}" style="font:${fs}px var(--vt),monospace;fill:${c}">${txt}</text>`;
const BT = (id, x, y, txt, o = {}) => E(id, Object.assign({ w: txt.length * (o.fs || 6) * .5, h: (o.fs || 6) + 1, x, y, svg: `<text y="${o.fs || 6}" style="font:${o.fs || 6}px var(--vt),monospace;fill:${o.c || '#ece6d6'}">${txt}</text>` }, o));
const circ = (r, fill, stroke) => `<circle cx="${r}" cy="${r}" r="${r - .6}" fill="${fill || 'none'}"${stroke ? ` stroke="${stroke}" stroke-width="1.1"` : ''}/>`;
const barras = (x0, n, y0 = 30, dx = 3) => Array.from({ length: n }, (_, i) => `<rect x="${x0 + i * dx}" y="${y0}" width="1" height="${FL - y0}" fill="#5d6296"/>`).join('') + `<rect x="${x0 - 2}" y="${y0}" width="${n * dx + 2}" height="1" fill="#5d6296"/>`;
const escadaV = (x, y0, y1) => `<rect x="${x}" y="${y0}" width="1" height="${y1 - y0}" fill="#9aa0c8"/><rect x="${x + 6}" y="${y0}" width="1" height="${y1 - y0}" fill="#9aa0c8"/>` + Array.from({ length: Math.floor((y1 - y0 - 2) / 5) }, (_, i) => `<rect x="${x}" y="${y0 + 3 + i * 5}" width="7" height="1" fill="#9aa0c8"/>`).join('');
const espelho = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#33416e" stroke="#c0c6e8" stroke-width="1"/><path d="M${x + 5} ${y + 8} l9 -5 M${x + 7} ${y + 18} l14 -9" stroke="#c0c6e8" stroke-width=".5" opacity=".45"/>`;
const agua = y => `<rect width="128" height="80" fill="#0e1030"/><rect y="${y}" width="128" height="${80 - y}" fill="#1d3f8a"/><rect y="${y}" width="128" height=".6" fill="#7fd3ee" opacity=".7"/>`;
const copo = '<path d="M2.5 0H9.5L11.5 12H.5Z" fill="#c0c6e8" stroke="#07081a" stroke-width=".5"/>';
const papel = '<rect width="12" height="14" fill="#f1efe6" stroke="#07081a" stroke-width=".4"/><rect x="2" y="3" width="8" height="1" fill="#9aa0c8"/><rect x="2" y="6" width="7" height="1" fill="#9aa0c8"/><rect x="2" y="9" width="8" height="1" fill="#9aa0c8"/>';
const caixaPercevejo = '<rect width="14" height="8" fill="#c98a4b" stroke="#07081a" stroke-width=".5"/><rect x="3" y="3" width="1.4" height="1.4" fill="#c0c6e8"/><rect x="7" y="2" width="1.4" height="1.4" fill="#c0c6e8"/><rect x="10" y="4" width="1.4" height="1.4" fill="#c0c6e8"/>';
const pecaA = '<path d="M0 0H14V4H11V8H14V12H0Z" fill="#3bb36a"/>', pecaB = '<path d="M0 0H14V12H0V8H-3V4H0Z" fill="#e45a93"/>';
const checkSvg = '<path d="M1 6 L4.5 10 L11 1" stroke="#5fcf7a" stroke-width="2" fill="none"/>';
const ferrT = '<rect y="4" width="24" height="2" fill="#c98a4b"/><rect x="22" width="2" height="10" fill="#c98a4b"/>';
const tigela = '<path d="M0 0H6L5 4H1Z" fill="#c0c6e8" stroke="#07081a" stroke-width=".4"/>';

/* ---------- referências (APA; *itálico*) ---------- */
const PREF = {
  thorndike1898: 'Thorndike, E. L. (1898). Animal intelligence: An experimental study of the associative processes in animals. *Psychological Monographs, 2*(4).',
  thorndike1901: 'Thorndike, E. L. (1901). The mental life of the monkeys. *The Psychological Review: Monograph Supplements, 3*(5), i–57.',
  thorndike1911: 'Thorndike, E. L. (2000). *Animal intelligence: Experimental studies*. Transaction Publishers. (Trabalho original publicado em 1911)',
  hobhouse1901: 'Hobhouse, L. T. (1901). *Mind in evolution*. Macmillan.',
  boakes1984: 'Boakes, R. (1984). *From Darwin to behaviourism: Psychology and the minds of animals*. Cambridge University Press.',
  ash1998: 'Ash, M. G. (1998). *Gestalt psychology in German culture, 1890–1967: Holism and the quest for objectivity*. Cambridge University Press.',
  ruger1910: 'Ruger, H. A. (1910). The psychology of efficiency: An experimental study of the processes involved in the solution of mechanical puzzles and in the acquisition of skill in their manipulation. *Archives of Psychology, 2*(15).',
  ladd1911: 'Ladd, G. T., & Woodworth, R. S. (1911). *Elements of physiological psychology* (pp. 552–554). Charles Scribner’s Sons.',
  hartmann1935: 'Hartmann, G. W. (1935). *Gestalt psychology: A survey of facts and principles*. Ronald Press.',
  hartmann1931: 'Hartmann, G. W. (1931). The concept and criteria of insight. *Psychological Review, 38*, 242–253.',
  teuber1994: 'Teuber, M. L. (1994). The founding of the primate station, Tenerife, Canary Islands. *American Journal of Psychology, 107*(4), 551–581.',
  ley1997: 'Ley, R. (1997). *A whisper of espionage: Wolfgang Köhler and the apes of Tenerife*. Avery.',
  yerkes1916: 'Yerkes, R. M. (1916). The mental life of monkeys and apes: A study of ideational behavior. *Behavior Monographs, 3*, iv–145.',
  trewin2007: 'Trewin, S. A. (2007). Robert Yerkes’ multiple-choice apparatus, 1913–1939. *American Journal of Psychology, 120*(4), 645–660.',
  kohler1925: 'Köhler, W. (1948). *The mentality of apes*. Routledge & Kegan Paul. (Original alemão publicado em 1917; tradução inglesa de 1925)',
  kohler1928: 'Köhler, W. (1928). Intelligence in apes. In C. Murchison (Ed.), *Psychologies of 1925* (3ª ed.). Clark University Press.',
  kohler1959: 'Köhler, W. (1959). Gestalt psychology today. *American Psychologist, 14*, 727–734.',
  henle1985: 'Henle, M. (1985). Rediscovering Gestalt psychology. In S. Koch & D. E. Leary (Eds.), *A century of psychology as science*. McGraw-Hill.',
  delage2006: 'Delage, P. E. G. A. (2006). *Investigações sobre o papel da generalização funcional em uma situação de resolução de problemas (“insight”) em Rattus norvegicus* [Dissertação de mestrado, Universidade Federal do Pará].',
  hamilton1925: 'Hamilton, E. R. (1925). Insight and skill in arithmetic. *The Journal of Educational Research, 12*(2), 136–144.',
  bingham1929: 'Bingham, H. C. (1929). Chimpanzee translocation by means of boxes. *Comparative Psychology Monographs, 5*, 1–45.',
  esper1918: 'Esper, E. A. (1918). A contribution to the experimental study of analogy. *Psychological Review, 25*, 468–487.',
  esper1933: 'Esper, E. A. (1933). Studies in linguistic behavior organization. *Journal of General Psychology, 8*, 346–381.',
  catania1985: 'Catania, A. C. (1985). The two psychologies of learning: Blind alleys and nonsense syllables. In S. Koch & D. E. Leary (Eds.), *A century of psychology as science*. McGraw-Hill.',
  adams1929: 'Adams, D. K. (1929). Experimental studies of adaptive behavior in cats. *Comparative Psychology Monographs, 6*(1).',
  maier1929: 'Maier, N. R. F. (1929). Reasoning in white rats. *Comparative Psychology Monographs, 6*(29).',
  maier1930: 'Maier, N. R. F. (1930). Reasoning in humans: I. On direction. *Journal of Comparative Psychology, 10*, 115–143.',
  maier1931a: 'Maier, N. R. F. (1931a). Reasoning in humans: II. The solution of a problem and its appearance in consciousness. *Journal of Comparative Psychology, 12*(2), 181–194.',
  maier1931b: 'Maier, N. R. F. (1931b). Reasoning and learning. *Psychological Review, 38*, 332–346.',
  maier1932: 'Maier, N. R. F. (1932). The effect of cerebral destruction on reasoning and learning in rats. *Journal of Comparative Neurology, 54*, 45–75.',
  maier1935: 'Maier, N. R. F. (1935). In defense of reasoning in rats: A reply. *Journal of Comparative Psychology, 19*(2), 197–206.',
  maier1936: 'Maier, N. R. F. (1936). Reasoning in children. *Journal of Comparative Psychology, 21*, 357–366.',
  maier1937: 'Maier, N. R. F. (1937). Reasoning in rats and human beings. *Psychological Review, 44*(5), 365–378.',
  maierschneirla1935: 'Maier, N. R. F., & Schneirla, T. C. (1935). *Principles of animal psychology*. McGraw-Hill.',
  yerkes1929: 'Yerkes, R. M., & Yerkes, A. W. (1929). *The great apes*. Yale University Press.',
  warden1936: 'Warden, C. J., Jenkins, T. N., & Warner, L. H. (1936). *Comparative psychology: A comprehensive treatise* (Vol. 3). Ronald Press.',
  tolman1930: 'Tolman, E. C., & Honzik, C. H. (1930). “Insight” in rats. *University of California Publications in Psychology, 4*, 215–232.',
  helson1927: 'Helson, H. (1927). Insight in the white rat. *Journal of Experimental Psychology, 10*(5), 378–396.',
  hsiao1929: 'Hsiao, H. H. (1929). An experimental study of the rat’s “insight” within a spatial complex. *University of California Publications in Psychology, 4*, 57–70.',
  skinner1979: 'Skinner, B. F. (1979). *The shaping of a behaviorist*. Knopf.',
  windholz1984: 'Windholz, G. (1984). Pavlov vs. Köhler: Pavlov’s little-known primate research. *Pavlovian Journal of Biological Science, 19*(1), 23–31.',
  razran1961: 'Razran, G. (1961). Raphael’s “idealess” behavior. *Journal of Comparative and Physiological Psychology, 54*, 366–367.',
  krushinsky1990: 'Krushinsky, L. V. (1990). *Experimental studies of elementary reasoning: Evolutionary, physiological and genetic aspects of behavior*. National Library of Medicine.',
  ladygina1969: 'Ladygina-Kots, N. N., & Dembovskii, Y. N. (1969). The psychology of primates. In M. Cole & I. Maltzman (Eds.), *A handbook of contemporary Soviet psychology*. Basic Books.',
  wolfe1934: 'Wolfe, J. B., & Spragg, S. D. S. (1934). Some experimental tests of “reasoning” in white rats. *Journal of Comparative Psychology, 18*(3), 455–469.',
  grether1937: 'Grether, W. F., & Maslow, A. H. (1937). An experimental study of insight in monkeys. *Journal of Comparative Psychology, 24*.',
  reznikova2007: 'Reznikova, Z. (2007). *Animal intelligence: From individual to social cognition*. Cambridge University Press.',
  birch1945: 'Birch, H. G. (1945). The relation of previous experience to insightful problem-solving. *Journal of Comparative Psychology, 38*(6), 367–383.',
  duncker1945: 'Duncker, K. (1945). On problem-solving. *Psychological Monographs, 58*, 1–113.',
  luchins1942: 'Luchins, A. S. (1942). Mechanization in problem solving: The effect of Einstellung. *Psychological Monographs, 54*, 1–95.',
  hebb1949: 'Hebb, D. O. (1949). *The organization of behavior: A neuropsychological theory*. Wiley.',
  kohler1957: 'Köhler, W. (1957). *The mentality of apes* (E. Winter, Trad.). Penguin Books. (Trabalho original publicado em 1917)',
  harlow1949: 'Harlow, H. F. (1949). The formation of learning sets. *Psychological Review, 56*(1), 51–65.',
  schiller1952: 'Schiller, P. H. (1952). Innate constituents of complex responses in primates. *Psychological Review, 59*, 177–191.',
  thorpe1956: 'Thorpe, W. H. (1956). *Learning and instinct in animals*. Methuen.',
  gallup1970: 'Gallup, G. G., Jr. (1970). Chimpanzees: Self-recognition. *Science, 167*, 86–87.',
  gallup1984: 'Gallup, G. G., Jr. (1984). Will reinforcement subsume cognition? *Contemporary Psychology, 29*, 593–594.',
  premack1978: 'Premack, D., & Woodruff, G. (1978). Does the chimpanzee have a theory of mind? *Behavioral and Brain Sciences, 1*(4), 515–526.',
  epstein1981: 'Epstein, R. (1981). On pigeons and people: A preliminary look at the Columban Simulation Project. *The Behavior Analyst, 4*(1), 43–55.',
  epstein1981b: 'Epstein, R., Lanza, R. P., & Skinner, B. F. (1981). “Self-awareness” in the pigeon. *Science, 212*(4495), 695–696. https://doi.org/10.1126/science.212.4495.695',
  epsteinskinner1981: 'Epstein, R., & Skinner, B. F. (1981). The spontaneous use of memoranda by pigeons. *Behaviour Analysis Letters, 1*, 241–246.',
  baxley1982: 'Baxley, N. (Diretor). (1982). *Cognition, creativity, and behavior: The Columban simulations* [Filme]. Research Press Company. https://archive.org/details/cognition-creativity-and-behavior-the-columban-simulations-1982',
  epstein2006: 'Epstein, R. (2006). Giving psychology away: A personal journey. *Perspectives on Psychological Science, 1*(4), 389–400. https://doi.org/10.1111/j.1745-6916.2006.00023.x',
  schultz2023: 'Schultz-Figueroa, B. (2023). *The celluloid specimen: Moving image research into animal life*. University of California Press. https://doi.org/10.1525/luminos.145',
  dewaal2001: 'de Waal, F. (2001). *The ape and the sushi master: Cultural reflections by a primatologist*. Basic Books.',
  andronis1983: 'Andronis, P. T. (1983). *Symbolic aggression by pigeons: Contingency coadduction* [Tese de doutorado, University of Chicago].',
  layng1984: 'Layng, T. V. J., & Andronis, P. T. (1984). Toward a functional analysis of delusional speech and hallucinatory behavior. *The Behavior Analyst, 7*(2), 139–156.',
  johnson1992: 'Johnson, K. R., & Layng, T. V. J. (1992). Breaking the structuralist barrier: Literacy and numeracy with fluency. *American Psychologist, 47*(11), 1475–1490.',
  epstein1983: 'Epstein, R., & Medalie, S. D. (1983). The spontaneous use of a tool by a pigeon. *Behaviour Analysis Letters, 3*, 241–247.',
  epstein1984: 'Epstein, R., Kirshnit, C. E., Lanza, R. P., & Rubin, L. C. (1984). “Insight” in the pigeon: Antecedents and determinants of an intelligent performance. *Nature, 308*, 61–62.',
};

/* ---------- os momentos ---------- */
const PRE = [
 { id: 'thorndike1898', y: 1898, yl: '1898', lane: 'h', act: 1, t: 'Gatos em caixas-problema', who: 'Thorndike', sp: ['gato'],
   d: { l: 'Tempo de fuga cai aos poucos, sem queda súbita' },
   o: 'Thorndike prendeu gatos em caixas que se abriam ao acionar um trinco e mediu o tempo de fuga em tentativas sucessivas. O tempo diminuiu de forma gradual, e ele descreveu o processo como aprendizagem por tentativa e erro.',
   i: 'Köhler atribuiu a ausência de soluções súbitas ao aparato: de dentro da caixa, o animal não vê a situação inteira.',
   r: ['thorndike1898', 'kohler1925'],
   v: () => ({ bg: BGBASE + '<rect x="30" y="40" width="40" height="32" fill="none" stroke="#9aa0c8" stroke-width=".8"/>' + Array.from({ length: 12 }, (_, i) => `<rect x="${32 + i * 3}" y="40" width=".6" height="32" fill="#5d6296"/>`).join('') + fio(40, 40, 50) + '<rect x="38.5" y="50" width="3" height="2" fill="#f5cf3b"/>',
     E: [E('door', { w: 2, h: 32, x: 69, y: 40, fill: 'g' }), sit(E('cat', { spr: 'gato', x: 36 })), sit(E('fish', { w: 7, h: 3, x: 100, fill: 'C' }))],
     sol: { door: { y: 12, o: 0 }, cat: { x: 86 }, fish: { o: 0 } } }) },
 { id: 'hobhouse1901', y: 1901, yl: '1901', lane: 'n', act: 1, t: 'Julgamento prático', who: 'Hobhouse', sp: ['chimpa', 'macaco'],
   d: { l: 'Soluções súbitas com ferramentas, em relato informal' },
   o: 'Hobhouse, crítico de Thorndike, relatou soluções súbitas de um chimpanzé e de um macaco rhesus em tarefas com ferramentas. Atribuiu esse desempenho a um *practical judgement*, isto é, à aprendizagem de propriedades práticas gerais dos objetos.',
   i: 'O relato não descrevia as situações nem trazia dados quantitativos, mas Köhler se inspirou no método sequencial de Hobhouse.',
   r: ['hobhouse1901', 'boakes1984', 'ash1998'],
   v: () => ({ bg: grade(), E: [sit(E('chi', { spr: 'chimpa', x: 4 })), E('st', { w: 26, h: 2, x: 12, y: 69, fill: 'B' }), sit(E('ban', { spr: 'banana', x: 80 }))],
     sol: { st: { x: 30 }, ban: { x: 50 } } }) },
 { id: 'thorndike1901', y: 1901.5, yl: '1901', lane: 'h', act: 1, t: 'Macacos-prego, aquisições rápidas', who: 'Thorndike', sp: ['macaco'],
   d: { l: 'Algumas respostas adquiridas de forma súbita' },
   o: 'Com macacos-prego, Thorndike observou a aquisição súbita de algumas respostas e a chamou de aprendizagem por ideias (*learning by ideas*). Insistiu, porém, que não se tratava de raciocínio nem da aprendizagem das propriedades da tarefa.',
   i: 'Psicólogos americanos usaram o termo insight para comentar esses dados antes de Köhler.',
   r: ['thorndike1901', 'thorndike1911'],
   v: () => ({ bg: BGBASE + '<rect x="58" y="56" width="22" height="16" fill="#6e4321" stroke="#07081a" stroke-width=".6"/><rect x="66" y="61" width="6" height="2" fill="#c98a4b"/>',
     E: [E('ban', { spr: 'banana', x: 65, y: 50, o: 0 }), E('lid', { w: 24, h: 3, x: 57, y: 53, fill: 'B', stroke: 'k', rot: 0, ox: 0, oy: 3 }), sit(E('mac', { spr: 'macaco', x: 18 }))],
     sol: { lid: { rot: -70 }, ban: { o: 1, y: 42 }, mac: { x: 44 } } }) },
 { id: 'ruger1910', y: 1910, yl: '1910–1911', lane: 't', act: 1, t: 'O termo antes de Köhler', who: 'Ruger; Ladd e Woodworth', sp: ['humano', 'chimpa'],
   d: { l: 'Insight já circulava fora da Gestalt' },
   o: 'Por volta de 1910, insight já aparecia em textos de psicólogos experimentais americanos sem vínculo com a Gestalt. Ruger estudou humanos resolvendo quebra-cabeças mecânicos; Ladd e Woodworth descreveram, num manual, a aprendizagem “sem insight” de um chimpanzé.',
   i: 'Köhler popularizou o termo, mas não o criou (Hartmann, 1935).',
   r: ['ruger1910', 'ladd1911', 'hartmann1935'],
   v: () => ({ bg: BGBASE + BTXT(78, 18, 'insight?', 8, '#d55181', 'middle'),
     E: [sit(E('hum', { spr: 'humano', s: 2, x: 24 })), E('r1', { w: 16, h: 16, x: 58, y: 38, svg: circ(8, 'none', '#f5cf3b') }), E('r2', { w: 16, h: 16, x: 66, y: 38, svg: circ(8, 'none', '#7fd3ee') })],
     sol: { r2: { x: 90, y: 30 } } }) },
 { id: 'teuber1913', y: 1913, yl: '1913', lane: 't', act: 2, t: 'A estação de Tenerife', who: 'Academia Prussiana de Ciências', sp: ['chimpa'],
   d: { l: 'Estação de antropoides ativa de 1913 a 1918' },
   o: 'A Academia Prussiana de Ciências manteve nas Ilhas Canárias uma estação de pesquisa com antropoides, fundada por Eugen Teuber em 1913. Köhler observou ali uma colônia de chimpanzés; os dados do livro foram coletados entre 1914 e 1916, e a estadia se prolongou por causa da Primeira Guerra Mundial.',
   i: 'A história dos animais antes dos experimentos era desconhecida, salvo testes de acuidade visual anteriores à chegada de Köhler.',
   r: ['teuber1994', 'ash1998', 'ley1997'], go: 'kohler', goTxt: 'Ver a cronologia de Tenerife',
   v: () => ({ bg: '<rect width="128" height="80" fill="#0e1030"/><rect y="62" width="128" height="18" fill="#1d3f8a"/><rect y="62" width="128" height=".6" fill="#7fd3ee" opacity=".6"/><rect y="56" width="128" height="7" fill="#3a2a1c"/><rect x="66" y="34" width="44" height="22" fill="#e2c48a"/><path d="M62 34 L88 23 L114 34Z" fill="#b8955a"/><rect x="72" y="40" width="6" height="7" fill="#23264a"/><rect x="85" y="44" width="8" height="12" fill="#6e4321"/><rect x="99" y="40" width="6" height="7" fill="#23264a"/>' + `<g transform="translate(6 34) scale(2)">${sprInner('palmeira')}</g>`,
     E: [E('sun', { w: 10, h: 10, x: 112, y: 22, svg: circ(5, '#f5cf3b') }), E('c1', { spr: 'chimpa', x: 34, y: 40 }), E('c2', { spr: 'chimpa', x: 50, y: 40, flip: 1 })],
     sol: { sun: { y: 6 }, c1: { x: 44 }, c2: { x: 40 } } }) },
 { id: 'yerkes1916', y: 1916, yl: '1916', lane: 'n', act: 2, t: 'Julius e as nove portas', who: 'Yerkes', sp: ['orang'],
   d: { ck: [['Aparato de múltipla escolha', true], ['Caixas e vareta, como em Köhler', false]] },
   o: 'Yerkes testou primatas num aparato de múltipla escolha com nove portas, que permitia variar quanto o animal via do alimento. O orangotango Julius mostrou uma curva de aprendizagem com queda súbita, que Yerkes chamou de aprendizagem ideacional. Nas tarefas de empilhar caixas e de usar uma vareta, quase idênticas às de Köhler, Julius não teve sucesso.',
   i: 'Yerkes e Köhler trocaram cartas no período, mas as duas pesquisas seguiram independentes.',
   r: ['yerkes1916', 'trewin2007', 'ash1998'],
   v: () => ({ bg: BGBASE + Array.from({ length: 9 }, (_, i) => `<rect x="${22 + i * 11}" y="40" width="9" height="32" fill="#161a44" stroke="#5d6296" stroke-width=".5"/>`).join(''),
     E: [E('f', { w: 5, h: 3, x: 79, y: 68, fill: 'y' }), E('d', { w: 9, h: 32, x: 77, y: 40, fill: 'd', stroke: 'g' }), sit(E('or', { spr: 'orang', x: 4 }))],
     sol: { d: { o: 0 }, or: { x: 76 }, f: { o: 0 } } }) },
 { id: 'kohler1917a', y: 1917, yl: '1917', lane: 'n', act: 2, t: 'Sultão e a caixa', who: 'Köhler', sp: ['chimpa'],
   d: { sq: [6, 1], l: '1 de 6 resolveu (Sultão), em cerca de 5 min' },
   o: 'Uma banana ficou pendurada fora de alcance, com um caixote no recinto. Dos seis chimpanzés expostos, só Sultão resolveu: depois de saltos inúteis, levou a caixa para baixo da banana, subiu e a agarrou, num fluxo súbito e contínuo.',
   i: 'A história prévia de Sultão era desconhecida. Essa lacuna definiu a agenda de pesquisas posteriores.',
   r: ['kohler1925', 'delage2006'], play: 'caixa', playTxt: 'Jogar o deslocamento de caixa', go: 'kohler', goTxt: 'Ver a cronologia de Tenerife',
   v: () => ({ bg: BGBASE + fio(99, 0, 40), E: [E('ban', { spr: 'banana', x: 95, y: 40 }), sit(E('box', { spr: 'caixa', s: 2, x: 34 })), sit(E('chi', { spr: 'chimpa', x: 8 }))],
     sol: { box: { x: 88 }, chi: { x: 91, y: 42 }, ban: { o: 0 } } }) },
 { id: 'kohler1917b', y: 1917.5, yl: '1917', lane: 'n', act: 2, t: 'Sultão e as varetas', who: 'Köhler', sp: ['chimpa'],
   d: { l: 'Cerca de 40 min; quem viu o encaixe foi o tratador' },
   o: 'Com alimento fora do alcance e duas varetas encaixáveis, Sultão tentou com os braços e com cada vareta, afastou-se e, minutos depois, encaixou as duas e alcançou o alimento. Quem presenciou o encaixe foi o tratador da estação, não Köhler.',
   i: 'Köhler chamou esse desempenho de *Einsicht*, palavra alemã que indica vislumbre.',
   r: ['kohler1925'], play: 'encaixe', playTxt: 'Jogar o encaixe de varetas', go: 'kohler', goTxt: 'Ver a cronologia de Tenerife',
   v: () => ({ bg: grade(), E: [sit(E('chi', { spr: 'chimpa', x: 2 })), sit(E('ban', { spr: 'banana', x: 84 })), E('pa', { w: 26, h: 2, x: 4, y: 69, svg: vara }), E('pb', { w: 26, h: 2, x: 10, y: 65, svg: vara })],
     sol: { pa: { x: 14, y: 69 }, pb: { x: 40, y: 69 }, ban: { x: 64 } } }) },
 { id: 'esper1918', y: 1918, yl: '1918', lane: 'h', act: 2, t: 'Analogias verbais', who: 'Esper', sp: ['humano'],
   d: { l: 'Nomes novos para combinações nunca treinadas' },
   o: 'Esper relatou respostas verbais novas, geradas pela interseção de classes de respostas aprendidas de forma independente, e as chamou de analogias.',
   i: 'Daí nasceu a leitura recombinativa, área próxima da recombinação de repertórios, mas desenvolvida quase sem contato com ela.',
   r: ['esper1918', 'esper1933', 'catania1985'],
   v: () => ({ bg: '<rect width="128" height="80" fill="#0e1030"/>' + BTXT(36, 70, 'treino', 6, '#9aa0c8', 'middle') + BTXT(96, 70, 'novo', 6, '#d55181', 'middle') + BTXT(64, 45, '→', 10, '#c98500', 'middle'),
     E: [E('t1', { w: 12, h: 12, x: 30, y: 18, fill: 'r' }), E('t2', { w: 12, h: 12, x: 30, y: 40, svg: circ(6, '#3987e5') }), E('n1', { w: 12, h: 12, x: 90, y: 18, svg: circ(6, '#e8442e'), o: 0 }), E('n2', { w: 12, h: 12, x: 90, y: 40, fill: 'C', o: 0 })],
     sol: { n1: { o: 1 }, n2: { o: 1 } } }) },
 { id: 'kohler1925', y: 1925, yl: '1925', lane: 't', act: 2, t: 'Einsicht vira insight', who: 'Köhler; Hamilton', sp: ['chimpa'],
   d: { l: 'Tradução inglesa e primeiro artigo indexado com o termo' },
   o: 'A tradução inglesa da obra de Köhler verteu *Einsicht* ora como *insight*, ora como *intelligence*. No mesmo ano, Hamilton publicou o primeiro artigo indexado na PsycNET com insight no título, no sentido de resolução de problemas. O livro estimulou pesquisas com primatas, como as de Bingham (1929).',
   i: 'A partir daí, o insight passou a ser tratado como alternativa à lei do efeito e ao condicionamento pavloviano.',
   r: ['kohler1925', 'hamilton1925', 'bingham1929'],
   v: () => ({ bg: BGBASE + `<g transform="translate(10 28) scale(3)">${sprInner('livro')}</g>` + BTXT(28, 62, '1917 → 1925', 6, '#9aa0c8', 'middle'),
     E: [E('w1', { w: 50, h: 12, x: 62, y: 32, svg: '<text y="10" style="font:11px var(--vt),monospace;fill:#ece6d6">Einsicht</text>' }), E('w2', { w: 50, h: 12, x: 64, y: 32, o: 0, svg: '<text y="10" style="font:11px var(--vt),monospace;fill:#f5cf3b">insight</text>' })],
     sol: { w1: { o: 0, y: 20 }, w2: { o: 1 } } }) },
 { id: 'adams1929', y: 1929, yl: '1929', lane: 'n', act: 3, t: 'Gatos no problema de Köhler', who: 'Adams', sp: ['gato'],
   d: { l: 'Em puxar cordas, desempenho próximo ao dos chimpanzés' },
   o: 'Köhler (1928) sugeriu que a caixa-problema impedia soluções súbitas. Adams levou os problemas de Köhler para gatos, que, em tarefas de puxar cordas, tiveram desempenho próximo ao dos chimpanzés. Chamou esse desempenho de ideias articuladas, motivadas por uma antecipação das consequências (*foresight*).',
   i: 'O tipo de problema decide se a solução súbita pode ocorrer.',
   r: ['adams1929', 'kohler1928'],
   v: () => ({ bg: BGBASE + Array.from({ length: 4 }, (_, i) => `<rect x="${40 + i * 3}" y="34" width="1" height="38" fill="#5d6296"/>`).join(''),
     E: [sit(E('cat', { spr: 'gato', x: 8 })), E('s1', { path: 'M0 1 L64 1', stroke: '#c0c6e8', sw: .8, w: 64, h: 2, x: 30, y: 66 }), E('s2', { path: 'M0 1 L60 1', stroke: '#c0c6e8', sw: .8, w: 60, h: 2, x: 30, y: 70 }), E('fish', { w: 7, h: 3, x: 94, y: 65, fill: 'C' })],
     sol: { s1: { x: 6 }, fish: { x: 70 }, cat: { x: 18 } } }) },
 { id: 'maier1929', y: 1929.3, yl: '1929', lane: 'h', act: 3, t: 'Ratos, mesas e uma ponte', who: 'Maier', sp: ['rato'], star: 1,
   d: { ck: [['Experiências I e II no local do teste', true], ['Experiências I e II em outro local', false], ['Só uma das experiências', false]] },
   o: 'Na experiência I, os ratos aprenderam a subir e descer a escada de uma mesa. Na experiência II, aprenderam a subir do chão a uma segunda mesa e a cruzar uma ponte até um canto cercado da primeira. No teste, postos na primeira mesa com alimento no canto cercado, precisavam descer, subir à segunda mesa e cruzar a ponte. Os ratos com as duas experiências resolveram.',
   i: 'É o primeiro procedimento a treinar experiências separadas e testar sua combinação. Maier chamou o processo de raciocínio: a integração espontânea de experiências aprendidas isoladamente.',
   r: ['maier1929', 'maier1931b', 'maier1937'], play: 'maier', playTxt: 'Resolver as mesas de Maier',
   v: () => BGAMES.maier.lv[2]() },
 { id: 'manuais1929', y: 1929.6, yl: '1929–1936', lane: 't', act: 3, t: 'O insight nos manuais', who: 'Yerkes e Yerkes; Maier e Schneirla; Warden et al.', sp: [],
   d: { l: 'Capítulos próprios, em contraste com a aprendizagem associativa' },
   o: 'Manuais de psicologia comparada passaram a dedicar capítulos à aprendizagem por insight, em contraste com outras formas de aprendizagem associativa.',
   i: 'O termo continua presente nesses manuais até hoje, apesar das críticas.',
   r: ['yerkes1929', 'maierschneirla1935', 'warden1936'],
   v: () => ({ bg: BGBASE + '<rect x="8" y="54" width="112" height="3" fill="#6e4321"/>' + BTXT(26, 64, '1929', 6, '#9aa0c8', 'middle') + BTXT(64, 64, '1935', 6, '#9aa0c8', 'middle') + BTXT(102, 64, '1936', 6, '#9aa0c8', 'middle'),
     E: [E('b1', { spr: 'livro', s: 2, x: 14, y: 40 }), E('b2', { spr: 'livro', s: 2, x: 52, y: 40 }), E('b3', { spr: 'livro', s: 2, x: 90, y: 40 }), BT('i1', 14, 28, 'insight', { c: '#f5cf3b', o: 0 }), BT('i2', 52, 28, 'insight', { c: '#f5cf3b', o: 0 }), BT('i3', 90, 28, 'insight', { c: '#f5cf3b', o: 0 })],
     sol: { i1: { o: 1 }, i2: { o: 1 }, i3: { o: 1 } } }) },
 { id: 'tolman1930', y: 1930, yl: '1930', lane: 'n', act: 3, t: 'Insight em ratos', who: 'Tolman e Honzik', sp: ['rato'],
   d: { l: 'Rotas alternativas quando o caminho é bloqueado' },
   o: 'Em tarefas de desvio, com o caminho até o alimento bloqueado, ratos encontraram rotas alternativas de forma súbita (Helson, 1927; Hsiao, 1929). O artigo de Tolman e Honzik, intitulado “Insight” in rats, impulsionou uma série de publicações com o termo na década de 1930.',
   i: 'O debate seguinte, entre Tolman e Hull, opôs aprendizagem descontínua e aprendizagem estritamente contínua.',
   r: ['tolman1930', 'helson1927', 'hsiao1929'],
   v: () => ({ bg: '<rect width="128" height="80" fill="#0e1030"/><path d="M15 62 V18 H104 M22 66 H62 V18 M22 68 H116 V24" stroke="#2b2e55" stroke-width="7" fill="none"/><rect x="6" y="58" width="18" height="14" fill="#23264a" stroke="#5d6296" stroke-width=".6"/><rect x="98" y="6" width="26" height="18" fill="#23264a" stroke="#3bb36a" stroke-width=".8"/><rect x="108" y="13" width="5" height="3" fill="#f5cf3b"/>',
     E: [E('blk', { w: 4, h: 9, x: 76, y: 13.5, fill: 'r' }), E('rat', { spr: 'rato', x: 8, y: 61 })],
     sol: { rat: { x: 102, y: 9 } } }) },
 { id: 'skinner1930', y: 1930.5, yl: 'c. 1930', lane: 'h', act: 3, t: 'Os esquilos de Skinner', who: 'Skinner', sp: ['esquilo'],
   d: { l: 'Dados coletados e nunca publicados' },
   o: 'Ainda em Harvard, Skinner tentou replicar experimentos de Köhler com esquilos, animais com mãos que, em tese, permitem manipular ferramentas. Coletou os dados, mas não os publicou: insight, escreveu depois, não era uma palavra respeitável para um behaviorista.',
   i: 'Meio século depois, Skinner seria coautor dos estudos que simularam em pombos desempenhos tidos como complexos.',
   r: ['skinner1979'],
   v: () => ({ bg: BGBASE + '<path d="M98 56 H116 L114 72 H100 Z" fill="#23264a" stroke="#5d6296" stroke-width=".6"/>',
     E: [sit(E('esq', { spr: 'esquilo', s: 1.5, x: 14 })), E('pap', { w: 12, h: 14, x: 46, y: 34, svg: papel, rot: 0 })],
     sol: { pap: { x: 101, y: 46, rot: 25 } } }) },
 { id: 'hartmann1931', y: 1931, yl: '1931', lane: 't', act: 3, t: 'Um termo, vários fenômenos', who: 'Hartmann; Maier', sp: [],
   d: { l: 'Crítica aos critérios; definição como combinação de experiências' },
   o: 'Hartmann criticou a falta de critérios do conceito: insight cobria fenômenos diferentes. No mesmo ano, Maier definiu o insight como o que o organismo faz quando duas ou mais experiências isoladas se combinam, isto é, a experiência súbita de novas relações.',
   i: 'A crítica se repete desde então, e o termo nunca foi substituído.',
   r: ['hartmann1931', 'maier1931b'],
   v: () => ({ bg: BGBASE + '<text x="64" y="46" text-anchor="middle" style="font:16px var(--vt),monospace;fill:#ece6d6">insight</text>',
     E: [BT('q1', 20, 16, '?', { fs: 12, c: '#d55181', o: 0 }), BT('q2', 98, 12, '?', { fs: 10, c: '#c98500', o: 0 }), BT('q3', 106, 50, '?', { fs: 12, c: '#7fd3ee', o: 0 }), BT('q4', 14, 52, '?', { fs: 9, c: '#c98500', o: 0 }), BT('q5', 60, 6, '?', { fs: 9, c: '#7fd3ee', o: 0 })],
     sol: { q1: { o: 1 }, q2: { o: 1 }, q3: { o: 1 }, q4: { o: 1 }, q5: { o: 1 } } }) },
 { id: 'maier1931', y: 1931.4, yl: '1931', lane: 'n', act: 3, t: 'O problema das duas cordas', who: 'Maier', sp: ['humano'],
   d: { l: 'Uma dica do experimentador e quase todos resolvem' },
   o: 'Duas cordas pendem do teto, longe demais uma da outra para serem seguradas ao mesmo tempo. A solução é fazer uma delas balançar como pêndulo. Quando o experimentador esbarrava “por acaso” numa corda ao sair da sala, quase todos os participantes resolviam.',
   i: 'Uma pequena dica do ambiente rompe a fixação no uso habitual dos objetos.',
   r: ['maier1931a', 'maier1930'],
   v: () => ({ bg: '<rect width="128" height="80" fill="#0e1030"/><rect y="72" width="128" height="8" fill="#2b2e55"/><rect width="128" height="3" fill="#4a4f86"/>',
     E: [E('c1', { w: 1, h: 50, x: 30, y: 3, rot: 0, ox: .5, oy: 0, svg: '<rect width="1" height="46" fill="#9aa0c8"/><rect x="-1.5" y="45" width="4" height="5" fill="#e8442e"/>' }), E('c2', { w: 1, h: 46, x: 96, y: 3, fill: 'g' }), sit(E('hum', { spr: 'humano', s: 2, x: 72 }))],
     sol: { c1: { rot: -42 }, hum: { x: 62 } } }) },
 { id: 'pavlov1933', y: 1933, yl: 'anos 1930', lane: 'h', act: 3, t: 'Os chimpanzés de Pavlov', who: 'Pavlov', sp: ['chimpa'],
   d: { l: 'Rafael e Rosa, estudados por colegas de Pavlov' },
   o: 'Interessado nos trabalhos de Thorndike e de Köhler, Pavlov adquiriu dois chimpanzés, Rafael e Rosa, e tentou explicar a resolução de problemas pelos reflexos condicionados. Numa de suas últimas palestras, admitiu que animais também aprendem relações entre eventos e lamentou não ter dado mais atenção ao fenômeno.',
   i: 'Os estudos com Rafael continuaram com colegas de Pavlov e documentaram uma longa história de problemas resolvidos.',
   r: ['windholz1984', 'razran1961', 'krushinsky1990', 'ladygina1969'],
   v: () => ({ bg: BGBASE + fio(99, 0, 26), E: [E('ban', { spr: 'banana', x: 95, y: 26 }), sit(E('b1', { spr: 'caixa', s: 2, x: 22 })), sit(E('b2', { spr: 'caixa', s: 2, x: 48 })), sit(E('chi', { spr: 'chimpa', x: 4 }))],
     sol: { b1: { x: 89 }, b2: { x: 89, y: 44 }, chi: { x: 92, y: 28 }, ban: { o: 0 } } }) },
 { id: 'wolfe1934', y: 1934, yl: '1934', lane: 'h', act: 3, t: 'A réplica que falhou', who: 'Wolfe e Spragg', sp: ['rato'],
   d: { l: 'Sem replicação; Maier respondeu em 1935' },
   o: 'Wolfe e Spragg usaram um procedimento semelhante ao de Maier e não obtiveram o mesmo resultado. Questionaram se houve combinação de experiências ou apenas tentativa e erro. Maier respondeu em 1935.',
   i: 'O que conta como combinação de experiências segue em discussão na área.',
   r: ['wolfe1934', 'maier1935'],
   v: () => { const l = BGAMES.maier.lv[2](); l.E.push(BT('q', 70, 46, '?', { fs: 12, c: '#d55181', o: 0 })); l.sol = { rat: { x: 30, y: 64 }, q: { o: 1 } }; return l; } },
 { id: 'maier1936', y: 1936, yl: '1932–1936', lane: 'h', act: 3, t: 'Lesões e crianças', who: 'Maier', sp: ['rato', 'humano'],
   d: { l: 'Em crianças, só a partir dos 4 anos' },
   o: 'Maier mostrou que lesões cerebrais específicas prejudicam a combinação de experiências em ratos (1932) e que, em crianças, esse tipo de solução só aparece a partir dos quatro anos de idade (1936).',
   i: 'O mesmo arranjo serviu para comparar espécies, idades e condições neurológicas.',
   r: ['maier1932', 'maier1936'],
   v: () => ({ bg: BGBASE + BTXT(22, 28, '4 anos +', 7, '#c98500', 'middle'),
     E: [sit(E('cri', { spr: 'humano', s: 1.5, x: 16 })), E('p1', { w: 14, h: 12, x: 56, y: 48, svg: pecaA }), E('p2', { w: 14, h: 12, x: 98, y: 30, svg: pecaB })],
     sol: { p2: { x: 70, y: 48 } } }) },
 { id: 'grether1937', y: 1937, yl: '1937', lane: 'n', act: 3, t: 'Dois copos', who: 'Grether e Maslow', sp: ['macaco'],
   d: { l: 'Todos escolheram o copo de interior não revelado' },
   o: 'O experimentador escondia alimento em um de dois copos, mostrava ao macaco o interior do copo vazio e o deixava escolher. Todos escolheram o copo não revelado. Os autores chamaram esse desempenho de insight.',
   i: 'Variações do teste são usadas até hoje para estudar o raciocínio inferencial, ou escolha por exclusão.',
   r: ['grether1937'],
   v: () => ({ bg: BGBASE + '<rect x="44" y="64" width="72" height="3" fill="#6e4321"/>',
     E: [E('food', { w: 4, h: 3, x: 92, y: 61, fill: 'y', o: 0 }), E('ca', { w: 12, h: 12, x: 56, y: 38, svg: copo }), E('cb', { w: 12, h: 12, x: 88, y: 52, svg: copo }), sit(E('mac', { spr: 'macaco', x: 10 }))],
     sol: { ca: { y: 52 }, cb: { y: 36 }, food: { o: 1 }, mac: { x: 72 } } }) },
 { id: 'vatsuro1941', y: 1941, yl: '1941', lane: 'h', act: 4, t: 'Rafael e as balsas', who: 'Vatsuro', sp: ['chimpa'],
   d: { ck: [['Rafael: cadeia de 5 passos', true], ['Rosa', false]] },
   o: 'Durante nove anos, Vatsuro treinou cada passo de uma cadeia: empilhar caixas para pegar uma vareta, abrir uma caixa e tirar uma corda, puxar outra caixa e tirar um copo, encher o copo e apagar uma chama que bloqueava o alimento. O teste ocorreu sobre duas balsas num lago. Rafael não usou a água do lago: atravessou uma ponte instável até a cisterna em que havia sido treinado.',
   i: 'Treinada como um todo, a sequência produziu rigidez, e não a solução mais econômica.',
   r: ['reznikova2007', 'ladygina1969'], cit: 'Vatsuro (1941), citado em Reznikova (2007).',
   v: () => ({ bg: agua(60) + '<rect x="4" y="56" width="46" height="6" fill="#6e4321"/><rect x="80" y="56" width="44" height="6" fill="#6e4321"/><path d="M50 57 Q65 63 80 57" stroke="#c98a4b" stroke-width="1.2" fill="none"/><rect x="108" y="42" width="12" height="14" fill="#5d6296" stroke="#9aa0c8" stroke-width=".5"/>' + BTXT(64, 76, 'lago', 6, '#7fd3ee', 'middle') + BTXT(114, 39, 'cisterna', 5, '#9aa0c8', 'middle'),
     E: [E('food', { w: 4, h: 3, x: 42, y: 53, fill: 'y' }), E('fl', { spr: 'chama', s: 1.4, x: 32, y: 46 }), E('chi', { spr: 'chimpa', x: 10, y: 40 }), E('cup', { w: 4, h: 4, x: 22, y: 50, fill: 'g' })],
     sol: { chi: { x: 92 }, cup: { x: 104, y: 50 } } }) },
 { id: 'birch1945', y: 1945, yl: '1945', lane: 'h', act: 4, t: 'A ferramenta em T', who: 'Birch', sp: ['chimpa'],
   d: { ba: [['Antes', 6, 2], ['Após 3 dias com bastões', 6, 6]], l: 'Depois: todos resolveram prontamente' },
   o: 'Seis chimpanzés jovens viam uma fruta fora da jaula e, ao lado, uma ferramenta em forma de T. Só dois resolveram: Jojo, que já usava varetas no dia a dia, e Brad, que esbarrou na ferramenta por acaso. Depois de três dias com bastões soltos no viveiro, os seis resolveram o mesmo teste prontamente.',
   i: 'O manuseio prévio de objetos produziu o repertório que tornou a situação um problema solúvel.',
   r: ['birch1945', 'delage2006'],
   v: () => ({ bg: BGBASE + barras(36, 5),
     E: [sit(E('chi', { spr: 'chimpa', x: 6 })), E('T', { w: 24, h: 10, x: 16, y: 62, svg: ferrT }), sit(E('fr', { w: 6, h: 5, x: 84, fill: 'r' }))],
     sol: { T: { x: 42 }, fr: { x: 58 } } }) },
 { id: 'duncker1945', y: 1945.5, yl: '1945', lane: 'n', act: 4, t: 'Fixação funcional', who: 'Duncker; Luchins', sp: ['humano'],
   d: { l: 'O uso habitual do objeto bloqueia a solução' },
   o: 'Duncker, aluno de Köhler e de Wertheimer, consolidou problemas usados até hoje com humanos, como o da vela e o da irradiação. Descreveu a rigidez funcional: tentativas infrutíferas persistem quando o objeto só é usado na sua função habitual. Luchins (1942) mostrou efeito semelhante com problemas de jarras de água.',
   i: 'A história com um objeto pode atrapalhar a solução, e não só possibilitá-la.',
   r: ['duncker1945', 'luchins1942'],
   v: () => ({ bg: '<rect width="128" height="80" fill="#2a2440"/><path d="M0 20H128M0 40H128" stroke="#332c4e" stroke-width=".5"/><rect y="62" width="128" height="18" fill="#6e4321"/><rect y="62" width="128" height="1.2" fill="#8a5a34"/>',
     E: [E('box', { w: 14, h: 8, x: 52, y: 54, svg: caixaPercevejo }), E('cand', { w: 4, h: 12, x: 26, y: 54, fill: 'w', rot: 90 }), E('fl', { spr: 'chama', x: 55.5, y: 19, o: 0 }), E('mat', { w: 8, h: 2, x: 92, y: 60, fill: 'r' })],
     sol: { box: { y: 38 }, cand: { x: 57, y: 26, rot: 0 }, fl: { o: 1 } } }) },
 { id: 'hebb1949', y: 1949, yl: '1949', lane: 't', act: 4, t: 'Insight como aprendizagem', who: 'Hebb; Harlow', sp: ['macaco'],
   d: { l: 'Propriedade da aprendizagem, não processo à parte' },
   o: 'Hebb argumentou que, se o insight suplementa toda aprendizagem, como dizia Köhler, ele deixa de ser um processo à parte e passa a ser uma propriedade da aprendizagem, produto de arranjos que reorganizam experiências passadas. No mesmo ano, Harlow descreveu a formação de *learning sets*.',
   i: 'Os dois textos aproximam o insight da história de aprendizagem.',
   r: ['hebb1949', 'harlow1949'],
   v: () => ({ bg: BGBASE + '<rect x="46" y="58" width="70" height="4" fill="#6e4321"/>' + BTXT(80, 16, 'problema 1, 2, 3...', 6, '#9aa0c8', 'middle'),
     E: [E('food', { w: 4, h: 3, x: 92, y: 55, fill: 'y', o: 0 }), E('o1', { w: 10, h: 10, x: 56, y: 48, svg: circ(5, '#3987e5') }), E('o2', { w: 10, h: 10, x: 89, y: 48, fill: 'm' }), sit(E('mac', { spr: 'macaco', x: 10 }))],
     sol: { o2: { y: 34 }, food: { o: 1 }, mac: { x: 72 } } }) },
 { id: 'schiller1952', y: 1952, yl: '1952', lane: 'h', act: 4, t: 'A idade importa', who: 'Schiller', sp: ['chimpa'],
   d: { l: 'Antes dos 2 anos, raro; depois, uso espontâneo' },
   o: 'Schiller, aluno de Köhler, replicou Birch (1945) e controlou a idade dos chimpanzés. Animais com menos de dois anos raramente usavam ferramentas; a partir dos dois anos, todos aprendiam a manuseá-las espontaneamente quando tinham oportunidade.',
   i: 'Birch, Schiller e Maier formam a base do treino explícito de repertórios pré-requisito.',
   r: ['schiller1952'],
   v: () => ({ bg: BGBASE + BTXT(22, 44, '< 2 anos', 6, '#9aa0c8', 'middle') + BTXT(86, 30, '2 anos +', 6, '#c98500', 'middle'),
     E: [sit(E('jov', { spr: 'chimpa', s: .7, x: 16 })), E('st2', { w: 14, h: 2, x: 30, y: 69, fill: 'B' }), sit(E('adu', { spr: 'chimpa', x: 76 })), E('st', { w: 20, h: 2, x: 92, y: 69, fill: 'B', rot: 0 })],
     sol: { st: { x: 82, y: 52, rot: -50 } } }) },
 { id: 'thorpe1956', y: 1956, yl: '1956', lane: 't', act: 4, t: 'A definição de Thorpe', who: 'Thorpe', sp: [],
   d: { ck: [['Solução súbita', true], ['Apreensão de relações', true]] },
   o: 'Thorpe definiu insight como a produção súbita de uma resposta adaptativa nova, ou a solução de um problema pela reorganização súbita de experiências passadas. Os critérios são dois: a solução súbita e a apreensão de relações, vista na manutenção e na generalização do desempenho.',
   i: 'É a definição mais citada até hoje.',
   r: ['thorpe1956'],
   v: () => ({ bg: '<rect width="128" height="80" fill="#0e1030"/><rect x="16" y="20" width="12" height="12" fill="none" stroke="#9aa0c8"/><rect x="16" y="44" width="12" height="12" fill="none" stroke="#9aa0c8"/>' + BTXT(34, 30, 'solução súbita', 8, '#ece6d6') + BTXT(34, 54, 'apreensão de relações', 8, '#ece6d6'),
     E: [E('k1', { w: 12, h: 12, x: 16, y: 20, svg: checkSvg, o: 0 }), E('k2', { w: 12, h: 12, x: 16, y: 44, svg: checkSvg, o: 0 })],
     sol: { k1: { o: 1 }, k2: { o: 1 } } }) },
 { id: 'kohler1959', y: 1959, yl: '1959', lane: 't', act: 4, t: 'Köhler revê o termo', who: 'Köhler', sp: ['chimpa'],
   d: { l: 'Não se resolve um problema “por insight”' },
   o: 'Depois de críticas repetidas, Köhler esclareceu que perceber uma relação é diferente de resolver um problema por insight: o animal pode notar muitas relações, e atentar para a relação certa pode ocorrer por razões alheias ao insight. Admitiu que nem para ele o ponto tinha sido sempre claro.',
   i: 'A revisão aproxima o insight do que hoje se chama entendimento de causalidade.',
   r: ['kohler1959', 'henle1985'],
   v: () => ({ bg: BGBASE + '<text x="76" y="34" text-anchor="middle" style="font:9px var(--vt),monospace;fill:#ece6d6">solução por insight</text>',
     E: [sit(E('chi', { spr: 'chimpa', x: 6 })), E('str', { w: 80, h: 1.5, x: 36, y: 30, fill: 'r', o: 0 }), BT('rel', 42, 44, 'relação ≠ solução', { fs: 8, c: '#f5cf3b', o: 0 })],
     sol: { str: { o: 1 }, rel: { o: 1 } } }) },
 { id: 'voronin1967', y: 1967, yl: '1967', lane: 'h', act: 5, t: 'Lada e o lago', who: 'Voronin e Firsov', sp: ['chimpa'],
   d: { ck: [['Lada: água do lago, solução nunca treinada', true]] },
   o: 'Voronin e Firsov repetiram o estudo de Vatsuro com a chimpanzé Lada, mas treinaram cada habilidade separadamente e com utensílios variados: ela aprendeu a retirar água de várias fontes, com vários objetos côncavos. No teste, apanhou água do lago com o objeto mais próximo e apagou a chama.',
   i: 'Treinos independentes favoreceram a solução econômica; a cadeia treinada inteira, no caso de Rafael, favoreceu a rigidez.',
   r: ['reznikova2007'], cit: 'Voronin e Firsov (1967), citados em Reznikova (2007).',
   v: () => ({ bg: agua(60) + '<rect x="40" y="56" width="84" height="6" fill="#6e4321"/>' + BTXT(18, 76, 'lago', 6, '#7fd3ee', 'middle'),
     E: [E('food', { w: 4, h: 3, x: 112, y: 53, fill: 'y' }), E('fl', { spr: 'chama', s: 1.4, x: 100, y: 46 }), E('chi', { spr: 'chimpa', x: 46, y: 40 }), E('cup', { w: 6, h: 4, x: 40, y: 58, svg: tigela })],
     sol: { fl: { o: 0 }, chi: { x: 82 }, cup: { x: 94, y: 50 } } }) },
 { id: 'gallup1970', y: 1970, yl: '1970', lane: 'n', act: 5, t: 'O espelho', who: 'Gallup', sp: ['chimpa'],
   d: { sq: [4, 4], l: '4 de 4 inspecionaram a marca no espelho' },
   o: 'Quatro chimpanzés expostos a espelhos passaram a usar o reflexo para inspecionar o próprio corpo. Gallup pintou marcas vermelhas no rosto dos animais anestesiados; diante do espelho, eles inspecionaram as marcas.',
   i: 'O teste virou padrão de autorreconhecimento, e poucas espécies tiveram o mesmo resultado.',
   r: ['gallup1970'],
   v: () => ({ bg: BGBASE + espelho(78, 18, 40, 54),
     E: [sit(E('chi', { spr: 'chimpa', x: 40 })), sit(E('ref', { spr: 'chimpa', flip: 1, x: 104, o: .6 })), E('m1', { w: 2, h: 2, x: 45, y: 60, fill: 'r' }), E('m2', { w: 2, h: 2, x: 109, y: 60, fill: 'r', o: .6 }), BT('ex', 58, 44, '!', { fs: 12, c: '#f5cf3b', o: 0 })],
     sol: { chi: { x: 54 }, ref: { x: 90 }, m1: { x: 59 }, m2: { x: 95 }, ex: { o: 1 } } }) },
 { id: 'premack1978', y: 1978, yl: '1978', lane: 'n', act: 5, t: 'Cognição em chimpanzés', who: 'Premack e Woodruff', sp: ['chimpa', 'humano'],
   d: { l: 'Origem da linha de cognição e causalidade' },
   o: 'O trabalho de Premack e Woodruff sobre as capacidades cognitivas de chimpanzés é uma das origens da linha que propõe formas de aprendizagem que suplementam os processos associativos, como o entendimento de causalidade entre ações e consequências.',
   i: 'Nessa linha, o treino explícito de pré-requisitos é visto como desnecessário, e Köhler é o precursor.',
   r: ['premack1978'],
   v: () => ({ bg: BGBASE + fio(108, 0, 26),
     E: [E('ban', { spr: 'banana', x: 104, y: 26 }), sit(E('hum', { spr: 'humano', s: 2, x: 92 })), sit(E('chi', { spr: 'chimpa', x: 14 })), E('bub', { w: 30, h: 21, x: 24, y: 22, o: 0, svg: `<rect width="30" height="16" fill="#ece6d6"/><path d="M4 16 L1 21 L9 16Z" fill="#ece6d6"/><g transform="translate(9 4) scale(1.2)">${sprInner('caixa')}</g>` })],
     sol: { bub: { o: 1 }, hum: { x: 86 } } }) },
 { id: 'epstein1981', y: 1981, yl: '1981', lane: 'h', act: 5, t: 'Pombos diante do espelho', who: 'Epstein, Lanza e Skinner', sp: ['pombo'],
   d: { l: 'Depois de treino, pombos inspecionam a marca' },
   o: 'No *Columban Simulation Project*, Epstein, Lanza e Skinner treinaram pombos a identificar estímulos com o auxílio de um espelho. Depois do treino, os pombos inspecionavam uma marca no próprio corpo, como os chimpanzés de Gallup.',
   i: 'O estudo mostrou o alcance do treino explícito e foi o mais criticado do projeto (Gallup, 1984); o primatologista de Waal (2001) chegou a chamá-lo de uma das maiores farsas da ciência do comportamento.',
   r: ['epstein1981b', 'epstein1981', 'gallup1984', 'dewaal2001'],
   v: () => ({ bg: BGBASE + espelho(82, 26, 36, 46),
     E: [sit(E('p1', { spr: 'pombo', s: 1.5, x: 50 })), sit(E('p2', { spr: 'pomboBica', s: 1.5, x: 50, o: 0 })), sit(E('ref', { spr: 'pombo', s: 1.5, flip: 1, x: 97.5, o: .55 })), E('dot', { w: 2, h: 2, x: 57, y: 66, fill: 'C' })],
     sol: { p1: { o: 0 }, p2: { o: 1 } } }) },
 { id: 'memoranda1981', y: 1981, yl: '1981', lane: 'h', act: 5, t: 'Memorandos e interconexão de repertórios', who: 'Epstein e Skinner', sp: ['pombo'],
   d: { l: 'Repertórios de falante e de ouvinte se interconectam' },
   o: 'Epstein e Skinner descreveram a emergência do uso de memorandos por pombos a partir da interconexão de repertórios de falante e de ouvinte treinados anteriormente. É nesse estudo que aparece a expressão *interconnection of repertoires*.',
   i: 'A investigação de novas organizações comportamentais antecedeu os experimentos com ferramenta (1983) e com a caixa (1984); a diversidade de nomes para o processo acompanha a área desde essas primeiras formulações.',
   r: ['epsteinskinner1981'],
   v: () => ({ bg: BGBASE + '<rect x="78" y="22" width="40" height="34" fill="#23264a" stroke="#5d6296" stroke-width=".6"/>' + ['#e8442e', '#3987e5', '#3bb36a'].map((c, k) => `<circle cx="${88 + k * 10}" cy="32" r="3.2" fill="${c}"/>`).join('') + '<rect x="84" y="42" width="28" height="8" fill="#ece6d6"/>',
     E: [sit(E('p1', { spr: 'pombo', s: 1.5, x: 34 })), sit(E('p2', { spr: 'pomboBica', s: 1.5, x: 58, o: 0 })), E('memo', { w: 12, h: 8, x: 90, y: 42, o: 0, svg: '<rect width="12" height="8" fill="#f5cf3b"/><path d="M2 2.5H10M2 5.5H8" stroke="#6e4321" stroke-width=".8"/>' })],
     sol: { p1: { o: 0 }, p2: { o: 1 }, memo: { o: 1 } } }) },
 { id: 'baxley1982', y: 1982, yl: '1982', lane: 't', act: 5, t: 'As simulações em filme', who: 'Baxley', sp: ['pombo'],
   d: { l: 'Documentário sobre o Columban Simulation Project' },
   o: 'Antes da publicação na *Nature*, registros do experimento da caixa e da banana já figuravam no documentário *Cognition, Creativity, and Behavior: The Columban Simulations*, que a American Psychological Association reconheceu como o melhor filme educacional daquele ano (Epstein, 2006).',
   i: 'O registro audiovisual virou objeto de estudo: para Schultz-Figueroa (2023), observar o comportamento do animal sem conhecer sua história favorece interpretações mentalistas.',
   r: ['baxley1982', 'epstein2006', 'schultz2023'],
   v: () => ({ bg: BGBASE + '<rect x="20" y="10" width="88" height="54" fill="#07081a" stroke="#5d6296" stroke-width="1"/>' + [24, 34, 44, 54].map(y => `<rect x="14" y="${y}" width="4" height="3" fill="#5d6296"/><rect x="110" y="${y}" width="4" height="3" fill="#5d6296"/>`).join(''),
     E: [E('box', { spr: 'caixa', s: 1.4, x: 40, y: 54.2 }), E('pom', { spr: 'pombo', s: 1.2, x: 70, y: 53.2 }), E('ban', { spr: 'banana', x: 72, y: 20, o: 1 })],
     sol: { box: { x: 66 }, pom: { x: 68, y: 43.4 }, ban: { o: 0 } } }) },
 { id: 'andronis1983', y: 1983, yl: '1983', lane: 't', act: 5, t: 'Adução e coadução', who: 'Andronis', sp: ['pombo'],
   d: { l: 'Comportamento novo a partir de contingências combinadas' },
   o: 'Andronis chamou de coadução a nova combinação de classes de comportamento selecionada por uma contingência em vigor, e de adução a seleção imediata de variantes de uma resposta modeladas antes por contingências distintas (Layng & Andronis, 1984).',
   i: 'Johnson e Layng (1992) descreveram a recombinação de repertórios como um caso de adução e coadução.',
   r: ['andronis1983', 'layng1984', 'johnson1992'],
   v: () => ({ bg: BGBASE + '<rect x="72" y="14" width="44" height="44" fill="#23264a" stroke="#5d6296" stroke-width=".6"/>' + [['#e8442e', '#3987e5', '#3bb36a'], ['#9aa0c8', '#23264a', '#ece6d6'], ['#f5cf3b', '#e45a93', '#7fd3ee']].map((row, r) => row.map((c, k) => k === 1 && r === 1 ? '' : `<circle cx="${80 + k * 14}" cy="${22 + r * 14}" r="4" fill="${c}"/>`).join('')).join(''),
     E: [sit(E('pom', { spr: 'pombo', s: 1.5, x: 26 })), E('nov', { w: 10, h: 10, x: 89, y: 31, o: 0, svg: '<circle cx="5" cy="5" r="4" fill="#c98500" stroke="#f5cf3b" stroke-width="1.2"/>' })],
     sol: { nov: { o: 1 }, pom: { x: 52 } } }) },
 { id: 'fim', y: 1984, yl: '1983–1984', lane: 't', act: 5, t: 'Começa a linha experimental', who: 'Epstein e colaboradores', sp: ['pombo'], fim: [1, 2],
   d: { l: 'Os dois primeiros estudos da revisão' },
   o: 'Epstein e Medalie (1983) relataram o uso espontâneo de uma ferramenta por um pombo. Epstein, Kirshnit, Lanza e Rubin (1984) partiram do problema da caixa de Sultão e treinaram em pombos, separadamente, empurrar uma caixa até um alvo e subir na caixa para bicar uma banana. Os quatro pombos com os dois treinos resolveram o teste, três deles de forma rápida e contínua. Sem o treino de subir ou o de empurrar, nenhum resolveu; dos dois treinados a empurrar sem alvo, apenas um resolveu, por uma sequência errática.',
   i: 'Daqui em diante, a linha do tempo principal acompanha as 42 publicações da revisão.',
   r: ['epstein1983', 'epstein1984'],
   v: () => ({ bg: BGBASE + fio(99, 0, 40), E: [E('ban', { spr: 'banana', x: 95, y: 40 }), sit(E('box', { spr: 'caixa', s: 2, x: 22 })), sit(E('pom', { spr: 'pombo', s: 1.3, x: 56 }))],
     sol: { box: { x: 88 }, pom: { x: 92, y: 46.3 }, ban: { o: 0 } } }) },
];

/* ====================== modos bônus: motor ====================== */

/* ---------- minijogo bônus: as mesas de Maier (1929) ----------
   Mesa 1 (x 12–62) com escada à esquerda e um canto cercado (x 46–62).
   Mesa 2 (x 82–116) com escada à direita, ligada ao canto por uma ponte.
   O rato só passa de um lugar a outro por escadas e pela ponte. */
function maierBg(b) {
  let s = BGBASE + '<rect x="12" y="38" width="50" height="3" fill="#8a5a34"/><rect x="14" y="41" width="2" height="31" fill="#6e4321"/><rect x="58" y="41" width="2" height="31" fill="#6e4321"/>' + escadaV(3, 38, 72)
    + '<rect x="43" y="20" width="1" height="18" fill="#c0c6e8"/><rect x="45.5" y="20" width="1" height="18" fill="#c0c6e8"/><rect x="43" y="20" width="3.5" height="1" fill="#c0c6e8"/>' + BTXT(30, 47, 'mesa 1', 5, '#5d6296', 'middle');
  if (b) s += '<rect x="82" y="38" width="34" height="3" fill="#8a5a34"/><rect x="84" y="41" width="2" height="31" fill="#6e4321"/><rect x="112" y="41" width="2" height="31" fill="#6e4321"/>' + escadaV(118, 38, 72)
    + '<rect x="62" y="38.6" width="20" height="1.6" fill="#c98a4b"/>' + BTXT(99, 47, 'mesa 2', 5, '#5d6296', 'middle');
  return s;
}
const MZ_HINT = ['Leve o rato da mesa até o chão, pela escada.', 'Do chão, leve o rato ao canto cercado da mesa 1, passando pela mesa 2.', 'O alimento está no canto cercado da mesa 1. Resolva.'];
function mzLevel(i) {
  const b = i > 0, z0 = i === 1 ? 'F' : 'A', goal = i === 0 ? 'F' : 'C', p0 = z0 === 'A' ? [22, 30] : [60, 64];
  const L = { b, z0, p0, goal, hint: MZ_HINT[i], bg: maierBg(b),
    E: [goal === 'F' ? E('food', { w: 5, h: 3, x: 86, y: 69, fill: 'y' }) : E('food', { w: 5, h: 3, x: 54, y: 35, fill: 'y' }), E('rat', { spr: 'rato', x: p0[0], y: p0[1], drag: 'xy' })],
    sol: goal === 'F' ? { rat: { x: 72, y: 64 }, food: { o: 0 } } : { rat: { x: 47, y: 30 }, food: { o: 0 } } };
  L.drop = (e, G) => mzDrop(e, G, L);
  return L;
}
async function mzDrop(e, G, L) {
  if (e.id !== 'rat' || G.busy) return;
  G.zone = G.zone || L.z0; G.pos = G.pos || { x: L.p0[0], y: L.p0[1] };
  const cx = e.x + e.w / 2, cy = e.y + e.h / 2, from = G.zone;
  const to = cy >= 52 ? 'F' : cx < 44 ? 'A' : cx < 62 ? 'C' : L.b ? 'B' : 'X';
  const back = () => G.anim('rat', G.pos, 220);
  const ADJ = { A: ['F'], F: L.b ? ['A', 'B'] : ['A'], B: ['F', 'C'], C: ['B'] };
  if (to === 'X') { back(); G.say('Não há onde apoiar o rato aí.'); return; }
  if (to !== from && !ADJ[from].includes(to)) {
    back(); G.say(from === 'A' && to === 'C' ? 'A grade fecha esse canto da mesa.' : to === 'C' ? 'Não há escada até o canto cercado.' : 'Não há passagem direta entre as duas mesas.'); return;
  }
  const cl = (v, a, z) => Math.max(a, Math.min(z, v));
  const T = to === 'A' ? [cl(e.x, 12, 29), 30] : to === 'C' ? [47, 30] : to === 'B' ? [cl(e.x, 62, 102), 30] : [cl(e.x, 0, 114), 64];
  const LA = 0, LB = 114;
  const path = from === to ? [T] : { AF: [[LA, 30], [LA, 64, 1], T], FA: [[LA, 64], [LA, 30, 1], T], FB: [[LB, 64], [LB, 30, 1], T], BF: [[LB, 30], [LB, 64, 1], T], BC: [T], CB: [T] }[from + to];
  G.busy = 1; const h = document.getElementById('ghint'); if (h) h.textContent = L.hint;
  await G.anim('rat', G.pos, 160);
  for (const [x, y, sobe] of path) {
    const r = G.E.rat; if (sobe) G.set('rat', { spr: 'ratoSobe' }); else if (r.spr !== 'rato') G.set('rat', { spr: 'rato' });
    await G.anim('rat', { x, y }, Math.max(140, Math.hypot(x - r.x, y - r.y) * 11));
  }
  G.set('rat', { spr: 'rato' }); G.zone = to; G.pos = { x: T[0], y: T[1] }; G.busy = 0;
  if (to === L.goal) { if (to === 'F') await G.anim('rat', { x: 74 }, 380); G.anim('food', { o: 0 }, 200); G.pop(G.E.food.x, G.E.food.y - 4, '+1'); G.win(); }
}
BGAMES.maier = {
  k: 'maier', task: 'Mesas de Maier (1929)', nome: 'Raciocínio em ratos', sp: 'rato', rep: ['Descer da mesa pela escada', 'Subir à mesa 2 e cruzar a ponte'],
  fim: 'Você combinou <em>descer da mesa</em> com <em>subir à mesa 2 e cruzar a ponte</em>, aprendidos em separado. Maier (1929) chamou essa integração de raciocínio. Ratos treinados em outro local, ou com só uma das experiências, não resolveram.',
  volta: 'prehistoria', voltaTxt: 'Voltar à pré-história ▶',
  lv: [() => mzLevel(0), () => mzLevel(1), () => mzLevel(2)],
};

/* ---------- vinhetas animadas: alternam início e desfecho ---------- */
const LANE = { h: ['História de treino', '#c98500'], n: ['Problema novo, sem treino', '#2f8fd0'], t: ['Conceitos e debates', '#d55181'] };
const PRE_BY = Object.fromEntries(PRE.map((e, i) => { e.ix = i; return [e.id, e]; }));
const nPre = () => Object.keys(S.pre || {}).filter(k => PRE_BY[k]).length;
const VIG = new Set(); let vigT = null, vigSt = 0;
const vigIO = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(x => { x.target._off = !x.isIntersecting; })) : null;
function vigSet(n, st) {
  const l = n._v, svg = n.querySelector('svg'); if (!svg) return;
  l.E.forEach(e => { const p = st ? Object.assign({}, e, l.sol[e.id] || {}) : e, g = svg.querySelector(`.ge[data-id="${e.id}"]`); if (!g) return;
    g.style.transform = `translate(${p.x}px,${p.y}px)`; g.style.opacity = p.o == null ? 1 : p.o; const r = g.querySelector('.grot'); if (r) r.style.transform = `rotate(${p.rot || 0}deg)`; });
}
function vigMount(root) {
  $$('[data-vig],[data-kvig]', root).forEach(n => { if (n._v) return; const f = n.dataset.kvig ? (KT[n.dataset.kvig] || {}).v : (PRE_BY[n.dataset.vig] || {}).v; if (!f) return; n._v = f(); VIG.add(n); if (vigIO) vigIO.observe(n); if (REDUCE) vigSet(n, 1); });
  if (!vigT && !REDUCE) vigT = setInterval(() => { vigSt = 1 - vigSt; VIG.forEach(n => { if (!n.isConnected) { VIG.delete(n); if (vigIO) vigIO.unobserve(n); return; } if (!n._off) vigSet(n, vigSt); }); }, 1800);
}
const spMini = k => espImg(k, 'spm');
const sqs = (n, ok) => `<span class="evsq" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i class="${i < ok ? 'on' : ''}"></i>`).join('')}</span>`;
function evData(e, small) {
  const d = e.d || {}; let h = '';
  if (d.sq) h += `<span class="evrow">${sqs(d.sq[0], d.sq[1])}<span class="vt">${d.sq[1]}/${d.sq[0]}</span></span>`;
  if (d.ba) h += d.ba.map(([l, n, ok]) => `<span class="evrow">${sqs(n, ok)}<span class="vt">${ok}/${n}</span><em>${esc(l)}</em></span>`).join('');
  if (d.ck) h += `<span class="evck">${d.ck.map(([l, ok]) => `<span class="${ok ? 'y' : 'n'}">${ok ? '✓' : '✗'} ${esc(l)}</span>`).join('')}</span>`;
  if (d.l && !(small && d.ck)) h += `<span class="evl">${esc(d.l)}</span>`;
  return `<span class="evd">${h}</span>`;
}

/* ---------- tela: pré-história ---------- */
function evCard(e) {
  const seen = (S.pre || {})[e.id];
  return `<button class="ev${e.lane === 't' ? ' evc' : ''}${seen ? ' seen' : ''}${e.star ? ' star' : ''}" style="--ln:${LANE[e.lane][1]}" data-ev="${e.id}" aria-label="${esc(e.yl + ', ' + e.t + (seen ? ', visto' : ''))}">
<span class="vig" data-vig="${e.id}">${stageSvg(e.v(), 'isvg')}</span>
<span class="evb"><span class="evy">${esc(e.yl)}</span><b>${esc(e.t)}</b><span class="evw">${e.sp.map(spMini).join('')}<span>${esc(e.who)}</span></span>${evData(e, true)}</span>
${seen ? '<span class="evok" aria-hidden="true">✓</span>' : ''}${e.play ? '<span class="evplay">▶ jogável</span>' : ''}</button>`;
}
function preRows() {
  const rows = []; let act = 0, open = null;
  PRE.forEach(e => {
    if (e.act !== act) { act = e.act; open = null; rows.push({ act }); }
    if (e.lane === 't') { open = null; rows.push({ c: e }); return; }
    if (open && !open[e.lane]) { open[e.lane] = e; open = null; return; }
    open = { [e.lane]: e }; rows.push(open);
  });
  return rows.map(r => {
    if (r.act) return `<div class="pact"><span>${ROMAN[r.act - 1]}</span><b>${esc(PRE_ACTS[r.act].t)}</b><i>${PRE_ACTS[r.act].y}</i></div>`;
    if (r.c) return `<div class="prw c"><span class="pyr">${esc(r.c.yl)}</span>${evCard(r.c)}</div>`;
    const ys = [...new Set([r.h, r.n].filter(Boolean).sort((a, b) => a.y - b.y).map(e => e.yl))].join(' · ');
    return `<div class="prw"><div class="pl">${r.h ? evCard(r.h) : ''}</div><span class="pyr">${esc(ys)}</span><div class="pr">${r.n ? evCard(r.n) : ''}</div></div>`;
  }).join('');
}
function preChart() {
  const X0 = 1895, X1 = 1987, W = 1000, L = 16, R = 16, x = y => L + (y - X0) / (X1 - X0) * (W - L - R), ly = { h: 40, t: 74, n: 108 };
  const acts = [[X0, 1912], [1912, 1927], [1927, 1939], [1939, 1962], [1962, X1]];
  let s = acts.map(([a, b], i) => `<rect x="${x(a)}" y="8" width="${x(b) - x(a)}" height="122" fill="${i % 2 ? '#191b38' : '#111329'}"/><text x="${(x(a) + x(b)) / 2}" y="22" text-anchor="middle" class="pcx">${ROMAN[i]}</text>`).join('');
  s += Object.entries(ly).map(([k, yy]) => `<line x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}" stroke="${LANE[k][1]}" stroke-opacity=".35"/>`).join('');
  for (let d = 1900; d <= 1980; d += 10) s += `<line x1="${x(d)}" x2="${x(d)}" y1="130" y2="135" stroke="#5d6296"/><text x="${x(d)}" y="150" text-anchor="middle" class="pct">${d}</text>`;
  const placed = [];
  PRE.forEach(e => {
    const cx = x(e.y); let off = 0;
    for (const o of [0, -11, 11, -22, 22]) if (!placed.some(p => p.l === e.lane && p.o === o && Math.abs(p.x - cx) < 10)) { off = o; break; }
    placed.push({ l: e.lane, x: cx, o: off });
    const on = (S.pre || {})[e.id], c = LANE[e.lane][1], cy = ly[e.lane] + off;
    s += `<g class="pcd${on ? ' on' : ''}" data-ev="${e.id}"><title>${esc(e.yl + ' · ' + e.t)}</title><rect x="${cx - 4.5}" y="${cy - 4.5}" width="9" height="9" fill="${on ? c : '#0d0e1f'}" stroke="${c}" stroke-width="2"/><rect x="${cx - 8}" y="${cy - 8}" width="16" height="16" fill="transparent"/></g>`;
  });
  return `<svg class="prechart" viewBox="0 0 ${W} 156" role="img" aria-label="Os ${PRE.length} momentos por ano e por linha de pesquisa">${s}</svg>`;
}
const preEmp = () => PRE.filter(e => e.lane !== 't').length;
function prehistoria() {
  const n = nPre(), cnt = k => PRE.filter(e => e.lane === k).length;
  [['#preN', PRE.length], ['#preEmp', preEmp()], ['#preCon', cnt('t')]].forEach(([q, v]) => { const el = $(q); if (el) el.textContent = v; });
  $('#preBox').innerHTML = `<div class="prebar"><div class="prelg">${Object.entries(LANE).map(([k, [l, c]]) => `<span><i style="background:${c}"></i>${l} <b>${cnt(k)}</b></span>`).join('')}</div>
<div class="preprog"><span class="vt">${n}/${PRE.length} vistos</span><span class="bar"><b style="width:${n / PRE.length * 100}%"></b></span></div></div>
<div class="panel prechartw">${preChart()}</div>
<div class="pre-tl">${preRows()}</div>
<p class="u-faint prefonte">Momentos e referências organizados a partir da introdução de ${md(PRE_FONTE)} Quando a tese cita uma fonte secundária, a ficha indica “citado em”.</p>`;
  vigMount($('#preBox'));
}

/* ---------- ficha de um momento (janela) ---------- */
let PRECUR = null;
function openEv(id) {
  const e = PRE_BY[id]; if (!e) return; S.pre = S.pre || {}; const first = !S.pre[id]; PRECUR = id;
  const fim = e.fim ? `<div class="evfim">${e.fim.map(n => { const s = byN[n]; return s ? `<button class="btn" data-go-n="${n}">${esc(s.ref)} · N ${s.N} · resolveram ${esc(s.rp)} ▶</button>` : ''; }).join('')}</div>` : '';
  $('#mbox').innerHTML = `<div class="evm" style="--ln:${LANE[e.lane][1]}">
<div class="evmh"><div><div class="kick" id="mTitle"><span class="evlane">${esc(LANE[e.lane][0])}</span> · ato ${ROMAN[e.act - 1]}: ${esc(PRE_ACTS[e.act].t)}</div><h3><span class="evy">${esc(e.yl)}</span>${esc(e.t)}</h3><div class="evw">${e.sp.map(spMini).join('')}<span>${esc(e.who)}</span></div></div>
<div class="evnav"><button class="btn" data-evnav="-1" aria-label="Momento anterior"${e.ix ? '' : ' disabled'}>◀</button><span class="vt">${e.ix + 1}/${PRE.length}</span><button class="btn" data-evnav="1" aria-label="Próximo momento"${e.ix < PRE.length - 1 ? '' : ' disabled'}>▶</button><button class="btn" data-close aria-label="Fechar">✕</button></div></div>
<div class="evmg"><span class="vig big" data-vig="${e.id}">${stageSvg(e.v(), 'isvg')}</span>${evData(e)}</div>
<p class="evo">${md(e.o)}</p>
<div class="evi"><b>Por que importa</b>${md(e.i)}</div>
${e.play || e.fim || e.go ? `<div class="u-row evact">${e.play ? `<button class="btn hot" data-game="${e.play}">▶ ${esc(e.playTxt)}</button>` : ''}${e.go ? `<button class="btn" data-go="${e.go}">${esc(e.goTxt)} ▶</button>` : ''}${fim}</div>` : ''}
<div class="evrefs"><h4>Referências</h4><ul>${e.r.map(k => `<li>${md(PREF[k])}</li>`).join('')}</ul>${e.cit ? `<p class="u-faint">${esc(e.cit)}</p>` : ''}</div></div>`;
  $('#modal').classList.add('on', 'wide'); $('#mbox').scrollTop = 0;
  vigMount($('#mbox')); const big = $('#mbox .vig.big'); if (big && !REDUCE) setTimeout(() => big.isConnected && vigSet(big, 1), 350);
  if (first) {
    S.pre[id] = 1; save(); addPts(10, false); SFX.coin(); checkAch();
    $$(`.ev[data-ev="${id}"]`).forEach(c => { c.classList.add('seen'); if (!$('.evok', c)) c.insertAdjacentHTML('beforeend', '<span class="evok" aria-hidden="true">✓</span>'); });
    $$(`.pcd[data-ev="${id}"]`).forEach(g => { g.classList.add('on'); const r = $('rect', g); r.setAttribute('fill', LANE[e.lane][1]); });
    const p = $('#preBox .preprog'); if (p) { const n = nPre(); $('.vt', p).textContent = `${n}/${PRE.length} vistos`; $('.bar b', p).style.width = n / PRE.length * 100 + '%'; }
  }
}
function evNav(d) { const e = PRE_BY[PRECUR]; if (!e) return; const nx = PRE[e.ix + d]; if (!nx) return; openEv(nx.id); const c = $(`#preBox .ev[data-ev="${nx.id}"]`); if (c) c.scrollIntoView({ block: 'center', behavior: REDUCE ? 'auto' : 'smooth' }); }

/* ---------- tela: entrada dos modos bônus ---------- */
function bonusHub() {
  const n = nPre(), big = id => stageSvg(PRE_BY[id].v(), 'isvg');
  $('#bonusBox').innerHTML = `<div class="bgrid">
<button class="bcard panel" data-go="prehistoria"><span class="vig" data-vig="kohler1917a">${big('kohler1917a')}</span><span class="bcb"><span class="kick">Aba Pré-história</span><b>Pré-história da recombinação</b><span class="bcs">Do Köhler ao Epstein, 1898–1984</span>
<span class="bcn"><span><b>${PRE.length}</b>momentos</span><span><b>3</b>linhas</span><span><b>${n}</b>vistos</span></span><span class="btn hot">Entrar ▶</span></span></button>
<button class="bcard panel" data-go="kohler"><span class="vig" data-kvig="composto">${stageSvg(KT.composto.v(), 'isvg')}</span><span class="bcb"><span class="kick">Bônus</span><b>A origem do insight</b><span class="bcs">Köhler e os chimpanzés de Tenerife, em ordem de data</span>
<span class="bcn"><span><b>${KH_ORD.length}</b>chimpanzés</span><span><b>${KH.length}</b>registros</span><span><b>${nKh()}</b>vistos</span></span><span class="btn hot">Entrar ▶</span></span></button></div>
<div class="panel bgame"><div class="bgi">${procIllus('maier', true)}</div><div class="bgt"><div class="kick">Minijogo bônus</div><b>As mesas de Maier (1929)</b><p>O primeiro procedimento que treinou duas experiências em separado e testou a combinação delas.</p><div class="u-row">${gameStatus('maier')}<button class="btn hot" data-game="maier">▶ Jogar</button></div></div></div>`;
  vigMount($('#bonusBox')); illusRun($('#bonusBox'));
}

/* ====================== modo bônus: Köhler em Tenerife (dados) ======================
   Fonte: Delage (2006), Anexo I, que reordena por data e por sujeito os experimentos
   que Köhler (1917/1957) apresentou agrupados por tipo de tarefa.
   r: ok = resolveu; pa = resolveu em parte, com ajuda ou de modo não programado;
      no = não resolveu; nd = sem registro do desempenho. */
const KH_FONTE = ['delage2006', 'kohler1957'];
const KH_FAM = {
  des: ['Desvios e rotas indiretas', '#c98500'],
  uso: ['Uso de objetos', '#2f8fd0'],
  fab: ['Fabricação e construção', '#d55181'],
  int: ['Objetivos intermediários', '#8a6ad6'],
};
const KH_RES = { ok: ['resolveu', '●'], pa: ['em parte', '◐'], no: ['não resolveu', '✕'], nd: ['sem registro', '○'] };
const KH_CH = {
  sultao: { n: 'Sultão', s: 'macho', d: 'O sujeito mais testado. Köhler afirma que ele já usava bastões antes de chegar à estação.' },
  koko: { n: 'Koko', s: 'macho', d: 'Chegou em 11/07/1914 e ficava preso a uma árvore por uma corrente. Morreu pouco depois.' },
  chica: { n: 'Chica', s: 'fêmea', d: 'Testada quase sempre em grupo, com Grande, Rana ou Tercera.' },
  grande: { n: 'Grande', s: 'fêmea', d: 'Testada em grupo; dois de seus testes são de 1916.' },
  rana: { n: 'Rana', s: 'fêmea', d: 'Segundo Delage, nunca havia passado por tarefas com bastões antes do teste de 1916.' },
  tschego: { n: 'Tschego', s: 'fêmea', d: 'Vivia num quarto em que os únicos objetos móveis eram palha e um cobertor.' },
  nueva: { n: 'Nueva', s: 'fêmea', d: 'Chegou em 14/02/1914. Morreu pouco depois.' },
  tercera: { n: 'Tercera', s: 'fêmea', d: 'Esteve em vários testes, quase sempre sem registro do próprio desempenho.' },
  konsul: { n: 'Konsul', s: 'macho', d: 'Aparece em três sessões, duas sem registro do desempenho.' },
};

/* ---------- vinhetas dos tipos de tarefa ---------- */
const kCh = (x, y, o = {}) => E('chi', Object.assign({ spr: 'chimpa', x, y: y ?? 56 }, o));
const kBan = (x, y) => E('ban', { spr: 'banana', x, y });
const kFr = (x, y = 67) => E('fr', { w: 6, h: 5, x, y, fill: 'r' });
const kBox = (id, x, s = 2) => sit(E(id, { spr: 'caixa', s, x }));
const kSt = (id, x, y, w, c = 'B', o = {}) => E(id, Object.assign({ w, h: 2, x, y, fill: c }, o));
const kPed = (id, x, y) => E(id, { w: 4, h: 4, x, y, fill: 'g', stroke: 'k' });
const kBarra = '<rect x="10" y="26" width="2" height="46" fill="#6e4321"/><rect x="30" y="26" width="2" height="46" fill="#6e4321"/><rect x="8" y="25" width="26" height="2" fill="#8a5a34"/>';
const kCesta = '<path d="M0 2H12L10 9H2Z" fill="#c98a4b" stroke="#07081a" stroke-width=".4"/><circle cx="4" cy="2" r="2" fill="#f5cf3b"/><circle cx="8" cy="2" r="2" fill="#e8442e"/>';
const kEsc = '<rect width="1" height="30" fill="#9aa0c8"/><rect x="8" width="1" height="30" fill="#9aa0c8"/>' + Array.from({ length: 6 }, (_, i) => `<rect y="${3 + i * 5}" width="9" height="1" fill="#9aa0c8"/>`).join('');
const kCorda = (h, extra = '') => `<rect width="1" height="${h}" fill="#c0c6e8"/>${extra}`;
const KT = {
  cestacorda: { n: 'Cesta presa por corda', v: () => ({ bg: BGBASE + `<g transform="translate(2 40) scale(2)">${sprInner('arvore')}</g><circle cx="86" cy="5" r="2" fill="none" stroke="#c0c6e8" stroke-width=".8"/>`,
    E: [E('rp', { path: 'M20 44 L86 5 L86 34', stroke: '#c0c6e8', sw: .6, w: 1, h: 1 }), E('ces', { w: 12, h: 9, x: 80, y: 34, svg: kCesta }), kCh(22, 30)], sol: { rp: { o: 0 }, ces: { y: 63 }, chi: { x: 64, y: 56 } } }) },
  pendulo: { n: 'Cesta em movimento pendular', v: () => ({ bg: BGBASE + kBarra,
    E: [E('pend', { w: 12, h: 46, x: 62, y: 0, ox: 6, oy: 0, rot: -28, svg: `<rect x="5.5" width="1" height="37" fill="#c0c6e8"/><g transform="translate(0 37)">${kCesta}</g>` }), kCh(44)], sol: { pend: { rot: 38 }, chi: { x: 15, y: 9 } } }) },
  caixa1: { n: 'Caixa sob a fruta', v: () => ({ bg: BGBASE + fio(99, 0, 40), E: [kBan(95, 40), kBox('box', 34), kCh(8)], sol: { box: { x: 88 }, chi: { x: 91, y: 42 }, ban: { o: 0 } } }) },
  caixa2: { n: 'Empilhar duas caixas', v: () => ({ bg: BGBASE + fio(99, 0, 26), E: [kBan(95, 26), kBox('b1', 22), kBox('b2', 48), kCh(4)], sol: { b1: { x: 89 }, b2: { x: 89, y: 44 }, chi: { x: 92, y: 28 }, ban: { o: 0 } } }) },
  caixa3: { n: 'Empilhar três caixas', v: () => ({ bg: BGBASE + fio(99, 0, 12), E: [kBan(95, 12), kBox('b1', 12), kBox('b2', 36), sit(E('b3', { spr: 'caixa', s: 1.5, x: 62 })), kCh(2)],
    sol: { b1: { x: 89 }, b2: { x: 89, y: 44 }, b3: { x: 91.5, y: 33.5 }, chi: { x: 92, y: 17.5 }, ban: { o: 0 } } }) },
  escada: { n: 'Escada sob a fruta', v: () => ({ bg: BGBASE + fio(99, 0, 30), E: [kBan(95, 30), E('esc', { w: 9, h: 30, x: 40, y: 52.5, rot: -90, svg: kEsc }), kCh(8)], sol: { esc: { x: 92, y: 42, rot: 0 }, chi: { x: 90, y: 26 }, ban: { o: 0 } } }) },
  corredor: { n: 'Ferramenta fora de vista', v: () => ({ bg: BGBASE + fio(44, 0, 30) + '<rect x="78" y="0" width="5" height="50" fill="#4a4f86"/>' + BTXT(104, 14, 'corredor', 5, '#9aa0c8', 'middle'),
    E: [kBan(40, 30), E('esc', { w: 9, h: 30, x: 104, y: 42, svg: kEsc }), kCh(20)], sol: { esc: { x: 40 }, chi: { x: 38, y: 26 }, ban: { o: 0 } } }) },
  arbusto: { n: 'Quebrar um galho', v: () => ({ bg: BGBASE + barras(36, 5) + `<g transform="translate(4 56)">${sprInner('arvore')}</g>`,
    E: [E('gal', { w: 24, h: 4, x: 8, y: 52, svg: '<path d="M0 2 L24 2 M8 2 L5 0 M15 2 L18 0" stroke="#8a5a34" stroke-width="1.2" fill="none"/>' }), kFr(84), kCh(22)], sol: { gal: { x: 36, y: 66 }, fr: { x: 58 } } }) },
  bastao: { n: 'Bastão para puxar a fruta', v: () => ({ bg: BGBASE + barras(36, 5), E: [kSt('st', 10, 69, 26), kFr(84), kCh(4)], sol: { st: { x: 32 }, fr: { x: 56 } } }) },
  palma: { n: 'Dois bastões curtos na mão', v: () => ({ bg: BGBASE + barras(36, 5), E: [kSt('s1', 10, 66, 12), kSt('s2', 16, 62, 12), kFr(92), kCh(2), BT('q', 66, 50, '?', { fs: 12, c: '#d55181', o: 0 })], sol: { s1: { x: 24, y: 69 }, s2: { x: 36, y: 69 }, q: { o: 1 } } }) },
  balanco: { n: 'Balançar na corda', v: () => ({ bg: BGBASE + kBarra + fio(70, 0, 30), E: [kBan(66, 30), E('rope', { w: 3, h: 40, x: 30, y: 26, ox: 1, oy: 0, rot: 0, svg: kCorda(40, '<rect x="-1" y="38" width="3" height="2" fill="#c0c6e8"/>') }), kCh(44)],
    sol: { rope: { rot: -50 }, chi: { x: 54, y: 32 }, ban: { o: 0 } } }) },
  cordaenrolada: { n: 'Corda enrolada na barra', v: () => ({ bg: BGBASE + kBarra + fio(70, 0, 30), E: [kBan(66, 30), E('coil', { w: 12, h: 7, x: 24, y: 23, svg: '<ellipse cx="3" cy="3.5" rx="2.5" ry="3.2" fill="none" stroke="#c0c6e8" stroke-width=".8"/><ellipse cx="6" cy="3.5" rx="2.5" ry="3.2" fill="none" stroke="#c0c6e8" stroke-width=".8"/><ellipse cx="9" cy="3.5" rx="2.5" ry="3.2" fill="none" stroke="#c0c6e8" stroke-width=".8"/>' }),
    E('rope', { w: 3, h: 40, x: 30, y: 26, ox: 1, oy: 0, rot: 0, o: 0, svg: kCorda(40) }), kCh(44)], sol: { coil: { o: 0 }, rope: { o: 1, rot: -50 }, chi: { x: 54, y: 32 }, ban: { o: 0 } } }) },
  janela: { n: 'Banana jogada pela janela', v: () => ({ bg: BGBASE + '<rect x="0" y="4" width="60" height="36" fill="#161a44" stroke="#5d6296" stroke-width=".6"/><rect x="0" y="40" width="60" height="32" fill="#23264a"/><rect x="57" y="18" width="4" height="13" fill="#0e1030"/>' + escadaV(2, 40, 72) + BTXT(30, 12, 'sala', 5, '#9aa0c8', 'middle') + BTXT(96, 30, 'pátio', 5, '#9aa0c8', 'middle'),
    E: [kBan(52, 22), kCh(26, 24)], sol: { ban: { x: 100, y: 67 }, chi: { x: 84, y: 56 } } }) },
  arame: { n: 'Desenrolar um arame', v: () => ({ bg: BGBASE + barras(36, 5), E: [E('coil', { w: 10, h: 10, x: 16, y: 62, svg: circ(5, 'none', '#c0c6e8') + '<circle cx="5" cy="5" r="2.5" fill="none" stroke="#c0c6e8" stroke-width=".8"/>' }),
    E('wire', { path: 'M0 2 L40 2 L42 0', stroke: '#c0c6e8', sw: .8, w: 42, h: 3, x: 18, y: 67, o: 0 }), kFr(86), kCh(2)], sol: { coil: { o: 0 }, wire: { o: 1 }, fr: { x: 62 } } }) },
  curtolongo: { n: 'Bastão curto para o longo', v: () => ({ bg: BGBASE + barras(36, 5), E: [kSt('sh', 14, 69, 12), kSt('lg', 54, 69, 34), sit(E('fr', { w: 6, h: 5, x: 114, fill: 'r' })), kCh(2)],
    sol: { sh: { x: 4, y: 66 }, lg: { x: 22 }, fr: { x: 58 } } }) },
  tetobastao: { n: 'Caixa até o bastão no teto', v: () => ({ bg: BGBASE + barras(92, 5) + fio(52, 0, 34), E: [kSt('st', 44, 34, 16), kBox('box', 8), kFr(114), kCh(68)], sol: { box: { x: 42 }, chi: { x: 46, y: 42 }, st: { o: 0 }, fr: { x: 99 } } }) },
  caixabastao: { n: 'Caixa usada como bastão', v: () => ({ bg: BGBASE + `<g transform="translate(0 56)">${sprInner('arvore')}</g><path d="M14 66 L30 64" stroke="#9aa0c8" stroke-width=".6" stroke-dasharray="1 1"/><rect x="118" y="30" width="2" height="18" fill="#c98a4b"/>`,
    E: [kBox('box', 40), kFr(96), kCh(24)], sol: { box: { x: 70 }, chi: { x: 50 }, fr: { x: 92 } } }) },
  pedrasob: { n: 'Pedras sob a fruta', v: () => ({ bg: BGBASE + fio(99, 0, 40), E: [kBan(95, 40), kPed('p1', 90, 68), kPed('p2', 96, 68), kPed('p3', 93, 64), kBox('box', 30), kCh(6)],
    sol: { p1: { x: 112 }, p2: { x: 118 }, p3: { x: 115, y: 68 }, box: { x: 88 }, chi: { x: 91, y: 42 }, ban: { o: 0 } } }) },
  porta: { n: 'Porta como plataforma', v: () => ({ bg: BGBASE + '<rect y="30" width="128" height="42" fill="#23264a"/>' + [16, 44, 72, 100].map((x, i) => i === 1 ? '' : `<rect x="${x}" y="42" width="14" height="30" fill="#6e4321" stroke="#07081a" stroke-width=".5"/>`).join('') + fio(50, 0, 14),
    E: [kBan(46, 14), E('pf', { w: 14, h: 30, x: 44, y: 42, fill: 'b', stroke: 'k' }), E('pa', { w: 3, h: 30, x: 50, y: 42, fill: 'B', o: 0 }), kCh(80)], sol: { pf: { o: 0 }, pa: { o: 1 }, chi: { x: 45, y: 26 }, ban: { o: 0 } } }) },
  caixapedras: { n: 'Caixa pesada com pedras', v: () => ({ bg: BGBASE + fio(99, 0, 40), E: [kBan(95, 40), kBox('box', 30), kPed('p1', 33, 54), kPed('p2', 38, 54), kPed('p3', 43, 54), kCh(6)],
    sol: { box: { x: 88 }, p1: { x: 4, y: 68 }, p2: { x: 9, y: 68 }, p3: { x: 14, y: 68 }, chi: { x: 91, y: 42 }, ban: { o: 0 } } }) },
  areia: { n: 'Caixa cheia de areia', v: () => ({ bg: BGBASE + fio(99, 0, 40), E: [kBan(95, 40), kBox('box', 30), E('sand', { w: 18, h: 3, x: 31, y: 55, fill: 't' }), kCh(6)],
    sol: { sand: { x: 20, y: 69 }, box: { x: 88 }, chi: { x: 91, y: 42 }, ban: { o: 0 } } }) },
  encaixe: { n: 'Encaixar varetas', v: () => ({ bg: grade(), E: [kCh(2), kFr(86), E('pa', { w: 26, h: 2, x: 4, y: 69, svg: vara }), E('pb', { w: 26, h: 2, x: 10, y: 65, svg: vara })], sol: { pa: { x: 14 }, pb: { x: 40, y: 69 }, fr: { x: 64 } } }) },
  tabua: { n: 'Tubo e tábua', v: () => ({ bg: grade(), E: [kCh(2), kFr(86), E('tb', { w: 26, h: 3, x: 4, y: 64, fill: 'g' }), E('bd', { w: 24, h: 2, x: 8, y: 69, fill: 'B' })], sol: { tb: { x: 14, y: 68 }, bd: { x: 40 }, fr: { x: 62 } } }) },
  cordas: { n: 'Cordas cruzadas', v: () => ({ bg: BGBASE + barras(36, 5) + '<path d="M42 70 L104 60 M42 58 L100 70 M42 64 L106 64" stroke="#5d6296" stroke-width=".8" fill="none"/>',
    E: [E('rp', { path: 'M0 6 L58 0', stroke: '#c0c6e8', sw: .8, w: 58, h: 7, x: 42, y: 62 }), E('fr', { w: 6, h: 5, x: 98, y: 57, fill: 'r' }), kCh(4)], sol: { rp: { o: 0 }, fr: { x: 44, y: 63 } } }) },
  cordapuxar: { n: 'Fruta presa a uma corda', v: () => ({ bg: BGBASE + barras(36, 5), E: [E('rp', { path: 'M0 1 L52 1', stroke: '#c0c6e8', sw: .8, w: 52, h: 2, x: 30, y: 68 }), kFr(82), kCh(6)], sol: { rp: { x: 6 }, fr: { x: 58 } } }) },
  composto: { n: 'Caixa com pedras e bastão no teto', v: () => ({ bg: BGBASE + barras(92, 5) + fio(52, 0, 34), E: [kSt('st', 44, 34, 16), kBox('box', 6), kPed('p1', 9, 54), kPed('p2', 14, 54), kPed('p3', 19, 54), kFr(114), kCh(66)],
    sol: { p1: { x: 28, y: 68 }, p2: { x: 33, y: 68 }, p3: { x: 38, y: 68 }, box: { x: 42 }, chi: { x: 46, y: 42 }, st: { o: 0 }, fr: { x: 99 } } }) },
};
const KT_FAM = { cestacorda: 'des', pendulo: 'des', corredor: 'des', janela: 'des', caixa1: 'uso', escada: 'uso', bastao: 'uso', balanco: 'uso', porta: 'uso', cordas: 'uso', cordapuxar: 'uso',
  caixa2: 'fab', caixa3: 'fab', arbusto: 'fab', arame: 'fab', cordaenrolada: 'fab', pedrasob: 'fab', caixapedras: 'fab', encaixe: 'fab', areia: 'fab', tabua: 'fab', palma: 'fab',
  curtolongo: 'int', tetobastao: 'int', composto: 'int', caixabastao: 'int' };

/* ---------- os registros (Delage, 2006, Anexo I) ---------- */
const KH = [
 // Sultão
 ['s0', 'sultao', null, 'cestacorda', 'ok', 'Pré-teste: subiu na árvore e puxou a corda até ela arrebentar e a cesta cair. Na repetição, com a corda presa à barra de ginástica, foi direto à barra.'],
 ['s2001', 'sultao', '1914-01-20', 'pendulo', 'ok', 'A cesta girava em círculo. Ele a seguiu com os olhos, foi até a barra e esperou que ela passasse.'],
 ['s2401', 'sultao', '1914-01-24', 'caixa1', 'ok', 'Depois de cerca de cinco minutos de tentativas e passeios, parou diante da caixa, empurrou-a para perto da fruta, subiu e saltou. Nenhum outro animal usou a caixa.'],
 ['s2501', 'sultao', '1914-01-25', 'caixa1', 'ok', 'Com a caixa a 5 m da fruta, empurrou-a de imediato.'],
 ['s2601', 'sultao', '1914-01-26', 'caixa2', 'no', 'Teto mais alto e duas caixas. Tentou primeiro com um bastão; levou uma caixa e subiu, mas não alcançou.'],
 ['s2701a', 'sultao', '1914-01-27', 'caixa2', 'pa', 'Pôs uma caixa sob a fruta e agitou a segunda sem empilhá-la. Resolveu puxando uma mesa até lá.'],
 ['s2701b', 'sultao', '1914-01-27', 'escada', 'ok', 'Sem a mesa, levou uma pequena escada até a fruta e subiu depois de um longo intervalo.'],
 ['s0802', 'sultao', '1914-02-08', 'caixa2', 'pa', 'Depois de um período de agitação, pôs uma caixa sobre a outra, mas não subiu: a pilha estava instável.'],
 ['s1502', 'sultao', '1914-02-15', 'corredor', 'ok', 'A escada ficava no corredor, fora de vista. Depois de muitas tentativas na sala, saiu e voltou arrastando a escada.'],
 ['s1602', 'sultao', '1914-02-16', 'corredor', 'pa', 'Com uma caixa no corredor, só a buscou depois que o experimentador o levou para passear por ali.'],
 ['s1702', 'sultao', '1914-02-17', 'arbusto', 'ok', 'Quebrou um galho do arbusto e puxou a fruta. Na repetição, o galho era torto; ao endireitá-lo, ficou curto demais.'],
 ['s2702', 'sultao', '1914-02-27', 'balanco', 'ok', 'Tentou escada, tábua, vassoura e o próprio experimentador antes de se balançar na corda até a fruta.'],
 ['s0603', 'sultao', '1914-03-06', 'janela', 'ok', 'Köhler jogou uma banana pela janela. Sultão saiu pela porta, atravessou o corredor e foi procurá-la sob a janela.'],
 ['s1603', 'sultao', '1914-03-16', 'arame', 'ok', 'Usou uma tábua tirada de uma caixa e um arame curto; depois golpeou o rolo de arame até soltar uma ponta e puxou a fruta.'],
 ['s2603', 'sultao', '1914-03-26', 'curtolongo', 'ok', 'Tentou o bastão curto e um arame; de repente usou o curto para trazer o longo e, com ele, a fruta.'],
 ['s0404', 'sultao', '1914-04-04', 'tetobastao', 'ok', 'Arrastou a caixa até as grades, viu o bastão no teto, levou a caixa até ele, pegou-o e puxou a fruta.'],
 ['s0804', 'sultao', '1914-04-08', 'caixa3', 'ok', 'Pôs duas caixas em pé, uma sobre a outra; a altura bastou sem a terceira.'],
 ['s0904', 'sultao', '1914-04-09', 'caixa3', 'ok', 'Empilhou duas caixas, subiu, viu que faltava altura, buscou a terceira e completou a pilha.'],
 ['s1004', 'sultao', '1914-04-10', 'cordaenrolada', 'no', 'Desatou a ponta, mas puxou a corda de modo a apertar as voltas. Interrompido após 20 min.'],
 ['s1104', 'sultao', '1914-04-11', 'pedrasob', 'pa', 'Primeira sessão: subiu numa gaiola jogada sobre as pedras. Segunda: equilibrou a caixa por acaso. Terceira: falhou.'],
 ['s1204a', 'sultao', '1914-04-12', 'pedrasob', 'pa', 'Com cilindros no lugar das pedras, liberou espaço por acaso e a caixa ficou num bom lugar.'],
 ['s1204b', 'sultao', '1914-04-12', 'porta', 'ok', 'Abriu a única porta destrancada e subiu nela; acertou o ângulo na terceira tentativa.'],
 ['s1504', 'sultao', '1914-04-15', 'caixapedras', 'ok', 'Caixa com três pedras. Tirou duas e arrastou; nas repetições, tirou uma, depois duas; na quarta, tirou as três antes de empurrar.'],
 ['s1604', 'sultao', '1914-04-16', 'caixapedras', 'ok', 'Com quatro pedras, retirou-as prontamente.'],
 ['s2004', 'sultao', '1914-04-20', 'encaixe', 'ok', 'Depois de uma hora de tentativas, sozinho com o tratador, encaixou as duas varetas e puxou a fruta. Desde então, repetiu a solução.'],
 ['s0105', 'sultao', '1914-05-01', 'encaixe', 'ok', 'Com três tubos, montou um bastão triplo quando a fruta ficou mais longe.'],
 ['s1105', 'sultao', '1914-05-11', 'composto', 'ok', 'Caixa cheia de pedras, bastão no teto, fruta fora da jaula. Tirou uma pedra, tentou passá-la pelas grades, tirou outra, empurrou a caixa, pegou o bastão e puxou a fruta.'],
 ['s2905', 'sultao', '1914-05-29', 'areia', 'ok', 'Tirou areia com as mãos, a caixa tombou e derramou parte; esvaziou o resto e arrastou a caixa.'],
 ['s1106', 'sultao', '1914-06-11', 'cordas', 'pa', 'Com quatro cordas cruzadas, puxou duas erradas e depois a correta.'],
 ['s1406', 'sultao', '1914-06-14', 'cordas', 'ok', 'Com duas cordas sem cruzamento, puxou a correta.'],
 ['s1706', 'sultao', '1914-06-17', 'tabua', 'ok', 'Um tubo e uma tábua que não encaixavam: mordeu os dois até encaixar e usou o bastão.'],
 ['s0608', 'sultao', '1914-08-06', 'tabua', 'ok', 'Com o tubo entupido, primeiro o desentupiu e depois encaixou.'],
 // Koko
 ['k1107a', 'koko', '1914-07-11', 'caixa1', 'ok', 'No dia da chegada, brincou uma hora com uma caixa. No teste, depois de muitas tentativas, empurrou-a até a fruta. Cerca de 25 min.'],
 ['k1107b', 'koko', '1914-07-11', 'caixa1', 'no', 'Repetição no mesmo dia: falhou.'],
 ['k1207', 'koko', '1914-07-12', 'caixa1', 'no', 'Nova sessão com a caixa: falhou.'],
 ['k1307a', 'koko', '1914-07-13', 'bastao', 'ok', 'Uma hora depois de receber uma vareta, tentou com a mão e com o pé; depois puxou a fruta com o bastão.'],
 ['k1307b', 'koko', '1914-07-13', 'bastao', 'ok', 'Com o bastão um pouco fora de alcance, pegou-o com o pé e o usou.'],
 ['k1407', 'koko', '1914-07-14', 'caixa1', 'no', 'Caixa: falhou.'],
 ['k1607', 'koko', '1914-07-16', 'caixa1', 'no', 'Caixa: falhou.'],
 ['k1807', 'koko', '1914-07-18', 'cordapuxar', 'ok', 'Cinco dias depois de chegar, puxou de imediato a corda presa à fruta.'],
 ['k2107', 'koko', '1914-07-21', 'caixa1', 'no', 'Caixa: falhou.'],
 ['k3007', 'koko', '1914-07-30', 'caixa1', 'ok', 'Sexta sessão com a caixa, 19 dias depois da primeira: resolveu, e de novo nas duas sessões seguintes.'],
 ['k3107', 'koko', '1914-07-31', 'caixabastao', 'pa', 'Devia levar a caixa até um bastão na parede; usou a própria caixa como bastão e alcançou a fruta. Igual na repetição.'],
 ['k0608', 'koko', '1914-08-06', 'caixabastao', 'pa', 'Com a fruta mais longe, desistiu. Deixado sozinho, resolveu sem ser observado; na sessão seguinte, resolveu prontamente.'],
 ['k0', 'koko', null, 'pendulo', 'ok', 'Depois de saltos inúteis, subiu na barra e pegou a cesta.'],
 // Chica
 ['c1901', 'chica', '1914-01-19', 'pendulo', 'ok', 'Com Grande e Tercera. Depois de observar Grande, correu à barra e pegou a cesta. Cerca de 1 min.'],
 ['c2401', 'chica', '1914-01-24', 'caixa1', 'nd', 'Testada em grupo; só há relato do desempenho de Sultão.'],
 ['c2601', 'chica', '1914-01-26', 'palma', 'no', 'Com um bastão curto, juntou outro ainda menor na palma da mão, como se fosse um só, e tentou alcançar a fruta.'],
 ['c1202', 'chica', '1914-02-12', 'caixa2', 'no', 'Com Grande: cada uma levou uma caixa para baixo da fruta, sem empilhar.'],
 ['c1502', 'chica', '1914-02-15', 'corredor', 'nd', 'Presente na sessão resolvida por Sultão.'],
 ['c2202', 'chica', '1914-02-22', 'caixa2', 'ok', 'Com Grande e Rana: pôs uma caixa sobre a outra e pegou a fruta.'],
 ['c2702', 'chica', '1914-02-27', 'balanco', 'ok', 'Com Tercera: subiu levando a corda, desceu um pouco e se balançou até a fruta.'],
 ['c1004', 'chica', '1914-04-10', 'cordaenrolada', 'ok', 'Puxou a corda pelo laço do meio; ficou mais curta, mas bastou.'],
 ['c1104', 'chica', '1914-04-11', 'pedrasob', 'no', 'Subiu na pilha de pedras e tentou com a mão e com um bastão. Falhou nas duas sessões.'],
 ['c1804', 'chica', '1914-04-18', 'caixapedras', 'pa', 'Empurrou a caixa com três pedras à força. Com uma quarta pedra, não conseguiu movê-la.'],
 ['c2304', 'chica', '1914-04-23', 'tetobastao', 'no', 'Não resolveu, mesmo com o experimentador apontando o bastão.'],
 ['c0205', 'chica', '1914-05-02', 'tetobastao', 'ok', 'Tentou palha e caules, brincou com Tercera e depois saltou até o bastão; na repetição, arrastou a caixa até ele e, após alguma confusão, alcançou a fruta.'],
 ['c0', 'chica', null, 'curtolongo', 'ok', 'Um erro de montagem permitiu empurrar o bastão longo até a fruta. Na repetição, buscou o longo com o curto.'],
 // Grande
 ['g1901', 'grande', '1914-01-19', 'pendulo', 'ok', 'Tentou alcançar a cesta diretamente; depois de ver Chica resolver, resolveu de imediato na repetição.'],
 ['g2401', 'grande', '1914-01-24', 'caixa1', 'nd', 'Testada em grupo; só há relato do desempenho de Sultão.'],
 ['g1202', 'grande', '1914-02-12', 'caixa2', 'pa', 'Depois de arrastar a caixa e gritar, pôs uma sobre a outra e subiu; a pilha caiu.'],
 ['g1502', 'grande', '1914-02-15', 'corredor', 'nd', 'Presente na sessão resolvida por Sultão.'],
 ['g1702', 'grande', '1914-02-17', 'arbusto', 'no', 'Tentou alcançar a fruta com a mão e depois mastigou as folhas do arbusto. Teste interrompido.'],
 ['g2202', 'grande', '1914-02-22', 'caixa2', 'no', 'Levou as duas caixas para baixo da fruta sem empilhar; quem empilhou foi Chica.'],
 ['g0703', 'grande', '1914-03-07', 'balanco', 'no', 'Disputou a corda com Rana e desistiu; Rana resolveu.'],
 ['g1405', 'grande', '1914-05-14', 'caixapedras', 'ok', 'Uma escada carregada de pedras: tentou usar as pedras como apoio e acabou arrastando a escada até as pedras caírem.'],
 ['g1903', 'grande', '1916-03-19', 'curtolongo', 'ok', 'Depois de tentar com o curto e ficar apática, usou o curto para trazer o longo. Resolveu de novo na repetição.'],
 // Rana
 ['r2401', 'rana', '1914-01-24', 'caixa1', 'nd', 'Testada em grupo; sem registro.'],
 ['r1502', 'rana', '1914-02-15', 'corredor', 'nd', 'Presente na sessão resolvida por Sultão.'],
 ['r2202', 'rana', '1914-02-22', 'caixa2', 'pa', 'Empilhou as caixas, mas deitadas, e a pilha ficou baixa; a disputa entre as chimpanzés impediu nova tentativa.'],
 ['r0703', 'rana', '1914-03-07', 'balanco', 'ok', 'Depois que Grande desistiu da corda, resolveu na primeira tentativa.'],
 ['r1404', 'rana', '1914-04-14', 'porta', 'ok', 'Abriu a porta destrancada e alcançou a fruta prontamente.'],
 ['r1504', 'rana', '1914-04-15', 'caixapedras', 'no', 'Assustou-se com o barulho das pedras e não voltou à caixa.'],
 ['r2304', 'rana', '1914-04-23', 'cordaenrolada', 'no', 'Desenrolou a corda depois de várias tentativas, mas não conseguiu se balançar.'],
 ['r0605', 'rana', '1914-05-06', 'porta', 'ok', 'Todas as portas destrancadas e a fruta sobre outra porta: resolveu com facilidade.'],
 ['r1903', 'rana', '1916-03-19', 'curtolongo', 'no', 'Tentou o bastão curto e a mão. Quando o experimentador levava o curto para perto do longo, ela o devolvia ao lugar de sempre.'],
 // Tschego
 ['t1402', 'tschego', '1914-02-14', 'cordapuxar', 'ok', 'Com Konsul, puxou a corda de 3 m presa à banana. Köhler registra apenas que os animais tiveram sucesso.'],
 ['t1502', 'tschego', '1914-02-15', 'corredor', 'nd', 'Presente na sessão resolvida por Sultão.'],
 ['t2602', 'tschego', '1914-02-26', 'bastao', 'pa', 'Por mais de meia hora tentou só com a mão. Pegou o bastão quando outros animais se aproximaram da fruta.'],
 ['t2702', 'tschego', '1914-02-27', 'bastao', 'pa', 'Tentou mão e palha; usou o bastão quando os outros animais chegaram perto. Sem bastões, usou o cobertor.'],
 ['t0103', 'tschego', '1914-03-01', 'arbusto', 'ok', 'Tentou o cobertor e o arbusto inteiro; dobrou um feixe de palha ao meio e alcançou a fruta.'],
 ['t0203', 'tschego', '1914-03-02', 'arbusto', 'ok', 'A palha dobrada ficou curta demais. Depois de sentar, levantou-se, quebrou um galho e alcançou a fruta.'],
 ['t0104', 'tschego', '1914-04-01', 'curtolongo', 'no', 'Tentou bastão curto, cobertor e palha. Nunca foi ao bastão longo. Interrompido após 1 h.'],
 // Nueva
 ['n2002', 'nueva', '1914-02-20', 'cordapuxar', 'ok', 'Seis dias depois de chegar, puxou com cuidado a corda presa à fruta.'],
 ['n1303', 'nueva', '1914-03-13', 'bastao', 'ok', 'Depois de dois dias brincando com um bastão, que foi retirado, usou trapos, palha e uma tigela; muitas vezes alcançou a fruta.'],
 ['n1703', 'nueva', '1914-03-17', 'bastao', 'ok', 'Fez uma “pirraça” de sete minutos e então usou o bastão. Nas repetições, foi cada vez mais rápida.'],
 ['n1204', 'nueva', '1914-04-12', 'curtolongo', 'ok', 'Indisposta por um longo tempo; com mais frutas no objetivo, usou o curto para trazer o longo.'],
 ['n0', 'nueva', null, 'pendulo', 'ok', 'Resultados semelhantes aos de Grande, Chica e Tercera.'],
 // Tercera
 ['e1901', 'tercera', '1914-01-19', 'pendulo', 'nd', 'Duas sessões em grupo, resolvidas por Grande e Chica.'],
 ['e2401', 'tercera', '1914-01-24', 'caixa1', 'nd', 'Testada em grupo; sem registro.'],
 ['e1502', 'tercera', '1914-02-15', 'corredor', 'nd', 'Presente na sessão resolvida por Sultão.'],
 ['e2702', 'tercera', '1914-02-27', 'balanco', 'nd', 'Testada com Chica, que resolveu.'],
 ['e0205', 'tercera', '1914-05-02', 'tetobastao', 'no', 'Passou parte do tempo sentada na caixa, brincando com Chica. Não havia passado por nenhuma das tarefas que compunham o problema.'],
 // Konsul
 ['o2401', 'konsul', '1914-01-24', 'caixa1', 'nd', 'Testado em grupo; sem registro.'],
 ['o1402', 'konsul', '1914-02-14', 'cordapuxar', 'ok', 'Com Tschego: os animais tiveram sucesso.'],
 ['o1502', 'konsul', '1914-02-15', 'corredor', 'nd', 'Assistiu ao sucesso de Sultão.'],
].map(([id, c, d, t, r, o]) => ({ id, c, d, t, r, o, f: KT_FAM[t] }));

/* ---------- evidências de que a ordem importa ---------- */
const KH_CASO_1105 = [
  ['Empurrar a caixa até um ponto', ['s2401', 's2501']],
  ['Usar a caixa para pegar um bastão no teto', ['s0404']],
  ['Esvaziar uma caixa pesada', ['s1504', 's1604']],
  ['Puxar a fruta com um bastão', ['s1702', 's2603']],
];
const KH_CASO_BASTAO = [
  // [chimpanzé, id do teste, história com bastões (ids) ou texto, resultado]
  ['sultao', 's2603', ['s1702', 's1603'], 'Köhler afirma que Sultão já usava bastões antes de chegar à estação.'],
  ['nueva', 'n1204', ['n1303', 'n1703'], 'Dois dias brincando com um bastão antes dos testes.'],
  ['grande', 'g1903', [], 'Segundo Delage, tinha longa história de uso de bastões.'],
  ['tschego', 't0104', ['t2602', 't2702', 't0103', 't0203'], 'Usou palha ou cobertor em cinco de seis testes com bastão; era o que tinha no quarto.'],
  ['rana', 'r1903', [], 'Nunca havia passado por tarefas com bastões.'],
];
const KH_KOKO = ['k1107a', 'k1107b', 'k1207', 'k1407', 'k1607', 'k2107', 'k3007'];

/* ====================== modo bônus: Köhler em Tenerife (motor) ====================== */
const KHB = Object.fromEntries(KH.map((e, i) => { e.ix = i; return [e.id, e]; }));
const khDate = e => e.d ? e.d.split('-').reverse().join('/') : 'sem data';
const khDiary = c => KH.filter(e => e.c === c).sort((a, b) => (a.d || '0') < (b.d || '0') ? -1 : (a.d || '0') > (b.d || '0') ? 1 : a.ix - b.ix);
const KH_ORD = Object.keys(KH_CH);
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const khIco = r => `<span class="khr ${r}" role="img" aria-label="${KH_RES[r][0]}" title="${KH_RES[r][0]}"></span>`;
let KHCUR = null, KHCH = 'sultao', KHMODE = 'livro', KHHL = true;
const nKh = () => Object.keys(S.kh || {}).filter(k => KHB[k]).length;

/* ---------- minijogo: 11/05/1914 ---------- */
const KG_HINT = ['Leve a caixa até o bastão, suba e pegue-o; depois puxe a fruta pelas grades.', 'A caixa está cheia de pedras. Faça Sultão alcançar a fruta.', 'Caixa com pedras, bastão no teto, fruta fora da jaula. Resolva.'];
function kgLevel(i) {
  const pedras = i > 0, bastao = i !== 1;
  const E0 = [];
  if (bastao) E0.push(kSt('st', 44, 34, 16), E('fr', { w: 6, h: 5, x: 114, y: 67, fill: 'r' }));
  else E0.push(kBan(95, 40));
  const lim = bastao ? [0, 92] : [0, 128];
  E0.push(sit(E('box', { spr: 'caixa', s: 2, x: 8, drag: 'x', solid: 1, b: lim })));
  if (pedras) ['p1', 'p2', 'p3'].forEach((p, k) => E0.push(E(p, { w: 4, h: 4, x: 11 + k * 5, y: 54, fill: 'g', stroke: 'k', drag: 'xy', fall: 1, on: 'box', b: lim })));
  E0.push(sit(E('chi', { spr: 'chimpa', x: 66, drag: 'xy', fall: 1, b: lim })));
  const aside = { p1: { x: 26, y: 68, on: null }, p2: { x: 31, y: 68, on: null }, p3: { x: 36, y: 68, on: null } };
  const sol = bastao ? Object.assign({ box: { x: 42 }, chi: { x: 76, y: 56 }, st: { x: 82, y: 69 }, fr: { x: 98 } }, pedras ? aside : {}) : Object.assign({ box: { x: 88 }, chi: { x: 91, y: 42 }, ban: { o: 0 } }, aside);
  return { hint: KG_HINT[i], bg: BGBASE + (bastao ? barras(92, 5) + fio(52, 0, 34) : fio(99, 0, 40)), E: E0, sol,
    move(e, G, x, y) {
      if (e.id === 'box' && ['p1', 'p2', 'p3'].filter(p => G.E[p] && G.E[p].on === 'box').length >= 2) { if (!G.pesada) { G.pesada = 1; G.say('A caixa está pesada demais para ser empurrada.'); } return [e.x, y]; }
      if (e.id === 'chi' && G.tem) G.place('st', x + 6, y + 8);
      return [x, y];
    },
    drop(e, G) {
      G.pesada = 0; const c = G.E.chi;
      if (e.id === 'chi' && G.tem) G.place('st', c.x + 6, c.y + 8);
      if (bastao && e.id === 'chi' && !G.tem && c.on === 'box' && Math.abs(G.cx(c) - 52) < 11) { G.tem = 1; G.anim('st', { x: c.x + 6, y: c.y + 8 }, 250); G.say('Sultão pegou o bastão.'); return; }
      if (bastao && e.id === 'chi' && c.y + c.h >= FL - 1 && c.x + c.w >= 86) {
        if (G.tem) { G.anim('st', { x: 82, y: 69 }, 250).then(() => G.anim('fr', { x: 98 }, 600)).then(() => { G.pop(100, 58, '+1'); G.win(); }); }
        else G.say('A fruta está longe demais para a mão.');
        return;
      }
      if (!bastao && e.id === 'chi' && c.on === 'box' && Math.abs(G.cx(G.E.box) - 98) < 10) { G.anim('ban', { o: 0 }, 250); G.pop(100, 34, '+1'); G.win(); }
    } };
}
BGAMES.kohler = {
  k: 'kohler', task: 'Tenerife, 11/05/1914', nome: 'Pedras, caixa e bastão', sp: 'chimpa',
  rep: ['Caixa até o bastão no teto (04/04)', 'Esvaziar a caixa pesada (15/04)'],
  fim: 'Você combinou o que Sultão fez em 04/04 (levar a caixa até o bastão no teto) e em 15/04 (esvaziar a caixa pesada), como ele fez em 11/05/1914. Em Tenerife, os dois treinos também vieram antes do teste.',
  volta: 'kohler', voltaTxt: 'Voltar à cronologia ▶',
  lv: [() => kgLevel(0), () => kgLevel(1), () => kgLevel(2)],
};

/* ---------- peças da tela ---------- */
const khVig = (t, cls = '') => `<span class="vig ${cls}" data-kvig="${t}">${stageSvg(KT[t].v(), 'isvg')}</span>`;
function khTile(e) {
  return `<button class="kt" data-k="${e.id}" data-kh="${e.id}" style="--fc:${KH_FAM[e.f][1]}" aria-label="${esc(khDate(e) + ', ' + KT[e.t].n + ', ' + KH_RES[e.r][0])}">${khVig(e.t)}<span class="ktd">${e.d ? esc(khDate(e).slice(0, 5)) : 's/d'}</span>${khIco(e.r)}</button>`;
}
function khTiles() {
  const L = khDiary('sultao');
  return `<div class="khbar"><div class="seg" role="group" aria-label="Ordem dos testes"><button data-khmode="livro" aria-pressed="${KHMODE === 'livro'}">Ordem do livro</button><button data-khmode="dias" aria-pressed="${KHMODE === 'dias'}">Ordem dos dias</button></div>
<label class="khhl"><input type="checkbox" data-khhl${KHHL ? ' checked' : ''}> Destacar o teste de 11/05 e suas partes</label>
<div class="khlg">${Object.entries(KH_FAM).map(([k, [l, c]]) => `<span><i style="background:${c}"></i>${l}</span>`).join('')}</div></div>
<div class="kttiles${KHHL ? ' hl' : ''}" id="khTiles">${L.map(khTile).join('')}</div>`;
}
const KH_PARTES = new Set(KH_CASO_1105.flatMap(([, ids]) => ids));
function khOrder(mode, anim = true) {
  KHMODE = mode; const box = $('#khTiles'); if (!box) return;
  $$('[data-khmode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.khmode === mode ? 'true' : 'false'));
  const first = new Map(); if (anim) $$('.kt', box).forEach(n => first.set(n.dataset.k, n.getBoundingClientRect()));
  $$('.kth', box).forEach(h => h.remove());
  let L = khDiary('sultao');
  const tOrd = Object.keys(KT), fOrd = Object.keys(KH_FAM);
  if (mode === 'livro') L = L.slice().sort((a, b) => fOrd.indexOf(a.f) - fOrd.indexOf(b.f) || tOrd.indexOf(a.t) - tOrd.indexOf(b.t) || a.ix - b.ix);
  let last = null;
  L.forEach(e => {
    const key = mode === 'livro' ? e.f : (e.d ? e.d.slice(0, 7) : 'sd');
    if (key !== last) { last = key; const n = L.filter(x => (mode === 'livro' ? x.f : (x.d ? x.d.slice(0, 7) : 'sd')) === key).length;
      const lab = mode === 'livro' ? KH_FAM[key][0] : key === 'sd' ? 'Pré-teste, sem data' : MESES[+key.slice(5, 7) - 1] + ' de ' + key.slice(0, 4);
      box.insertAdjacentHTML('beforeend', `<div class="kth"${mode === 'livro' ? ` style="--fc:${KH_FAM[key][1]}"` : ''}><b>${esc(lab)}</b><span>${n}</span></div>`); }
    const n = box.querySelector(`.kt[data-k="${e.id}"]`); n.classList.toggle('part', KH_PARTES.has(e.id)); n.classList.toggle('alvo', e.id === 's1105'); box.appendChild(n);
  });
  if (anim && !REDUCE) $$('.kt', box).forEach(n => { const a = first.get(n.dataset.k); if (!a) return; const b = n.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
    if (dx || dy) n.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.3,.1,.2,1)' }); });
}
function khChart() {
  const W = 1000, L = 92, Rgt = 70, rh = 26, top = 30, H = top + KH_ORD.length * rh + 30;
  const t0 = Date.UTC(1914, 0, 15), t1 = Date.UTC(1914, 7, 20), xA = L + 50, xB = W - Rgt - 70;
  const x = d => { if (!d) return L + 22; const t = Date.parse(d + 'T00:00:00Z'); if (t > t1) return W - Rgt - 30; return xA + (t - t0) / (t1 - t0) * (xB - xA); };
  let s = `<rect x="${L + 6}" y="${top - 14}" width="34" height="${KH_ORD.length * rh + 10}" fill="#111329"/><text x="${L + 23}" y="${top - 18}" text-anchor="middle" class="kcx">s/ data</text>`
    + `<rect x="${W - Rgt - 50}" y="${top - 14}" width="40" height="${KH_ORD.length * rh + 10}" fill="#111329"/><text x="${W - Rgt - 30}" y="${top - 18}" text-anchor="middle" class="kcx">1916</text>`;
  for (let m = 0; m < 8; m++) { const xx = x(`1914-${String(m + 1).padStart(2, '0')}-01`); if (xx >= xA - 1) s += `<line x1="${xx}" x2="${xx}" y1="${top - 14}" y2="${top + KH_ORD.length * rh - 4}" stroke="#23264a"/>`; s += `<text x="${x(`1914-${String(m + 1).padStart(2, '0')}-${m === 7 ? '10' : '15'}`)}" y="${H - 8}" text-anchor="middle" class="kcx">${MESES[m].slice(0, 3)}</text>`; }
  s += `<text x="${W - Rgt + 4}" y="${top - 18}" class="kcx">resolveu</text>`;
  s += `<text x="${(xA + xB) / 2}" y="${top - 18}" text-anchor="middle" class="kcx">1914</text>`;
  KH_ORD.forEach((c, r) => {
    const y = top + r * rh + rh / 2 - 4, L2 = khDiary(c), ok = L2.filter(e => e.r === 'ok').length;
    s += `<text x="${L - 6}" y="${y + 4}" text-anchor="end" class="kcn" data-khch="${c}">${esc(KH_CH[c].n)}</text><line x1="${L + 4}" x2="${W - Rgt - 6}" y1="${y}" y2="${y}" stroke="#2b2e55"/>`
      + `<text x="${W - Rgt + 4}" y="${y + 4}" class="kcc">${ok} de ${L2.length}</text>`;
    const seen = {};
    L2.forEach(e => { let cx = x(e.d); const k = Math.round(cx); seen[k] = (seen[k] || 0) + 1; cx += (seen[k] - 1) * 7;
      const col = { ok: '#5fcf7a', pa: '#f6a530', no: '#ff6b6b', nd: '#7f7ea0' }[e.r];
      const mk = e.r === 'ok' ? `<circle cx="${cx}" cy="${y}" r="4.5" fill="${col}"/>` : e.r === 'pa' ? `<circle cx="${cx}" cy="${y}" r="4.5" fill="none" stroke="${col}" stroke-width="1.6"/><path d="M${cx} ${y - 4.5} A4.5 4.5 0 0 1 ${cx} ${y + 4.5}Z" fill="${col}"/>`
        : e.r === 'no' ? `<path d="M${cx - 4} ${y - 4} L${cx + 4} ${y + 4} M${cx + 4} ${y - 4} L${cx - 4} ${y + 4}" stroke="${col}" stroke-width="2.2"/>` : `<circle cx="${cx}" cy="${y}" r="4" fill="none" stroke="${col}" stroke-width="1.4"/>`;
      s += `<g class="kcd" data-kh="${e.id}"><title>${esc(KH_CH[c].n + ' · ' + khDate(e) + ' · ' + KT[e.t].n + ' · ' + KH_RES[e.r][0])}</title>${mk}<rect x="${cx - 7}" y="${y - 9}" width="14" height="18" fill="transparent"/></g>`; });
  });
  [['nueva', '1914-02-14'], ['koko', '1914-07-11']].forEach(([c, d]) => { const r = KH_ORD.indexOf(c), y = top + r * rh + rh / 2 - 4; s += `<path d="M${x(d) - 3} ${y - 11} h6 l-3 4z" fill="#c0c6e8"/>`; });
  return `<svg class="khchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Registros de cada chimpanzé ao longo de 1914 e 1916">${s}</svg>`;
}
function khCasos() {
  const chip = id => { const e = KHB[id]; return `<button class="khchip" data-kh="${id}">${khIco(e.r)}${esc(khDate(e).slice(0, 5))}</button>`; };
  const c1 = `<div class="panel khcase"><div class="kick">Evidência 1 · Sultão, 11/05/1914</div><h3>Quatro partes, todas já vistas</h3>
<div class="khc1">${khVig('composto', 'big')}<ol class="khparts">${KH_CASO_1105.map(([l, ids]) => `<li><span>${esc(l)}</span><span class="u-row">${ids.map(chip).join('')}</span></li>`).join('')}</ol></div>
<div class="khcmp"><span>${khIco('ok')} <b>Sultão</b> resolveu: tinha passado pelas quatro partes.</span><span>${khIco('ok')} <b>Chica</b> também resolveu (02/05), menos prontamente: tinha passado por menos sessões dessas partes.</span><span>${khIco('no')} <b>Tercera</b> não resolveu: não tinha passado por nenhuma das partes.</span></div></div>`;
  const c2 = `<div class="panel khcase"><div class="kick">Evidência 2 · bastão curto, bastão longo</div><h3>Quem tinha história com bastões resolveu</h3>${khVig('curtolongo')}
<div class="khtab">${KH_CASO_BASTAO.map(([c, id, hist, nota]) => { const e = KHB[id]; return `<div class="khrow"><b>${esc(KH_CH[c].n)}</b><span class="khh">${hist.length ? hist.map(chip).join('') : '<em>—</em>'}</span><button class="khchip big" data-kh="${id}">${khIco(e.r)}${esc(khDate(e))}</button><span class="khnote">${esc(nota)}</span></div>`; }).join('')}</div></div>`;
  const c3 = `<div class="panel khcase"><div class="kick">Evidência 3 · Koko, julho de 1914</div><h3>A caixa só funcionou de modo estável depois de 19 dias</h3>${khVig('caixa1')}
<div class="khkoko">${KH_KOKO.map(id => { const e = KHB[id]; return `<button class="khk ${e.r}" data-kh="${id}">${khIco(e.r)}<em>${esc(khDate(e).slice(0, 5))}</em></button>`; }).join('<i></i>')}</div>
<p class="khnote">A primeira solução, no dia da chegada, não se repetiu nas quatro sessões seguintes. Entre elas, Koko resolveu tarefas com bastão (13/07) e com corda (18/07).</p></div>`;
  return `<div class="khcases">${c1}${c2}${c3}</div>`;
}
function khDiaryHtml(c) {
  const L = khDiary(c), ch = KH_CH[c];
  return `<div class="khdh"><div><div class="kick">${esc(ch.s)} · ${L.length} registros · ${L.filter(e => e.r === 'ok').length} resolvidos</div><h3>${esc(ch.n)}</h3><p>${esc(ch.d)}</p></div></div>
<div class="khlist">${L.map(e => `<button class="khli${(S.kh || {})[e.id] ? ' seen' : ''}" data-kh="${e.id}" style="--fc:${KH_FAM[e.f][1]}"><span class="khld">${esc(khDate(e))}</span>${khVig(e.t)}<span class="khlt"><b>${esc(KT[e.t].n)}</b><span>${esc(e.o)}</span></span>${khIco(e.r)}</button>`).join('')}</div>`;
}
function kohler() {
  const n = nKh(), datas = KH.filter(e => e.d).map(e => e.d).sort();
  $('#khBox').innerHTML = `<div class="khnums"><div><b>${KH_ORD.length}</b><span>chimpanzés</span></div><div><b>${KH.length}</b><span>registros</span></div><div><b>${khDiary('sultao').length}</b><span>de Sultão</span></div><div><b>${khDate({ d: datas[0] }).slice(0, 5)}–${khDate({ d: datas.filter(d => d < '1915')[datas.filter(d => d < '1915').length - 1] }).slice(0, 5)}</b><span>1914, mais 2 testes em 1916</span></div><div><b id="khSeen">${n}</b><span>registros vistos</span></div></div>
<section class="khsec"><h3 class="khh3">Os mesmos 32 testes de Sultão, em duas ordens</h3><p class="khp">No livro, Köhler agrupou os testes por tipo de tarefa. Em ordem de data, cada parte do problema de 11/05 aparece antes dele.</p>${khTiles()}</section>
<section class="khsec"><h3 class="khh3">Todos os registros, por chimpanzé</h3><div class="khleg">${Object.entries(KH_RES).map(([k, [l, ic]]) => `<span>${khIco(k)} ${l}</span>`).join('')}<span><i class="khar"></i> chegada à estação</span></div><div class="panel khchartw">${khChart()}</div></section>
<section class="khsec"><h3 class="khh3">O que a ordem mostra</h3>${khCasos()}
<div class="evi khls"><b>Uma história de problemas</b>Delage (2006) argumenta que os problemas complexos de Köhler são combinações de tarefas que os chimpanzés já haviam resolvido, e que a apresentação por tipo de tarefa esconde essa história. Nos termos de Harlow (1949), uma série de problemas do mesmo tipo forma um <em>learning set</em>: o animal passa a resolver cada novo problema mais depressa. As repetições de Nueva, “cada vez mais imediatas”, e as soluções de Sultão depois de 20/04 seguem esse padrão.</div></section>
<section class="khsec"><h3 class="khh3">Diário de cada chimpanzé</h3><div class="khtabs" role="tablist">${KH_ORD.map(c => `<button role="tab" data-khch="${c}" aria-selected="${c === KHCH}">${spMini('chimpa')}${esc(KH_CH[c].n)} <span>${khDiary(c).length}</span></button>`).join('')}</div><div class="panel khdiary" id="khDiary">${khDiaryHtml(KHCH)}</div></section>
<div class="panel bgame"><div class="bgi">${procIllus('kohler', true)}</div><div class="bgt"><div class="kick">Minijogo bônus</div><b>Tenerife, 11/05/1914</b><p>Dois treinos, na ordem em que Sultão passou por eles, e o teste que os combina.</p><div class="u-row">${gameStatus('kohler')}<button class="btn hot" data-game="kohler">▶ Jogar</button></div></div></div>
<div class="evrefs khrefs"><h4>Referências</h4><ul>${['delage2006', 'kohler1957', 'harlow1949'].map(k => `<li>${md(PREF[k])}</li>`).join('')}</ul></div>`;
  khOrder(KHMODE, false); vigMount($('#khBox')); illusRun($('#khBox'));
}
function khSetCh(c) { KHCH = c; $$('[data-khch][role="tab"]').forEach(b => b.setAttribute('aria-selected', b.dataset.khch === c ? 'true' : 'false')); const d = $('#khDiary'); if (d) { d.innerHTML = khDiaryHtml(c); vigMount(d); } }

/* ---------- janela de um registro ---------- */
function openKh(id) {
  const e = KHB[id]; if (!e) return; S.kh = S.kh || {}; const first = !S.kh[id]; KHCUR = id;
  const L = khDiary(e.c), i = L.indexOf(e), ch = KH_CH[e.c];
  $('#mbox').innerHTML = `<div class="evm" style="--ln:${KH_FAM[e.f][1]}">
<div class="evmh"><div><div class="kick" id="mTitle"><span class="evlane">${esc(KH_FAM[e.f][0])}</span> · Tenerife</div><h3><span class="evy">${esc(khDate(e))}</span>${esc(KT[e.t].n)}</h3><div class="evw">${spMini('chimpa')}<span>${esc(ch.n)} · registro ${i + 1} de ${L.length}</span></div></div>
<div class="evnav"><button class="btn" data-khnav="-1" aria-label="Registro anterior"${i ? '' : ' disabled'}>◀</button><button class="btn" data-khnav="1" aria-label="Próximo registro"${i < L.length - 1 ? '' : ' disabled'}>▶</button><button class="btn" data-close aria-label="Fechar">✕</button></div></div>
<div class="evmg">${khVig(e.t, 'big')}<span class="evd"><span class="khbig">${khIco(e.r)} ${esc(KH_RES[e.r][0])}</span>${KH_PARTES.has(id) ? '<span class="evl">Uma das partes do problema de 11/05/1914.</span>' : ''}${id === 's1105' ? '<span class="evl">O problema que combina quatro partes treinadas antes.</span>' : ''}</span></div>
<p class="evo">${md(e.o)}</p>
<div class="evrefs"><h4>Fonte</h4><ul><li>${md(PREF.delage2006)} Anexo I.</li><li>${md(PREF.kohler1957)}</li></ul></div></div>`;
  $('#modal').classList.add('on', 'wide'); $('#mbox').scrollTop = 0; vigMount($('#mbox'));
  const big = $('#mbox .vig.big'); if (big && !REDUCE) setTimeout(() => big.isConnected && vigSet(big, 1), 350);
  if (first) { S.kh[id] = 1; save(); addPts(5, false); checkAch(); $$(`.khli[data-kh="${id}"]`).forEach(n => n.classList.add('seen')); const sn = $('#khSeen'); if (sn) sn.textContent = nKh(); }
}
function khNav(d) { const e = KHB[KHCUR]; if (!e) return; const L = khDiary(e.c), nx = L[L.indexOf(e) + d]; if (nx) openKh(nx.id); }

/* ====================== eventos ====================== */
document.addEventListener('click', e => {
  const t = e.target;
  const ej = t.closest('[data-ejump]'); if (ej) { const L = ST.filter(s => s.era === ej.dataset.ejump); select((L.find(s => !S.seen[s.n]) || L[0]).n); return; }
  const node = t.closest('.node'); if (node) { select(node.dataset.n); return; }
  const evb = t.closest('[data-ev]'); if (evb) { openEv(evb.dataset.ev); return; }
  const evn = t.closest('[data-evnav]'); if (evn && PRECUR) { evNav(+evn.dataset.evnav); return; }
  const khb = t.closest('[data-kh]'); if (khb) { openKh(khb.dataset.kh); return; }
  const khn = t.closest('[data-khnav]'); if (khn && KHCUR) { khNav(+khn.dataset.khnav); return; }
  const khm = t.closest('[data-khmode]'); if (khm) { khOrder(khm.dataset.khmode); return; }
  if (t.matches && t.matches('[data-khhl]')) { KHHL = t.checked; const tl = $('#khTiles'); if (tl) tl.classList.toggle('hl', KHHL); return; }
  const khc = t.closest('[data-khch]'); if (khc) { khSetCh(khc.dataset.khch); if (khc.tagName !== 'BUTTON') $('#khDiary').scrollIntoView({ block: 'start', behavior: REDUCE ? 'auto' : 'smooth' }); return; }
  const gm = t.closest('[data-game]'); if (gm) { closeDrawer(); closeModal(); openGame(gm.dataset.game); return; }
  const gl = t.closest('[data-glv]'); if (gl && GAME) { openGame(GAME.k, +gl.dataset.glv); return; }
  if (t.closest('[data-gclose]') || t.id === 'game') { closeGame(); return; }
  if (t.closest('[data-greset]') && GAME) { openGame(GAME.k, GAME.i); return; }
  if (t.closest('[data-gsolve]') && GAME && !GAME.G.done) { GAME.solve(); return; }
  const gp = t.closest('[data-gproc]'); if (gp) { closeGame(); closeDrawer(); procCur = gp.dataset.gproc || null; go('procedimentos'); return; }
  const st = t.closest('[data-step]'); if (st) { step(+st.dataset.step); return; }
  if (t.closest('[data-dclose]')) { closeDrawer(); return; }
  const gn = t.closest('[data-go-n]'); if (gn) { closeModal(); const n = +gn.dataset.goN; S.cur = n; go('jornada'); scrollTo(0, 0); select(n); return; }
  const qg = t.closest('[data-qgo]'); if (qg) { closeModal(); const n = +qg.dataset.qgo; S.cur = n; go('jornada'); scrollTo(0, 0); select(n); return; }
  const pg = t.closest('[data-pgo]'); if (pg) { go(pg.dataset.pgo); scrollTo({ top: 0, behavior: REDUCE ? 'auto' : 'smooth' }); return; }
  const nv = t.closest('[data-go]'); if (nv) { closeDrawer(); closeModal(); if (GAME) closeGame(); go(nv.dataset.go); return; }
  const er = t.closest('[data-era]'); if (er && er.parentElement.id === 'eraBtns') { select(ST.find(s => s.era === er.dataset.era).n); return; }
  const qz = t.closest('[data-quiz]'); if (qz) { openQuiz(qz.dataset.quiz); return; }
  const op = t.closest('[data-opt]'); if (op && !op.disabled) { answer(+op.dataset.opt); return; }
  if (t.closest('[data-qnext]')) { nextQ(); return; }
  if (t.closest('[data-close]') || t.id === 'modal') { closeModal(); return; }
  const fm = t.closest('[data-fam]'); if (fm) { famCur = fm.dataset.fam; aparatos(); SFX.tab(); return; }
  const sp = t.closest('[data-spot]'); if (sp) { openSpot(+sp.dataset.spot, sp.dataset.ctx || 'fam', +(sp.dataset.i || 0)); return; }
  const sv = t.closest('[data-sv]'); if (sv) { spotMove(sv.dataset.sv, +sv.dataset.d); return; }
  const si = t.closest('[data-si]'); if (si) { SPOT.i = +si.dataset.si; renderSpot(); return; }
  if (t.id === 'spot') { closeModal(); return; }
  const cp = t.closest('[data-copy]'); if (cp) { const s = byN[cp.dataset.copy]; copy(s.cit.replace(/\*/g, ''), cp); return; }
  const th = t.closest('th[data-sort]'); if (th) { const k = th.dataset.sort; tsort = { k, d: tsort.k === k ? -tsort.d : 1 }; table1(); return; }
  const tm = t.closest('[data-term]'); if (tm) { const i = tm.dataset.term; if (!S.terms[i]) { S.terms[i] = 1; tm.classList.add('on'); SFX.coin(); addPts(5, tm); } return; }
});
document.addEventListener('toggle', e => { const d = e.target; if (!d.matches || !d.matches('details[data-det]') || !d.open) return; const s = byN[S.cur]; if (!s) return;
  const k = d.dataset.det, pn = $('.pane', d); if (!pn.innerHTML) pn.innerHTML = pane(s, k); const n = $('.new', d); n && n.remove(); markTab(s.n, k); if (k === 'bast') say('Bastidores: memórias e documentos sobre pessoas e laboratórios. Não são dados experimentais.', 'ideia'); }, true);
function copy(text, el) { (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => { el.textContent = '✓ Copiado'; }, () => { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); el.textContent = '✓ Copiado'; } catch (e) { /* sem cópia */ } ta.remove(); }); }
document.addEventListener('keydown', e => {
  if ($('#spot').classList.contains('on')) { if (e.key === 'Escape') closeModal(); else if (e.key === 'ArrowRight') { e.preventDefault(); spotMove(e.shiftKey ? 'study' : 'auto', 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); spotMove(e.shiftKey ? 'study' : 'auto', -1); } return; }
  if ($('#modal').classList.contains('on')) { if (e.key === 'Escape') closeModal(); else if ((PRECUR || KHCUR) && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); (PRECUR ? evNav : khNav)(e.key === 'ArrowRight' ? 1 : -1); } return; }
  if (GAME) { if (e.key === 'Escape') closeGame(); return; }
  if (dOpen() && e.key === 'Escape') { closeDrawer(); return; }
  if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
  if ($('#cover').style.display !== 'none' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); start(); return; }
  if (!$('#s-jornada').classList.contains('on')) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  else if (e.key === 'Enter' && (document.activeElement === document.body || document.activeElement.id === 'trackwrap')) { e.preventDefault(); select(S.cur); }
});
function setupFilters() {
  const tasks = [...new Set(ST.map(s => s.task))].sort((a, b) => a.localeCompare(b, 'pt'));
  ['#fSp', '#tSp'].forEach(id => { $(id).innerHTML += SP_ORDER.map(sp => `<option>${sp}</option>`).join(''); });
  ['#fTask', '#tTask'].forEach(id => { $(id).innerHTML += tasks.map(t => `<option>${t}</option>`).join(''); });
  $('#fSp').onchange = e => { filt.sp = e.target.value; paintNodes(); };
  setupTrack();
  $('#fTask').onchange = e => { filt.task = e.target.value; paintNodes(); };
  $('#fQ').oninput = e => { filt.q = e.target.value.trim(); paintNodes(); };
  ['#tSp', '#tTask', '#tFlag'].forEach(id => ($(id).onchange = table1)); $('#tQ').oninput = table1;
}
function start() {
  $('#cover').style.display = 'none';
  if (!S.misc.started) { S.misc.started = 1; save(); }
  go('jornada'); checkAch();
  if (!nSeen()) { boat.temp('ok', 5000); bubble('Clique em um estudo para abrir a ficha.', .6, 5200); }
}
$('#btnStart').onclick = start;
$('#btnAcervo').onclick = () => { $('#cover').style.display = 'none'; if (!S.misc.started) { S.misc.started = 1; save(); } go('tabela'); };
$('#btnSound').onclick = () => { S.sound = !S.sound; save(); hud(); SFX.coin(); };
$('#bPrev').onclick = () => step(-1); $('#bNext').onclick = () => step(1);
$('#btnCsv').onclick = csv;
$('#btnNbTxt').onclick = () => { dl('caderno_boatacon_insight.txt', nbText(), 'text/plain'); if (!S.misc.nbdl) { S.misc.nbdl = 1; save(); checkAch(); } };
$('#btnCard').onclick = card;
$('#btnCopyRefs').onclick = e => copy(allRefs().map(r => (r.star ? '*' : '') + r.t.replace(/\*/g, '')).join('\n\n'), e.currentTarget);
document.addEventListener('click', e => { if (e.target.id === 'btnReset' && confirmReset()) { localStorage.removeItem(CONFIG.key); load(); hud(); about(); } });
function confirmReset() { const b = $('#btnReset'); if (b.dataset.armed) return true; b.dataset.armed = 1; b.textContent = 'Clique de novo para confirmar'; return false; }
['#hubCover', '#hubLogo', '#hubFoot'].forEach(id => ($(id).href = CONFIG.hub));
const setHudH = () => document.documentElement.style.setProperty('--hudH', $('#hud').getBoundingClientRect().bottom + 'px');
setHudH(); addEventListener('scroll', () => { if (dOpen()) setHudH(); }, { passive: true });
let rT = 0; addEventListener('resize', () => { setHudH(); clearTimeout(rT); rT = setTimeout(() => { if ($('#s-jornada').classList.contains('on')) { buildTrack(); walkTo(S.cur); } }, 200); });

/* ====================== início ====================== */
{ const sn = String(ST.reduce((a, s) => a + s.N, 0)); ['#coverN', '#mosN'].forEach(id => { const el = $(id); if (el) el.textContent = sn; }); }
$('#coverBoat').src = SPR.aponta;
if (nSeen() || S.pts) $('#btnStart').textContent = `▶ Continuar (${pad(S.pts, 4)} pts)`;
setupFilters(); hud();
const ALIAS_N = { 22: 27 };
if (S.cur !== 'pro' && S.cur !== 'epi' && !byN[S.cur]) S.cur = ALIAS_N[S.cur] || 'pro';
const h = location.hash.replace('#', '').replace(/^estudo-(\d+)$/, (x, k) => 'estudo-' + (ALIAS_N[k] || k));
const m = h.match(/^estudo-(\d+)$/);
if (m && byN[+m[1]]) { S.cur = +m[1]; start(); select(+m[1]); }
else if (SCREENS.includes(h) && h !== 'jornada') { $('#cover').style.display = 'none'; go(h, false); }
poke();
addEventListener('hashchange', () => { const hh = location.hash.replace('#', '').replace(/^estudo-(\d+)$/, (x, k) => 'estudo-' + (ALIAS_N[k] || k)); const mm = hh.match(/^estudo-(\d+)$/); if (mm && byN[+mm[1]] && !(String(S.cur) === mm[1] && dOpen())) { const n = +mm[1]; S.cur = n; if ($('#cover').style.display !== 'none') start(); else if (!$('#s-jornada').classList.contains('on')) go('jornada'); select(n); } else if (SCREENS.includes(hh) && hh !== 'jornada') { $('#cover').style.display = 'none'; go(hh, false); } });
})();
