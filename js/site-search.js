(function () {
  if (window.siteSearch) return;

  let indexData = null;
  let loadingPromise = null;
  let activeIdx = 0;
  let currentMatches = [];
  let modalEl = null;
  let lastFocusedEl = null;

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function highlight(text, tokens) {
    let out = escapeHtml(text);
    for (const tok of tokens) {
      if (!tok) continue;
      const esc = tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      out = out.replace(new RegExp('(' + esc + ')', 'gi'), '<mark>$1</mark>');
    }
    return out;
  }

  function loadIndex() {
    if (indexData) return Promise.resolve(indexData);
    if (!loadingPromise) {
      loadingPromise = fetch('/search.json')
        .then((r) => (r.ok ? r.json() : []))
        .then((data) => {
          indexData = Array.isArray(data) ? data : [];
          return indexData;
        })
        .catch(() => {
          indexData = [];
          return indexData;
        });
    }
    return loadingPromise;
  }

  function ensureModal() {
    if (modalEl) return modalEl;
    const div = document.createElement('div');
    div.id = 'site-search-modal';
    div.setAttribute('role', 'dialog');
    div.setAttribute('aria-modal', 'true');
    div.setAttribute('aria-label', '站内搜索');
    div.setAttribute('aria-hidden', 'true');
    div.innerHTML =
      '<div class="ss-backdrop" aria-hidden="true"></div>' +
      '<div class="ss-dialog">' +
      '  <div class="ss-header">' +
      '    <i class="fas fa-magnifying-glass ss-icon" aria-hidden="true"></i>' +
      '    <input id="ss-input" type="search" role="combobox" aria-autocomplete="list" aria-expanded="true" aria-controls="ss-results" aria-label="搜索文章标题、分类或技术关键词" placeholder="搜索文章标题、分类、技术关键词…" autocomplete="off" spellcheck="false" />' +
      '    <button type="button" class="ss-esc" aria-label="关闭搜索">ESC</button>' +
      '  </div>' +
      '  <div class="ss-body" id="ss-results" role="listbox" aria-label="搜索结果"></div>' +
      '  <div class="ss-footer">' +
      '    <span><kbd>↑</kbd><kbd>↓</kbd> 选择</span>' +
      '    <span><kbd>Enter</kbd> 打开</span>' +
      '    <span id="ss-count" aria-live="polite"></span>' +
      '  </div>' +
      '</div>';
    document.body.appendChild(div);
    modalEl = div;

    div.querySelector('.ss-backdrop').addEventListener('click', close);
    div.querySelector('.ss-esc').addEventListener('click', close);

    // Trap Tab focus inside dialog for keyboard accessibility (Apple HIG Lens 1)
    div.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab' || !modalEl.classList.contains('open')) return;
      const focusable = Array.from(
        div.querySelectorAll('input, button, a[href], [tabindex]:not([tabindex="-1"])')
      ).filter((el) => el.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });

    const input = div.querySelector('#ss-input');
    input.addEventListener('input', () => renderResults(input.value));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (currentMatches.length) {
          activeIdx = (activeIdx + 1) % currentMatches.length;
          updateActive();
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (currentMatches.length) {
          activeIdx = (activeIdx - 1 + currentMatches.length) % currentMatches.length;
          updateActive();
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (currentMatches[activeIdx]) {
          navigateTo(currentMatches[activeIdx].url);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        close();
      }
    });

    return modalEl;
  }

  function navigateTo(url) {
    close({ restoreFocus: false });
    if (window.pjax && typeof window.pjax.loadUrl === 'function') {
      window.pjax.loadUrl(url);
    } else {
      window.location.href = url;
    }
  }

  function updateActive() {
    if (!modalEl) return;
    const input = modalEl.querySelector('#ss-input');
    const items = modalEl.querySelectorAll('.ss-item');
    items.forEach((el, i) => {
      const isAct = i === activeIdx;
      el.classList.toggle('active', isAct);
      el.setAttribute('aria-selected', isAct ? 'true' : 'false');
      if (isAct) {
        el.scrollIntoView({ block: 'nearest' });
        if (input && el.id) input.setAttribute('aria-activedescendant', el.id);
      }
    });
  }

  function renderResults(rawQuery) {
    const resultsEl = modalEl.querySelector('#ss-results');
    const countEl = modalEl.querySelector('#ss-count');
    const q = (rawQuery || '').trim().toLowerCase();

    if (!indexData) {
      resultsEl.innerHTML = '<div class="ss-empty">正在加载文章索引…</div>';
      countEl.textContent = '';
      return;
    }

    if (!q) {
      // Deprioritize default Hexo "Hello World" boilerplate in default suggestions
      const preferred = indexData.filter((item) => (item.title || '').trim().toLowerCase() !== 'hello world');
      const pool = preferred.length ? preferred : indexData;
      currentMatches = pool.slice(0, 8);
      activeIdx = 0;
      countEl.textContent = '共 ' + indexData.length + ' 篇文章';
      resultsEl.innerHTML =
        '<div class="ss-section-label">最新文章</div>' +
        currentMatches.map((item, i) => renderItem(item, [], i === 0, i)).join('');
      bindItemClicks(resultsEl);
      updateActive();
      return;
    }

    const tokens = q.split(/\s+/).filter(Boolean);
    const scored = [];
    for (const item of indexData) {
      const titleL = (item.title || '').toLowerCase();
      const catL = (item.categories || []).join(' ').toLowerCase();
      const tagL = (item.tags || []).join(' ').toLowerCase();
      const bodyL = (item.excerpt || '').toLowerCase();
      const full = titleL + ' ' + catL + ' ' + tagL + ' ' + bodyL;
      if (!tokens.every((t) => full.includes(t))) continue;

      let score = 0;
      for (const t of tokens) {
        if (titleL.includes(t)) score += 10;
        if (titleL.startsWith(t)) score += 6;
        if (catL.includes(t) || tagL.includes(t)) score += 5;
        if (bodyL.includes(t)) score += 2;
      }
      scored.push({ item, score });
    }

    scored.sort((a, b) => b.score - a.score || (b.item.date || '').localeCompare(a.item.date || ''));
    currentMatches = scored.slice(0, 20).map((s) => s.item);
    activeIdx = 0;
    countEl.textContent = '找到 ' + scored.length + ' 篇相关文章';

    if (!currentMatches.length) {
      resultsEl.innerHTML = '<div class="ss-empty">未找到与 “' + escapeHtml(rawQuery) + '” 相关的文章</div>';
      return;
    }

    resultsEl.innerHTML = currentMatches.map((item, i) => renderItem(item, tokens, i === 0, i)).join('');
    bindItemClicks(resultsEl);
    updateActive();
  }

  function renderItem(item, tokens, isActive, idx) {
    const cats = (item.categories || [])
      .map((c) => '<span class="ss-cat">' + highlight(c, tokens) + '</span>')
      .join('');
    return (
      '<a id="ss-opt-' + idx + '" role="option" aria-selected="' + (isActive ? 'true' : 'false') + '" class="ss-item' + (isActive ? ' active' : '') + '" href="' + escapeHtml(item.url) + '">' +
      '  <div class="ss-item-top">' +
      '    <span class="ss-title">' + highlight(item.title, tokens) + '</span>' +
      '    <span class="ss-date">' + escapeHtml(item.date || '') + '</span>' +
      '  </div>' +
      (item.excerpt ? '  <div class="ss-excerpt">' + highlight(item.excerpt, tokens) + '</div>' : '') +
      '  <div class="ss-meta">' + cats +
      (item.readMin ? '<span class="ss-read">约 ' + item.readMin + ' 分钟</span>' : '') +
      '  </div>' +
      '</a>'
    );
  }

  function bindItemClicks(container) {
    container.querySelectorAll('.ss-item').forEach((a, i) => {
      a.addEventListener('mouseenter', () => {
        activeIdx = i;
        updateActive();
      });
      a.addEventListener('click', (e) => {
        e.preventDefault();
        navigateTo(a.getAttribute('href'));
      });
    });
  }

  function open() {
    lastFocusedEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const el = ensureModal();
    el.setAttribute('aria-hidden', 'false');
    el.classList.add('open');
    document.body.style.overflow = 'hidden';
    const input = el.querySelector('#ss-input');
    renderResults(input.value);
    requestAnimationFrame(() => {
      input.focus();
      input.select();
    });
    loadIndex().then(() => renderResults(input.value));
  }

  function close(opts) {
    if (!modalEl) return;
    modalEl.classList.remove('open');
    modalEl.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    const shouldRestore = !opts || opts.restoreFocus !== false;
    if (shouldRestore && lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      requestAnimationFrame(() => {
        try { lastFocusedEl.focus(); } catch (e) {}
      });
    }
  }

  window.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName || '').toLowerCase();
    const isTyping = tag === 'input' || tag === 'textarea' || (e.target && e.target.isContentEditable);

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (modalEl && modalEl.classList.contains('open')) close();
      else open();
    } else if (e.key === '/' && !isTyping && !(modalEl && modalEl.classList.contains('open'))) {
      e.preventDefault();
      open();
    } else if (e.key === 'Escape' && modalEl && modalEl.classList.contains('open')) {
      e.preventDefault();
      close();
    }
  });

  window.siteSearch = { open, close };
})();
