import React, { useEffect, useState } from 'react';
import { BookOpen, Maximize2, Minimize2 } from 'lucide-react';
import { SourcesModal } from './components/common/SourcesModal';
import { AlienHandView } from './components/labs/AlienHandView';
import { BlindsightView } from './components/labs/BlindsightView';
import { NeglectView } from './components/labs/NeglectView';
import { OpeningView } from './components/labs/OpeningView';
import { SynthesisView } from './components/labs/SynthesisView';
import type { ConditionId, ScreenId } from './data/types';

const TABS: { id: ScreenId; num: number; label: string }[] = [
  { id: 'opening', num: 1, label: 'Opening' },
  { id: 'neglect', num: 2, label: 'Neglect' },
  { id: 'blindsight', num: 3, label: 'Blindsight' },
  { id: 'alien-hand', num: 4, label: 'Alien Hand' },
  { id: 'synthesis', num: 5, label: 'Synthesis' },
];

export const App: React.FC = () => {
  const [screen, setScreen] = useState<ScreenId>('opening');
  const [presetCondition, setPresetCondition] = useState<ConditionId | undefined>(undefined);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const navigate = (nextScreen: ScreenId, condition?: ConditionId) => {
    setPresetCondition(condition);
    setScreen(nextScreen);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const num = Number(e.key);
      if (num >= 1 && num <= TABS.length) {
        e.preventDefault();
        setPresetCondition(undefined);
        setScreen(TABS[num - 1].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <div className="relative min-h-full lg:h-full lg:overflow-hidden flex flex-col min-w-0">
      {/* Slim Symposium Navigation Bar */}
      <header
        className="shrink-0 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 lg:gap-4 px-3 sm:px-5 lg:px-7 py-2.5 min-w-0"
        style={{
          backgroundColor: 'rgba(17, 25, 35, 0.72)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <div className="order-1 flex flex-col shrink-0 min-w-0">
          <span
            className="font-display text-base sm:text-lg lg:text-xl font-semibold tracking-tight leading-tight"
            style={{ color: 'var(--ink)' }}
          >
            The Brain That Lies
          </span>
          <span
            className="hidden sm:block text-xs tracking-wide"
            style={{ color: 'var(--ink-muted)' }}
          >
            An Interactive Exploration of Human Consciousness
          </span>
        </div>

        <nav
          aria-label="Symposium Sections"
          className="order-3 lg:order-2 w-full lg:w-auto flex flex-wrap lg:flex-nowrap items-center gap-0.5 lg:gap-1.5 min-w-0"
        >
          {TABS.map((tab) => {
            const active = screen === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => navigate(tab.id)}
                className="relative px-2 sm:px-2.5 py-1.5 lg:py-2 text-xs sm:text-sm font-medium whitespace-nowrap cursor-pointer transition-colors"
                style={{
                  color: active ? 'var(--ink)' : 'var(--ink-muted)',
                  backgroundColor: 'transparent',
                }}
              >
                <span
                  className="font-mono-tech text-xs mr-1"
                  style={{ color: active ? 'var(--neural)' : 'var(--ink-muted)' }}
                >
                  0{tab.num}
                </span>
                <span>{tab.label}</span>
                {active && (
                  <span
                    className="absolute left-2 right-2 bottom-0 h-[2px]"
                    style={{ backgroundColor: 'var(--neural)' }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="order-2 lg:order-3 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSourcesOpen(true)}
            className="px-3 py-1.5 text-sm font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
            style={{
              color: 'var(--ink-muted)',
              backgroundColor: 'transparent',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-control)',
            }}
          >
            <BookOpen size={15} />
            <span>Sources</span>
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit presentation fullscreen' : 'Enter presentation fullscreen'}
            className="w-9 h-9 flex items-center justify-center cursor-pointer transition-colors"
            style={{
              color: 'var(--ink-muted)',
              backgroundColor: 'transparent',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-control)',
            }}
          >
            {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
        </div>
      </header>

      {/* Active Screen */}
      <main className="flex-1 min-h-0 flex flex-col">
        {screen === 'opening' && <OpeningView onNavigate={navigate} />}
        {screen === 'neglect' && <NeglectView initialCondition={presetCondition} />}
        {screen === 'blindsight' && <BlindsightView initialCondition={presetCondition} />}
        {screen === 'alien-hand' && <AlienHandView initialCondition={presetCondition} />}
        {screen === 'synthesis' && <SynthesisView initialCondition={presetCondition} />}
      </main>

      <SourcesModal open={sourcesOpen} onClose={() => setSourcesOpen(false)} />
    </div>
  );
};

export default App;
