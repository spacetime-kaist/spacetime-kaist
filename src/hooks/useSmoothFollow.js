import { useEffect, useRef } from 'react';

/**
 * Makes a sidebar box glide after the page scroll instead of snapping like `position: sticky`.
 *
 * Attach `trackRef` to the sidebar column (it marks where the box starts) and `boxRef` to the box.
 * The box is moved with translateY; give it a transform transition (e.g. `transition-transform
 * duration-500 ease-out`) so each move eases in. The box never moves past the bottom of the
 * column's parent (the row that also holds the main content).
 *
 * @param {object} options
 * @param {boolean} options.enabled - false while the sidebar is not rendered (e.g. loading).
 * @param {number} options.offset - gap in px between the viewport top and the box.
 * @param {string} options.media - only follow when this media query matches.
 */
export function useSmoothFollow({ enabled = true, offset = 96, media = '(min-width: 1024px)' } = {}) {
  const trackRef = useRef(null);
  const boxRef = useRef(null);

  useEffect(() => {
    const track = trackRef.current;
    const box = boxRef.current;
    if (!enabled || !track || !box) return undefined;

    const row = track.parentElement;
    const mq = window.matchMedia(media);
    let frame = 0;

    const update = () => {
      frame = 0;
      if (!mq.matches) {
        box.style.transform = '';
        return;
      }
      const trackTop = track.getBoundingClientRect().top + window.scrollY;
      const maxShift = Math.max(0, row.getBoundingClientRect().height - box.offsetHeight);
      const shift = Math.min(Math.max(window.scrollY + offset - trackTop, 0), maxShift);
      box.style.transform = `translate3d(0, ${Math.round(shift)}px, 0)`;
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    mq.addEventListener('change', schedule);
    const observer = new ResizeObserver(schedule);
    observer.observe(row);
    observer.observe(box);

    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      mq.removeEventListener('change', schedule);
      observer.disconnect();
      box.style.transform = '';
    };
  }, [enabled, offset, media]);

  return { trackRef, boxRef };
}
