import { useCallback, useEffect, useState } from 'react';
import { evaluateSimulation, type TelemetryFrame } from '../../engine/clipBuilder';
import type { ConditionId } from '../../data/types';

export function useSimulation(initialCondition: ConditionId) {
  const [playing, setPlaying] = useState(true);
  const [progress01, setProgress01] = useState(0.35);
  const [speed, setSpeed] = useState(1);
  const [telemetry, setTelemetry] = useState<TelemetryFrame>(
    () => evaluateSimulation(initialCondition, 0.35).telemetry,
  );

  const togglePlay = useCallback(() => {
    setPlaying((p) => !p);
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

  return {
    playing,
    setPlaying,
    togglePlay,
    progress01,
    scrubTo,
    speed,
    setSpeed,
    telemetry,
    setTelemetry,
  };
}
