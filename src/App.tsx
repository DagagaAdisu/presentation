import React, { useCallback, useEffect, useRef, useState } from 'react';
import { X, AlertTriangle } from 'lucide-react';
import { SLIDES, HISTORICAL_QUAKES, HistoricalQuake, AdminCameraAngle } from './data/slides';
import { ObservatoryWorldManager, GravityFilterView } from './three/worldManager';
import { AdminTelemetry } from './three/sitAdminBuilding';
import { SlideContent } from './components/SlideContent';
import { ControlDock } from './components/ControlDock';
import { SitLogoMark } from './components/SitBrand';
import { computeMmiFromPgaG, computePgaFromMagnitude, getMmiInfo } from './utils/seismic';
import { soundEngine } from './utils/audio';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<ObservatoryWorldManager | null>(null);

  const [slideIndex, setSlideIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [overviewMode, setOverviewMode] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [hideSlideCard, setHideSlideCard] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Interactive 3D station controls
  const [filterView, setFilterView] = useState<GravityFilterView>('isolated');
  const [mmiTestPga, setMmiTestPga] = useState(0.2);

  // Live Earthquake Simulator state
  const [simPresetId, setSimPresetId] = useState(HISTORICAL_QUAKES[2].id); // 2011 Tohoku default
  const [simMag, setSimMag] = useState(HISTORICAL_QUAKES[2].magnitude);
  const [simDur, setSimDur] = useState(HISTORICAL_QUAKES[2].durationSec);
  const [simFreq, setSimFreq] = useState(HISTORICAL_QUAKES[2].frequencyHz);
  const [simActive, setSimActive] = useState(false);
  const [simStartTime, setSimStartTime] = useState(0);
  const [alertBanner, setAlertBanner] = useState<string | null>(null);

  // SIT Administration Building Digital Twin state
  const [adminXray, setAdminXray] = useState(false);
  const [adminMood, setAdminMood] = useState<'night' | 'sunset'>('night');
  const [adminAngle, setAdminAngle] = useState<AdminCameraAngle>('front');
  const [adminQuakeActive, setAdminQuakeActive] = useState(false);
  const [adminQuakePreset, setAdminQuakePreset] = useState('strong');
  const [adminQuakePga, setAdminQuakePga] = useState(0.55);
  const [adminQuakeFreq, setAdminQuakeFreq] = useState(2.2);
  const [adminQuakeDur, setAdminQuakeDur] = useState(14);
  const [adminQuakeStartTime, setAdminQuakeStartTime] = useState(0);
  const [adminTelemetry, setAdminTelemetry] = useState<AdminTelemetry>({
    groundAccelG: 0,
    roofDriftCm: 0,
    driftPercent: 0,
    statusLabel: 'Elastic · Intact',
    severity: 'safe',
  });

  // Projected screen coords for clickable World Overview beacons
  const [projectedStations, setProjectedStations] = useState<
    { index: number; x: number; y: number; visible: boolean }[]
  >([]);

  const currentSlide = SLIDES[slideIndex];

  const jumpToSlide = useCallback(
    (targetIdx: number) => {
      const clamped = Math.max(0, Math.min(SLIDES.length - 1, targetIdx));
      setDirection(clamped >= slideIndex ? 1 : -1);
      setOverviewMode(false);
      setSlideIndex(clamped);
      soundEngine.playTransition(clamped >= slideIndex ? 1 : -1);
    },
    [slideIndex]
  );

  const handleNext = useCallback(() => {
    if (overviewMode) {
      setOverviewMode(false);
      return;
    }
    if (slideIndex < SLIDES.length - 1) {
      jumpToSlide(slideIndex + 1);
    }
  }, [overviewMode, slideIndex, jumpToSlide]);

  const handlePrev = useCallback(() => {
    if (overviewMode) {
      setOverviewMode(false);
      return;
    }
    if (slideIndex > 0) {
      jumpToSlide(slideIndex - 1);
    }
  }, [overviewMode, slideIndex, jumpToSlide]);

  // Mount Three.js observatory world ONCE in an isolated stable ref container
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const simPga =
      HISTORICAL_QUAKES.find((q) => q.id === HISTORICAL_QUAKES[2].id)?.pgaG ?? 0.9;

    const world = new ObservatoryWorldManager(
      mount,
      {
        slideIndex: 0,
        overviewMode: false,
        filterView: 'isolated',
        mmiTestPga: 0.2,
        simActive: false,
        simMagnitude: 9.1,
        simPga,
        simFreqHz: 2.1,
        simDurationSec: 22,
        simStartTime: 0,
        adminXray: false,
        adminMood: 'night',
        adminAngle: 'front',
        adminQuakeActive: false,
        adminQuakePga: 0.55,
        adminQuakeFreq: 2.2,
        adminQuakeDur: 14,
        adminQuakeStartTime: 0,
      },
      {
        onSelectStation: (idx) => {
          setOverviewMode(false);
          setSlideIndex(idx);
          soundEngine.playTransition(1);
        },
        onProjectedStations: (coords) => {
          setProjectedStations(coords);
        },
        onAdminTelemetry: (telemetry) => {
          setAdminTelemetry(telemetry);
          soundEngine.modulateActiveQuake(telemetry.groundAccelG);
        },
      }
    );
    worldRef.current = world;

    return () => {
      soundEngine.stopQuakeAudio(0.1);
      world.dispose();
      worldRef.current = null;
    };
  }, []);

  // Push reactive state updates into the running Three.js world without remounting
  useEffect(() => {
    const activePga =
      simPresetId === 'custom'
        ? computePgaFromMagnitude(simMag)
        : HISTORICAL_QUAKES.find((q) => q.id === simPresetId)?.pgaG ??
          computePgaFromMagnitude(simMag);

    worldRef.current?.updateState({
      slideIndex,
      overviewMode,
      filterView,
      mmiTestPga,
      simActive,
      simMagnitude: simMag,
      simPga: activePga,
      simFreqHz: simFreq,
      simDurationSec: simDur,
      simStartTime,
      adminXray,
      adminMood,
      adminAngle,
      adminQuakeActive,
      adminQuakePga,
      adminQuakeFreq,
      adminQuakeDur,
      adminQuakeStartTime,
    });
  }, [
    slideIndex,
    overviewMode,
    filterView,
    mmiTestPga,
    simActive,
    simPresetId,
    simMag,
    simFreq,
    simDur,
    simStartTime,
    adminXray,
    adminMood,
    adminAngle,
    adminQuakeActive,
    adminQuakePga,
    adminQuakeFreq,
    adminQuakeDur,
    adminQuakeStartTime,
  ]);

  // Auto-stop Admin Building earthquake after duration
  useEffect(() => {
    if (!adminQuakeActive) return;
    const id = window.setTimeout(() => {
      setAdminQuakeActive(false);
      soundEngine.stopQuakeAudio(0.45);
    }, adminQuakeDur * 1000);
    return () => window.clearTimeout(id);
  }, [adminQuakeActive, adminQuakeDur, adminQuakeStartTime]);

  // Auto-stop simulator when duration elapses
  useEffect(() => {
    if (!simActive) return;
    const id = window.setTimeout(() => {
      setSimActive(false);
      soundEngine.stopQuakeAudio(0.45);
    }, simDur * 1000);
    return () => window.clearTimeout(id);
  }, [simActive, simDur, simStartTime]);

  // Auto-clear notification banner after 5.5s
  useEffect(() => {
    if (!alertBanner) return;
    const id = window.setTimeout(() => setAlertBanner(null), 5500);
    return () => window.clearTimeout(id);
  }, [alertBanner]);

  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      void document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  }, []);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        handlePrev();
      } else if (e.key.toLowerCase() === 'o') {
        setOverviewMode((v) => !v);
      } else if (e.key.toLowerCase() === 'h') {
        setHideSlideCard((v) => !v);
      } else if (e.key.toLowerCase() === 'n') {
        setNotesOpen((v) => !v);
      } else if (e.key.toLowerCase() === 'f') {
        handleToggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNext, handlePrev, handleToggleFullscreen]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleSelectPreset = (q: HistoricalQuake) => {
    setSimPresetId(q.id);
    setSimMag(q.magnitude);
    setSimDur(q.durationSec);
    setSimFreq(q.frequencyHz);
    setSimActive(false);
    soundEngine.stopQuakeAudio(0.2);
  };

  const handleTriggerSim = () => {
    const pga =
      simPresetId === 'custom'
        ? computePgaFromMagnitude(simMag)
        : HISTORICAL_QUAKES.find((q) => q.id === simPresetId)?.pgaG ??
          computePgaFromMagnitude(simMag);
    const mmiInfo = getMmiInfo(computeMmiFromPgaG(pga));
    setSimStartTime(performance.now());
    setSimActive(true);
    setAlertBanner(`MMI ${mmiInfo.roman} (${mmiInfo.label}) — ${mmiInfo.alertText}`);
    soundEngine.startQuakeAudio({
      pgaG: pga,
      freqHz: simFreq,
      durationSec: simDur,
      mode: 'simulator',
    });
  };

  const handleStopSim = () => {
    setSimActive(false);
    soundEngine.stopQuakeAudio(0.35);
  };

  const handleToggleAudio = () => {
    setAudioEnabled((prev) => {
      const next = !prev;
      soundEngine.setEnabled(next);
      return next;
    });
  };

  const handleSelectMmiTier = (pgaG: number) => {
    setMmiTestPga(pgaG);
    soundEngine.playShakeBurst(pgaG, 2.0);
  };

  const handleChangeFilterView = (view: GravityFilterView) => {
    setFilterView(view);
    soundEngine.playFilterPulse(view);
  };

  const handleTriggerAdminQuake = (preset: 'light' | 'moderate' | 'strong' | 'extreme') => {
    const configs = {
      light: { pga: 0.08, freq: 3.1, dur: 10, label: 'Light Tremor (≈ M4.8)' },
      moderate: { pga: 0.25, freq: 2.3, dur: 12, label: 'Moderate Quake (≈ M6.2)' },
      strong: { pga: 0.55, freq: 1.9, dur: 14, label: 'Strong Quake (≈ M7.4)' },
      extreme: { pga: 0.95, freq: 1.75, dur: 16, label: 'Severe Quake (≈ M8.6)' },
    };
    const c = configs[preset];
    setAdminQuakePreset(preset);
    setAdminQuakePga(c.pga);
    setAdminQuakeFreq(c.freq);
    setAdminQuakeDur(c.dur);
    setAdminQuakeStartTime(performance.now());
    setAdminQuakeActive(true);
    setAlertBanner(`SIT Admin Building — ${c.label} · Testing RC Shear-Wall Frame`);
    soundEngine.startQuakeAudio({
      pgaG: c.pga,
      freqHz: c.freq,
      durationSec: c.dur,
      mode: 'admin',
    });
  };

  const handleStopAdminQuake = () => {
    setAdminQuakeActive(false);
    soundEngine.stopQuakeAudio(0.35);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#061C21]">
      {/* Isolated Full-Bleed WebGL Canvas Container */}
      <div
        ref={canvasMountRef}
        className="fixed inset-0 w-full h-full cursor-grab active:cursor-grabbing"
      />

      {/* Minimal Top-Left Corner Breadcrumb (non-intrusive, single line) */}
      <header className="fixed top-4 left-5 right-5 z-20 flex items-center justify-between pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-3 px-3 py-1.5 rounded-lg bg-[rgba(6,28,33,0.78)] border border-white/10">
          <SitLogoMark variant="dark" compact />
          <span aria-hidden="true" className="text-white/25 text-xs">|</span>
          <span className="text-xs font-medium text-[#D6E3E2] whitespace-nowrap">
            {overviewMode ? 'Observatory Overview' : currentSlide.shortLabel}
          </span>
        </div>

        <div className="pointer-events-auto hidden sm:flex items-center gap-2 text-[11px] font-mono text-[#B5CBCD] px-3 py-1.5 rounded-lg bg-[rgba(6,28,33,0.72)] border border-white/10 tabular-nums">
          <span>Slide {String(slideIndex + 1).padStart(2, '0')} / {SLIDES.length}</span>
          <span aria-hidden="true" className="opacity-35">·</span>
          <span>Drag to orbit</span>
        </div>
      </header>

      {/* Live Simulated Precaution Notification Toast */}
      {alertBanner && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-40 max-w-[540px] w-[calc(100vw-2rem)] rounded-xl bg-[#082A30] border border-[#FF5A1F]/70 shadow-2xl px-4 py-3 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 text-[#FF5A1F] shrink-0 mt-0.5" />
          <div className="text-xs text-[#F2F6F6] leading-snug flex-1">
            <div className="font-semibold text-[#FF7A47] mb-0.5">Seismic Alert Triggered</div>
            <div>{alertBanner}</div>
          </div>
          <button
            type="button"
            onClick={() => setAlertBanner(null)}
            className="text-white/60 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Active Slide Card Overlay */}
      {!overviewMode && !hideSlideCard && (
        <SlideContent
          slide={currentSlide}
          direction={direction}
          filterView={filterView}
          onChangeFilterView={handleChangeFilterView}
          mmiTestPga={mmiTestPga}
          onSelectMmiTier={handleSelectMmiTier}
          simPresetId={simPresetId}
          simMag={simMag}
          simDur={simDur}
          simFreq={simFreq}
          simActive={simActive}
          simStartTime={simStartTime}
          onSelectPreset={handleSelectPreset}
          onChangeSimMag={(v) => {
            setSimPresetId('custom');
            setSimMag(v);
            handleStopSim();
          }}
          onChangeSimDur={(v) => {
            setSimDur(v);
            handleStopSim();
          }}
          onChangeSimFreq={(v) => {
            setSimFreq(v);
            handleStopSim();
          }}
          onTriggerSim={handleTriggerSim}
          onStopSim={handleStopSim}
          onJumpToSlide={jumpToSlide}
          adminXray={adminXray}
          adminMood={adminMood}
          adminAngle={adminAngle}
          adminQuakeActive={adminQuakeActive}
          adminQuakePreset={adminQuakePreset}
          adminTelemetry={adminTelemetry}
          onToggleAdminXray={() => setAdminXray((v) => !v)}
          onChangeAdminMood={setAdminMood}
          onChangeAdminAngle={setAdminAngle}
          onTriggerAdminQuake={handleTriggerAdminQuake}
          onStopAdminQuake={handleStopAdminQuake}
        />
      )}

      {/* 3D World Overview Clickable Station Labels */}
      {overviewMode && (
        <div className="fixed inset-0 pointer-events-none z-20">
          {projectedStations.map((p) => {
            if (!p.visible) return null;
            const s = SLIDES[p.index];
            const isActive = p.index === slideIndex;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => jumpToSlide(p.index)}
                style={{
                  transform: `translate3d(${p.x}px, ${p.y}px, 0) translate(-50%, -100%)`,
                }}
                className={`pointer-events-auto absolute top-0 left-0 px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap shadow-lg ${
                  isActive
                    ? 'bg-[#FF5A1F] border-[#FF5A1F] text-white'
                    : 'bg-[rgba(6,28,33,0.9)] border-white/20 text-[#F2F6F6] hover:border-[#FF5A1F] hover:text-[#FF7A47]'
                }`}
              >
                <span className="font-mono opacity-80 mr-1">
                  {String(s.index + 1).padStart(2, '0')}
                </span>
                {s.shortLabel}
              </button>
            );
          })}
        </div>
      )}

      {/* Presenter Notes Drawer (sourced from PDF presenter notes) */}
      {notesOpen && (
        <aside className="fixed top-16 right-5 z-30 w-[330px] max-w-[calc(100vw-2.5rem)] rounded-xl bg-[rgba(6,28,33,0.95)] border border-white/15 shadow-2xl p-4 text-[#E6F0F0]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[#FF7A47]">
              Presenter Note · Slide {String(slideIndex + 1).padStart(2, '0')}
            </span>
            <button
              type="button"
              onClick={() => setNotesOpen(false)}
              className="text-white/60 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs leading-relaxed text-[#CFE0E2]">
            {currentSlide.presenterNote}
          </p>
          <div className="mt-3 pt-2.5 border-t border-white/10 text-[10.5px] text-[#8DAAB0] font-mono">
            Keys: ← → Space · O World · H Zen · N Notes · F Full
          </div>
        </aside>
      )}

      {/* Collapsible Unified Bottom Control Dock */}
      <ControlDock
        currentIndex={slideIndex}
        overviewMode={overviewMode}
        notesOpen={notesOpen}
        audioEnabled={audioEnabled}
        hideSlideCard={hideSlideCard}
        dockCollapsed={dockCollapsed}
        isFullscreen={isFullscreen}
        onPrev={handlePrev}
        onNext={handleNext}
        onJump={jumpToSlide}
        onToggleOverview={() => setOverviewMode((v) => !v)}
        onToggleNotes={() => setNotesOpen((v) => !v)}
        onToggleAudio={handleToggleAudio}
        onToggleHideSlide={() => setHideSlideCard((v) => !v)}
        onToggleDock={() => setDockCollapsed((v) => !v)}
        onToggleFullscreen={handleToggleFullscreen}
      />
    </div>
  );
}
