import React, { useState } from 'react';
import { useProjectStore } from '../stores/projectStore';
import { projectApi } from '../services/api';
import { toast } from '../stores/toastStore';
import { 
  SplitSquareVertical, Mic, Music, Download, 
  Sparkles, RefreshCw, CheckCircle2 
} from 'lucide-react';

export default function VoiceSeparation() {
  const { currentProject, loadProject, pollJob } = useProjectStore();
  const [isProcessing, setIsProcessing] = useState(false);

  const separation = currentProject?.separation;

  const handleStartSeparation = async () => {
    if (!currentProject || !currentProject.audio_path) {
      toast.warning('Please import a video first.');
      return;
    }
    try {
      setIsProcessing(true);
      const res = await projectApi.separateVoice(currentProject.id);
      pollJob(res.data.job_id, () => {
        setIsProcessing(false);
        loadProject(currentProject.id);
      });
    } catch (err) {
      setIsProcessing(false);
      toast.error(err.response?.data?.detail || 'Failed to start voice separation');
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-fade-in pb-12">
      {/* Header */}
      <div className="bg-editor-panel rounded-2xl border border-editor-border p-5 shadow-xl space-y-1">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <SplitSquareVertical className="w-4 h-4" />
          </div>
          <h1 className="text-lg font-bold text-white">AI Voice & Music Separation</h1>
        </div>
        <p className="text-xs text-slate-400 font-khmer">
          ញែកសំឡេងមនុស្សនិយាយ (Dialogue) និងសំឡេងតន្ត្រីផ្ទៃខាងក្រោយ (Background Music/BGM) ដោយឡែកពីគ្នា។
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Action Card (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-editor-panel rounded-2xl border border-editor-border p-5 shadow-xl space-y-4">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-1.5">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>Stem Separation</span>
            </h3>

            <p className="text-xs text-slate-300 leading-relaxed">
              Splits audio into two isolated studio stems:
            </p>
            <ul className="text-xs text-slate-400 space-y-1.5 list-disc pl-4">
              <li><strong className="text-slate-200">Vocals Track:</strong> Isolated movie dialogue.</li>
              <li><strong className="text-slate-200">Instrumental:</strong> Clean background music and sound effects.</li>
            </ul>

            <button
              onClick={handleStartSeparation}
              disabled={isProcessing}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 text-white text-xs font-semibold shadow-lg shadow-emerald-600/30 transition-all active:scale-95 flex items-center justify-center space-x-2"
            >
              <SplitSquareVertical className="w-4 h-4" />
              <span>{isProcessing ? 'Separating Stems...' : 'Start Separation'}</span>
            </button>
          </div>
        </div>

        {/* Right: Audio Players for Vocal and Instrumental Tracks (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-editor-panel rounded-2xl border border-editor-border p-6 shadow-xl space-y-6">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">
              Separated Stems ({separation?.status === 'completed' ? 'Ready' : 'Pending'})
            </h3>

            {separation?.status === 'completed' ? (
              <div className="space-y-6">
                {/* 1. Vocals Track */}
                <div className="p-4 rounded-xl bg-editor-surface border border-editor-border space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Mic className="w-4 h-4 text-emerald-400" />
                      <span className="text-xs font-bold text-white">Vocal Dialogue Track</span>
                    </div>
                    <a
                      href={separation.vocal_path}
                      download
                      className="flex items-center space-x-1 px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download WAV</span>
                    </a>
                  </div>
                  <audio controls src={separation.vocal_path} className="w-full h-8 accent-emerald-500" />
                </div>

                {/* 2. Instrumental Track */}
                <div className="p-4 rounded-xl bg-editor-surface border border-editor-border space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Music className="w-4 h-4 text-teal-400" />
                      <span className="text-xs font-bold text-white">Background Music & Sound Effects (Instrumental)</span>
                    </div>
                    <a
                      href={separation.instrumental_path}
                      download
                      className="flex items-center space-x-1 px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download WAV</span>
                    </a>
                  </div>
                  <audio controls src={separation.instrumental_path} className="w-full h-8 accent-teal-500" />
                </div>
              </div>
            ) : (
              <div className="h-64 flex flex-col items-center justify-center text-center text-slate-500 text-xs">
                <SplitSquareVertical className="w-12 h-12 text-slate-600 mb-3" />
                <p className="text-sm font-semibold text-slate-300">No Audio Stems Separated</p>
                <p className="text-slate-500 mt-1 max-w-sm">
                  Click "Start Separation" on the left to extract clean dialogue and background music.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
