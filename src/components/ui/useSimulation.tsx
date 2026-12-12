import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { evaluateSimulation } from '../../engine/clipBuilder';
import type { ConditionId } from '../../data/types';

function getPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function useSimulation(conditionId: ConditionId, cycleDurationSec = 8) {
  const [reducedMotion, setReducedMotion] = useState<boolean>(getPrefersReducedMotion);
  const [playing, setPlaying] = useState<boolean>(() => !getPrefersReducedMotion());
  const [progress01, setProgress01] = useState<number>(0);
  const [speed, setSpeed] = useState<number>(1);
  const [cycleIndex, setCycleIndex] = useState<number>(0);

  const prevConditionRef = useRef<ConditionId>(conditionId);
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const durationRef = useRef(cycleDurationSec);
  durationRef.current = cycleDurationSec;

  // Listen for OS reduced-motion changes
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Reset trial deterministically when condition changes, preserving playing preference
  useEffect(() => {
    if (prevConditionRef.current !== conditionId) {
      prevConditionRef.current = conditionId;
      setProgress01(0);
      setCycleIndex(0);
    }
  }, [conditionId]);

  // Single authoritative requestAnimationFrame clock
  useEffect(() => {
    if (!playing) return;
    let disposed = false;
    let last = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      if (disposed) return;
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const step = dt * (speedRef.current / Math.max(0.5, durationRef.current));
      setProgress01((prev) => {
        const next = prev + step;
        if (next >= 1) {
          setCycleIndex((c) => c + 1);
          return next % 1;
        }
        return next;
      });
    };

    raf = requestAnimationFrame(tick);
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
    };
  }, [playing]);

  const togglePlay = useCallback(() => {
    setPlaying((p) => !p);
  }, []);

  const replay = useCallback(() => {
    setProgress01(0);
    setCycleIndex(0);
    setPlaying(!getPrefersReducedMotion());
  }, []);

  const scrubTo = useCallback((next01: number) => {
    setProgress01(((next01 % 1) + 1) % 1);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        setPlaying(false);
        setProgress01((p) => (p + 0.04) % 1);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        setPlaying(false);
        setProgress01((p) => (p - 0.04 + 1) % 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const pose = useMemo(
    () => evaluateSimulation(conditionId, progress01, cycleIndex),
    [conditionId, progress01, cycleIndex],
  );

  return {
    playing,
    setPlaying,
    togglePlay,
    replay,
    progress01,
    scrubTo,
    speed,
    setSpeed,
    pose,
    telemetry: pose.telemetry,
    reducedMotion,
  };
}
