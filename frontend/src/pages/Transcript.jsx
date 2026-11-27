import React, { useState } from 'react';
import { useProjectStore } from '../stores/projectStore';
import { projectApi } from '../services/api';
import { toast } from '../stores/toastStore';
import { 
  FileText, Mic, Sparkles, Download, Play, 
  Search, RefreshCw, CheckCircle2, Clock 
} from 'lucide-react';

export default function Transcript() {
  const { currentProject, subtitles, updateSubtitleLocal, saveSubtitle, pollJob, loadProject } = useProjectStore();
  const [sourceLang, setSourceLang] = useState('auto');
  const [mode, setMode] = useState('balanced');
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleTranscribe = async () => {
    if (!currentProject || !currentProject.audio_path) {
      toast.warning('Please import a video first.');
      return;
    }
    try {
      setIsTranscribing(true);
      const res = await projectApi.transcribe(currentProject.id, sourceLang, mode);
      pollJob(res.data.job_id, () => {
        setIsTranscribing(false);
        loadProject(currentProject.id);
      });
    } catch (err) {
      setIsTranscribing(false);
      toast.error(err.response?.data?.detail || 'Failed to start transcription');
    }
  };

  const filteredSubtitles = subtitles.filter((s) =>
    s.original_text.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const exportTranscript = (fmt) => {
    if (!currentProject) return;
    window.open(`/api/projects/${currentProject.id}/export-subtitles?format=${fmt}&language_field=original`, '_blank');
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-fade-in pb-12">
      {/* Header Panel */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-editor-panel rounded-2xl border border-editor-border p-5 shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <FileText className="w-4 h-4" />
            </div>
            <h1 className="text-lg font-bold text-white">Speech-to-Text Transcription</h1>
          </div>
          <p className="text-xs text-slate-400">
            Extract timestamps, dialogue transcripts, and audio speech recognition from imported videos.
          </p>
        </div>

        {subtitles.length > 0 && (
          <div className="flex items-center space-x-2">
            <button
              onClick={() => exportTranscript('txt')}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-editor-surface hover:bg-slate-700 border border-editor-border text-slate-200 text-xs font-medium"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export TXT</span>
            </button>
            <button
              onClick={() => exportTranscript('srt')}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-editor-surface hover:bg-slate-700 border border-editor-border text-slate-200 text-xs font-medium"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export SRT</span>
            </button>
            <button
              onClick={() => exportTranscript('vtt')}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-editor-surface hover:bg-slate-700 border border-editor-border text-slate-200 text-xs font-medium"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export VTT</span>
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Engine Config & Controls (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-editor-panel rounded-2xl border border-editor-border p-5 shadow-xl space-y-4">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-1.5">
              <Mic className="w-3.5 h-3.5 text-cyan-400" />
              <span>Transcription Settings</span>
            </h3>

            {/* Language */}
            <div>
              <label className="text-xs text-slate-300 font-medium block mb-1">Spoken Language</label>
              <select
                value={sourceLang}
                onChange={(e) => setSourceLang(e.target.value)}
                className="w-full bg-editor-surface border border-editor-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 font-khmer"
              >
                <option value="auto">🌐 Auto Detect Language</option>
                <option value="km">ភាសាខ្មែរ (Khmer)</option>
                <option value="en">English</option>
                <option value="th">ไทย (Thai)</option>
                <option value="vi">Tiếng Việt (Vietnamese)</option>
                <option value="zh">Chinese</option>
                <option value="ja">Japanese</option>
                <option value="ko">Korean</option>
              </select>
            </div>

            {/* Mode */}
            <div>
              <label className="text-xs text-slate-300 font-medium block mb-1">Processing Mode</label>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  { id: 'fast', label: 'Fast Mode', desc: 'Fastest processing' },
                  { id: 'balanced', label: 'Balanced', desc: 'Default recommended' },
                  { id: 'high_accuracy', label: 'High Accuracy', desc: 'Deep model' },
                  { id: 'low_memory', label: 'Low Memory', desc: 'For low-spec PCs' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      mode === m.id
                        ? 'bg-cyan-600/20 border-cyan-500/50 text-cyan-200'
                        : 'bg-editor-surface border-editor-border text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <div className="font-semibold text-[11px]">{m.label}</div>
                    <div className="text-[9px] text-slate-500">{m.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Run Button */}
            <button
              onClick={handleTranscribe}
              disabled={isTranscribing}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 disabled:opacity-50 text-white text-xs font-semibold shadow-lg shadow-cyan-600/30 transition-all flex items-center justify-center space-x-2"
            >
              <Mic className="w-4 h-4" />
              <span>{isTranscribing ? 'Transcribing Audio...' : 'Start Transcription'}</span>
            </button>
          </div>
        </div>

        {/* Right: Transcript Segment List (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-editor-panel rounded-2xl border border-editor-border p-5 shadow-xl flex flex-col min-h-[500px]">
            {/* Search Filter */}
            <div className="relative mb-4">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search transcript dialogue..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-editor-surface border border-editor-border rounded-xl pl-9 pr-4 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            {/* Segment Rows */}
            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {filteredSubtitles.length === 0 ? (
                <div className="h-64 flex flex-col items-center justify-center text-slate-500 text-xs">
                  <FileText className="w-10 h-10 text-slate-600 mb-2" />
                  <span>No transcript segments available.</span>
                </div>
              ) : (
                filteredSubtitles.map((sub, i) => (
                  <div
                    key={sub.id}
                    className="p-3 rounded-xl bg-editor-surface/60 border border-editor-border/60 hover:border-cyan-500/40 space-y-1.5 transition-all"
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                      <span className="text-cyan-400 font-bold">#{i + 1}</span>
                      <span className="flex items-center space-x-1">
                        <Clock className="w-3 h-3 text-slate-500" />
                        <span>{sub.start_time.toFixed(2)}s – {sub.end_time.toFixed(2)}s</span>
                      </span>
                      <span className="text-slate-500">{sub.speaker}</span>
                    </div>

                    <input
                      type="text"
                      value={sub.original_text}
                      onChange={(e) => updateSubtitleLocal(sub.id, 'original_text', e.target.value)}
                      onBlur={() => saveSubtitle(sub.id, { original_text: sub.original_text })}
                      className="w-full bg-transparent text-xs text-slate-200 focus:outline-none focus:bg-editor-panel/50 rounded px-1.5 py-0.5 border border-transparent focus:border-editor-border"
                    />
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
