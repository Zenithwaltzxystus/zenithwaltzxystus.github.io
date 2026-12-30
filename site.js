'use strict';

const one = (selector) => document.querySelector(selector);
const all = (selector) => document.querySelectorAll(selector);
const viewer = one('#viewer');
const toggleTheme = one('#theme');
const preferredDark = window.matchMedia('(prefers-color-scheme: dark)');

function label(el, text) {
  el.title = text;
  el.setAttribute('aria-label', text);
}

function theme(dark) {
  root.dataset.theme = dark ? 'dark' : 'light';
  toggleTheme.querySelector('use').setAttribute('href', dark ? '#sun' : '#moon');
  label(toggleTheme, dark ? 'Use light mode' : 'Use dark mode');
}
label(one('#copy-email'), 'Copy email address');
label(one('#close-viewer'), 'Close');
label(one('#dfar .preview'), 'View DFAR figures');
label(one('#p2c .preview'), 'View Prepare to Commit figures');
theme(root.dataset.theme ? root.dataset.theme === 'dark' : preferredDark.matches);
toggleTheme.addEventListener('click', () => {
  theme(root.dataset.theme !== 'dark');
  try { localStorage.theme = root.dataset.theme; } catch {}
});
preferredDark.addEventListener?.('change', event => {
  try { if (!localStorage.theme) theme(event.matches); } catch {}
});

let timer;
async function copyText(source, successText) {
  const status = viewer.open ? viewer.querySelector('.feedback') : one('body > .feedback');
  let copied = false;
  try {
    await navigator.clipboard.writeText(source.textContent);
    copied = true;
  } catch {
    const range = document.createRange();
    range.selectNodeContents(source);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    try { copied = document.execCommand('copy'); } catch {}
    if (copied) selection.removeAllRanges();
  }
  clearTimeout(timer);
  all('.feedback').forEach(el => { el.textContent = ''; });
  status.textContent = copied ? successText : 'Text selected. Use Copy on your device.';
  timer = setTimeout(() => { status.textContent = ''; }, 2400);
}
one('#copy-email').onclick = () => copyText(one('#email'), 'Email copied');
one('#copy-bib').onclick = () => copyText(one('#bib-text'), 'BibTeX copied');

all('.abstract-switch').forEach(btn => btn.addEventListener('click', () => {
  const abstract = document.getElementById(btn.getAttribute('aria-controls'));
  abstract.hidden = !abstract.hidden;
  btn.setAttribute('aria-expanded', String(!abstract.hidden));
}));

const papers = {
  dfar: {
    name: 'DFAR',
    bib: [
      '@inproceedings{zhao2027dfar,',
      '  title     = {{DFAR}: Demonstration-Free Agentic Reinforcement Learning with Curriculum Reward for Visually-Rich Document Question Answering},',
      '  author    = {Wenxuan Zhao and Xin Wei and Zhiyu Lin and Rongkang Wang and Hongbo Sun and Han Fang and Jinglin Xu and Ye Yuan and Zhongjiang He and Hao Sun},',
      '  booktitle = {Proceedings of the AAAI Conference on Artificial Intelligence},',
      '  year      = {2027},',
      '  url       = {https://arxiv.org/abs/2612.31885}',
      '}'
    ].join('\n'),
    framework: 'DFAR learns to use document tools with a reward that changes over the course of training.',
    example: 'The agent retrieves a page, inspects a chart and compares two percentages to answer a question.'
  },
  p2c: {
    name: 'Prepare to Commit',
    bib: [
      '@misc{zhao2026prepare,',
      '  title         = {Prepare to Commit: Learning When to Respond in Streaming Video by Supervising Silent Actions},',
      '  author        = {Wenxuan Zhao and Xiaokun Feng and Rongkang Wang and Zhongyu Shi and Chusen Li and Kaiqi Huang},',
      '  year          = {2026},',
      '  eprint        = {2612.36752},',
      '  archivePrefix = {arXiv},',
      '  primaryClass  = {cs.CL},',
      '  url           = {https://arxiv.org/abs/2612.36752}',
      '}'
    ].join('\n'),
    framework: 'P2C uses the model’s own action history to supervise decisions as new frames arrive.',
    example: 'The controller tracks when water is poured and when an image is saved or uploaded.'
  }
};

let selected;
function showFigure(key) {
  const image = one('#full-figure');
  const caption = papers[selected][key];
  image.alt = caption;
  image.src = 'assets/' + selected + '-' + key + '.png';
  one('#open-full').href = image.src;
  one('figcaption').textContent = caption;
  all('[data-figure]').forEach(el => el.setAttribute('aria-pressed', String(el.dataset.figure === key)));
}
function openModal(key, type) {
  selected = key;
  const paper = papers[key];
  const isBib = type === 'bib';
  one('#modal-title').textContent = paper.name + (isBib ? ' — BibTeX' : '');
  one('#bib').hidden = !isBib;
  one('#gallery').hidden = isBib;
  if (isBib) {
    one('#bib-text').textContent = paper.bib;
    one('#download-bib').href = 'data:application/x-bibtex;charset=utf-8,' + encodeURIComponent(paper.bib + '\n');
    one('#download-bib').download = key + '.bib';
  } else showFigure('framework');
  viewer.showModal();
  viewer.scrollTop = 0;
}
all('.cite').forEach(el => el.onclick = () => openModal(el.dataset.paper, 'bib'));
all('.preview').forEach(el => el.onclick = event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || !viewer.showModal) return;
  event.preventDefault();
  openModal(el.dataset.paper, 'figure');
});
all('[data-figure]').forEach(el => el.onclick = () => showFigure(el.dataset.figure));
one('#close-viewer').onclick = () => viewer.close();
viewer.onclick = event => {
  if (event.target !== viewer) return;
  const pos = viewer.getBoundingClientRect();
  if (event.clientX < pos.left || event.clientX > pos.right || event.clientY < pos.top || event.clientY > pos.bottom) viewer.close();
};
viewer.onkeydown = event => {
  if (one('#gallery').hidden || !['ArrowRight','ArrowLeft'].includes(event.key)) return;
  event.preventDefault();
  showFigure(one('[data-figure="framework"]').getAttribute('aria-pressed') === 'true' ? 'example' : 'framework');
};
viewer.onclose = () => { viewer.querySelector('.feedback').textContent = ''; };
