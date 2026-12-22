import React, { useEffect, useRef } from 'react';
import { synthesizeSeismicSample } from '../utils/seismic';

interface LiveWaveformChartProps {
  mode: 'gravity' | 'simulator';
  filterView?: 'raw' | 'gravity' | 'isolated';
  simActive?: boolean;
  simPga?: number;
  simFreqHz?: number;
  simDurationSec?: number;
  simStartTime?: number;
  dark?: boolean;
  height?: number;
}

/**
 * High-DPI HTML5 2D canvas oscilloscope displaying real-time waveforms
 * for the Gravity Removal demo (Slide 07) and Earthquake Simulator (Slide 10).
 */
export const LiveWaveformChart: React.FC<LiveWaveformChartProps> = ({
  mode,
  filterView = 'isolated',
  simActive = false,
  simPga = 0.5,
  simFreqHz = 2.4,
  simDurationSec = 18,
  simStartTime = 0,
  dark = true,
  height = 128,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(200, Math.round(rect.width));
      const h = Math.round(height);
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Background
      ctx.fillStyle = dark ? '#0A2228' : '#EDF3F2';
      ctx.fillRect(0, 0, w, h);

      // Subtle center & quarter gridlines
      ctx.strokeStyle = dark ? 'rgba(255,255,255,0.08)' : 'rgba(8,42,48,0.1)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) {
        const y = (h / 4) * i;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      const now = performance.now();
      const t = (now - start) / 1000;
      const midY = h / 2;

      if (mode === 'gravity') {
        // Draw gravity estimate line (slow curve)
        if (filterView !== 'isolated') {
          ctx.strokeStyle = dark ? 'rgba(214,227,226,0.65)' : 'rgba(8,42,48,0.45)';
          ctx.lineWidth = 2;
          ctx.setLineDash(filterView === 'raw' ? [5, 4] : []);
          ctx.beginPath();
          for (let px = 0; px <= w; px += 3) {
            const u = px / w;
            const gVal = Math.sin(u * 4.5 - t * 1.1) * 0.42;
            const y = midY + gVal * (h * 0.38);
            if (px === 0) ctx.moveTo(px, y);
            else ctx.lineTo(px, y);
          }
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Draw raw or isolated signal
        if (filterView !== 'gravity') {
          ctx.strokeStyle = '#FF5A1F';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          for (let px = 0; px <= w; px += 2) {
            const u = px / w;
            const slowG = filterView === 'raw' ? Math.sin(u * 4.5 - t * 1.1) * 0.42 : 0;
            const fastS =
              (Math.sin(u * 38 - t * 10.5) * 0.65 +
                Math.sin(u * 67 - t * 16.0) * 0.35) *
              0.28;
            const y = midY + (slowG + fastS) * (h * 0.44);
            if (px === 0) ctx.moveTo(px, y);
            else ctx.lineTo(px, y);
          }
          ctx.stroke();
        }
      } else {
        // Simulator Gaussian-enveloped trace
        const scaleG = Math.max(0.15, simPga);
        const playCursor = simActive
          ? Math.min(1, Math.max(0, (now - simStartTime) / 1000 / simDurationSec))
          : 0;

        // Full preview envelope in subtle tint
        ctx.strokeStyle = dark ? 'rgba(255,255,255,0.22)' : 'rgba(8,42,48,0.2)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let px = 0; px <= w; px += 2) {
          const ts = (px / w) * simDurationSec;
          const val = synthesizeSeismicSample(ts, simDurationSec, simPga, simFreqHz, 0.4);
          const y = midY - (val / scaleG) * (h * 0.41);
          if (px === 0) ctx.moveTo(px, y);
          else ctx.lineTo(px, y);
        }
        ctx.stroke();

        // Active orange traced portion
        const maxPx = simActive ? Math.round(playCursor * w) : w;
        ctx.strokeStyle = '#FF5A1F';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let px = 0; px <= maxPx; px += 2) {
          const ts = (px / w) * simDurationSec;
          const val = synthesizeSeismicSample(ts, simDurationSec, simPga, simFreqHz, 0.4);
          const y = midY - (val / scaleG) * (h * 0.41);
          if (px === 0) ctx.moveTo(px, y);
          else ctx.lineTo(px, y);
        }
        ctx.stroke();

        // Playhead line when active
        if (simActive) {
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(maxPx, 0);
          ctx.lineTo(maxPx, h);
          ctx.stroke();
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [mode, filterView, simActive, simPga, simFreqHz, simDurationSec, simStartTime, dark, height]);

  return (
    <canvas
      ref={canvasRef}
      style={{ height: `${height}px` }}
      className={`w-full block rounded-lg border ${
        dark ? 'border-white/12' : 'border-[#082A30]/15'
      }`}
    />
  );
};
