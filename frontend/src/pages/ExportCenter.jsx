import React, { useState } from 'react';
import { useProjectStore } from '../stores/projectStore';
import { projectApi } from '../services/api';
import { toast } from '../stores/toastStore';
import { 
  Download, Film, FileText, Music, Sparkles, 
  Check, CheckCircle2, Sliders, Type 
} from 'lucide-react';

export default function ExportCenter() {
  const { currentProject, subtitles, pollJob } = useProjectStore();
  const [resolution, setResolution] = useState('1080p');
  const [fontFamily, setFontFamily] = useState('Kantumruy Pro');
  const [fontSize, setFontSize] = useState(26);
  const [fontColor, setFontColor] = useState('&H00FFFFFF');
  const [outlineColor, setOutlineColor] = useState('&H00000000');
  const [outlineWidth, setOutlineWidth] = useState(2);
  const [verticalPos, setVerticalPos] = useState('bottom');
  const [subLang, setSubLang] = useState('translated');
  const [isRendering, setIsRendering] = useState(false);
  const [renderedDownloadUrl, setRenderedDownloadUrl] = useState('');

  const handleRenderVideo = async () => {
    if (!currentProject || !currentProject.video_path) {
      toast.warning('Please import a video first.');
      return;
    }
    if (subtitles.length === 0) {
      toast.warning('Please generate subtitles first before burning into video.');
      return;
    }
    try {
      setIsRendering(true);
      setRenderedDownloadUrl('');

      const res = await projectApi.renderVideo(currentProject.id, {
        burn_subtitles: true,
        resolution,
        subtitle_language: subLang,
        font_family: fontFamily,
        font_size: fontSize,
        font_color: fontColor,
        outline_color: outlineColor,
        outline_width: outlineWidth,
        vertical_position: verticalPos,
      });

      pollJob(res.data.job_id, (job) => {
        setIsRendering(false);
        try {
          const resultData = JSON.parse(job.result_data);
          if (resultData.download_url) {
            setRenderedDownloadUrl(resultData.download_url);
            toast.success('Burned video ready for download!');
          }
        } catch (e) {}
      });
    } catch (err) {
      setIsRendering(false);
      toast.error(err.response?.data?.detail || 'Failed to start video rendering');
    }
  };

  const handleDownloadSubtitles = (fmt) => {
    if (!currentProject) return;
    window.open(`/api/projects/${currentProject.id}/export-subtitles?format=${fmt}&language_field=${subLang}`, '_blank');
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-fade-in pb-12">
      {/* Header */}
      <div className="bg-editor-panel rounded-2xl border border-editor-border p-5 shadow-xl space-y-1">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
            <Download className="w-4 h-4" />
          </div>
          <h1 className="text-lg font-bold text-white">Export Center</h1>
        </div>
        <p className="text-xs text-slate-400">
          Render hardcoded subtitle videos, download subtitle files (SRT, VTT, ASS), audio tracks, and recap text.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Video Render Settings (6 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-editor-panel rounded-2xl border border-editor-border p-6 shadow-xl space-y-5">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-2">
              <Film className="w-4 h-4 text-indigo-400" />
              <span>Video Export with Burn-in Subtitles</span>
            </h3>

            {/* Resolution & Language */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-[10px] text-slate-400 block mb-1">Export Resolution</label>
                <select
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value)}
                  className="w-full bg-editor-surface border border-editor-border rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="original">Original ({currentProject?.resolution || '1080p'})</option>
                  <option value="720p">720p HD</option>
                  <option value="1080p">1080p Full HD</option>
                  <option value="4k">4K Ultra HD</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] text-slate-400 block mb-1">Subtitle Track</label>
                <select
                  value={subLang}
                  onChange={(e) => setSubLang(e.target.value)}
                  className="w-full bg-editor-surface border border-editor-border rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="translated">Translated (Khmer Subtitles)</option>
                  <option value="original">Original Subtitles</option>
                </select>
              </div>
            </div>

            {/* Font Family & Size */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-[10px] text-slate-400 block mb-1">Subtitle Font</label>
                <select
                  value={fontFamily}
                  onChange={(e) => setFontFamily(e.target.value)}
                  className="w-full bg-editor-surface border border-editor-border rounded-xl px-3 py-2 text-white font-khmer focus:outline-none focus:border-indigo-500"
                >
                  <option value="Kantumruy Pro">Kantumruy Pro (Recommended Khmer)</option>
                  <option value="Battambang">Battambang</option>
                  <option value="Arial">Arial</option>
                  <option value="Inter">Inter</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] text-slate-400 block mb-1">Font Size: {fontSize}px</label>
                <input
                  type="range"
                  min={16}
                  max={48}
                  value={fontSize}
                  onChange={(e) => setFontSize(parseInt(e.target.value))}
                  className="w-full h-1.5 bg-slate-800 rounded accent-indigo-500 mt-2"
                />
              </div>
            </div>

            {/* Position */}
            <div>
              <label className="text-[10px] text-slate-400 block mb-1">Vertical Position</label>
              <select
                value={verticalPos}
                onChange={(e) => setVerticalPos(e.target.value)}
                className="w-full bg-editor-surface border border-editor-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="bottom">Bottom (Standard Film)</option>
                <option value="top">Top</option>
                <option value="middle">Middle</option>
              </select>
            </div>

            {/* Action Render Button */}
            <button
              onClick={handleRenderVideo}
              disabled={isRendering}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:opacity-50 text-white text-xs font-semibold shadow-lg shadow-indigo-600/30 transition-all flex items-center justify-center space-x-2"
            >
              <Film className="w-4 h-4" />
              <span>{isRendering ? 'Rendering Subtitle Burn-in...' : 'Render MP4 Video Now'}</span>
            </button>

            {renderedDownloadUrl && (
              <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/40 flex items-center justify-between animate-fade-in">
                <div className="flex items-center space-x-2 text-xs text-emerald-300 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Rendered video is ready!</span>
                </div>
                <a
                  href={renderedDownloadUrl}
                  download
                  className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow"
                >
                  Download Video (MP4)
                </a>
              </div>
            )}
          </div>
        </div>

        {/* Right: Quick Subtitle & Audio Exports (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Subtitles Download Card */}
          <div className="bg-editor-panel rounded-2xl border border-editor-border p-6 shadow-xl space-y-4">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-2">
              <FileText className="w-4 h-4 text-cyan-400" />
              <span>Export Subtitle Files</span>
            </h3>

            <p className="text-xs text-slate-400">
              Download clean subtitle files for YouTube, Premiere Pro, or DaVinci Resolve:
            </p>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                onClick={() => handleDownloadSubtitles('srt')}
                className="p-3 rounded-xl bg-editor-surface hover:bg-slate-700 border border-editor-border text-slate-200 text-left font-semibold transition-all flex items-center justify-between"
              >
                <span>SRT Subtitle</span>
                <Download className="w-3.5 h-3.5 text-indigo-400" />
              </button>

              <button
                onClick={() => handleDownloadSubtitles('vtt')}
                className="p-3 rounded-xl bg-editor-surface hover:bg-slate-700 border border-editor-border text-slate-200 text-left font-semibold transition-all flex items-center justify-between"
              >
                <span>WebVTT</span>
                <Download className="w-3.5 h-3.5 text-purple-400" />
              </button>

              <button
                onClick={() => handleDownloadSubtitles('ass')}
                className="p-3 rounded-xl bg-editor-surface hover:bg-slate-700 border border-editor-border text-slate-200 text-left font-semibold transition-all flex items-center justify-between"
              >
                <span>ASS (Styled)</span>
                <Download className="w-3.5 h-3.5 text-cyan-400" />
              </button>

              <button
                onClick={() => handleDownloadSubtitles('txt')}
                className="p-3 rounded-xl bg-editor-surface hover:bg-slate-700 border border-editor-border text-slate-200 text-left font-semibold transition-all flex items-center justify-between"
              >
                <span>Plain TXT</span>
                <Download className="w-3.5 h-3.5 text-emerald-400" />
              </button>
            </div>
          </div>

          {/* Audio Download Card */}
          {currentProject?.audio_path && (
            <div className="bg-editor-panel rounded-2xl border border-editor-border p-6 shadow-xl space-y-4">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-2">
                <Music className="w-4 h-4 text-teal-400" />
                <span>Extracted Audio</span>
              </h3>

              <div className="flex items-center justify-between p-3 rounded-xl bg-editor-surface border border-editor-border">
                <span className="text-xs text-slate-300 font-mono">Original Audio (16kHz WAV)</span>
                <a
                  href={currentProject.audio_path}
                  download
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-teal-300 font-medium flex items-center space-x-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
