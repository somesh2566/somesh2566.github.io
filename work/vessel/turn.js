// Continuous radians. A drag across the width of the photograph is one turn.
export function bindTurn(host, onYaw, initialYaw = 0) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let yaw = initialYaw;
  let pointer = null;
  let frame = 0;
  let blockClick = false;

  function rotate(next) {
    if (yaw === next) return;
    yaw = next;
    onYaw(yaw);
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (!pointer) return;
    const id = pointer.id;
    pointer = null;
    host.classList.remove('is-turning');
    if (host.hasPointerCapture(id)) host.releasePointerCapture(id);
  }

  function coast(speed) {
    if (reduced.matches || Math.abs(speed) < .00012) return;
    const lifetime = 175;
    let last = performance.now();
    function tick(now) {
      const elapsed = Math.max(0, now - last);
      last = now;
      // Integrate exponential friction so a flick travels equally far at any refresh rate.
      const decay = Math.exp(-elapsed / lifetime);
      rotate(yaw + speed * lifetime * (1 - decay));
      speed *= decay;
      frame = Math.abs(speed) > .00012 ? requestAnimationFrame(tick) : 0;
    }
    frame = requestAnimationFrame(tick);
  }

  host.addEventListener('pointerdown', event => {
    stop();
    blockClick = false;
    if (!event.isPrimary || event.button !== 0) return;
    host.setPointerCapture(event.pointerId);
    pointer = {
      id: event.pointerId, x: event.clientX, y: event.clientY,
      last: event.timeStamp, speed: 0, dragging: false,
      scale: 2 * Math.PI / Math.max(1, host.clientWidth),
    };
  });

  function move(event) {
    if (!pointer || pointer.id !== event.pointerId) return;
    const dx = event.clientX - pointer.x;
    if (!pointer.dragging) {
      const dy = event.clientY - pointer.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 5) return;
      if (Math.abs(dy) >= Math.abs(dx)) return stop();
      pointer.dragging = true;
      blockClick = true;
      host.classList.add('is-turning');
    }
    if (!dx) return;
    const dt = Math.max(4, event.timeStamp - pointer.last);
    const angle = dx * pointer.scale;
    const speed = Math.max(-.021, Math.min(.021, angle / dt));
    pointer.speed += (speed - pointer.speed) * (1 - Math.exp(-dt / 38));
    pointer.x = event.clientX;
    pointer.last = event.timeStamp;
    rotate(yaw + angle);
  }
  host.addEventListener('pointermove', move);
  host.addEventListener('pointerup', event => {
    move(event);
    if (!pointer || pointer.id !== event.pointerId) return;
    const { dragging, last, speed } = pointer;
    stop();
    if (dragging && event.timeStamp - last < 80) coast(speed);
  });
  function cancel(event) {
    if (pointer?.id === event.pointerId) stop();
  }
  host.addEventListener('pointercancel', cancel);
  host.addEventListener('lostpointercapture', cancel);
  host.addEventListener('dragstart', event => event.preventDefault());
  host.addEventListener('click', event => {
    // Keyboard activation and a fresh tap must still open the inspection dialog.
    if (!blockClick || event.detail === 0) return;
    blockClick = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);

  host.addEventListener('keydown', event => {
    if (event.target !== host || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    event.stopPropagation();
    stop();
    rotate(yaw + (event.key === 'ArrowRight' ? 1 : -1) * Math.PI / 12);
  });
  host.closest('dialog')?.addEventListener('close', stop);
  window.addEventListener('blur', stop);
  document.addEventListener('visibilitychange', stop);
  reduced.addEventListener('change', stop);

  return {
    setYaw(next) {
      if (!Number.isFinite(next) || next === yaw) return;
      stop();
      rotate(next);
    },
  };
}
