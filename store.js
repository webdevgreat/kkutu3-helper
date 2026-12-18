import { parseWords, classifyWords } from './classify.js';

// 단어 파일 → 단어 목록 + 분류 결과를 브라우저 저장소에 넣는다. 분류는 여기서 한 번만 돈다.
export async function importWordFile(file) {
  const words = parseWords(await file.text());
  const cls = classifyWords(words);
  await chrome.storage.local.set({ words, cls, fileName: file.name });
  return words.length;
}

// 파일 선택 창을 띄우고, 고르면 importWordFile 을 부른다.
export function pickWordFile(onDone) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.txt,text/plain';
  input.onchange = async () => {
    if (input.files[0]) onDone(await importWordFile(input.files[0]));
  };
  input.click();
}
