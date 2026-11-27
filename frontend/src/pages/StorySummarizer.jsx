import React, { useState } from 'react';
import { useProjectStore } from '../stores/projectStore';
import { projectApi } from '../services/api';
import { toast } from '../stores/toastStore';
import { 
  BookOpen, Sparkles, Copy, Save, Download, 
  FileText, Mic, Check, Volume2, Eye, RefreshCw 
} from 'lucide-react';

export default function StorySummarizer() {
  const { currentProject, loadProject } = useProjectStore();
  const [summaryType, setSummaryType] = useState('youtube_recap');
  const [language, setLanguage] = useState('km');
  const [tone, setTone] = useState('cinematic');
  const [pacing, setPacing] = useState('engaging');
  const [openingHook, setOpeningHook] = useState(true);
  const [endingExplanation, setEndingExplanation] = useState(true);
  const [characterPreservation, setCharacterPreservation] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  // Active generated summary
  const [activeSummary, setActiveSummary] = useState(null);

  const handleGenerate = async () => {
    if (!currentProject) {
      toast.warning('Please select or create a project first.');
      return;
    }
    try {
      setIsGenerating(true);
      const res = await projectApi.generateSummary(currentProject.id, {
        summary_type: summaryType,
        language,
        tone,
        pacing,
        title: `${currentProject.name} Recap`,
        opening_hook: openingHook,
        ending_explanation: endingExplanation,
        character_preservation: characterPreservation,
      });

      setActiveSummary(res.data);
      toast.success('Movie recap storytelling script generated!');
      await loadProject(currentProject.id);
      setIsGenerating(false);
    } catch (err) {
      setIsGenerating(false);
      toast.error(err.response?.data?.detail || 'Failed to generate story summary');
    }
  };

  const handleCopy = () => {
    if (!activeSummary) return;
    const fullText = `${activeSummary.title}\n\n[HOOK]\n${activeSummary.hook || ''}\n\n[NARRATION]\n${activeSummary.content}\n\n[ENDING]\n${activeSummary.ending_explanation || ''}`;
    navigator.clipboard.writeText(fullText);
    setCopied(true);
    toast.success('Copied story script to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExport = (format) => {
    if (!activeSummary || !currentProject) return;
    window.open(`/api/projects/${currentProject.id}/summaries/${activeSummary.id}/export?format=${format}`, '_blank');
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-fade-in pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-editor-panel rounded-2xl border border-editor-border p-5 shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <BookOpen className="w-4 h-4" />
            </div>
            <h1 className="text-lg font-bold text-white">AI Movie Recap & Story Summarizer</h1>
          </div>
          <p className="text-xs text-slate-400 font-khmer">
            បង្កើតសាច់រឿងសង្ខេបភាពយន្តបែប YouTube Movie Recap សម្រាប់តួអង្គ និងការនិទានរឿងជាភាសាខ្មែរ ឬអង់គ្លេស។
          </p>
        </div>

        {activeSummary && (
          <div className="flex items-center space-x-2">
            <button
              onClick={handleCopy}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-editor-surface hover:bg-slate-700 border border-editor-border text-slate-200 text-xs font-medium transition-all"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy Text'}</span>
            </button>
            <button
              onClick={() => handleExport('docx')}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-editor-surface hover:bg-slate-700 border border-editor-border text-slate-200 text-xs font-medium transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export DOCX</span>
            </button>
            <button
              onClick={() => handleExport('txt')}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-editor-surface hover:bg-slate-700 border border-editor-border text-slate-200 text-xs font-medium transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export TXT</span>
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Configuration Form (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-editor-panel rounded-2xl border border-editor-border p-5 shadow-xl space-y-4">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-1.5">
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              <span>Story Settings</span>
            </h3>

            {/* Summary Style */}
            <div>
              <label className="text-xs text-slate-300 font-medium block mb-1">Recap Style</label>
              <select
                value={summaryType}
                onChange={(e) => setSummaryType(e.target.value)}
                className="w-full bg-editor-surface border border-editor-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
              >
                <option value="youtube_recap">Viral YouTube Movie Recap (Dramatic)</option>
                <option value="full">Full Movie Recap (Comprehensive)</option>
                <option value="scene_by_scene">Scene-by-Scene Breakdown</option>
                <option value="cinematic">Cinematic Storytelling</option>
                <option value="emotional">Emotional & Character-Driven</option>
                <option value="documentary">Documentary Narration</option>
                <option value="short">1-Minute Elevator Pitch</option>
              </select>
            </div>

            {/* Script Language */}
            <div>
              <label className="text-xs text-slate-300 font-medium block mb-1">Script Language</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full bg-editor-surface border border-editor-border rounded-xl px-3 py-2 text-xs text-white font-khmer focus:outline-none focus:border-purple-500"
              >
                <option value="km">ភាសាខ្មែរ (Khmer Movie Recap)</option>
                <option value="en">English Narration</option>
              </select>
            </div>

            {/* Narrator Tone & Pacing */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] text-slate-400 block mb-1">Narrator Tone</label>
                <select
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="w-full bg-editor-surface border border-editor-border rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-purple-500"
                >
                  <option value="cinematic">Cinematic</option>
                  <option value="suspenseful">Suspenseful</option>
                  <option value="enthusiastic">Enthusiastic</option>
                  <option value="serious">Serious / Dark</option>
                  <option value="humorous">Lighthearted</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] text-slate-400 block mb-1">Story Pacing</label>
                <select
                  value={pacing}
                  onChange={(e) => setPacing(e.target.value)}
                  className="w-full bg-editor-surface border border-editor-border rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-purple-500"
                >
                  <option value="engaging">Engaging & Fast</option>
                  <option value="balanced">Balanced</option>
                  <option value="detailed">In-Depth & Slow</option>
                </select>
              </div>
            </div>

            {/* Toggles */}
            <div className="space-y-2 pt-2 border-t border-editor-border/60 text-xs">
              <label className="flex items-center space-x-2 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={openingHook}
                  onChange={(e) => setOpeningHook(e.target.checked)}
                  className="rounded border-slate-700 text-purple-600 focus:ring-0"
                />
                <span>Generate Hook (Opening 10s Catch)</span>
              </label>

              <label className="flex items-center space-x-2 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={endingExplanation}
                  onChange={(e) => setEndingExplanation(e.target.checked)}
                  className="rounded border-slate-700 text-purple-600 focus:ring-0"
                />
                <span>Generate Ending Explanation & Meaning</span>
              </label>

              <label className="flex items-center space-x-2 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={characterPreservation}
                  onChange={(e) => setCharacterPreservation(e.target.checked)}
                  className="rounded border-slate-700 text-purple-600 focus:ring-0"
                />
                <span>Strict Character Name Preservation</span>
              </label>
            </div>

            {/* Generate Button */}
            <button
              onClick={handleGenerate}
              disabled={isGenerating}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 disabled:opacity-50 text-white text-xs font-semibold shadow-lg shadow-purple-600/30 transition-all active:scale-95 flex items-center justify-center space-x-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isGenerating ? 'AI Generating Script...' : 'Generate Story Script'}</span>
            </button>
          </div>
        </div>

        {/* Right: Editable Generated Story Script (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-editor-panel rounded-2xl border border-editor-border p-6 shadow-xl min-h-[550px] flex flex-col justify-between">
            {activeSummary ? (
              <div className="space-y-5">
                {/* Title */}
                <div>
                  <span className="text-[10px] text-purple-400 font-bold uppercase tracking-wider">Recap Title</span>
                  <input
                    type="text"
                    value={activeSummary.title}
                    onChange={(e) => setActiveSummary({ ...activeSummary, title: e.target.value })}
                    className="w-full bg-transparent text-lg font-bold text-white border-b border-editor-border focus:border-purple-500 focus:outline-none pb-1 mt-1 font-khmer"
                  />
                </div>

                {/* Hook Box */}
                {activeSummary.hook && (
                  <div className="p-3.5 rounded-xl bg-purple-950/30 border border-purple-500/30">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-purple-300 block mb-1">
                      🔥 Opening Hook
                    </span>
                    <textarea
                      rows={2}
                      value={activeSummary.hook}
                      onChange={(e) => setActiveSummary({ ...activeSummary, hook: e.target.value })}
                      className="w-full bg-transparent text-xs text-purple-100 font-khmer italic focus:outline-none resize-none leading-relaxed"
                    />
                  </div>
                )}

                {/* Main Narration Body */}
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">
                    🎙️ Voiceover Narration Script
                  </span>
                  <textarea
                    rows={12}
                    value={activeSummary.content}
                    onChange={(e) => setActiveSummary({ ...activeSummary, content: e.target.value })}
                    className="w-full bg-editor-surface border border-editor-border rounded-xl p-4 text-xs md:text-sm text-slate-100 font-khmer leading-relaxed focus:outline-none focus:border-purple-500 resize-y"
                  />
                </div>

                {/* Ending Explanation */}
                {activeSummary.ending_explanation && (
                  <div className="p-3.5 rounded-xl bg-slate-900 border border-editor-border">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                      💡 Ending Explanation & Moral
                    </span>
                    <textarea
                      rows={3}
                      value={activeSummary.ending_explanation}
                      onChange={(e) => setActiveSummary({ ...activeSummary, ending_explanation: e.target.value })}
                      className="w-full bg-transparent text-xs text-slate-300 font-khmer focus:outline-none resize-none leading-relaxed"
                    />
                  </div>
                )}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-12 text-slate-500">
                <BookOpen className="w-12 h-12 text-slate-600 mb-3" />
                <h4 className="text-sm font-semibold text-slate-300">Ready to Generate Story</h4>
                <p className="text-xs text-slate-400 max-w-sm mt-1 mb-4">
                  Configure your recap style on the left and click "Generate Story Script". The AI will write a complete movie recap script with opening hooks and ending explanations.
                </p>
                <button
                  onClick={handleGenerate}
                  disabled={isGenerating}
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shadow-md transition-all"
                >
                  Generate Script Now
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
