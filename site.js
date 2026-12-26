'use strict';

const one = (selector) => document.querySelector(selector);
const all = (selector) => document.querySelectorAll(selector);
const ui = (en, zh) => root.lang === 'zh-CN' ? zh : en;
const viewer = one('#viewer');
const toggleLanguage = one('#lang');
const toggleTheme = one('#theme');
const preferredDark = window.matchMedia('(prefers-color-scheme: dark)');

function label(el, text) {
  el.title = text;
  el.setAttribute('aria-label', text);
}

function theme(dark) {
  root.dataset.theme = dark ? 'dark' : 'light';
  toggleTheme.querySelector('use').setAttribute('href', dark ? '#sun' : '#moon');
  label(toggleTheme, dark ? ui('Use light mode', '切换为浅色模式') : ui('Use dark mode', '切换为深色模式'));
}
function localize() {
  document.title = ui('Wenxuan Zhao (Vincent) | CASIA', '赵文轩（Vincent）| 中国科学院自动化研究所');
  label(toggleLanguage, ui('切换到中文', 'Switch to English'));
  label(one('#copy-email'), ui('Copy email address', '复制邮箱地址'));
  label(one('#close-viewer'), ui('Close', '关闭'));
  label(one('#dfar .preview'), ui('View DFAR figures', '查看 DFAR 论文插图'));
  label(one('#p2c .preview'), ui('View Prepare to Commit figures', '查看 P2C 论文插图'));
  theme(root.dataset.theme ? root.dataset.theme === 'dark' : preferredDark.matches);
}
toggleLanguage.addEventListener('click', () => {
  root.lang = ui('zh-CN', 'en');
  const url = new URL(location.href);
  if (root.lang === 'zh-CN') url.searchParams.set('lang', 'zh');
  else url.searchParams.delete('lang');
  try { history.replaceState(null, '', url); } catch {}
  localize();
});
toggleTheme.addEventListener('click', () => {
  theme(root.dataset.theme !== 'dark');
  try { localStorage.theme = root.dataset.theme; } catch {}
});
preferredDark.addEventListener?.('change', event => {
  try { if (!localStorage.theme) theme(event.matches); } catch {}
});
localize();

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
  status.textContent = copied ? successText : ui('Text selected. Use Copy on your device.', '已选中文本，请使用系统复制功能。');
  timer = setTimeout(() => { status.textContent = ''; }, 2400);
}
one('#copy-email').onclick = () => copyText(one('#email'), ui('Email copied', '邮箱已复制'));
one('#copy-bib').onclick = () => copyText(one('#bib-text'), ui('BibTeX copied', '引用已复制'));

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
    framework: ['DFAR learns to use document tools with a reward that changes over the course of training.', 'DFAR 通过随训练进度调整的奖励，学习如何调用文档工具。'],
    example: ['The agent retrieves a page, inspects a chart and compares two percentages to answer a question.', '智能体检索页面、查看图表，并比较两个百分比来回答问题。']
  },
  p2c: {
    name: 'Prepare to Commit',
    bib: [
      '@misc{zhao2026prepare,',
      '  title         = {Prepare to Commit: Four-State On-Policy Self-Distillation for Proactive Video Response Timing},',
      '  author        = {Wenxuan Zhao and Xiaokun Feng and Rongkang Wang and Kaiqi Huang},',
      '  year          = {2026},',
      '  eprint        = {2612.36752},',
      '  archivePrefix = {arXiv},',
      '  primaryClass  = {cs.CL},',
      '  url           = {https://arxiv.org/abs/2612.36752}',
      '}'
    ].join('\n'),
    framework: ['P2C uses the model’s own action history to supervise decisions as new frames arrive.', 'P2C 根据模型自身的动作历史，为新画面到来时的决策提供监督。'],
    example: ['The controller tracks when water is poured and when an image is saved or uploaded.', '控制器判断何时开始倒水，以及何时完成图片保存或上传。']
  }
};

let selected;
function showFigure(key) {
  const image = one('#full-figure');
  const caption = ui(...papers[selected][key]);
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
