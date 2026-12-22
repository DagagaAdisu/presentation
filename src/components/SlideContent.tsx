import React, { useState } from 'react';
import { Play, Square, AlertTriangle, ArrowRight, Sun, Moon, Layers } from 'lucide-react';
import {
  SlideDefinition,
  HISTORICAL_QUAKES,
  HistoricalQuake,
  MMI_LADDER,
  EXPERIMENTAL_ROUNDS,
  SENSOR_SPECS,
  REFERENCES_SHORT,
  COURSE_ADVISOR,
  REPORT_DATE,
  TEAM_MEMBERS,
  ADMIN_CAMERA_ANGLES,
  AdminCameraAngle,
} from '../data/slides';
import { SitAstroidIcon, SitLogoMark, SitTangentMotif } from './SitBrand';
import { LiveWaveformChart } from './LiveWaveformChart';
import { FrequencyResponsePlot, ExperimentMmiPlot } from './PhysicsPlots';
import {
  computeMmiFromPgaG,
  computePgaFromMagnitude,
  getDamageInfo,
  getMmiInfo,
} from '../utils/seismic';
import { GravityFilterView } from '../three/worldManager';
import { AdminTelemetry } from '../three/sitAdminBuilding';

interface SlideContentProps {
  slide: SlideDefinition;
  direction: 1 | -1;
  filterView: GravityFilterView;
  onChangeFilterView: (v: GravityFilterView) => void;
  mmiTestPga: number;
  onSelectMmiTier: (pgaG: number) => void;
  simPresetId: string;
  simMag: number;
  simDur: number;
  simFreq: number;
  simActive: boolean;
  simStartTime: number;
  onSelectPreset: (q: HistoricalQuake) => void;
  onChangeSimMag: (v: number) => void;
  onChangeSimDur: (v: number) => void;
  onChangeSimFreq: (v: number) => void;
  onTriggerSim: () => void;
  onStopSim: () => void;
  onJumpToSlide: (idx: number) => void;
  adminXray: boolean;
  adminMood: 'night' | 'sunset';
  adminAngle: AdminCameraAngle;
  adminQuakeActive: boolean;
  adminQuakePreset: string;
  adminTelemetry: AdminTelemetry;
  onToggleAdminXray: () => void;
  onChangeAdminMood: (m: 'night' | 'sunset') => void;
  onChangeAdminAngle: (a: AdminCameraAngle) => void;
  onTriggerAdminQuake: (preset: 'light' | 'moderate' | 'strong' | 'extreme') => void;
  onStopAdminQuake: () => void;
}

const RunningHeader: React.FC<{ dark: boolean; slideNum: number; tag: string }> = ({
  dark,
  slideNum,
  tag,
}) => (
  <div
    className={`flex items-center justify-between pb-3 mb-4 border-b text-[11px] tracking-[0.06em] ${
      dark
        ? 'border-white/12 text-[#A7C0C3]'
        : 'border-[#082A30]/12 text-[#3B5B61]'
    }`}
  >
    <div className="flex items-center gap-2.5 min-w-0">
      <SitLogoMark variant={dark ? 'dark' : 'light'} compact />
      <span aria-hidden="true" className="opacity-40">|</span>
      <span className="truncate font-medium">Cost Effective Seismometer</span>
      <span aria-hidden="true" className="opacity-40 hidden sm:inline">|</span>
      <span className="hidden sm:inline truncate opacity-80">{tag}</span>
    </div>
    <span className="font-mono tabular-nums shrink-0 pl-3">
      {String(slideNum).padStart(2, '0')} / 13
    </span>
  </div>
);

export const SlideContent: React.FC<SlideContentProps> = ({
  slide,
  direction,
  filterView,
  onChangeFilterView,
  mmiTestPga,
  onSelectMmiTier,
  simPresetId,
  simMag,
  simDur,
  simFreq,
  simActive,
  simStartTime,
  onSelectPreset,
  onChangeSimMag,
  onChangeSimDur,
  onChangeSimFreq,
  onTriggerSim,
  onStopSim,
  onJumpToSlide,
  adminXray,
  adminMood,
  adminAngle,
  adminQuakeActive,
  adminQuakePreset,
  adminTelemetry,
  onToggleAdminXray,
  onChangeAdminMood,
  onChangeAdminAngle,
  onTriggerAdminQuake,
  onStopAdminQuake,
}) => {
  const [activeExpRound, setActiveExpRound] = useState<number | null>(2);
  const animClass = direction === 1 ? 'slide-enter-forward' : 'slide-enter-backward';
  const simPga =
    simPresetId === 'custom'
      ? computePgaFromMagnitude(simMag)
      : HISTORICAL_QUAKES.find((q) => q.id === simPresetId)?.pgaG ??
        computePgaFromMagnitude(simMag);
  const simMmi = computeMmiFromPgaG(simPga);
  const simMmiInfo = getMmiInfo(simMmi);
  const simDamage = getDamageInfo(simMag);

  // Positioning keeps the central 3D hero visibly staged beside the slide
  const positionClass =
    slide.panelSide === 'right'
      ? 'right-5 md:right-10 lg:right-14'
      : 'left-5 md:left-10 lg:left-14';

  const cardSurface =
    slide.mood === 'dark'
      ? 'bg-[rgba(7,31,37,0.88)] border-white/14 text-[#F2F6F6]'
      : slide.mood === 'mist'
      ? 'bg-[rgba(220,231,230,0.95)] border-[#082A30]/14 text-[#082A30]'
      : 'bg-[rgba(250,252,252,0.95)] border-[#082A30]/12 text-[#082A30]';

  // --- 01: TITLE SLIDE (Frameless cinematic SIT opening!) ---
  if (slide.archetype === 'title') {
    return (
      <div
        key={slide.id}
        className={`pointer-events-auto fixed top-1/2 -translate-y-1/2 left-6 md:left-12 lg:left-16 max-w-[540px] w-[calc(100vw-3rem)] z-20 ${animClass}`}
      >
        <div className="mb-8 stagger-1">
          <SitLogoMark variant="dark" />
        </div>
        <h1 className="font-display font-bold text-[#F2F6F6] text-[clamp(2.4rem,4.6vw,4.1rem)] leading-[1.04] tracking-[-0.025em] [text-wrap:balance] stagger-1">
          {slide.title}
        </h1>
        <p className="mt-4 text-[#FF6F3B] font-display font-medium text-lg md:text-[1.22rem] leading-snug max-w-[46ch] stagger-2">
          {slide.subtitle}
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-3 text-xs text-[#B5CBCD] stagger-3">
          <span>Department of Physics · Shaggar Institute of Technology</span>
          <span aria-hidden="true">·</span>
          <span>Advisor: {COURSE_ADVISOR}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{REPORT_DATE}</span>
        </div>
        <div className="mt-8 stagger-4">
          <button
            type="button"
            onClick={() => onJumpToSlide(1)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#FF5A1F] hover:bg-[#E84D15] text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Start presentation
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  // --- 03 & 06: SECTION DIVIDER (Huge orange section numeral + SIT tangent motif) ---
  if (slide.archetype === 'divider') {
    return (
      <div
        key={slide.id}
        className={`pointer-events-auto fixed top-1/2 -translate-y-1/2 ${positionClass} max-w-[470px] w-[calc(100vw-2.5rem)] rounded-2xl border p-7 md:p-9 shadow-2xl ${cardSurface} ${animClass} z-20 overflow-hidden`}
      >
        <SitTangentMotif className="absolute -top-12 -right-12 w-44 h-44 opacity-45" />
        <div className="relative z-10">
          <div className="font-display font-extrabold text-[#FF5A1F] text-[clamp(3.6rem,7vw,5.4rem)] leading-none tabular-nums stagger-1">
            {slide.sectionNumber}
          </div>
          <h2 className="mt-3 font-display font-bold text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.1] tracking-[-0.02em] text-[#F2F6F6] [text-wrap:balance] stagger-2">
            {slide.title}
          </h2>
          {slide.subtitle && (
            <p className="mt-3 text-[#B5CBCD] text-sm md:text-[15px] leading-relaxed stagger-3">
              {slide.subtitle}
            </p>
          )}
        </div>
      </div>
    );
  }

  // --- 05: KEY IDEA CALLOUT (SIT Mist Celadon Surface) ---
  if (slide.archetype === 'key-idea') {
    return (
      <div
        key={slide.id}
        className={`pointer-events-auto fixed top-1/2 -translate-y-1/2 ${positionClass} max-w-[540px] w-[calc(100vw-2.5rem)] rounded-2xl border p-8 md:p-10 shadow-2xl ${cardSurface} ${animClass} z-20 overflow-hidden`}
      >
        <SitTangentMotif
          className="absolute -bottom-16 -right-16 w-48 h-48 opacity-40"
          strokeColor="rgba(8,42,48,0.22)"
        />
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.08em] text-[#35565B] mb-5 stagger-1">
            <SitAstroidIcon size={14} />
            <span>Key Idea</span>
          </div>
          <h2 className="font-display font-bold text-[clamp(1.6rem,2.6vw,2.2rem)] leading-[1.18] tracking-[-0.02em] text-[#082A30] [text-wrap:balance] stagger-2">
            {slide.title}
          </h2>
          <p className="mt-5 text-[#2C4B50] text-sm md:text-[15px] leading-relaxed max-w-[46ch] stagger-3">
            {slide.subtitle}
          </p>
        </div>
      </div>
    );
  }

  // --- STANDARD & INTERACTIVE SIT CARD ARCHETYPES ---
  const widthClass =
    slide.archetype === 'simulator'
      ? 'max-w-[560px]'
      : slide.archetype === 'comparison' || slide.archetype === 'experiment' || slide.archetype === 'summary'
      ? 'max-w-[590px]'
      : slide.archetype === 'equation'
      ? 'max-w-[550px]'
      : slide.archetype === 'closing'
      ? 'max-w-[610px]'
      : 'max-w-[520px]';

  return (
    <div
      key={slide.id}
      className={`pointer-events-auto fixed top-1/2 -translate-y-1/2 ${positionClass} ${widthClass} w-[calc(100vw-2.5rem)] max-h-[calc(100vh-148px)] overflow-y-auto sit-scroll rounded-2xl border p-6 md:p-7 shadow-2xl ${cardSurface} ${animClass} z-20`}
    >
      {slide.archetype !== 'closing' && (
        <RunningHeader
          dark={slide.mood === 'dark'}
          slideNum={slide.index + 1}
          tag={slide.sectionTag}
        />
      )}

      {slide.archetype === 'closing' && (
        <div className="mb-5 stagger-1">
          <SitLogoMark variant="dark" />
        </div>
      )}

      <h2
        className={`font-display font-bold tracking-[-0.02em] leading-[1.12] [text-wrap:balance] stagger-1 ${
          slide.archetype === 'closing'
            ? 'text-[clamp(2.4rem,4vw,3.4rem)] text-[#F2F6F6]'
            : 'text-[clamp(1.5rem,2.4vw,2.05rem)]'
        }`}
      >
        {slide.title}
      </h2>

      {slide.subtitle && slide.archetype !== 'closing' && (
        <p
          className={`mt-2 text-sm leading-relaxed stagger-2 ${
            slide.mood === 'dark' ? 'text-[#B5CBCD]' : 'text-[#3B5B61]'
          }`}
        >
          {slide.subtitle}
        </p>
      )}

      {/* --- 02: OVERVIEW --- */}
      {slide.archetype === 'overview' && (
        <ul className="mt-5 space-y-3.5 text-[15px] text-[#0E3138] stagger-3">
          {[
            ['01', 'Newton’s laws, inertia (F = ma) & seismic waves in MEMS sensors'],
            ['02', 'High-pass gravity removal math (~2 Hz cutoff) & frequency response'],
            ['03', 'Logarithmic PGA-to-MMI equations & 5-round experimental verification'],
            ['04', 'Gaussian wave envelope, resonance & SIT Admin concrete building test'],
          ].map(([num, text]) => (
            <li key={num} className="flex items-start gap-3 pb-3 border-b border-[#082A30]/10 last:border-b-0 last:pb-0">
              <span className="font-mono text-xs font-semibold text-[#FF5A1F] pt-1 shrink-0 tabular-nums">
                {num}
              </span>
              <span className="leading-snug">{text}</span>
            </li>
          ))}
        </ul>
      )}

      {/* --- 04: TWO-COLUMN PHYSICS COMPARISON --- */}
      {slide.archetype === 'comparison' && (
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 stagger-3">
          <div className="rounded-xl bg-[#EDF3F2] p-4 border border-[#082A30]/10">
            <h3 className="font-display font-bold text-sm text-[#082A30] mb-2 flex items-center gap-2">
              <SitAstroidIcon size={11} />
              MEMS inertia &amp; waves
            </h3>
            <div className="font-mono text-xs bg-white/75 rounded-md px-2.5 py-1.5 text-[#082A30] border border-[#082A30]/10 mb-2.5">
              <span className="text-[#FF5A1F] font-semibold">(1)</span>  F = ma
            </div>
            <ul className="space-y-1.5 text-[12.5px] text-[#1D4047] leading-snug">
              <li>• Crustal stress releases <strong>P, S,</strong> and <strong>surface waves</strong></li>
              <li>• Microscopic proof mass lags behind sudden acceleration (Newton’s 1st law)</li>
              <li>• Displacement converts directly into an electrical acceleration reading</li>
            </ul>
          </div>
          <div className="rounded-xl bg-[#F4F7F7] p-4 border border-[#082A30]/10">
            <h3 className="font-display font-bold text-sm text-[#082A30] mb-2.5">
              Magnitude vs. Intensity
            </h3>
            <ul className="space-y-2 text-[12.5px] text-[#2C4B50] leading-snug">
              <li>
                <strong className="text-[#082A30]">Magnitude (source):</strong> Energy released at the fault. +1 step = <strong>10× amplitude</strong>, <strong>≈ 32× energy</strong>.
              </li>
              <li>
                <strong className="text-[#082A30]">Intensity (local):</strong> Observed shaking at one site (MMI I–XII).
              </li>
              <li className="pt-1 border-t border-[#082A30]/10 text-[#3B5B61]">
                One phone can estimate <em>intensity</em> where it sits — never source magnitude.
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* --- 07: EQUATIONS (2)-(4) + INTERACTIVE GRAVITY FILTER + FIGURE 1 --- */}
      {slide.archetype === 'equation' && (
        <div className="mt-3.5 space-y-3 stagger-3">
          <div className="rounded-xl bg-[#EDF3F2] border border-[#082A30]/10 p-3 font-mono text-[11.5px] text-[#082A30] space-y-1">
            <div>
              <span className="text-[#FF5A1F] font-semibold">(2)</span> a_measured = a_ground + g
              <span className="text-[#4B6B71] text-[10.5px] ml-2">g ≈ 9.8 m/s²</span>
            </div>
            <div>
              <span className="text-[#FF5A1F] font-semibold">(3)</span> g_new = α·g_old + (1 − α)·a_measured
              <span className="text-[#4B6B71] text-[10.5px] ml-2">α = 0.8</span>
            </div>
            <div>
              <span className="text-[#FF5A1F] font-semibold">(4)</span> a_linear = a_measured − g_new
              <span className="text-[#4B6B71] text-[10.5px] ml-2">f = 1/T</span>
            </div>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#E4ECEB]">
            {(
              [
                ['raw', 'Raw + Gravity'],
                ['gravity', 'Gravity Only'],
                ['isolated', 'Isolated Shaking'],
              ] as [GravityFilterView, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => onChangeFilterView(key)}
                className={`flex-1 px-2 py-1.5 rounded-md text-[11.5px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  filterView === key
                    ? 'bg-[#082A30] text-white'
                    : 'text-[#2D4F55] hover:text-[#082A30]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <LiveWaveformChart mode="gravity" filterView={filterView} dark={false} height={82} />
          <FrequencyResponsePlot dark={false} />
        </div>
      )}

      {/* --- 08: EQUATIONS (5)-(7) + INTERACTIVE WALD MMI LADDER --- */}
      {slide.archetype === 'figure-mmi' && (
        <div className="mt-3.5 space-y-3 stagger-3">
          <div className="rounded-xl bg-[#EDF3F2] border border-[#082A30]/10 p-3 font-mono text-[11.5px] text-[#082A30] space-y-1">
            <div><span className="text-[#FF5A1F] font-semibold">(5)</span> PGA = max |a_linear,z(t)|</div>
            <div><span className="text-[#FF5A1F] font-semibold">(6)</span> MMI = 3.66 · log₁₀(PGA_cm/s²) − 1.66</div>
            <div><span className="text-[#FF5A1F] font-semibold">(7)</span> PGA_cm/s² = PGA_g × 980.665</div>
            <div className="pt-1 border-t border-[#082A30]/10 text-[10.5px] text-[#3B5B61]">
              Example: 0.1556 g = 152.6 cm/s² → <strong>MMI 6.3 (Strong)</strong>
            </div>
          </div>

          <div className="space-y-1.5">
            {MMI_LADDER.map((tier) => {
              const active = Math.abs(mmiTestPga - tier.pgaG) < 0.001;
              return (
                <button
                  key={tier.roman}
                  type="button"
                  onClick={() => onSelectMmiTier(tier.pgaG)}
                  className={`w-full text-left px-3.5 py-2 rounded-xl border transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                    active
                      ? 'bg-[#082A30] text-white border-[#082A30]'
                      : 'bg-[#EDF3F2] text-[#082A30] border-[#082A30]/10 hover:bg-[#DFE9E8]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`font-display font-bold text-base w-8 tabular-nums shrink-0 ${
                        active ? 'text-[#FF6F3B]' : 'text-[#FF5A1F]'
                      }`}
                    >
                      {tier.roman}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold truncate">{tier.label}</div>
                      <div
                        className={`text-[11px] truncate ${
                          active ? 'text-[#C2D4D6]' : 'text-[#4B6B71]'
                        }`}
                      >
                        {tier.experience}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono text-xs tabular-nums shrink-0">
                    {tier.pgaG} g
                  </span>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-[#4B6B71]">
            Wald et al. (1999) / Worden et al. (2012) relation fitted to intensities V–VIII; used here as an approximate guide.
          </p>
        </div>
      )}

      {/* --- 09: EXPERIMENTAL RESULTS & VERIFICATION (LSM6DSO + TABLE 4 + FIGURE 6) --- */}
      {slide.archetype === 'experiment' && (
        <div className="mt-3 space-y-3 stagger-3">
          {/* Compact Sensor Specs Strip (Table 3) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[10.5px]">
            {SENSOR_SPECS.slice(1, 5).map((sp) => (
              <div
                key={sp.label}
                className={`rounded-lg bg-[#EDF3F2] border border-[#082A30]/10 px-2.5 py-1.5 ${
                  sp.label === 'Sensor' ? 'col-span-2 sm:col-span-1' : ''
                }`}
              >
                <div className="text-[#4B6B71]">{sp.label}</div>
                <div className="font-mono font-semibold text-[#082A30] truncate">{sp.value}</div>
              </div>
            ))}
          </div>

          {/* Interactive Table 4 */}
          <div className="overflow-x-auto rounded-lg border border-[#082A30]/12">
            <table className="w-full text-[11px] font-mono tabular-nums text-left">
              <thead className="bg-[#082A30] text-[#E6F0F0] text-[10px]">
                <tr>
                  <th className="py-1.5 px-2.5">Rnd</th>
                  <th className="py-1.5 px-2">PGA (g)</th>
                  <th className="py-1.5 px-2">cm/s²</th>
                  <th className="py-1.5 px-2">Shown</th>
                  <th className="py-1.5 px-2">Eq. 6</th>
                  <th className="py-1.5 px-2.5 text-right">Δ</th>
                </tr>
              </thead>
              <tbody>
                {EXPERIMENTAL_ROUNDS.map((r) => {
                  const sel = activeExpRound === r.round;
                  return (
                    <tr
                      key={r.round}
                      onClick={() => setActiveExpRound(r.round)}
                      onMouseEnter={() => setActiveExpRound(r.round)}
                      className={`border-t border-[#082A30]/8 cursor-pointer transition-colors ${
                        sel ? 'bg-[#FF5A1F]/14 text-[#082A30] font-semibold' : 'bg-white text-[#1E3F45] hover:bg-[#EDF3F2]'
                      }`}
                    >
                      <td className="py-1 px-2.5">R{r.round}</td>
                      <td className="py-1 px-2">{r.pgaG.toFixed(4)}</td>
                      <td className="py-1 px-2">{r.pgaCmS2.toFixed(1)}</td>
                      <td className="py-1 px-2 text-[#FF5A1F]">{r.mmiShown.toFixed(1)}</td>
                      <td className="py-1 px-2">{r.mmiCalc.toFixed(1)}</td>
                      <td className="py-1 px-2.5 text-right">{r.diff.toFixed(1)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <ExperimentMmiPlot activeRound={activeExpRound} onSelectRound={setActiveExpRound} />

          <p className="text-[11px] text-[#3B5B61] leading-snug">
            Weakest round (0.0487 g) = <strong>49× rest</strong>; strongest (0.3456 g) = <strong>346× rest</strong>. Agreement with Eq. 6 checks arithmetic consistency — not calibrated sensor accuracy.
          </p>
        </div>
      )}

      {/* --- 10: INTERACTIVE EARTHQUAKE SIMULATOR --- */}
      {slide.archetype === 'simulator' && (
        <div className="mt-3.5 space-y-3.5 stagger-3">
          {/* Historical Preset Picker */}
          <div className="flex flex-wrap gap-1.5">
            {HISTORICAL_QUAKES.map((q) => {
              const selected = simPresetId === q.id;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => onSelectPreset(q)}
                  className={`px-2.5 py-1.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                    selected
                      ? 'bg-[#FF5A1F] border-[#FF5A1F] text-white'
                      : 'bg-white/6 border-white/14 text-[#D6E3E2] hover:bg-white/12'
                  }`}
                >
                  {q.year} {q.region} · M{q.magnitude}
                </button>
              );
            })}
          </div>

          {/* Custom Parameter Sliders */}
          <div className="grid grid-cols-3 gap-3 text-[11px]">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-[#9CB7BA]">Magnitude</span>
                <span className="font-mono tabular-nums text-white">{simMag.toFixed(1)}</span>
              </div>
              <input
                type="range"
                min={1.0}
                max={9.5}
                step={0.1}
                value={simMag}
                onChange={(e) => onChangeSimMag(Number(e.target.value))}
                className="sit-slider sit-slider-dark"
              />
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-[#9CB7BA]">Duration</span>
                <span className="font-mono tabular-nums text-white">{simDur}s</span>
              </div>
              <input
                type="range"
                min={3}
                max={40}
                step={1}
                value={simDur}
                onChange={(e) => onChangeSimDur(Number(e.target.value))}
                className="sit-slider sit-slider-dark"
              />
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-[#9CB7BA]">Frequency</span>
                <span className="font-mono tabular-nums text-white">{simFreq.toFixed(1)} Hz</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={10}
                step={0.1}
                value={simFreq}
                onChange={(e) => onChangeSimFreq(Number(e.target.value))}
                className="sit-slider sit-slider-dark"
              />
            </div>
          </div>

          {/* Live Synthetic Waveform */}
          <LiveWaveformChart
            mode="simulator"
            simActive={simActive}
            simPga={simPga}
            simFreqHz={simFreq}
            simDurationSec={simDur}
            simStartTime={simStartTime}
            dark={true}
            height={92}
          />

          {/* Compact Readouts */}
          <div className="grid grid-cols-3 gap-2 text-center bg-white/5 border border-white/10 rounded-xl p-2.5">
            <div>
              <div className="text-[10px] text-[#9CB7BA]">Est. PGA</div>
              <div className="font-mono font-semibold text-sm text-white tabular-nums">
                {simPga.toFixed(3)} g
              </div>
            </div>
            <div className="border-x border-white/10">
              <div className="text-[10px] text-[#9CB7BA]">Intensity</div>
              <div className="font-display font-bold text-sm text-[#FF6F3B] tabular-nums">
                MMI {simMmiInfo.roman} · {simMmiInfo.label}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#9CB7BA]">Class</div>
              <div className="font-display font-semibold text-sm text-white">
                {simDamage.cls}
              </div>
            </div>
          </div>

          {/* Precaution Alert Preview */}
          <div className="flex items-start gap-2.5 text-[11.5px] rounded-lg bg-[#FF5A1F]/16 border border-[#FF5A1F]/35 px-3 py-2 text-[#FFE8DE]">
            <AlertTriangle className="w-4 h-4 text-[#FF6F3B] shrink-0 mt-0.5" />
            <span>
              <strong>{simDamage.effect}.</strong> {simMmiInfo.alertText}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            {!simActive ? (
              <button
                type="button"
                onClick={onTriggerSim}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FF5A1F] hover:bg-[#E84D15] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Trigger quake
              </button>
            ) : (
              <button
                type="button"
                onClick={onStopSim}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white/15 hover:bg-white/22 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Square className="w-3 h-3 fill-current" />
                Stop simulation
              </button>
            )}
            <span className="text-[10px] text-[#9CB7BA] font-mono">
              (8) 0.015·10^0.5(M−4) · (9) μ=0.4T, σ=0.25T
            </span>
          </div>
          <p className="text-[10.5px] text-[#9CB7BA] leading-snug border-t border-white/10 pt-2">
            Math note: at <span className="font-mono text-[#E6F0F0]">M6.0, T=15s, f=2Hz</span>, envelope peaks at <span className="font-mono">t=6s</span> where <span className="font-mono">sin(24π)=0</span>; largest swings hit ±0.150g at <span className="font-mono">5.875s / 6.125s</span>.
          </p>
        </div>
      )}

      {/* --- 11: SIT ADMINISTRATION BUILDING 3D DIGITAL TWIN & RC SEISMIC SIM --- */}
      {slide.archetype === 'admin-sim' && (
        <div className="mt-3.5 space-y-3.5 stagger-3">
          {/* Camera Angles */}
          <div>
            <div className="text-[10.5px] font-medium text-[#9CB7BA] mb-1.5">Camera viewpoint</div>
            <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-white/8">
              {(Object.keys(ADMIN_CAMERA_ANGLES) as AdminCameraAngle[]).map((key) => {
                const active = adminAngle === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onChangeAdminAngle(key)}
                    className={`px-2 py-1.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap truncate ${
                      active
                        ? 'bg-[#FF5A1F] text-white'
                        : 'text-[#C8D9DB] hover:text-white hover:bg-white/8'
                    }`}
                  >
                    {ADMIN_CAMERA_ANGLES[key].label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Lighting & Structural X-Ray Controls */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-white/8 flex-1">
              <button
                type="button"
                onClick={() => onChangeAdminMood('night')}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  adminMood === 'night'
                    ? 'bg-[#1D4E56] text-white'
                    : 'text-[#B5CBCD] hover:text-white'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                Night
              </button>
              <button
                type="button"
                onClick={() => onChangeAdminMood('sunset')}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  adminMood === 'sunset'
                    ? 'bg-[#FF5A1F] text-white'
                    : 'text-[#B5CBCD] hover:text-white'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                Sunset
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleAdminXray}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                adminXray
                  ? 'bg-[#FF5A1F] border-[#FF5A1F] text-white'
                  : 'bg-white/8 border-white/14 text-[#E6F0F0] hover:bg-white/14'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              RC X-Ray
            </button>
          </div>

          {/* Quake Trigger Presets */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10.5px] font-medium text-[#9CB7BA]">
                Simulate earthquake on concrete frame
              </span>
              {adminQuakeActive && (
                <button
                  type="button"
                  onClick={onStopAdminQuake}
                  className="inline-flex items-center gap-1 text-[10.5px] text-[#FF7A47] hover:text-white font-medium cursor-pointer"
                >
                  <Square className="w-2.5 h-2.5 fill-current" />
                  Stop
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {(
                [
                  ['light', 'Light', '0.08 g'],
                  ['moderate', 'Moderate', '0.25 g'],
                  ['strong', 'Strong', '0.55 g'],
                  ['extreme', 'Severe', '0.95 g'],
                ] as const
              ).map(([id, label, g]) => {
                const active = adminQuakeActive && adminQuakePreset === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onTriggerAdminQuake(id)}
                    className={`px-2 py-2 rounded-lg border text-center transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#FF5A1F] border-[#FF5A1F] text-white'
                        : 'bg-white/6 border-white/14 text-[#E6F0F0] hover:bg-white/14'
                    }`}
                  >
                    <div className="text-[11px] font-semibold leading-none">{label}</div>
                    <div className="font-mono text-[10px] opacity-80 mt-1 tabular-nums">{g}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Structural Modal Readouts */}
          <div className="grid grid-cols-3 gap-2 text-center bg-white/5 border border-white/10 rounded-xl p-2.5">
            <div>
              <div className="text-[10px] text-[#9CB7BA]">Ground Accel</div>
              <div className="font-mono font-semibold text-sm text-white tabular-nums">
                {adminTelemetry.groundAccelG.toFixed(3)} g
              </div>
            </div>
            <div className="border-x border-white/10">
              <div className="text-[10px] text-[#9CB7BA]">Roof Drift</div>
              <div className="font-mono font-semibold text-sm text-[#FF6F3B] tabular-nums">
                {adminTelemetry.roofDriftCm.toFixed(1)} cm
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#9CB7BA]">Drift Ratio</div>
              <div className="font-mono font-semibold text-sm text-white tabular-nums">
                {adminTelemetry.driftPercent.toFixed(2)}%
              </div>
            </div>
          </div>

          <div
            className={`rounded-lg px-3 py-2 border text-[11.5px] leading-snug ${
              adminTelemetry.severity === 'critical'
                ? 'bg-[#FF3D1A]/20 border-[#FF3D1A]/50 text-[#FFE2DA]'
                : adminTelemetry.severity === 'high'
                ? 'bg-[#FF8C1A]/18 border-[#FF8C1A]/40 text-[#FFF0D8]'
                : 'bg-white/6 border-white/12 text-[#D6E3E2]'
            }`}
          >
            <strong>{adminTelemetry.statusLabel}.</strong> Standard monolithic reinforced concrete (T₁ ≈ 0.55 s, ζ = 5%, code life-safety drift ≈ 1.5%).
          </div>
        </div>
      )}

      {/* --- 12: SUMMARY, LIMITS & REFERENCES --- */}
      {slide.archetype === 'summary' && (
        <div className="mt-3.5 space-y-3.5 stagger-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl bg-[#EDF3F2] border border-[#082A30]/10 p-3.5">
              <div className="text-xs font-bold text-[#082A30] mb-1.5">Honest limitations</div>
              <ul className="space-y-1 text-[11.5px] text-[#2C4B50] leading-snug">
                <li>• No reference calibration instrument used</li>
                <li>• Vertical channel dominated flat-chair test</li>
                <li>• High-pass filter weakens motion &lt; 2 Hz</li>
                <li>• Single phone cannot locate or size quakes</li>
              </ul>
            </div>
            <div className="rounded-xl bg-[#F4F7F7] border border-[#082A30]/10 p-3.5">
              <div className="text-xs font-bold text-[#082A30] mb-1.5">Future work</div>
              <ul className="space-y-1 text-[11.5px] text-[#2C4B50] leading-snug">
                <li>• Rigid mounting &amp; all 3 axes recorded</li>
                <li>• Calibrated vibration source comparison</li>
                <li>• Train &amp; validate classifier on real data</li>
                <li>• Crowdsource network (like MyShake)</li>
              </ul>
            </div>
          </div>

          <div className="rounded-xl bg-[#082A30] text-[#E6F0F0] p-3 text-[11.5px] leading-relaxed flex items-start gap-2.5">
            <SitAstroidIcon size={12} />
            <span>
              <strong>Conclusion:</strong> Classical mechanics (inertia, gravity separation, log₁₀ scaling, and wave envelopes) lets a phone detect deliberate vibration and estimate intensity clearly—while absolute accuracy requires further calibrated testing.
            </span>
          </div>

          <div className="border-t border-[#082A30]/10 pt-2.5">
            <div className="text-[10.5px] font-semibold text-[#082A30] mb-1">Key references</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-0.5 text-[10.5px] text-[#4B6B71]">
              {REFERENCES_SHORT.map((ref) => (
                <div key={ref} className="truncate">• {ref}</div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* --- 13: CLOSING, ADVISOR & 10-MEMBER TEAM ROSTER --- */}
      {slide.archetype === 'closing' && (
        <div className="mt-4 space-y-5 stagger-2">
          <p className="text-[#B5CBCD] text-sm">
            Course Advisor: <strong className="text-white">{COURSE_ADVISOR}</strong> · Department of Physics · {REPORT_DATE}
          </p>

          <div className="border-t border-white/14 pt-4">
            <div className="text-[11px] font-semibold tracking-[0.06em] text-[#FF7A47] mb-3">
              Group Members · Shaggar Institute of Technology
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-1.5 text-[12px]">
              {TEAM_MEMBERS.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-2 border-b border-white/8 pb-1"
                >
                  <span className="text-[#F2F6F6] truncate">{m.name}</span>
                  <span className="font-mono text-[10.5px] text-[#9CB7BA] tabular-nums shrink-0">
                    {m.id}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-[#9CB7BA]">
            <span>Excellence in Science and Technology</span>
            <button
              type="button"
              onClick={() => onJumpToSlide(0)}
              className="text-[#FF7A47] hover:text-white font-medium transition-colors cursor-pointer"
            >
              Restart deck
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
