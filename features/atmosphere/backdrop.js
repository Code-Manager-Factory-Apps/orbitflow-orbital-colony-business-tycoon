/** Lightweight, responsive orbital starfield drawn behind the interface. */
export function initOrbitalBackdrop(canvasEl) {
  if (!canvasEl?.getContext) return { destroy() {} };
  const ctx = canvasEl.getContext('2d');
  if (!ctx) return { destroy() {} };
  let width = 0;
  let height = 0;
  let frame = 0;
  let stars = [];
  let dpr = 1;
  let stopped = false;
  let reduced = false;
  try { reduced = Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches); } catch {}

  const resize = () => {
    const box = canvasEl.getBoundingClientRect();
    width = Math.max(1, box.width || globalThis.innerWidth || 1);
    height = Math.max(1, box.height || globalThis.innerHeight || 1);
    dpr = Math.min(2, globalThis.devicePixelRatio || 1);
    canvasEl.width = Math.round(width * dpr);
    canvasEl.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.max(45, Math.min(150, Math.round(width * height / 10500)));
    stars = Array.from({ length: count }, (_, i) => ({
      x: (i * 7919 % 1000) / 1000 * width,
      y: (i * 3571 % 997) / 997 * height,
      r: 0.45 + (i % 5) * 0.19,
      phase: i * 1.71,
      speed: 0.00045 + (i % 7) * 0.00011,
    }));
    paint(0);
  };
  const paint = (time) => {
    if (stopped) return;
    ctx.clearRect(0, 0, width, height);
    for (const star of stars) {
      const alpha = reduced ? 0.32 : 0.2 + (Math.sin(time * star.speed + star.phase) + 1) * 0.28;
      ctx.fillStyle = `rgba(150, 216, 238, ${alpha.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2); ctx.fill();
    }
    // A soft orbital halo, kept subtle so text and board controls remain clear.
    const cx = width * 0.78; const cy = height * 0.43;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.3);
    ctx.strokeStyle = 'rgba(80, 194, 214, 0.055)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(0, 0, Math.min(width * 0.34, 430), Math.min(height * 0.12, 125), 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    if (!reduced) frame = requestAnimationFrame(paint);
  };
  resize();
  if (!reduced) frame = requestAnimationFrame(paint);
  globalThis.addEventListener?.('resize', resize, { passive: true });
  return { destroy() { stopped = true; cancelAnimationFrame(frame); globalThis.removeEventListener?.('resize', resize); } };
}
