// input.js — the explicit action layer. Mouse, touch and keyboard all funnel
// into the same named actions dispatched to main.js, so every control scheme
// behaves identically and no rule logic lives in event handlers.
//
// Click/tap: any element with data-action (+ data-* params) via delegation.
// Keyboard: 1–9 select card · E/Space end turn · Esc cancel/close ·
//           M mute · H help · D deck viewer.

export function bindInput(dispatch) {
  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-action]');
    if (!el) { dispatch('background-click', {}); return; }
    if (el.disabled) return;
    dispatch(el.dataset.action, { ...el.dataset });
  });

  document.addEventListener('keydown', (ev) => {
    if (ev.repeat) return;
    if (ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'TEXTAREA')) return;
    const k = ev.key.toLowerCase();
    if (k >= '1' && k <= '9') dispatch('select-card', { index: String(Number(k) - 1) });
    else if (k === 'e' || k === ' ') { ev.preventDefault(); dispatch('end-turn', {}); }
    else if (k === 'escape') dispatch('cancel', {});
    else if (k === 'm') dispatch('mute', {});
    else if (k === 'h' || k === '?') dispatch('help', {});
    else if (k === 'd') dispatch('view-deck', {});
    else if (k === 'enter') dispatch('confirm', {});
  });
}
