/**
 * Runs the accessibility evaluation on a tab and updates the toolbar icon.
 */
async function evaluateTab(tabId) {
  try {
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId },
      files: ['content-script.js']
    });

    if (!result || !result.checks) return;

    const pct = result.total > 0
      ? Math.round((result.passed / result.total) * 100)
      : 0;

    let color;
    if (pct >= 75) color = 'green';
    else if (pct >= 50) color = 'orange';
    else color = 'red';

    setIcon(color, tabId);
  } catch {
    // Restricted page (chrome://, chrome-extension://, etc.) — reset to gray
    setIcon('gray', tabId);
  }
}

function setIcon(color, tabId) {
  const iconPath = {};
  for (const s of [16, 48, 128]) {
    iconPath[s] = `icons/${color}-${s}.png`;
  }
  chrome.action.setIcon({ path: iconPath, tabId });
}

// Evaluate when a page finishes loading (new tab or navigation)
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url && !tab.url.startsWith('chrome')) {
    evaluateTab(tabId);
  }
});

// Evaluate when the user switches to a different tab
chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  try {
    const tab = await chrome.tabs.get(tabId);
    if (tab.status === 'complete' && tab.url && !tab.url.startsWith('chrome')) {
      evaluateTab(tabId);
    }
  } catch {
    // Tab may have been closed
  }
});

// Handle messages from the popup (so popup scan also updates the icon)
chrome.runtime.onMessage.addListener((message) => {
  if (message.type === 'updateIcon') {
    setIcon(message.color, message.tabId);
  }
});
