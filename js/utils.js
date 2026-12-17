// ============================================================
// HATTIAN RIDE — Utility Helpers
// ============================================================

export function $(sel, root = document) {
  return root.querySelector(sel);
}

export function $$(sel, root = document) {
  return Array.from(root.querySelectorAll(sel));
}

export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else if (k === 'html') node.innerHTML = v;
    else if (k === 'text') node.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') {
      node.addEventListener(k.slice(2).toLowerCase(), v);
    } else if (v !== null && v !== undefined && v !== false) {
      node.setAttribute(k, v === true ? '' : v);
    }
  }
  children.forEach((c) => {
    if (c == null) return;
    node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  });
  return node;
}

export function show(elOrSel) {
  const n = typeof elOrSel === 'string' ? $(elOrSel) : elOrSel;
  if (n) n.classList.remove('hidden');
}

export function hide(elOrSel) {
  const n = typeof elOrSel === 'string' ? $(elOrSel) : elOrSel;
  if (n) n.classList.add('hidden');
}

export function toast(message, type = 'info', duration = 3000) {
  const container = $('#toast-container');
  if (!container) return;
  const t = el('div', { class: `toast ${type}`, text: message });
  container.appendChild(t);
  setTimeout(() => {
    t.style.opacity = '0';
    t.style.transition = 'opacity .3s';
    setTimeout(() => t.remove(), 300);
  }, duration);
}

export function openModal(contentNode) {
  const container = $('#modal-container');
  if (!container) return;
  container.innerHTML = '';
  container.appendChild(contentNode);
  container.classList.add('open');
}

export function closeModal() {
  const container = $('#modal-container');
  if (container) {
    container.classList.remove('open');
    container.innerHTML = '';
  }
}

export function formatPKR(amount) {
  const n = Number(amount) || 0;
  return 'Rs ' + n.toLocaleString('en-PK');
}

export function formatDate(ts) {
  if (!ts) return '-';
  let date;
  if (typeof ts.toDate === 'function') date = ts.toDate();
  else if (ts instanceof Date) date = ts;
  else date = new Date(ts);
  if (isNaN(date.getTime())) return '-';
  return date.toLocaleString('en-PK', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

export function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function debounce(fn, wait = 300) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), wait);
  };
}

export function confirmDialog(message, onYes) {
  const modal = el('div', { class: 'modal' },
    el('div', { class: 'modal-title', text: 'Confirm' }),
    el('p', { text: message }),
    el('div', { class: 'modal-actions' },
      el('button', { class: 'btn btn-secondary', onclick: closeModal }, 'Cancel'),
      el('button', {
        class: 'btn btn-danger',
        onclick: () => { closeModal(); onYes(); }
      }, 'Yes, Confirm')
    )
  );
  openModal(modal);
}

export function isOnline() {
  return navigator.onLine;
}

export function getLocal(key, fallback = null) {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch { return fallback; }
}

export function setLocal(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

export function removeLocal(key) {
  try { localStorage.removeItem(key); } catch {}
}
