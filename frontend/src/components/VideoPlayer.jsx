import React, { useRef, useEffect, useState } from 'react';
import { useProjectStore } from '../stores/projectStore';
import { 
  Play, Pause, Volume2, VolumeX, Maximize, RotateCcw, 
  RotateCw, FastForward, Eye, Settings2, Subtitles as SubtitlesIcon 
} from 'lucide-react';

export default function VideoPlayer() {
  const {
    currentProject,
    subtitles,
    currentTime,
    setCurrentTime,
    duration,
    setDuration,
    isPlaying,
    setIsPlaying,
    playbackSpeed,
    setPlaybackSpeed,
    volume,
    setVolume,
    isMuted,
    setIsMuted,
    subtitleStyle,
    setSubtitleStyle,
  } = useProjectStore();

  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const [activeSub, setActiveSub] = useState(null);
  const [showStyleControls, setShowStyleControls] = useState(false);

  // Sync video time with Zustand store
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (Math.abs(video.currentTime - currentTime) > 0.3) {
      video.currentTime = currentTime;
    }
  }, [currentTime]);

  // Sync play/pause state
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (isPlaying && video.paused) {
      video.play().catch(() => setIsPlaying(false));
    } else if (!isPlaying && !video.paused) {
      video.pause();
    }
  }, [isPlaying]);

  // Sync playback rate
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackSpeed;
    }
  }, [playbackSpeed]);

  // Sync volume and mute
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = volume;
      videoRef.current.muted = isMuted;
    }
  }, [volume, isMuted]);

  // Find active subtitle for current time
  useEffect(() => {
    const active = subtitles.find(
      (s) => currentTime >= s.start_time && currentTime <= s.end_time
    );
    setActiveSub(active || null);
  }, [currentTime, subtitles]);

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
    }
  };

  const togglePlay = () => {
    setIsPlaying(!isPlaying);
  };

  const handleSeek = (e) => {
    const newTime = parseFloat(e.target.value);
    setCurrentTime(newTime);
    if (videoRef.current) {
      videoRef.current.currentTime = newTime;
    }
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      containerRef.current.requestFullscreen();
    }
  };

  const formatTimecode = (sec) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    const ms = Math.floor((sec % 1) * 10);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}.${ms}`;
  };

  // Subtitle text to render based on display mode
  const getSubtitleDisplay = () => {
    if (!activeSub || !subtitleStyle.showSubtitles) return null;

    if (subtitleStyle.displayMode === 'dual') {
      return (
        <div className="text-center space-y-1">
          {activeSub.original_text && (
            <div className="text-sm text-slate-300 font-sans">
              {activeSub.original_text}
            </div>
          )}
          {activeSub.translated_text && (
            <div className="font-khmer text-indigo-300 font-medium">
              {activeSub.translated_text}
            </div>
          )}
        </div>
      );
    }

    if (subtitleStyle.displayMode === 'original') {
      return activeSub.original_text;
    }

    // Default: translated
    return activeSub.translated_text || activeSub.original_text;
  };

  return (
    <div
      ref={containerRef}
      className="relative flex flex-col bg-editor-panel rounded-2xl border border-editor-border overflow-hidden shadow-2xl group"
    >
      {/* Video Screen Area */}
      <div className="relative aspect-video w-full bg-black flex items-center justify-center overflow-hidden">
        {currentProject?.video_path ? (
          <video
            ref={videoRef}
            src={currentProject.video_path}
            onTimeUpdate={handleTimeUpdate}
            onLoadedMetadata={handleLoadedMetadata}
            onEnded={() => setIsPlaying(false)}
            onClick={togglePlay}
            className="w-full h-full object-contain cursor-pointer"
          />
        ) : (
          <div className="flex flex-col items-center justify-center p-8 text-center text-slate-500">
            <SubtitlesIcon className="w-12 h-12 text-slate-600 mb-3" />
            <p className="text-sm font-medium text-slate-300">No Video Loaded</p>
            <p className="text-xs text-slate-500 mt-1">Import a video to preview subtitles & waveform</p>
          </div>
        )}

        {/* Subtitle Overlay */}
        {activeSub && subtitleStyle.showSubtitles && (
          <div
            className={`absolute left-0 right-0 px-6 z-10 flex justify-center pointer-events-none transition-all ${
              subtitleStyle.position === 'top'
                ? 'top-6'
                : subtitleStyle.position === 'middle'
                ? 'top-1/2 -translate-y-1/2'
                : 'bottom-6'
            }`}
          >
            <div
              className={`subtitle-overlay-box px-4 py-2 rounded-lg max-w-4xl text-center leading-relaxed font-khmer font-semibold tracking-wide ${
                subtitleStyle.backgroundBox ? 'bg-black/75 backdrop-blur-xs' : ''
              }`}
              style={{
                fontSize: `${subtitleStyle.fontSize}px`,
                color: subtitleStyle.color,
                WebkitTextStroke: `${subtitleStyle.outlineWidth}px ${subtitleStyle.outlineColor}`,
              }}
            >
              {getSubtitleDisplay()}
            </div>
          </div>
        )}
      </div>

      {/* Playback Controls Toolbar */}
      <div className="p-3 bg-editor-surface/95 border-t border-editor-border flex flex-col space-y-2">
        {/* Scrubber Bar */}
        <div className="flex items-center space-x-3">
          <span className="text-[11px] font-mono text-slate-400 w-14 text-right">
            {formatTimecode(currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={duration || 1}
            step={0.05}
            value={currentTime}
            onChange={handleSeek}
            className="flex-1 h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
          />
          <span className="text-[11px] font-mono text-slate-500 w-14">
            {formatTimecode(duration)}
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between">
          {/* Left: Play/Pause, Rewind, Forward */}
          <div className="flex items-center space-x-1.5">
            <button
              onClick={() => setCurrentTime(Math.max(0, currentTime - 5))}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-editor-panel transition-colors"
              title="Rewind 5s"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              onClick={togglePlay}
              className="p-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/30 transition-all active:scale-95"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-white" />}
            </button>

            <button
              onClick={() => setCurrentTime(Math.min(duration, currentTime + 5))}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-editor-panel transition-colors"
              title="Forward 5s"
            >
              <RotateCw className="w-4 h-4" />
            </button>

            {/* Volume */}
            <div className="flex items-center space-x-1 ml-2">
              <button
                onClick={() => setIsMuted(!isMuted)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-editor-panel transition-colors"
              >
                {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={(e) => {
                  setVolume(parseFloat(e.target.value));
                  if (isMuted) setIsMuted(false);
                }}
                className="w-16 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500 hidden sm:inline"
              />
            </div>
          </div>

          {/* Right: Speed, Subtitle Styling Toggle, Fullscreen */}
          <div className="flex items-center space-x-2">
            {/* Speed Selector */}
            <select
              value={playbackSpeed}
              onChange={(e) => setPlaybackSpeed(parseFloat(e.target.value))}
              className="bg-editor-panel border border-editor-border text-[11px] font-medium text-slate-300 rounded px-2 py-1 focus:outline-none"
            >
              <option value={0.5}>0.5x</option>
              <option value={0.75}>0.75x</option>
              <option value={1.0}>1.0x</option>
              <option value={1.25}>1.25x</option>
              <option value={1.5}>1.5x</option>
              <option value={2.0}>2.0x</option>
            </select>

            {/* Subtitle Style Options Toggle */}
            <button
              onClick={() => setShowStyleControls(!showStyleControls)}
              className={`p-1.5 rounded-lg border transition-all text-xs flex items-center space-x-1 ${
                showStyleControls
                  ? 'bg-indigo-600/20 border-indigo-500/40 text-indigo-300'
                  : 'border-editor-border text-slate-400 hover:text-white hover:bg-editor-panel'
              }`}
              title="Subtitle Styling"
            >
              <Settings2 className="w-4 h-4" />
              <span className="hidden md:inline">Subtitle Style</span>
            </button>

            {/* Fullscreen */}
            <button
              onClick={toggleFullscreen}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-editor-panel transition-colors"
            >
              <Maximize className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Subtitle Styling Drawer */}
        {showStyleControls && (
          <div className="pt-2 border-t border-editor-border grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-editor-panel/50 p-3 rounded-xl animate-fade-in">
            {/* Font Size */}
            <div>
              <label className="text-[10px] text-slate-400 block mb-1">Font Size: {subtitleStyle.fontSize}px</label>
              <input
                type="range"
                min={16}
                max={44}
                value={subtitleStyle.fontSize}
                onChange={(e) => setSubtitleStyle({ fontSize: parseInt(e.target.value) })}
                className="w-full h-1 bg-slate-800 rounded accent-indigo-500"
              />
            </div>

            {/* Position */}
            <div>
              <label className="text-[10px] text-slate-400 block mb-1">Position</label>
              <select
                value={subtitleStyle.position}
                onChange={(e) => setSubtitleStyle({ position: e.target.value })}
                className="w-full bg-editor-panel border border-editor-border rounded px-2 py-1 text-slate-300 text-xs"
              >
                <option value="bottom">Bottom</option>
                <option value="middle">Middle</option>
                <option value="top">Top</option>
              </select>
            </div>

            {/* Mode */}
            <div>
              <label className="text-[10px] text-slate-400 block mb-1">Display Mode</label>
              <select
                value={subtitleStyle.displayMode}
                onChange={(e) => setSubtitleStyle({ displayMode: e.target.value })}
                className="w-full bg-editor-panel border border-editor-border rounded px-2 py-1 text-slate-300 text-xs"
              >
                <option value="translated">Translated (Khmer/Target)</option>
                <option value="original">Original Subtitle</option>
                <option value="dual">Dual (Original + Translated)</option>
              </select>
            </div>

            {/* Toggle Background Box */}
            <div className="flex items-center space-x-2 pt-4">
              <input
                type="checkbox"
                id="bgBox"
                checked={subtitleStyle.backgroundBox}
                onChange={(e) => setSubtitleStyle({ backgroundBox: e.target.checked })}
                className="rounded border-slate-700 text-indigo-600 focus:ring-0"
              />
              <label htmlFor="bgBox" className="text-slate-300 text-xs cursor-pointer">
                Dark Text Box
              </label>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
