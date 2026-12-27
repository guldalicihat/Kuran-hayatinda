/* Shared, touch-first navigation for both the reader and the static discovery app.
   Vertical scrolling and pinch zoom remain browser-native. No touchstart cancellation. */
export function animateNavigation(surface, direction = 1) {
  if (!surface || !surface.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const offset = direction < 0 ? -14 : 14;
  surface.animate([{ transform: 'translate3d(' + offset + 'px,0,0)', opacity: .97 }, { transform: 'translate3d(0,0,0)', opacity: 1 }], { duration: 185, easing: 'cubic-bezier(.18,.75,.25,1)' });
}

export function installGesture({ surface, choose, commit }) {
  let gesture = null, frame = 0, timer = 0, settling = false, blockUntil = 0, blockedEl = null;
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  const indicator = document.createElement('div');
  indicator.className = 'kh-gesture-indicator';
  indicator.setAttribute('aria-hidden', 'true');
  indicator.hidden = true;
  document.body.append(indicator);
  const excluded = (element, x) => {
    if (!element || !(element instanceof Element)) return false;
    if (element.closest('a,button,input,select,textarea,label,summary,dialog,[contenteditable],[role="button"],[role="slider"],[data-no-swipe],nav')) return true;
    if (x > 28 && x < window.innerWidth - 28 && window.getSelection()?.type === 'Range') return true;
    for (let el = element; el && el !== document.body; el = el.parentElement) {
      if (el.scrollWidth > el.clientWidth + 5 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true;
    }
    return false;
  };
  function clearStyles(el) {
    if (el) { el.style.removeProperty('transform'); el.style.removeProperty('transition'); el.style.removeProperty('will-change'); delete el.dataset.swiping; }
    indicator.hidden = true;
    document.documentElement.removeAttribute('data-kh-dragging');
  }
  function clear() {
    if (frame) cancelAnimationFrame(frame);
    if (timer) clearTimeout(timer);
    const old = gesture?.el;
    frame = timer = 0; settling = false; gesture = null; clearStyles(old);
  }
  function paint(g) {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (gesture !== g || settling) return;
      const raw = Math.max(0, g.sign * g.dx);
      const w = Math.max(1, window.innerWidth);
      // Follow the finger without lag; apply soft resistance near the edge of the display.
      const cap = w * .68;
      const distance = raw <= cap ? raw : cap + (raw - cap) * .24;
      g.el.style.transform = 'translate3d(' + (g.sign * Math.min(w * .85, distance)) + 'px,0,0)';
      indicator.style.opacity = String(Math.min(1, raw / 54));
    });
  }
  function lock(g, sign, action) {
    g.sign = sign; g.action = action; g.el.getAnimations?.().forEach(a => a.cancel()); g.el.style.transition = 'none'; g.el.style.willChange = 'transform'; g.el.dataset.swiping = 'true';
    indicator.classList.toggle('from-right', sign < 0);
    indicator.textContent = (sign > 0 ? '‹ ' : '› ') + action.label;
    indicator.style.opacity = '0';
    indicator.hidden = mq.matches;
    document.documentElement.dataset.khDragging = 'true';
  }
  function settle(g, accepted) {
    if (frame) { cancelAnimationFrame(frame); frame = 0; }
    if (!g.sign) { clear(); return; }
    settling = true;
    blockUntil = performance.now() + 285; blockedEl = g.el;
    const el = g.el, direction = g.sign, duration = mq.matches ? 0 : accepted ? 120 : 195;
    el.style.transition = duration ? 'transform ' + duration + 'ms cubic-bezier(.18,.85,.25,1)' : 'none';
    if (accepted) {
      const dist = Math.max(Math.abs(g.dx), Math.min(window.innerWidth * .62, 250));
      el.style.transform = 'translate3d(' + (direction * Math.min(window.innerWidth * .85, dist)) + 'px,0,0)';
    } else el.style.transform = 'translate3d(0,0,0)';
    const finish = () => {
      if (gesture !== g) return;
      clear();
      if (accepted) commit(g.action, direction);
    };
    if (duration) timer = setTimeout(finish, duration); else finish();
  }
  function start(e) {
    const touch = e.touches[0];
    // Touch browsers can re-target a blank edge tap to a nearby button.
    // Use the actual finger geometry for the exclusion check, not the adjusted tap target.
    const target = touch && e.isTrusted ? document.elementFromPoint(touch.clientX, touch.clientY) || e.target : e.target;
    if (settling || e.touches.length !== 1 || excluded(target, touch?.clientX)) { if (!settling) clear(); return; }
    if (gesture) clear();
    const el = surface();
    if (!el || !touch) return;
    const choices = choose({ x: touch.clientX, y: touch.clientY, width: window.innerWidth, target });
    if (!choices || (!choices.positive && !choices.negative)) return;
    gesture = { el, choices, id: touch.identifier, x: touch.clientX, y: touch.clientY, dx: 0, dy: 0, started: performance.now(), sign: 0, action: null };
  }
  function move(e) {
    const g = gesture;
    if (!g || settling) return;
    if (e.touches.length !== 1 || e.touches[0].identifier !== g.id) { settle(g, false); return; }
    const t = e.touches[0]; g.dx = t.clientX - g.x; g.dy = t.clientY - g.y;
    const ax = Math.abs(g.dx), ay = Math.abs(g.dy);
    if (!g.sign) {
      // Leave a vertical gesture completely native. Reject ambiguous diagonals.
      if (ay > 10 && ay > ax * 1.12) { clear(); return; }
      if (ax < 12 || ax < ay * 1.35) return;
      const sign = g.dx > 0 ? 1 : -1, action = sign > 0 ? g.choices.positive : g.choices.negative;
      if (!action) { clear(); return; }
      lock(g, sign, action);
    }
    if (e.cancelable) e.preventDefault();
    paint(g);
  }
  function end(e) {
    const g = gesture;
    if (!g || settling) return;
    const t = Array.from(e.changedTouches || []).find(t => t.identifier === g.id);
    if (!t || !g.sign) { clear(); return; }
    g.dx = t.clientX - g.x; g.dy = t.clientY - g.y;
    const distance = g.sign * g.dx;
    const duration = Math.max(1, performance.now() - g.started);
    const threshold = Math.min(86, Math.max(64, window.innerWidth * .18));
    // Deliberate drag or a fast flick; wrong-way and diagonal gestures bounce back.
    const accepted = distance > 0 && Math.abs(g.dy) < distance * .63 && (distance >= threshold || (distance >= 46 && duration < 240 && distance / duration >= .52));
    if (e.cancelable) e.preventDefault();
    settle(g, accepted);
  }
  const cancel = () => { if (gesture && !settling) settle(gesture, false); };
  const click = e => {
    if (e.isTrusted && performance.now() < blockUntil && blockedEl?.contains(e.target)) { e.preventDefault(); e.stopPropagation(); }
  };
  window.addEventListener('touchstart', start, { passive: true });
  window.addEventListener('touchmove', move, { passive: false });
  window.addEventListener('touchend', end, { passive: false });
  window.addEventListener('touchcancel', cancel, { passive: true });
  document.addEventListener('click', click, true);
  window.addEventListener('orientationchange', cancel);
  return () => {
    clear(); indicator.remove();
    window.removeEventListener('touchstart', start); window.removeEventListener('touchmove', move);
    window.removeEventListener('touchend', end); window.removeEventListener('touchcancel', cancel);
    document.removeEventListener('click', click, true); window.removeEventListener('orientationchange', cancel);
  };
}
