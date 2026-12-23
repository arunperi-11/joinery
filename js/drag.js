/* Pointer dragging for tiles (mouse, pen and touch). A press that does not move stays a normal click. */
globalThis.enableDrag = (root, onDrop) => {
  let drag = null;
  const slotAt = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('.slot, .tray');
  const mark = el => {
    root.querySelectorAll('.target').forEach(s => s.classList.remove('target'));
    if (el?.classList.contains('slot')) el.classList.add('target');
  };
  const end = () => {
    if (!drag) return;
    drag.ghost?.remove();
    drag.tile.classList.remove('lifted');
    mark(null);
    drag = null;
  };

  root.addEventListener('pointerdown', e => {
    const tile = e.target.closest('.tile');
    if (!tile || e.button || drag) return;
    const box = tile.getBoundingClientRect();
    drag = { tile, id: e.pointerId, x: e.clientX, y: e.clientY, dx: e.clientX - box.left, dy: e.clientY - box.top };
  });
  addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.ghost) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
      drag.ghost = drag.tile.cloneNode(true);
      drag.ghost.classList.add('ghost');
      document.body.append(drag.ghost);
      drag.tile.classList.add('lifted');
    }
    drag.ghost.style.translate = `${e.clientX - drag.dx}px ${e.clientY - drag.dy}px`;
    mark(slotAt(e));
  });
  addEventListener('pointerup', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const { ghost, tile } = drag, over = ghost && slotAt(e);
    end();
    if (!ghost) return;
    // The browser may still send a click after a drag; swallow just that one.
    const stop = c => { c.stopPropagation(); c.preventDefault(); };
    addEventListener('click', stop, { capture: true, once: true });
    setTimeout(() => removeEventListener('click', stop, { capture: true }), 0);
    if (over) onDrop(+tile.dataset.tile, over.classList.contains('slot') ? +over.dataset.slot : null);
  });
  addEventListener('pointercancel', end);
};
