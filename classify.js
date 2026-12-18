// 끝말잇기 단어 분류.
// 단어 파일을 넣을 때 classifyWords 를 한 번 돌리고, 게임 중에는 extractMoves 로 제시어마다 목록만 꺼낸다.

const ROUTE = 0, LOSE = 1, WIN = 2, LOOPWIN = 3;

// 두음법칙: 끝 글자 → 이어 쓸 수 있는 첫 글자들
export function forward(ch) {
  const c = ch.charCodeAt(0);
  if (c < 0xac00 || c > 0xd7a3) return [ch];
  const code = c - 0xac00, cho = Math.floor(code / 588), jung = Math.floor((code % 588) / 28), jong = code % 28;
  const make = (x) => String.fromCharCode(0xac00 + x * 588 + jung * 28 + jong);
  if (cho === 5 && [2, 6, 7, 12, 17, 20].includes(jung)) return [ch, make(11)];
  if (cho === 5 && [0, 1, 8, 11, 13, 18].includes(jung)) return [ch, make(2)];
  if (cho === 2 && [6, 12, 17, 20].includes(jung)) return [ch, make(11)];
  return [ch];
}

// 텍스트 → 단어 목록 (완성형 한글 2글자 이상, 중복 제거)
export function parseWords(text) {
  const seen = new Set();
  for (const w of text.split(/\s+/)) if (w.length >= 2 && /^[가-힣]+$/.test(w)) seen.add(w);
  return [...seen];
}

export function groupByHead(words) {
  const m = new Map();
  for (const w of words) {
    if (!m.has(w[0])) m.set(w[0], []);
    m.get(w[0]).push(w);
  }
  return m;
}

class Counter {
  constructor() { this.m = new Map(); }
  get(s, e) { const x = this.m.get(s); return x ? x.get(e) || 0 : 0; }
  set(s, e, v) {
    if (v <= 0) { const x = this.m.get(s); if (x) x.delete(e); return; }
    if (!this.m.has(s)) this.m.set(s, new Map());
    this.m.get(s).set(e, v);
  }
  succ(s) { const x = this.m.get(s); return x ? [...x.keys()] : []; }
  removeAllFrom(s) { this.m.delete(s); }
}

// 0 = 끝 글자, 1 = 첫 글자. 1→0 간선이 단어(개수), 0→1 간선이 두음 연결.
class Graph {
  constructor() {
    this.nodes = [new Set(), new Set()];
    this.succ = [new Counter(), new Counter()];
    this.pred = [new Counter(), new Counter()];
  }
  hasNode(pos, n) { return this.nodes[pos].has(n); }
  edgeNum(s, e) { return this.succ[1].get(s, e); }
  setEdge(pos, s, e, num) {
    this.nodes[pos].add(s); this.nodes[1 - pos].add(e);
    this.succ[pos].set(s, e, num); this.pred[1 - pos].set(e, s, num);
  }
  increaseEdge(s, e, num) {
    if (num <= 0) return;
    this.nodes[1].add(s); this.nodes[0].add(e);
    this.succ[1].set(s, e, this.succ[1].get(s, e) + num);
    this.pred[0].set(e, s, this.pred[0].get(e, s) + num);
  }
  decreaseEdge(s, e, num) {
    const cur = this.succ[1].get(s, e);
    if (cur - num < 0) return false;
    this.succ[1].set(s, e, cur - num);
    this.pred[0].set(e, s, this.pred[0].get(e, s) - num);
    return true;
  }
  successors(pos, n) { return this.succ[pos].succ(n); }
  predecessors(pos, n) { return this.pred[pos].succ(n); }
  outDegree(pos, n) { return this.succ[pos].succ(n).length; }
  removeNode(pos, node) {
    const op = 1 - pos, out = [], inn = [];
    for (const s of this.successors(pos, node)) { out.push([node, s, this.pred[op].get(s, node)]); this.pred[op].set(s, node, 0); }
    this.succ[pos].removeAllFrom(node);
    for (const p of this.predecessors(pos, node)) { inn.push([p, node, this.succ[op].get(p, node)]); this.succ[op].set(p, node, 0); }
    this.pred[pos].removeAllFrom(node);
    this.nodes[pos].delete(node);
    return [out, inn];
  }
  singleInOutEdges() {
    const seen = new Map();
    for (const n of this.nodes[1]) { const p = this.pred[1].succ(n); if (p.length === 1) seen.set(n + ',' + p[0], [n, p[0]]); }
    for (const n of this.nodes[0]) { const s = this.succ[0].succ(n); if (s.length === 1) seen.set(n + ',' + s[0], [n, s[0]]); }
    return [...seen.values()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0));
  }
  evenLoops() {
    const out = [];
    for (const [start, end] of this.singleInOutEdges()) {
      const num = this.edgeNum(end, start);
      if (num >= 2) out.push([end, start, num - (num % 2)]);
    }
    return out;
  }
  twoCycles() {
    const singles = this.singleInOutEdges(), used = new Counter(), out = [];
    for (let i = 0; i < singles.length - 1; i++) {
      const [head1, tail1] = singles[i];
      for (let j = i + 1; j < singles.length; j++) {
        const [head2, tail2] = singles[j];
        const n1 = this.edgeNum(tail1, head2) - used.get(tail1, head2);
        const n2 = this.edgeNum(tail2, head1) - used.get(tail2, head1);
        if (n1 > 0 && n2 > 0) {
          const d = Math.min(n1, n2);
          used.set(tail1, head2, used.get(tail1, head2) + d);
          used.set(tail2, head1, used.get(tail2, head1) + d);
          out.push([[tail1, head2], [tail2, head1], d]);
        }
      }
    }
    return out;
  }
}

function transferEdge(from, to, s, e, num) {
  if (num <= 0) return;
  if (!from.decreaseEdge(s, e, num)) return;
  to.increaseEdge(s, e, num);
}

function transferNode(from, to, pos, node) {
  if (!from.hasNode(pos, node)) return;
  const [out, inn] = from.removeNode(pos, node);
  to.nodes[pos].add(node);
  for (const [s, e, n] of out) to.setEdge(pos, s, e, pos === 1 ? n : 1);
  for (const [s, e, n] of inn) to.setEdge(1 - pos, s, e, pos === 0 ? n : 1);
}

function seedType(g, pos, name, st, typeMap) {
  const route = g.route;
  if (pos === 0) return route.outDegree(0, name) === 0 ? LOSE : ROUTE;
  const outdeg = route.outDegree(1, name);
  if (outdeg >= 2) return ROUTE;
  if (outdeg === 0) return LOSE;
  const succ = route.successors(1, name)[0];
  if (typeMap[0].has(succ) || route.outDegree(0, succ) !== 1) return ROUTE;
  if (route.successors(0, succ)[0] !== name) return ROUTE;
  const num = route.edgeNum(name, succ), parity = num % 2;
  if (num - parity > 0) transferEdge(route, g.removed, name, succ, num - parity);
  if (num >= 2) st.evenLoops.push([name, succ, num - parity]);
  if (parity === 1) { st.loopMap.set(name, succ); return LOOPWIN; }
  return LOSE;
}

function prune(g, st) {
  const typeMap = [new Map(), new Map()], stack = [];
  for (const pos of [0, 1]) {
    for (const node of [...g.route.nodes[pos]]) {
      const t = seedType(g, pos, node, st, typeMap);
      if (t !== ROUTE) { typeMap[pos].set(node, t); stack.push([pos, node]); }
    }
  }
  while (stack.length) {
    const [pos, name] = stack.pop(), op = 1 - pos;
    const preds = g.route.predecessors(pos, name).filter((p) => !typeMap[op].has(p));
    const typ = typeMap[pos].get(name);
    transferNode(g.route, g.winlose, pos, name);
    for (const pred of preds) {
      let t;
      if (pos === 0 && typ === LOSE) t = WIN;
      else if (pos === 1 && typ !== LOSE) { if (typ === undefined) continue; t = typ; }
      else { t = seedType(g, op, pred, st, typeMap); if (t === ROUTE) continue; if (pos === 1) t = LOSE; }
      typeMap[op].set(pred, t);
      stack.push([op, pred]);
    }
  }
  let changed = false;
  for (const pos of [0, 1]) for (const [k, v] of typeMap[pos]) { st.typeMap[pos].set(k, v); changed = true; }
  return changed;
}

function depthMap(graph, typeMap) {
  const outDeg = [new Map(), new Map()], depth = [new Map(), new Map()];
  for (const pos of [0, 1]) for (const n of graph.nodes[pos]) outDeg[pos].set(n, graph.outDegree(pos, n));
  const sink = (pos, n) => {
    const t = typeMap[pos].get(n), od = outDeg[pos].get(n) || 0;
    if (t === LOSE && od === 0) return 'lose';
    if (t === LOOPWIN && od === 1 && pos === 1) return 'loopwin';
    return null;
  };
  const lose = [[], []], win = [[], []];
  for (const pos of [0, 1]) for (const n of [...graph.nodes[pos]]) {
    const s = sink(pos, n);
    if (s === 'lose') { lose[pos].push(n); depth[pos].set(n, 0); }
    else if (s === 'loopwin') { win[pos].push(n); depth[pos].set(n, 1); }
  }
  while (lose[1].length || lose[0].length || win[1].length || win[0].length) {
    while (lose[1].length) {
      const n = lose[1].pop();
      for (const p of graph.predecessors(1, n).filter((p) => !depth[0].has(p))) {
        outDeg[0].set(p, Math.max(0, (outDeg[0].get(p) || 0) - 1));
        if (sink(0, p)) { depth[0].set(p, depth[1].get(n)); lose[0].push(p); }
      }
    }
    while (lose[0].length) {
      const n = lose[0].pop();
      for (const p of graph.predecessors(0, n).filter((p) => !depth[1].has(p))) { depth[1].set(p, depth[0].get(n) + 1); win[1].push(p); }
    }
    while (win[1].length) {
      const n = win[1].pop();
      for (const p of graph.predecessors(1, n).filter((p) => !depth[0].has(p))) { depth[0].set(p, depth[1].get(n)); win[0].push(p); }
    }
    while (win[0].length) {
      const n = win[0].pop();
      for (const p of graph.predecessors(0, n).filter((p) => !depth[1].has(p))) {
        outDeg[1].set(p, Math.max(0, (outDeg[1].get(p) || 0) - 1));
        const s = sink(1, p);
        if (s === 'lose') { depth[1].set(p, depth[0].get(n) + 1); lose[1].push(p); }
        else if (s === 'loopwin') { depth[1].set(p, depth[0].get(n) + 2); win[1].push(p); }
      }
    }
  }
  return depth;
}

// 루트 그래프의 강한 연결 요소. 끝 글자 쪽(0)과 첫 글자 쪽(1) 마디마다 요소 번호를 준다.
function sccIds(graph) {
  const ids = [new Map(), new Map()], index = [new Map(), new Map()], low = [new Map(), new Map()];
  const onStack = [new Set(), new Set()], stack = [];
  let counter = 0, comp = 0;
  for (const pos0 of [0, 1]) for (const root of graph.nodes[pos0]) {
    if (index[pos0].has(root)) continue;
    const work = [[pos0, root, graph.successors(pos0, root), 0]];
    index[pos0].set(root, counter); low[pos0].set(root, counter++);
    stack.push([pos0, root]); onStack[pos0].add(root);
    while (work.length) {
      const top = work[work.length - 1], [pos, n, succ] = top, op = 1 - pos;
      if (top[3] < succ.length) {
        const m = succ[top[3]++];
        if (!index[op].has(m)) {
          index[op].set(m, counter); low[op].set(m, counter++);
          stack.push([op, m]); onStack[op].add(m);
          work.push([op, m, graph.successors(op, m), 0]);
        } else if (onStack[op].has(m)) low[pos].set(n, Math.min(low[pos].get(n), index[op].get(m)));
        continue;
      }
      work.pop();
      if (work.length) {
        const [pp, pn] = work[work.length - 1];
        low[pp].set(pn, Math.min(low[pp].get(pn), low[pos].get(n)));
      }
      if (low[pos].get(n) === index[pos].get(n)) {
        let x;
        do { x = stack.pop(); onStack[x[0]].delete(x[1]); ids[x[0]].set(x[1], comp); } while (x[0] !== pos || x[1] !== n);
        comp++;
      }
    }
  }
  return ids;
}

export const CLS_VERSION = 2;

// 단어 목록 전체를 한 번 분류한다. 결과는 JSON 으로 저장할 수 있는 모양.
export function classifyWords(words) {
  const graph = new Graph();
  for (const w of words) if (w.length >= 2) graph.increaseEdge(w[0], w[w.length - 1], 1);
  for (const node of [...graph.nodes[0]]) for (const nxt of forward(node)) if (graph.hasNode(1, nxt)) graph.setEdge(0, node, nxt, 1);

  const g = { removed: new Graph(), winlose: new Graph(), route: graph };
  const st = { typeMap: [new Map(), new Map()], evenLoops: [], loopMap: new Map() };
  const twoCycles = [];
  for (let i = 0, changed = true; i < 200 && changed; i++) {
    changed = prune(g, st);
    const loops = g.route.evenLoops();
    for (const [s, e, n] of loops) { transferEdge(g.route, g.removed, s, e, n); st.evenLoops.push([s, e, n]); }
    const cycles = g.route.twoCycles();
    for (const [[a, b], [c, d], n] of cycles) { transferEdge(g.route, g.removed, a, b, n); transferEdge(g.route, g.removed, c, d, n); }
    twoCycles.push(...cycles);
    changed = changed || loops.length > 0 || cycles.length > 0;
  }
  const depth = depthMap(g.winlose, st.typeMap);
  const scc = sccIds(g.route);
  const removed = [];
  for (const [s, m] of g.removed.succ[1].m) for (const [e, n] of m) removed.push([s, e, n]);
  return {
    version: CLS_VERSION,
    type0: [...st.typeMap[0]], type1: [...st.typeMap[1]],
    removed, loop: [...st.loopMap], depth0: [...depth[0]],
    scc0: [...scc[0]], scc1: [...scc[1]],
    evenLoops: st.evenLoops.filter((x) => x[2] > 0), twoCycles,
  };
}

// 저장한 분류 결과 → 조회용
export function loadClassification(saved) {
  const removed = new Counter(), even = new Counter(), two = new Map();
  for (const [s, e, n] of saved.removed) removed.set(s, e, n);
  for (const [s, e, n] of saved.evenLoops || []) even.set(s, e, even.get(s, e) + n);
  (saved.twoCycles || []).forEach(([[a, b], [c, d], n], id) => {
    for (const [k, p] of [[a + ',' + b, [c, d]], [c + ',' + d, [a, b]]]) {
      if (!two.has(k)) two.set(k, []);
      two.get(k).push([p[0], p[1], n, id]);
    }
  });
  return {
    type: [new Map(saved.type0), new Map(saved.type1)],
    removed, loop: new Map(saved.loop), depth0: new Map(saved.depth0),
    scc: [new Map(saved.scc0 || []), new Map(saved.scc1 || [])], even, two,
  };
}

// move 타입: 0 공격, 1 루트, 2 돌림, 3 방어, 4 공뤁, 5 양보, 6 미분류
function moveType(ht, tt) {
  if (ht === WIN) return tt === LOSE ? 0 : tt === ROUTE ? 4 : 5;
  if (ht === LOOPWIN) return tt === LOOPWIN ? 0 : tt === WIN ? 5 : 6;
  if (ht === ROUTE) return tt === ROUTE ? 1 : tt === WIN || tt === LOOPWIN ? 5 : 6;
  if (ht === LOSE) return tt === WIN || tt === LOOPWIN ? 3 : 6;
  return 6;
}

const HAS_DEPTH = [true, false, false, true, false, true];
const NORMALIZE = {
  [WIN]: { 1: 4, 3: 5 }, [ROUTE]: { 3: 5, 4: 1 }, [LOSE]: { 5: 3 }, [LOOPWIN]: { 1: 4, 3: 5 },
};
const NODE_NAME = { [ROUTE]: 'route', [LOSE]: 'lose', [WIN]: 'win', [LOOPWIN]: 'loopwin' };

// 돌림 단어의 짝: (첫 글자, 끝 글자) 단어 목록에서 i 번째 돌림 단어와 맞물린 단어
function pairWord(cls, edgeWords, h, tail, i) {
  const n = cls.even.get(h, tail);
  if (i < n) return edgeWords(h, tail)[(i + Math.floor(n / 2)) % n];
  i -= n;
  for (const [ph, pt, num, id] of cls.two.get(h + ',' + tail) || []) {
    if (i < num) {
      let off = cls.even.get(ph, pt);
      for (const [, , m, id2] of cls.two.get(ph + ',' + pt) || []) { if (id2 === id) break; off += m; }
      return edgeWords(ph, pt)[off + i];
    }
    i -= num;
  }
  return undefined;
}

// 제시어 하나에서 낼 수 있는 단어들. used 단어는 빼고, 다시 분류하지는 않는다.
export function extractMoves(query, byHead, cls, used) {
  const out = [], emitted = new Map(), full = new Map(), cache = new Map();
  const edgeWords = (h, t) => {
    const k = h + ',' + t;
    if (!cache.has(k)) cache.set(k, (byHead.get(h) || []).filter((w) => w[w.length - 1] === t));
    return cache.get(k);
  };
  for (const h of forward(query)) {
    for (const w of byHead.get(h) || []) {
      const tail = w[w.length - 1], key = h + ',' + tail;
      const fi = full.get(key) || 0;
      full.set(key, fi + 1);
      if (used && used.has(w)) continue;
      const idx = emitted.get(key) || 0;
      emitted.set(key, idx + 1);
      const ht = cls.type[1].get(h) ?? ROUTE, tt = cls.type[0].get(tail) ?? ROUTE;
      let type, depth = -1, pair;
      if (idx < cls.removed.get(h, tail)) { type = 2; pair = pairWord(cls, edgeWords, h, tail, fi); }
      else {
        const dt = cls.depth0.get(tail) || 0;
        if (ht === LOOPWIN && tt === LOOPWIN) {
          if (cls.loop.get(h) === tail) { type = 0; depth = dt; } else { type = 5; depth = dt + 1; }
        } else {
          type = moveType(ht, tt);
          if (type < 6 && HAS_DEPTH[type]) depth = dt + 1;
        }
      }
      out.push({ word: w, head: h, tail, ht: NODE_NAME[ht], tt: NODE_NAME[tt], type, depth, pair, fi });
    }
  }
  let selfWin = false, win = false, route = false;
  for (const m of out) {
    if (m.type === 0) { if (m.tail === query) selfWin = true; else win = true; }
    if (m.type === 1 || m.type === 4) route = true;
  }
  const qt = win ? WIN : selfWin ? LOOPWIN : route ? ROUTE : LOSE;
  for (const m of out) {
    m.type = NORMALIZE[qt][m.type] ?? m.type;
    if (m.type === 1) {
      const a = cls.scc[1].get(m.head), b = cls.scc[0].get(m.tail);
      m.connected = a !== undefined && a === b;
    }
  }
  out.sort((a, b) => a.type - b.type
    || (a.type === 0 || a.type === 4 ? a.depth - b.depth : a.type === 3 || a.type === 5 ? b.depth - a.depth : 0)
    || (a.word < b.word ? -1 : a.word > b.word ? 1 : 0));
  return out;
}

const TYPE_NAME = ['공격 단어', '루트 단어', '돌림 단어', '방어 단어', '공뤁 단어', '양보 단어', '기타 단어'];
export const TYPE_COLOR = ['win', 'route', 'removed', 'lose', 'route', 'lose', 'removed'];

// 낼 수 있는 단어들을 유형·깊이(루트는 연결 여부)별 묶음으로 나눈다.
// 묶음 안은 (첫 글자 → 끝 글자) 줄로, 줄 안은 단어 파일 순서로.
export function groupMoves(moves) {
  const cards = new Map();
  for (const m of moves) {
    const sub = HAS_DEPTH[m.type] ? m.depth : m.type === 1 ? (m.connected ? 0 : 1) : 0;
    const key = m.type + ':' + sub;
    if (!cards.has(key)) {
      const label = TYPE_NAME[m.type] + (HAS_DEPTH[m.type]
        ? ` (${m.depth} 수 이내 ${m.type === 0 ? '승리' : '패배'})`
        : m.type === 1 ? (m.connected ? ' (강한 연결)' : ' (비연결)') : '');
      cards.set(key, { key, type: m.type, sub, label, color: TYPE_COLOR[m.type], rows: new Map(), count: 0 });
    }
    const card = cards.get(key), rk = m.head + ',' + m.tail;
    if (!card.rows.has(rk)) card.rows.set(rk, { head: m.head, tail: m.tail, ht: m.ht, tt: m.tt, words: [] });
    card.rows.get(rk).words.push(m);
    card.count++;
  }
  const out = [...cards.values()];
  for (const c of out) {
    c.rows = [...c.rows.values()].sort((a, b) => (a.head < b.head ? -1 : a.head > b.head ? 1 : a.tail < b.tail ? -1 : a.tail > b.tail ? 1 : 0));
    for (const r of c.rows) r.words.sort((a, b) => a.fi - b.fi);
  }
  out.sort((a, b) => a.type - b.type || (a.type === 0 ? a.sub - b.sub : a.type === 3 || a.type === 5 ? b.sub - a.sub : a.sub - b.sub));
  return out;
}
