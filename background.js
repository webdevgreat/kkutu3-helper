// 툴바 아이콘을 누르면 사이드 패널이 열린다.
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });

// 설치·업데이트 전부터 열려 있던 끄투 탭에도 읽기 스크립트를 붙인다(탭을 새로 고칠 필요 없음).
chrome.runtime.onInstalled.addListener(async () => {
  const tabs = await chrome.tabs.query({ url: ['https://kkutu.kr/*', 'https://*.kkutu.kr/*'] });
  for (const tab of tabs) {
    chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] }).catch(() => {});
  }
});
