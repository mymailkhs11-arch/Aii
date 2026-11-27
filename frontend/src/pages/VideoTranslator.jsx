import React, { useState } from 'react';
import { useProjectStore } from '../stores/projectStore';
import { projectApi } from '../services/api';
import { toast } from '../stores/toastStore';
import VideoPlayer from '../components/VideoPlayer';
import WaveformTimeline from '../components/WaveformTimeline';
import { 
  Sparkles, Languages, CheckCircle2, ArrowRight, 
  RefreshCw, Download, Play, SplitSquareHorizontal, 
  Edit3, FileText, Settings, Upload 
} from 'lucide-react';

const WORKFLOW_STEPS = [
  '1. Import Video',
  '2. Extract Audio',
  '3. Transcribe Audio',
  '4. Generate Subtitles',
  '5. Select Target Lang',
  '6. Translate Segments',
  '7. Review Subtitles',
  '8. Edit & Sync',
  '9. Export SRT/VTT',
  '10. Burn-in Video'
];

export default function VideoTranslator() {
  const { currentProject, subtitles, updateSubtitleLocal, saveSubtitle, pollJob, loadProject } = useProjectStore();
  const [targetLang, setTargetLang] = useState(currentProject?.target_language || 'km');
  const [transStyle, setTransStyle] = useState('movie_recap');
  const [preserveNames, setPreserveNames] = useState(true);
  const [isTranslating, setIsTranslating] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [activeTab, setActiveTab] = useState('dual'); // dual, original, translated

  // Determine current active step
  const getStepIndex = () => {
    if (!currentProject?.video_path) return 0;
    if (!currentProject?.audio_path) return 1;
    if (subtitles.length === 0) return 2;
    if (currentProject.status === 'transcribing') return 3;
    if (currentProject.status === 'translating') return 5;
    if (subtitles.some((s) => s.translated_text)) return 7;
    return 4;
  };

  const handleStartTranscribe = async () => {
    if (!currentProject) {
      toast.warning('Please select or create a project first');
      return;
    }
    try {
      setIsTranscribing(true);
      const res = await projectApi.transcribe(currentProject.id, 'auto', 'balanced');
      pollJob(res.data.job_id, () => {
        setIsTranscribing(false);
        loadProject(currentProject.id);
      });
    } catch (err) {
      setIsTranscribing(false);
      toast.error(err.response?.data?.detail || 'Failed to start transcription');
    }
  };

  const handleStartTranslate = async () => {
    if (!currentProject) return;
    if (subtitles.length === 0) {
      toast.warning('No subtitles to translate. Please transcribe audio first.');
      return;
    }
    try {
      setIsTranslating(true);
      const res = await projectApi.translate(currentProject.id, {
        target_language: targetLang,
        style: transStyle,
        preserve_names: preserveNames,
      });
      pollJob(res.data.job_id, () => {
        setIsTranslating(false);
        loadProject(currentProject.id);
      });
    } catch (err) {
      setIsTranslating(false);
      toast.error(err.response?.data?.detail || 'Failed to start translation');
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-fade-in pb-12">
      {/* 10-Step Visual Workflow Progress Bar */}
      <div className="bg-editor-panel rounded-2xl border border-editor-border p-4 shadow-xl">
        <div className="flex items-center justify-between pb-3 border-b border-editor-border/60 mb-3">
          <div className="flex items-center space-x-2">
            <Languages className="w-4 h-4 text-indigo-400" />
            <h2 className="text-sm font-bold text-white">AI Video Translation Pipeline</h2>
          </div>
          <span className="text-xs text-indigo-400 font-mono font-medium">
            Step {getStepIndex() + 1} of 10
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-1.5 text-center">
          {WORKFLOW_STEPS.map((step, idx) => {
            const currentIdx = getStepIndex();
            const isCompleted = idx < currentIdx;
            const isCurrent = idx === currentIdx;

            return (
              <div
                key={step}
                className={`py-2 px-1 rounded-xl text-[10px] font-semibold border transition-all ${
                  isCurrent
                    ? 'bg-indigo-600/30 border-indigo-500 text-indigo-200 shadow-sm shadow-indigo-500/20 animate-pulse'
                    : isCompleted
                    ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                    : 'bg-editor-surface/60 border-editor-border/40 text-slate-500'
                }`}
              >
                <div className="truncate">{step}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Workspace: Left Video Player & Waveform, Right Subtitle Editor & Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Video Player & Timeline (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <VideoPlayer />
          <WaveformTimeline />
        </div>

        {/* Right Column: Translation Settings & Side-by-Side Subtitles (5 cols) */}
        <div className="lg:col-span-5 flex flex-col space-y-4">
          {/* Translation Control Box */}
          <div className="bg-editor-panel rounded-2xl border border-editor-border p-4 shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white flex items-center space-x-1.5">
                <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                <span>Translation Settings</span>
              </span>

              {/* Transcribe Trigger if not transcribed */}
              {subtitles.length === 0 && currentProject?.audio_path && (
                <button
                  onClick={handleStartTranscribe}
                  disabled={isTranscribing}
                  className="px-3 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold transition-all shadow-md"
                >
                  {isTranscribing ? 'Transcribing...' : '1-Click Transcribe'}
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="text-[10px] text-slate-400 block mb-1">Target Language</label>
                <select
                  value={targetLang}
                  onChange={(e) => setTargetLang(e.target.value)}
                  className="w-full bg-editor-surface border border-editor-border rounded-xl px-2.5 py-1.5 text-white font-khmer text-xs focus:outline-none focus:border-indigo-500"
                >
                  <option value="km">ភាសាខ្មែរ (Khmer)</option>
                  <option value="en">English</option>
                  <option value="th">ไทย (Thai)</option>
                  <option value="vi">Tiếng Việt (Vietnamese)</option>
                  <option value="zh">Chinese</option>
                  <option value="ja">Japanese</option>
                  <option value="ko">Korean</option>
                  <option value="fr">French</option>
                  <option value="es">Spanish</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] text-slate-400 block mb-1">Translation Style</label>
                <select
                  value={transStyle}
                  onChange={(e) => setTransStyle(e.target.value)}
                  className="w-full bg-editor-surface border border-editor-border rounded-xl px-2.5 py-1.5 text-white text-xs focus:outline-none focus:border-indigo-500"
                >
                  <option value="movie_recap">Khmer Movie Recap Style</option>
                  <option value="natural">Natural Film Dialogue</option>
                  <option value="literal">Literal Translation</option>
                  <option value="conversational">Conversational</option>
                  <option value="dramatic">Dramatic Cinema</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center space-x-2 text-[11px] text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={preserveNames}
                  onChange={(e) => setPreserveNames(e.target.checked)}
                  className="rounded border-slate-700 text-indigo-600 focus:ring-0"
                />
                <span>Preserve Character Names</span>
              </label>

              <button
                onClick={handleStartTranslate}
                disabled={isTranslating || subtitles.length === 0}
                className="flex items-center space-x-1.5 px-4 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:opacity-50 text-white text-xs font-semibold shadow-md shadow-indigo-600/30 transition-all active:scale-95"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isTranslating ? 'Translating...' : 'Translate All Subtitles'}</span>
              </button>
            </div>
          </div>

          {/* Subtitle Side-by-Side List Panel */}
          <div className="bg-editor-panel rounded-2xl border border-editor-border flex-1 flex flex-col overflow-hidden shadow-xl min-h-[460px]">
            {/* Header with Subtitle Count & Tab filters */}
            <div className="p-3 border-b border-editor-border flex items-center justify-between bg-editor-surface/50">
              <div className="flex items-center space-x-2">
                <span className="text-xs font-bold text-white">Subtitles</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-mono font-semibold">
                  {subtitles.length} segments
                </span>
              </div>

              <div className="flex items-center space-x-1 bg-editor-panel p-0.5 rounded-lg border border-editor-border text-[11px]">
                <button
                  onClick={() => setActiveTab('dual')}
                  className={`px-2 py-0.5 rounded-md transition-colors ${
                    activeTab === 'dual' ? 'bg-indigo-600 text-white font-medium' : 'text-slate-400'
                  }`}
                >
                  Dual View
                </button>
                <button
                  onClick={() => setActiveTab('translated')}
                  className={`px-2 py-0.5 rounded-md transition-colors ${
                    activeTab === 'translated' ? 'bg-indigo-600 text-white font-medium' : 'text-slate-400'
                  }`}
                >
                  Translated
                </button>
              </div>
            </div>

            {/* Scrollable Subtitles List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
              {subtitles.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-500">
                  <FileText className="w-8 h-8 mb-2 text-slate-600" />
                  <p className="text-xs font-medium text-slate-300">No Subtitles Yet</p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Click "1-Click Transcribe" or import an existing subtitle file.
                  </p>
                </div>
              ) : (
                subtitles.map((sub, idx) => (
                  <div
                    key={sub.id}
                    className="p-3 rounded-xl bg-editor-surface/80 border border-editor-border/80 hover:border-indigo-500/40 space-y-2 transition-all"
                  >
                    {/* Timecode & Speaker Header */}
                    <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                      <span className="text-indigo-400 font-semibold">#{idx + 1}</span>
                      <span>
                        {sub.start_time.toFixed(2)}s ➔ {sub.end_time.toFixed(2)}s
                      </span>
                      <span className="text-slate-500 text-[10px]">{sub.speaker || 'Dialogue'}</span>
                    </div>

                    {/* Original Subtitle */}
                    {(activeTab === 'dual' || activeTab === 'original') && (
                      <div>
                        <span className="text-[9px] uppercase tracking-wider text-slate-500 font-semibold block mb-0.5">
                          Original:
                        </span>
                        <input
                          type="text"
                          value={sub.original_text}
                          onChange={(e) => updateSubtitleLocal(sub.id, 'original_text', e.target.value)}
                          onBlur={() => saveSubtitle(sub.id, { original_text: sub.original_text })}
                          className="w-full bg-editor-panel/70 border border-editor-border rounded-lg px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                    )}

                    {/* Translated Subtitle */}
                    {(activeTab === 'dual' || activeTab === 'translated') && (
                      <div>
                        <span className="text-[9px] uppercase tracking-wider text-indigo-400 font-semibold block mb-0.5">
                          Target (Khmer):
                        </span>
                        <input
                          type="text"
                          value={sub.translated_text || ''}
                          placeholder="Translated text will appear here..."
                          onChange={(e) => updateSubtitleLocal(sub.id, 'translated_text', e.target.value)}
                          onBlur={() => saveSubtitle(sub.id, { translated_text: sub.translated_text })}
                          className="w-full bg-editor-panel border border-indigo-500/30 rounded-lg px-2.5 py-1 text-xs text-indigo-200 font-khmer focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                    )}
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
