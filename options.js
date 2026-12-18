import { pickWordFile } from './store.js';

async function show() {
  const { fileName, words } = await chrome.storage.local.get(['fileName', 'words']);
  document.getElementById('info').textContent = words ? `${fileName} · 단어 ${words.length.toLocaleString()}개` : '단어 파일 없음';
}

document.getElementById('pick').onclick = () => pickWordFile(show);
show();

const size = document.getElementById('size'), sizeText = document.getElementById('sizeText');
const { fontSize = 16 } = await chrome.storage.local.get('fontSize');
size.value = fontSize;
sizeText.textContent = fontSize + 'px';
size.oninput = () => {
  sizeText.textContent = size.value + 'px';
  chrome.storage.local.set({ fontSize: Number(size.value) });
};
