import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Compass,
  FileText,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Eye,
  EyeOff,
} from 'lucide-react';
import { SLIDES } from '../data/slides';

interface ControlDockProps {
  currentIndex: number;
  overviewMode: boolean;
  notesOpen: boolean;
  audioEnabled: boolean;
  hideSlideCard: boolean;
  dockCollapsed: boolean;
  isFullscreen: boolean;
  onPrev: () => void;
  onNext: () => void;
  onJump: (idx: number) => void;
  onToggleOverview: () => void;
  onToggleNotes: () => void;
  onToggleAudio: () => void;
  onToggleHideSlide: () => void;
  onToggleDock: () => void;
  onToggleFullscreen: () => void;
}

/**
 * Sleek collapsible floating bottom dock using crisp rgba() surface
 * (no backdrop-filter over WebGL so GPU/software rendering stays fast).
 */
export const ControlDock: React.FC<ControlDockProps> = ({
  currentIndex,
  overviewMode,
  notesOpen,
  audioEnabled,
  hideSlideCard,
  dockCollapsed,
  isFullscreen,
  onPrev,
  onNext,
  onJump,
  onToggleOverview,
  onToggleNotes,
  onToggleAudio,
  onToggleHideSlide,
  onToggleDock,
  onToggleFullscreen,
}) => {
  return (
    <div
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center pointer-events-none"
      style={{ maxWidth: 'min(960px, 95vw)' }}
    >
      {/* Collapse / Expand toggle tab */}
      <button
        type="button"
        onClick={onToggleDock}
        title={dockCollapsed ? 'Show Controls' : 'Hide Controls'}
        className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1 rounded-t-lg bg-[rgba(6,28,33,0.92)] border border-b-0 border-white/14 text-[11px] font-medium text-[#C8D9DB] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
      >
        {dockCollapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5" />
            <span>Controls</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5" />
            <span>Hide</span>
          </>
        )}
      </button>

      {/* Main Dock Bar */}
      <div
        className={`pointer-events-auto w-full rounded-xl bg-[rgba(6,28,33,0.92)] border border-white/14 shadow-2xl px-3 py-2 flex items-center gap-2 transition-transform duration-300 ease-out ${
          dockCollapsed ? 'translate-y-[120%] opacity-0 pointer-events-none h-0 py-0 overflow-hidden' : 'translate-y-0 opacity-100'
        }`}
      >
        {/* Prev / Next */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onPrev}
            disabled={currentIndex === 0 && !overviewMode}
            title="Previous slide (←)"
            className="w-8 h-8 rounded-lg inline-flex items-center justify-center bg-white/6 hover:bg-white/14 disabled:opacity-30 text-white transition-colors cursor-pointer disabled:cursor-default"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onNext}
            disabled={currentIndex === SLIDES.length - 1 && !overviewMode}
            title="Next slide (→ or Space)"
            className="w-8 h-8 rounded-lg inline-flex items-center justify-center bg-[#FF5A1F] hover:bg-[#E84D15] disabled:opacity-35 text-white transition-colors cursor-pointer disabled:cursor-default"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <span className="h-5 w-px bg-white/12 shrink-0" aria-hidden="true" />

        {/* Slide Progress Jump Strip */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar px-0.5 min-w-0">
          {SLIDES.map((s) => {
            const active = !overviewMode && s.index === currentIndex;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onJump(s.index)}
                title={`${s.index + 1}. ${s.shortLabel}`}
                className={`h-7 px-2 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                  active
                    ? 'bg-[#FF5A1F] text-white'
                    : 'text-[#B5CBCD] hover:text-white hover:bg-white/8'
                }`}
              >
                <span className="font-mono">{String(s.index + 1).padStart(2, '0')}</span>
                <span className="hidden lg:inline ml-1">{s.shortLabel}</span>
              </button>
            );
          })}
        </div>

        <span className="h-5 w-px bg-white/12 shrink-0" aria-hidden="true" />

        {/* Utility Mode Buttons */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleOverview}
            title="3D World Overview (O)"
            className={`h-8 px-2.5 rounded-lg inline-flex items-center gap-1.5 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              overviewMode
                ? 'bg-[#FF5A1F] text-white'
                : 'bg-white/6 text-[#D6E3E2] hover:bg-white/14 hover:text-white'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span className="hidden md:inline">World</span>
          </button>

          <button
            type="button"
            onClick={onToggleHideSlide}
            title={hideSlideCard ? 'Show slide text (H)' : '3D Zen view (H)'}
            className={`w-8 h-8 rounded-lg inline-flex items-center justify-center transition-colors cursor-pointer ${
              hideSlideCard
                ? 'bg-[#FF5A1F] text-white'
                : 'bg-white/6 text-[#D6E3E2] hover:bg-white/14 hover:text-white'
            }`}
          >
            {hideSlideCard ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={onToggleNotes}
            title="Presenter Notes (N)"
            className={`w-8 h-8 rounded-lg inline-flex items-center justify-center transition-colors cursor-pointer ${
              notesOpen
                ? 'bg-[#FF5A1F] text-white'
                : 'bg-white/6 text-[#D6E3E2] hover:bg-white/14 hover:text-white'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onToggleAudio}
            title={audioEnabled ? 'Mute earthquake & sound effects' : 'Enable earthquake & sound effects'}
            className={`w-8 h-8 rounded-lg inline-flex items-center justify-center transition-colors cursor-pointer ${
              audioEnabled
                ? 'bg-white/18 text-[#FF7A47]'
                : 'bg-white/6 text-[#D6E3E2] hover:bg-white/14 hover:text-white'
            }`}
          >
            {audioEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            title="Toggle fullscreen (F)"
            className="w-8 h-8 rounded-lg inline-flex items-center justify-center bg-white/6 text-[#D6E3E2] hover:bg-white/14 hover:text-white transition-colors cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
};
