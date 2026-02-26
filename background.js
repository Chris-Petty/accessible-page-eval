chrome.action.onClicked.addListener(async (tab) => {
  // Not used — popup handles interaction
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'updateIcon') {
    const { color, tabId } = message;
    const sizes = [16, 48, 128];
    const iconPath = {};
    for (const s of sizes) {
      iconPath[s] = `icons/${color}-${s}.png`;
    }
    chrome.action.setIcon({ path: iconPath, tabId });
  }
});
