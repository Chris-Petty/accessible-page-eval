/**
 * Accessibility evaluator — runs a battery of checks on the current page
 * and returns { passed, total, checks[] }.
 */
(function accessibilityEval() {
  const checks = [];

  function add(name, passed, detail) {
    checks.push({ name, passed, detail });
  }

  // ── 1. Images have alt text ──────────────────────────────────────────
  const imgs = document.querySelectorAll('img');
  if (imgs.length > 0) {
    const missing = [...imgs].filter(i => !i.hasAttribute('alt'));
    add(
      'Images have alt attributes',
      missing.length === 0,
      missing.length === 0
        ? `All ${imgs.length} images have alt text`
        : `${missing.length}/${imgs.length} images missing alt`
    );
  }

  // ── 2. Form inputs have labels ───────────────────────────────────────
  const inputs = document.querySelectorAll('input, select, textarea');
  if (inputs.length > 0) {
    const unlabeled = [...inputs].filter(el => {
      if (el.type === 'hidden' || el.type === 'submit' || el.type === 'button') return false;
      const id = el.id;
      const hasLabel = id && document.querySelector(`label[for="${CSS.escape(id)}"]`);
      const wrappedByLabel = el.closest('label');
      const hasAria = el.getAttribute('aria-label') || el.getAttribute('aria-labelledby');
      const hasTitle = el.getAttribute('title');
      return !hasLabel && !wrappedByLabel && !hasAria && !hasTitle;
    });
    add(
      'Form inputs have labels',
      unlabeled.length === 0,
      unlabeled.length === 0
        ? 'All form inputs are labeled'
        : `${unlabeled.length} input(s) without labels`
    );
  }

  // ── 3. Page has a <title> ────────────────────────────────────────────
  add(
    'Page has a title',
    !!document.title.trim(),
    document.title.trim() || '(empty)'
  );

  // ── 4. Page language is set ──────────────────────────────────────────
  const lang = document.documentElement.getAttribute('lang');
  add('HTML lang attribute set', !!lang, lang || '(not set)');

  // ── 5. Headings are in logical order ─────────────────────────────────
  const headings = document.querySelectorAll('h1, h2, h3, h4, h5, h6');
  if (headings.length > 0) {
    let ordered = true;
    let prev = 0;
    for (const h of headings) {
      const level = parseInt(h.tagName[1], 10);
      if (level > prev + 1 && prev !== 0) { ordered = false; break; }
      prev = level;
    }
    add(
      'Heading levels are sequential',
      ordered,
      ordered ? `${headings.length} headings in order` : 'Heading levels skip (e.g. h1→h3)'
    );
  }

  // ── 6. Page has an h1 ────────────────────────────────────────────────
  const h1s = document.querySelectorAll('h1');
  add('Page has an h1', h1s.length > 0, `${h1s.length} h1 element(s)`);

  // ── 7. Links are distinguishable (have text) ────────────────────────
  const links = document.querySelectorAll('a[href]');
  if (links.length > 0) {
    const empty = [...links].filter(a => {
      const text = (a.textContent || '').trim();
      const ariaLabel = a.getAttribute('aria-label');
      const img = a.querySelector('img[alt]');
      return !text && !ariaLabel && !img;
    });
    add(
      'Links have accessible text',
      empty.length === 0,
      empty.length === 0
        ? `All ${links.length} links have text`
        : `${empty.length} link(s) with no accessible text`
    );
  }

  // ── 8. Buttons have accessible names ─────────────────────────────────
  const buttons = document.querySelectorAll('button, [role="button"]');
  if (buttons.length > 0) {
    const unnamed = [...buttons].filter(b => {
      const text = (b.textContent || '').trim();
      const ariaLabel = b.getAttribute('aria-label');
      const ariaLabelledBy = b.getAttribute('aria-labelledby');
      const title = b.getAttribute('title');
      return !text && !ariaLabel && !ariaLabelledBy && !title;
    });
    add(
      'Buttons have accessible names',
      unnamed.length === 0,
      unnamed.length === 0
        ? `All ${buttons.length} buttons named`
        : `${unnamed.length} button(s) without names`
    );
  }

  // ── 9. No positive tabindex values ───────────────────────────────────
  const posTab = document.querySelectorAll('[tabindex]');
  const badTabindex = [...posTab].filter(el => parseInt(el.getAttribute('tabindex'), 10) > 0);
  add(
    'No positive tabindex values',
    badTabindex.length === 0,
    badTabindex.length === 0
      ? 'No positive tabindex found'
      : `${badTabindex.length} element(s) with positive tabindex`
  );

  // ── 10. ARIA roles are valid ─────────────────────────────────────────
  const validRoles = new Set([
    'alert','alertdialog','application','article','banner','button','cell','checkbox',
    'columnheader','combobox','complementary','contentinfo','definition','dialog',
    'directory','document','feed','figure','form','grid','gridcell','group','heading',
    'img','link','list','listbox','listitem','log','main','marquee','math','menu',
    'menubar','menuitem','menuitemcheckbox','menuitemradio','meter','navigation','none',
    'note','option','presentation','progressbar','radio','radiogroup','region','row',
    'rowgroup','rowheader','scrollbar','search','searchbox','separator','slider',
    'spinbutton','status','switch','tab','table','tablist','tabpanel','term','textbox',
    'timer','toolbar','tooltip','tree','treegrid','treeitem','generic','comment',
    'mark','suggestion','associationlist','associationlistitemkey','associationlistitemvalue'
  ]);
  const roled = document.querySelectorAll('[role]');
  if (roled.length > 0) {
    const invalid = [...roled].filter(el => {
      const role = (el.getAttribute('role') || '').trim().toLowerCase();
      return role && !validRoles.has(role);
    });
    add(
      'ARIA roles are valid',
      invalid.length === 0,
      invalid.length === 0
        ? `All ${roled.length} role attributes valid`
        : `${invalid.length} invalid role(s)`
    );
  }

  // ── 11. No auto-playing media ────────────────────────────────────────
  const media = document.querySelectorAll('video[autoplay], audio[autoplay]');
  add(
    'No autoplaying media',
    media.length === 0,
    media.length === 0 ? 'No autoplay media' : `${media.length} autoplaying element(s)`
  );

  // ── 12. Landmark regions present ─────────────────────────────────────
  const landmarks = document.querySelectorAll(
    'main, nav, header, footer, aside, [role="main"], [role="navigation"], [role="banner"], [role="contentinfo"], [role="complementary"]'
  );
  add(
    'Landmark regions present',
    landmarks.length > 0,
    `${landmarks.length} landmark(s) found`
  );

  // ── 13. Skip-navigation link ─────────────────────────────────────────
  const skipLinks = document.querySelectorAll('a[href^="#"]');
  const hasSkip = [...skipLinks].some(a => {
    const text = (a.textContent || '').toLowerCase();
    return text.includes('skip') || text.includes('jump to');
  });
  add(
    'Skip navigation link present',
    hasSkip,
    hasSkip ? 'Skip link found' : 'No skip-to-content link detected'
  );

  // ── 14. Sufficient color contrast on text (sampling) ─────────────────
  // A lightweight heuristic: sample up to 30 visible text nodes.
  function luminance(r, g, b) {
    const [rs, gs, bs] = [r, g, b].map(c => {
      c /= 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
  }
  function contrastRatio(l1, l2) {
    const lighter = Math.max(l1, l2);
    const darker = Math.min(l1, l2);
    return (lighter + 0.05) / (darker + 0.05);
  }
  function parseColor(str) {
    const m = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (m) return [+m[1], +m[2], +m[3]];
    return null;
  }

  const textEls = document.querySelectorAll('p, span, a, li, td, th, label, h1, h2, h3, h4, h5, h6');
  let sampled = 0, lowContrast = 0;
  for (const el of textEls) {
    if (sampled >= 30) break;
    if (!el.offsetParent && el.tagName !== 'BODY') continue;
    const style = getComputedStyle(el);
    const fg = parseColor(style.color);
    const bg = parseColor(style.backgroundColor);
    if (fg && bg) {
      sampled++;
      const ratio = contrastRatio(luminance(...fg), luminance(...bg));
      const fontSize = parseFloat(style.fontSize);
      const isBold = parseInt(style.fontWeight, 10) >= 700 || style.fontWeight === 'bold';
      const isLargeText = fontSize >= 24 || (fontSize >= 18.66 && isBold);
      const threshold = isLargeText ? 3 : 4.5;
      if (ratio < threshold) lowContrast++;
    }
  }
  if (sampled > 0) {
    add(
      'Text color contrast sufficient',
      lowContrast === 0,
      lowContrast === 0
        ? `${sampled} samples all pass WCAG AA`
        : `${lowContrast}/${sampled} samples below WCAG AA contrast`
    );
  }

  // ── 15. Viewport meta allows zoom ────────────────────────────────────
  const viewport = document.querySelector('meta[name="viewport"]');
  if (viewport) {
    const content = (viewport.getAttribute('content') || '').toLowerCase();
    const blocksZoom =
      content.includes('user-scalable=no') ||
      content.includes('user-scalable=0') ||
      /maximum-scale\s*=\s*(1|1\.0)\b/.test(content);
    add(
      'Viewport allows user zoom',
      !blocksZoom,
      blocksZoom ? 'Zoom is restricted by viewport meta' : 'User can zoom'
    );
  }

  // ── 16. Tables have headers ──────────────────────────────────────────
  const tables = document.querySelectorAll('table');
  if (tables.length > 0) {
    const noHeaders = [...tables].filter(t => !t.querySelector('th'));
    add(
      'Tables have header cells',
      noHeaders.length === 0,
      noHeaders.length === 0
        ? `All ${tables.length} table(s) have headers`
        : `${noHeaders.length} table(s) lack <th> headers`
    );
  }

  // ── Tally ────────────────────────────────────────────────────────────
  const passed = checks.filter(c => c.passed).length;
  const total = checks.length;

  return { passed, total, checks };
})();
