async function run() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;

  let results;
  try {
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['content-script.js']
    });
    results = result;
  } catch (err) {
    document.getElementById('loading').textContent =
      'Cannot evaluate this page (restricted URL).';
    return;
  }

  if (!results || !results.checks) {
    document.getElementById('loading').textContent = 'No results returned.';
    return;
  }

  const { passed, total, checks } = results;
  const pct = total > 0 ? Math.round((passed / total) * 100) : 0;

  // Determine color
  let color;
  if (pct >= 75) color = 'green';
  else if (pct >= 50) color = 'orange';
  else color = 'red';

  const colorHex = { green: '#22c55e', orange: '#f59e0b', red: '#ef4444' };

  // Update extension icon
  chrome.runtime.sendMessage({ type: 'updateIcon', color, tabId: tab.id });

  // Show results
  document.getElementById('loading').style.display = 'none';
  document.getElementById('results').style.display = '';

  // Score ring
  const circumference = 2 * Math.PI * 16; // r=16
  const fg = document.querySelector('.score-ring .fg');
  fg.style.stroke = colorHex[color];
  fg.setAttribute('stroke-dashoffset', circumference - (circumference * pct) / 100);
  document.getElementById('scoreText').textContent = `${pct}%`;
  document.getElementById('scoreText').style.color = colorHex[color];

  // Grade label
  const gradeEl = document.getElementById('grade');
  const labels = { green: 'Good', orange: 'Needs Work', red: 'Poor' };
  gradeEl.textContent = `${labels[color]}  · ${passed}/${total} checks passed`;
  gradeEl.style.color = colorHex[color];

  // Check list
  const list = document.getElementById('checksList');
  for (const c of checks) {
    const div = document.createElement('div');
    div.className = `check ${c.passed ? 'pass' : 'fail'}`;
    div.innerHTML = `
      <span class="icon">${c.passed ? '&#10003;' : '&#10007;'}</span>
      <div class="info">
        <div class="name">${esc(c.name)}</div>
        <div class="detail">${esc(c.detail)}</div>
      </div>`;
    list.appendChild(div);
  }
}

function esc(str) {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

run();
