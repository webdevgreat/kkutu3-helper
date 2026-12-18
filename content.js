// 끄투 페이지에서 제시어 칸(#play-jjoriping h2)만 읽는다. 페이지는 고치지 않는다.
// 칸에 음절이 뜨면 제시어, 단어가 뜨면 후보로 들고 있다가 다음 제시어가 그 단어의 끝 글자면 사용된 단어로 쌓는다.
// 다음 제시어가 마지막 사용 단어와 이어지지 않으면 새 라운드로 보고 사용된 단어를 비운다.
(() => {
  const last = (w) => w[w.length - 1];
  const dueum = (ch) => {
    const c = ch.charCodeAt(0) - 0xac00;
    if (c < 0 || c > 11171) return [ch];
    const cho = Math.floor(c / 588), jung = Math.floor((c % 588) / 28);
    const make = (x) => String.fromCharCode(0xac00 + x * 588 + (c % 588));
    if (cho === 5 && [2, 6, 7, 12, 17, 20].includes(jung)) return [ch, make(11)];
    if (cho === 5 && [0, 1, 8, 11, 13, 18].includes(jung)) return [ch, make(2)];
    if (cho === 2 && [6, 12, 17, 20].includes(jung)) return [ch, make(11)];
    return [ch];
  };

  let query = '', used = [], pending = '', prev = null;

  function readBox() {
    const h2 = document.querySelector('#play-jjoriping h2');
    if (!h2) return null;
    const label = (h2.querySelector('[aria-label]') || h2).getAttribute('aria-label') || '';
    if (/^[가-힣]{2,}$/.test(label)) return { word: label };
    if (/^[가-힣]$/.test(label)) return { query: label };
    if (isRed(h2)) return {}; // 틀린 답과 채팅은 빨간 글씨로 잠깐 뜬다
    const text = (h2.textContent || '').replace(/[\s\u200b-\u200d]/g, '');
    const m = text.match(/^([가-힣])(?:\([가-힣,]+\))?$/);
    if (m) return { query: m[1] };
    if (text.length === 2 && text[0] !== text[1] && dueum(text[0]).includes(text[1])) return { query: text[0] };
    return {}; // 글자로만 뜬 건 틀린 시도다. 받아들여진 단어는 aria-label 로 뜬다
  }

  function isRed(h2) {
    for (const el of h2.querySelectorAll('*')) {
      if (!el.textContent.trim()) continue;
      if (/\btext-red/.test(el.className)) return true;
      const m = getComputedStyle(el).color.match(/\d+/g);
      if (m && m[0] - m[1] > 60 && m[0] - m[2] > 60) return true;
    }
    return false;
  }

  function publish() {
    try { chrome.storage.local.set({ game: { query, used } }); } catch { /* 확장을 다시 불러온 뒤 남은 옛 스크립트 */ }
  }

  function update() {
    const box = readBox();
    const key = JSON.stringify(box);
    if (key === prev) return;
    prev = key;
    if (box === null) {
      if (query) { query = ''; publish(); }
      return;
    }
    if (box.word) { pending = box.word; return; }
    if (!box.query) return;
    const q = box.query;
    if (pending && last(pending) === q) {
      if (!used.includes(pending)) used.push(pending);
    } else if (q !== query && used.length && last(used[used.length - 1]) !== q) {
      used = [];
    }
    pending = '';
    query = q;
    publish();
  }

  new MutationObserver(update).observe(document.documentElement, {
    subtree: true, childList: true, characterData: true, attributes: true,
  });
  setInterval(update, 500);
  update();
})();
