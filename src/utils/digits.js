const FA = '۰۱۲۳۴۵۶۷۸۹';

/** Convert Latin (and Arabic-Indic) digits to Persian digits for display. */
export function toPersianDigits(value) {
  return String(value ?? '')
    .replace(/\d/g, (d) => FA[d])
    .replace(/[٠-٩]/g, (d) => FA[d.charCodeAt(0) - 1632]);
}

export function formatFaNumber(n, options) {
  if (n == null || n === '' || Number.isNaN(Number(n))) return '—';
  return toPersianDigits(new Intl.NumberFormat('fa-IR', options).format(Number(n)));
}

export function formatFaDate(value, options) {
  if (!value) return '—';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return toPersianDigits(d.toLocaleString('fa-IR', options));
}

/**
 * Force Persian digits in locale formatters + live DOM text (not in inputs).
 */
export function installPersianNumberDisplay(root = typeof document !== 'undefined' ? document.body : null) {
  if (typeof Number !== 'undefined' && !Number.prototype.__faDigitsPatched) {
    const numOrig = Number.prototype.toLocaleString;
    Number.prototype.toLocaleString = function toLocaleStringFa(...args) {
      const locale = args[0] == null ? 'fa-IR' : args[0];
      const opts = args[1];
      return toPersianDigits(numOrig.call(this, locale, opts));
    };
    Number.prototype.__faDigitsPatched = true;
  }

  if (typeof Date !== 'undefined' && !Date.prototype.__faDigitsPatched) {
    for (const method of ['toLocaleString', 'toLocaleDateString', 'toLocaleTimeString']) {
      const orig = Date.prototype[method];
      Date.prototype[method] = function (...args) {
        const locale = args[0] == null ? 'fa-IR' : args[0];
        const opts = args[1];
        return toPersianDigits(orig.call(this, locale, opts));
      };
    }
    Date.prototype.__faDigitsPatched = true;
  }

  if (!root || typeof MutationObserver === 'undefined') return () => {};

  const skipElement = (el) => {
    if (!el || el.nodeType !== 1) return true;
    const tag = el.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT') return true;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return true;
    if (el.isContentEditable) return true;
    if (el.closest?.('input, textarea, [contenteditable="true"], [data-latin-digits]')) {
      return true;
    }
    return false;
  };

  const convertTree = (node) => {
    if (!node) return;
    if (node.nodeType === Node.TEXT_NODE) {
      const parent = node.parentElement;
      if (!parent || skipElement(parent)) return;
      // Allow <option> text; skip other select internals
      if (parent.closest?.('input, textarea, [data-latin-digits]')) return;
      const cur = node.nodeValue;
      if (!cur || !/\d|[٠-٩]/.test(cur)) return;
      const next = toPersianDigits(cur);
      if (next !== cur) node.nodeValue = next;
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    if (skipElement(node)) return;
    for (const child of Array.from(node.childNodes)) convertTree(child);
  };

  convertTree(root);
  const obs = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === 'characterData') convertTree(m.target);
      else if (m.type === 'childList') {
        m.addedNodes.forEach((n) => convertTree(n));
      }
    }
  });
  obs.observe(root, {
    subtree: true,
    childList: true,
    characterData: true,
  });
  return () => obs.disconnect();
}
