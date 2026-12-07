import { resolveImageUrl } from './api';

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutQuart(t: number): number {
  return 1 - Math.pow(1 - t, 4);
}

export function flyToCart(sourceEl: HTMLElement | null, imageUrl?: string | null): void {
  if (typeof window === 'undefined' || !sourceEl) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const targetEl = document.querySelector<HTMLElement>('[data-cart-target="true"]');
  if (!targetEl) return;

  const startRect = sourceEl.getBoundingClientRect();
  const endRect = targetEl.getBoundingClientRect();
  if (startRect.width === 0 || endRect.width === 0) return;

  const startW = Math.min(92, Math.max(64, startRect.width * 0.34));
  const startH = startW * 1.12;

  const p0x = startRect.left + startRect.width / 2;
  const p0y = startRect.top + startRect.height / 2;

  const p2x = endRect.left + endRect.width / 2;
  const p2y = endRect.top + endRect.height / 2;

  // Quadratic Bezier control point: curves gently upward/inward depending on direction
  const horizontalOffset = (p2x - p0x) * 0.22;
  const pcx = p0x + horizontalOffset;
  const pcy = Math.min(p0y, p2y) - Math.min(120, Math.max(55, Math.abs(p0y - p2y) * 0.25));

  const flyer = document.createElement('div');
  flyer.setAttribute('aria-hidden', 'true');
  Object.assign(flyer.style, {
    position: 'fixed',
    left: '0px',
    top: '0px',
    width: `${startW}px`,
    height: `${startH}px`,
    marginLeft: `${-startW / 2}px`,
    marginTop: `${-startH / 2}px`,
    zIndex: '9999',
    pointerEvents: 'none',
    border: '1px solid rgba(44, 65, 82, 0.35)',
    backgroundColor: '#f5f7f8',
    boxShadow: '0 16px 36px rgba(44, 65, 82, 0.24)',
    overflow: 'hidden',
    willChange: 'transform, opacity',
    transform: `translate3d(${p0x}px, ${p0y}px, 0) scale(1)`,
    opacity: '0.98',
  });

  const img = document.createElement('img');
  img.src = resolveImageUrl(imageUrl);
  img.alt = '';
  Object.assign(img.style, {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    display: 'block',
  });
  flyer.appendChild(img);
  document.body.appendChild(flyer);

  const duration = 680;
  const startTime = performance.now();

  const step = (now: number) => {
    const raw = Math.min(1, (now - startTime) / duration);
    const t = easeInOutCubic(raw);
    const inv = 1 - t;

    // True quadratic Bezier curve: no midpoint kink
    const x = inv * inv * p0x + 2 * inv * t * pcx + t * t * p2x;
    const y = inv * inv * p0y + 2 * inv * t * pcy + t * t * p2y;

    const scale = 1 - easeOutQuart(raw) * 0.82; // 1.0 -> 0.18
    const rotate = Math.sin(raw * Math.PI) * -6; // gentle tilt mid-flight
    const opacity = raw < 0.78 ? 0.98 : Math.max(0, 1 - (raw - 0.78) / 0.22);

    flyer.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale}) rotate(${rotate}deg)`;
    flyer.style.opacity = String(opacity);

    if (raw < 1) {
      requestAnimationFrame(step);
      return;
    }

    flyer.remove();

    // Crisp landing pulse + subtle ring on bag icon
    targetEl.animate(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(1.22)', offset: 0.35 },
        { transform: 'scale(0.95)', offset: 0.7 },
        { transform: 'scale(1)' },
      ],
      {
        duration: 360,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      }
    );

    const ring = document.createElement('span');
    Object.assign(ring.style, {
      position: 'fixed',
      left: `${p2x}px`,
      top: `${p2y}px`,
      width: `${endRect.width}px`,
      height: `${endRect.height}px`,
      marginLeft: `${-endRect.width / 2}px`,
      marginTop: `${-endRect.height / 2}px`,
      borderRadius: '9999px',
      border: '2px solid #2c4152',
      pointerEvents: 'none',
      zIndex: '9998',
    });
    document.body.appendChild(ring);
    const ringAnim = ring.animate(
      [
        { transform: 'scale(0.9)', opacity: 0.65 },
        { transform: 'scale(1.75)', opacity: 0 },
      ],
      {
        duration: 420,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
      }
    );
    ringAnim.onfinish = () => ring.remove();
  };

  requestAnimationFrame(step);
}
