import { forward, groupByHead, loadClassification, extractMoves, groupMoves, classifyWords, CLS_VERSION } from './classify.js';
import { pickWordFile } from './store.js';

const SHOW = 100; // 패널에 그리는 최대 줄 수
const $ = (id) => document.getElementById(id);
const opened = new Set(); // +N 을 눌러 펼친 줄
let byHead = null, cls = null, game = { query: '', used: [] }, showUsed = false;

async function loadWords() {
  let { words, cls: saved } = await chrome.storage.local.get(['words', 'cls']);
  if (words && saved && saved.version !== CLS_VERSION) { // 예전 버전으로 분류해 둔 것은 한 번 다시 분류
    saved = classifyWords(words);
    await chrome.storage.local.set({ cls: saved });
  }
  byHead = words ? groupByHead(words) : null;
  cls = saved ? loadClassification(saved) : null;
  render();
}

function render() {
  const list = $('list');
  list.replaceChildren();
  $('foot').hidden = !byHead || !cls;
  if (!byHead || !cls) {
    $('query').textContent = '';
    const b = document.createElement('button');
    b.className = 'pick';
    b.textContent = '단어 파일 선택';
    b.onclick = () => pickWordFile(loadWords);
    list.append(b);
    return;
  }
  const q = game.query;
  const alts = q ? forward(q).slice(1) : [];
  $('query').textContent = q + (alts.length ? `(${alts.join(',')})` : '');
  if (q) {
    let left = SHOW;
    for (const card of groupMoves(extractMoves(q, byHead, cls, new Set(game.used)))) {
      if (left <= 0) break;
      list.append(renderCard(card, left));
      left -= card.rows.length;
    }
  }
  $('used').hidden = !showUsed;
  $('grip').hidden = !showUsed || !byHead || !cls;
  $('used').textContent = game.used.join(' · ');
  $('used').scrollTop = $('used').scrollHeight; // 최근 단어가 늘 보이게
  $('hist').classList.toggle('on', showUsed);
}

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};

// 유형 묶음 하나: 제목 줄(색 점 · 이름 · 괄호 설명 · 개수) 아래 "첫 글자 → 끝 글자  대표 단어 +N" 줄들
function renderCard(card, limit) {
  const box = el('div', 'card'), head = el('div', 'head');
  const m = card.label.match(/^(.*?)(?: \((.*)\))?$/);
  head.append(el('span', 'ball ' + card.color), el('span', '', m[1]));
  if (m[2]) head.append(el('span', 'sub', `(${m[2]})`));
  head.append(el('span', 'num', card.count.toLocaleString()));
  box.append(head);
  for (const r of card.rows) {
    if (limit <= 0) break;
    const row = el('div', 'row'), move = el('span', 'move');
    move.append(el('span', r.ht, r.head), el('span', 'arrow', '→'), el('span', r.tt, r.tail));
    const words = el('span', 'words'), key = game.query + ':' + card.key + ':' + r.head + r.tail;
    const wordText = (w) => card.type === 2 && w.pair ? [w.word, el('span', 'pair', `(${w.pair})`)] : [w.word];
    if (opened.has(key) || r.words.length === 1) { // 펼친 줄: 단어 전부
      r.words.forEach((w, i) => { if (i) words.append(', '); words.append(...wordText(w)); });
    } else { // 대표 1개 + 나머지 개수, 누르면 펼침
      words.append(...wordText(r.words[0]));
      const plus = el('span', 'plus', `+${r.words.length - 1}`);
      plus.onclick = () => { const y = $('list').scrollTop; opened.add(key); render(); $('list').scrollTop = y; };
      words.append(plus);
    }
    limit--;
    row.append(move, words);
    box.append(row);
  }
  return box;
}

$('hist').onclick = () => {
  showUsed = !showUsed;
  chrome.storage.local.set({ showUsed });
  render();
};

chrome.storage.onChanged.addListener((changes) => {
  if (changes.words || changes.cls) loadWords();
  else if (changes.game) { game = changes.game.newValue || game; render(); }
  if (changes.fontSize) setFont(changes.fontSize.newValue);
});

function setFont(px) { document.body.style.fontSize = (px || 16) + 'px'; }

// 사용된 단어 칸 위 경계선을 끌면 칸 높이가 바뀐다. 정한 높이는 저장해 둔다.
function setUsedHeight(px) {
  $('used').style.height = px ? px + 'px' : '';
  $('used').style.maxHeight = px ? 'none' : '';
}
$('grip').onpointerdown = (e) => {
  const grip = $('grip'), used = $('used');
  const startY = e.clientY, startH = used.getBoundingClientRect().height;
  grip.setPointerCapture(e.pointerId);
  grip.onpointermove = (ev) => {
    const h = Math.round(Math.min(window.innerHeight * 0.8, Math.max(20, startH + startY - ev.clientY)));
    setUsedHeight(h);
    used.scrollTop = used.scrollHeight;
  };
  grip.onpointerup = () => {
    grip.onpointermove = grip.onpointerup = null;
    chrome.storage.local.set({ usedHeight: parseInt(used.style.height) || 0 });
  };
};

const init = await chrome.storage.local.get(['game', 'showUsed', 'fontSize', 'usedHeight']);
game = init.game || game;
setFont(init.fontSize);
setUsedHeight(init.usedHeight);
showUsed = !!init.showUsed;
loadWords();
