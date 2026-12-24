/* ========================================================================
   🎨 Inline SVG Icons (replaces Font Awesome for offline file:// support)
   ======================================================================== */

const ICONS = {
  // Header controls
  'mobile-screen-button': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="16" height="16"><rect x="8" y="4" width="8" height="16" rx="1.5"/><path d="M4.5 8v8M1.5 10v4M19.5 8v8M22.5 10v4"/></svg>`,
  'ban': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="16" height="16"><rect x="8" y="4" width="8" height="16" rx="1.5"/><path d="M3 3l18 18"/></svg>`,
  'volume-high': `<svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z"/></svg>`,
  'volume-xmark': `<svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16"><path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/></svg>`,

  // Common UI
  'user-plus': `<svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16"><path d="M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9 9V7H4v14h2zm4-2v-2c0-2.76 2.24-5 5-5s5 2.24 5 5v2h-14zm10-4c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2z"/></svg>`,
  'wand-magic-sparkles': `<svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><path d="M12.31 3.54a.75.75 0 011.38 0l.34.34a.75.75 0 001.06 0l1.06-1.06a.75.75 0 111.06 1.06l-1.06 1.06a.75.75 0 000 1.06l.34.34a.75.75 0 11-1.06 1.06l-.34-.34a.75.75 0 00-1.06 0l-1.06 1.06a.75.75 0 01-1.06-1.06l1.06-1.06a.75.75 0 000-1.06l-.34-.34zM14.19 7.16a.5.5 0 01.71 0l.71.71a.5.5 0 00.71 0l1.06-1.06a.5.5 0 11.71.71l-1.06 1.06a.5.5 0 000 .71l.71.71a.5.5 0 11-.71.71l-.71-.71a.5.5 0 00-.71 0l-1.06 1.06a.5.5 0 01-.71-.71l1.06-1.06zM17.5 14.5a.5.5 0 01.71 0l1.06 1.06a.5.5 0 11-.71.71l-1.06-1.06a.5.5 0 00-.71 0l-.71.71a.5.5 0 11-.71-.71l.71-.71a.5.5 0 000-.71l-1.06-1.06a.5.5 0 01.71-.71l1.06 1.06a.5.5 0 00.71 0l.71-.71a.5.5 0 01.71.71l-1.06 1.06a.5.5 0 000 .71l.71.71zM4.22 13.54a.75.75 0 011.06 0l1.06 1.06a.75.75 0 001.06 0l.34-.34a.75.75 0 111.06 1.06l-.34.34a.75.75 0 000 1.06l.34.34a.75.75 0 11-1.06 1.06l-1.06-.34a.75.75 0 00-1.06 0l-1.06 1.06a.75.75 0 01-1.06-1.06l1.06-1.06a.75.75 0 000-1.06l-.34-.34zm2.83 2.83a.5.5 0 01.71 0l.71.71a.5.5 0 00.71 0l1.06-1.06a.5.5 0 11.71.71l-1.06 1.06a.5.5 0 000 .71l.71.71a.5.5 0 11-.71.71l-.71-.71a.5.5 0 00-.71 0l-1.06 1.06a.5.5 0 01-.71-.71l1.06-1.06zM7.16 5.84a.5.5 0 01.71 0l1.06 1.06a.5.5 0 00.71 0l.71-.71a.5.5 0 11.71.71l-.71.71a.5.5 0 000 .71l1.06 1.06a.5.5 0 11-.71.71l-1.06-1.06a.5.5 0 00-.71 0l-.71.71a.5.5 0 11-.71-.71l.71-.71a.5.5 0 000-.71l-1.06-1.06a.5.5 0 010-.71zm-.54 13.41a.5.5 0 01.71 0l.71.71a.5.5 0 00.71 0l1.06-1.06a.5.5 0 11.71.71l-1.06 1.06a.5.5 0 000 .71l.71.71a.5.5 0 11-.71.71l-.71-.71a.5.5 0 00-.71 0l-1.06 1.06a.5.5 0 01-.71-.71l1.06-1.06a.5.5 0 000-.71l-.71-.71z"/></svg>`,
  'plus': `<svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>`,
  'save': `<svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16"><path d="M17 3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V7l-4-4zm-5 16c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3zm3-10H5V5h10v4z"/></svg>`,
  'trash-can': `<svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>`,
  'users': `<svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>`,
  'play': `<svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18"><path d="M8 5v14l11-7z"/></svg>`,
  'rotate-right': `<svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16"><path d="M17.65 6.35A7.958 7.958 0 0012 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0112 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/></svg>`,
  'copy': `<svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>`,
  'chevron-right': `<svg viewBox="0 0 24 24" fill="currentColor" width="10" height="10"><path d="M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6-1.41-1.41z"/></svg>`,
  'gamepad': `<svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><path d="M10 2.72V2h4v.72c1.16.36 2.27.86 3.14 1.48.44.32.83.7.83 1.12v9.53c0 .42-.39.8-.83 1.12-.87.61-1.98 1.11-3.14 1.48V22h-4v-.72c-1.16-.36-2.27-.86-3.14-1.48-.44-.32-.83-.7-.83-1.12V5.32c0-.42.39-.8.83-1.12.87-.61 1.98-1.11 3.14-1.48zM7.5 6.5c-.83 0-1.5.67-1.5 1.5S6.67 9.5 7.5 9.5s1.5-.67 1.5-1.5S8.33 6.5 7.5 6.5zm9 0c-.83 0-1.5.67-1.5 1.5s.67 1.5 1.5 1.5 1.5-.67 1.5-1.5-.67-1.5-1.5-1.5zm-9 11c-.83 0-1.5.67-1.5 1.5s.67 1.5 1.5 1.5 1.5-.67 1.5-1.5-.67-1.5-1.5-1.5zm9 0c-.83 0-1.5.67-1.5 1.5s.67 1.5 1.5 1.5 1.5-.67 1.5-1.5-.67-1.5-1.5-1.5z"/></svg>`,
  'chevron-down': `<svg viewBox="0 0 24 24" fill="currentColor" width="12" height="12"><path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z"/></svg>`,
  'clock': `<svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"/></svg>`,
  'braille': `<svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><path d="M11 16c0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2 2 .9 2 2zm-4-4c0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2 2 .9 2 2zm8 4c0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2 2 .9 2 2zm0-8c0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2 2 .9 2 2zm4 4c0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2 2 .9 2 2zm0-8c0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2 2 .9 2 2zm4 12c0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2 2 .9 2 2zm0-8c0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2 2 .9 2 2z"/></svg>`,
  'crown': `<svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>`,
  'fire': `<svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><path d="M18.01 5.61c-.61 2.5-2.51 4.65-5.01 5.4C11.55 9.81 7.69 7 5.02 5.39c1.44.19 2.83.5 4.13 1.01 1.36-.88 2.43-2.01 3.5-3.5C12.04 2.27 13.04 2 14.03 2c.98 0 1.99.28 2.72.76 1.1 1.49 2.12 2.62 3.27 2.85z"/></svg>`,
  'star': `<svg viewBox="0 0 24 24" fill="currentColor" width="12" height="12"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>`,
  'water': `<svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM14 13v4h-4v-4H7l5-5 5 5h-3z"/></svg>`,
  'circle-info': `<svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>`,
  'compact-disc': `<svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="currentColor"/></svg>`,
  'lock': `<svg viewBox="0 0 24 24" fill="currentColor" width="12" height="12"><path d="M18 8h-1V7c0-2.76-2.24-5-5-5S7 4.24 7 7v1H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V7c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v1z"/></svg>`,
  'rotate': `<svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><path d="M17.65 6.35A7.958 7.958 0 0012 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0112 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/></svg>`,
  'chevron-left': `<svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16"><path d="M15.41 16.59L10.83 12l4.58-4.59L14 6l-6 6 6 6 1.41-1.41z"/></svg>`,
  'arrow-right': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="16" height="16"><path d="M4 12h15M13 6l6 6-6 6"/></svg>`,
  'arrow-right-long': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="16" height="16"><path d="M2 12h20M16 6l6 6-6 6"/></svg>`,
  'bullseye': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="16" height="16"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="1.5"/></svg>`,
  'hammer': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="16" height="16"><path d="M14 3l7 7-3 3-7-7z"/><path d="M12.5 9.5l2 2L6 20a1.4 1.4 0 01-2-2z"/></svg>`,
  'bars-staggered': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="16" height="16"><path d="M3 6h14M7 12h14M3 18h14"/></svg>`,
  'dice': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="16" height="16"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01"/></svg>`,
  'circle-dot': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="16" height="16"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>`,
  'coins': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="16" height="16"><ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v5c0 1.7 2.7 3 6 3s6-1.3 6-3V7"/><path d="M9 15v3c0 1.7 2.7 3 6 3s6-1.3 6-3v-5c0-1.5-2-2.700-5-3"/></svg>`,
  'fish': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="16" height="16"><path d="M3 12c3-5 7-6 10-6s6 3 7 6c-1 3-4 6-7 6s-7-1-10-6z"/><path d="M3 12L1 7m2 5l-2 5M16 10h.01"/></svg>`,
  'gear': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="16" height="16"><circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/></svg>`,
  'xmark': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="16" height="16"><path d="M6 6l12 12M18 6L6 18"/></svg>`,
};

// Helper: insert SVG by name
function getIcon(name) {
  return ICONS[name] || '';
}

// Draw the SVG inside each <i class="fa-..."> and keep the element itself,
// so ids and later className changes still work.
function renderIcon(el) {
  const name = Array.from(el.classList)
    .filter(c => c.startsWith('fa-'))
    .map(c => c.slice(3))
    .find(n => ICONS[n]);
  if (name && el.dataset.icon !== name) {
    el.dataset.icon = name;
    el.innerHTML = ICONS[name];
  }
}

function renderIcons(root) {
  if (root.matches && root.matches('i[class*="fa-"]')) renderIcon(root);
  root.querySelectorAll('i[class*="fa-"]').forEach(renderIcon);
}

document.addEventListener('DOMContentLoaded', () => {
  renderIcons(document);

  // Also handle icons added or changed by scripts after load
  new MutationObserver(mutations => {
    mutations.forEach(m => {
      if (m.type === 'attributes') {
        if (m.target.tagName === 'I') renderIcon(m.target);
      } else {
        m.addedNodes.forEach(n => { if (n.nodeType === 1) renderIcons(n); });
      }
    });
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
});
