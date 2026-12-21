import { useEffect, useRef, useState } from 'react';

function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Smoothly eases a numeric value via requestAnimationFrame (cubic-out).
 * Returns null immediately when non-finite and snaps immediately under reduced motion.
 */
export function useAnimatedNumber(targetValue, durationMs = 360) {
  const isValidNum = typeof targetValue === 'number' && Number.isFinite(targetValue);
  const [displayValue, setDisplayValue] = useState(isValidNum ? targetValue : 0);
  const currentRef = useRef(isValidNum ? targetValue : null);
  const rafRef = useRef(null);

  useEffect(() => {
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (!isValidNum) {
      currentRef.current = null;
      return undefined;
    }

    const from =
      typeof currentRef.current === 'number' && Number.isFinite(currentRef.current)
        ? currentRef.current
        : targetValue;

    const duration = prefersReducedMotion() || Math.abs(targetValue - from) < 1e-6 ? 0 : durationMs;
    const startTime = performance.now();

    const step = (now) => {
      const elapsed = now - startTime;
      const t = duration === 0 ? 1 : Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const value = from + (targetValue - from) * eased;

      currentRef.current = value;
      setDisplayValue(value);

      if (t < 1) {
        rafRef.current = window.requestAnimationFrame(step);
      } else {
        currentRef.current = targetValue;
        rafRef.current = null;
      }
    };

    rafRef.current = window.requestAnimationFrame(step);

    return () => {
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [targetValue, durationMs, isValidNum]);

  return isValidNum ? displayValue : null;
}
