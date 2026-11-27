import React, { useEffect, useRef, useState } from 'react';
import WaveSurfer from 'wavesurfer.js';
import { useProjectStore } from '../stores/projectStore';
import { ZoomIn, ZoomOut, Volume2, Move, Clock } from 'lucide-react';

export default function WaveformTimeline() {
  const { currentProject, subtitles, currentTime, setCurrentTime, isPlaying, setIsPlaying, duration } = useProjectStore();
  const waveformContainerRef = useRef(null);
  const wavesurferRef = useRef(null);
  const [zoomLevel, setZoomLevel] = useState(25);
  const [isReady, setIsReady] = useState(false);

  // Initialize WaveSurfer
  useEffect(() => {
    if (!waveformContainerRef.current || !currentProject?.audio_path) return;

    // Clean previous instance
    if (wavesurferRef.current) {
      wavesurferRef.current.destroy();
    }

    const ws = WaveSurfer.create({
      container: waveformContainerRef.current,
      waveColor: '#4f46e5',
      progressColor: '#818cf8',
      cursorColor: '#f43f5e',
      cursorWidth: 2,
      height: 64,
      barWidth: 2,
      barGap: 1,
      barRadius: 2,
      normalize: true,
      minPxPerSec: zoomLevel,
      autoCenter: true,
      url: currentProject.audio_path,
    });

    ws.on('ready', () => {
      setIsReady(true);
    });

    ws.on('interaction', (newTime) => {
      setCurrentTime(newTime);
    });

    wavesurferRef.current = ws;

    return () => {
      ws.destroy();
    };
  }, [currentProject?.audio_path]);

  // Sync zoom level
  useEffect(() => {
    if (wavesurferRef.current && isReady) {
      wavesurferRef.current.zoom(zoomLevel);
    }
  }, [zoomLevel, isReady]);

  // Sync currentTime cursor
  useEffect(() => {
    if (wavesurferRef.current && isReady) {
      const wsTime = wavesurferRef.current.getCurrentTime();
      if (Math.abs(wsTime - currentTime) > 0.2) {
        wavesurferRef.current.setTime(currentTime);
      }
    }
  }, [currentTime, isReady]);

  // Format seconds to timecode
  const formatSec = (s) => {
    const mins = Math.floor(s / 60);
    const secs = Math.floor(s % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="bg-editor-panel rounded-2xl border border-editor-border p-3 shadow-xl flex flex-col space-y-2">
      {/* Top Header: Info & Zoom Controls */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center space-x-2 text-xs font-medium text-slate-300">
          <Clock className="w-3.5 h-3.5 text-indigo-400" />
          <span>Timeline & Audio Waveform</span>
          <span className="text-[11px] text-slate-500 font-mono">
            {formatSec(currentTime)} / {formatSec(duration)}
          </span>
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Zoom</span>
          <button
            onClick={() => setZoomLevel((z) => Math.max(10, z - 10))}
            className="p-1 rounded bg-editor-surface hover:bg-slate-700 text-slate-300 transition-colors"
            title="Zoom out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-[11px] font-mono text-slate-400 w-8 text-center">{zoomLevel}x</span>
          <button
            onClick={() => setZoomLevel((z) => Math.min(100, z + 10))}
            className="p-1 rounded bg-editor-surface hover:bg-slate-700 text-slate-300 transition-colors"
            title="Zoom in"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Waveform Container */}
      <div className="relative w-full bg-editor-surface/80 rounded-xl p-2 border border-editor-border/60 overflow-x-auto overflow-y-hidden">
        {/* Waveform Canvas */}
        <div ref={waveformContainerRef} className="cursor-pointer" />

        {/* Subtitle Markers Lane */}
        {subtitles.length > 0 && duration > 0 && (
          <div className="relative h-6 mt-1 w-full bg-editor-surface border-t border-editor-border/40 overflow-hidden rounded">
            {subtitles.map((sub) => {
              const leftPercent = (sub.start_time / duration) * 100;
              const widthPercent = Math.max(0.5, ((sub.end_time - sub.start_time) / duration) * 100);
              const isActive = currentTime >= sub.start_time && currentTime <= sub.end_time;

              return (
                <div
                  key={sub.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    setCurrentTime(sub.start_time);
                  }}
                  className={`absolute top-0.5 bottom-0.5 rounded px-1 text-[9px] truncate font-medium cursor-pointer transition-all border ${
                    isActive
                      ? 'bg-indigo-600/60 border-indigo-400 text-white z-10'
                      : 'bg-purple-950/40 border-purple-800/50 text-purple-200 hover:bg-purple-800/40'
                  }`}
                  style={{
                    left: `${leftPercent}%`,
                    width: `${widthPercent}%`,
                  }}
                  title={`[${sub.start_time.toFixed(1)}s - ${sub.end_time.toFixed(1)}s] ${sub.translated_text || sub.original_text}`}
                >
                  {sub.translated_text || sub.original_text}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
