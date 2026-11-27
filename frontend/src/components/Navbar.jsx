import React, { useState, useEffect } from 'react';
import { useProjectStore } from '../stores/projectStore';
import { projectApi } from '../services/api';
import { 
  Sparkles, Save, Upload, Plus, Film, Check, Loader2, 
  HelpCircle, AlertCircle 
} from 'lucide-react';
import ImportVideoModal from './ImportVideoModal';

export default function Navbar() {
  const { currentProject, updateProject, activeJob } = useProjectStore();
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [projectName, setProjectName] = useState(currentProject?.name || '');
  const [aiStatus, setAiStatus] = useState({ gemini: false, openai: false });

  useEffect(() => {
    if (currentProject) {
      setProjectName(currentProject.name);
    }
  }, [currentProject]);

  useEffect(() => {
    projectApi.getSettings().then((res) => {
      setAiStatus({
        gemini: res.data.gemini_api_key_configured,
        openai: res.data.openai_api_key_configured,
      });
    }).catch(() => {});
  }, []);

  const handleNameBlur = async () => {
    if (currentProject && projectName.trim() && projectName !== currentProject.name) {
      setIsSaving(true);
      await updateProject(currentProject.id, { name: projectName.trim() });
      setIsSaving(false);
    }
  };

  return (
    <>
      <header className="h-14 border-b border-editor-border bg-editor-surface/90 backdrop-blur-md px-4 flex items-center justify-between z-20 shrink-0">
        {/* Left: Branding & Project Title */}
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 via-purple-600 to-pink-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Film className="w-4 h-4 text-white" />
            </div>
            <div className="hidden sm:block">
              <span className="font-bold text-sm tracking-wide bg-gradient-to-r from-white via-indigo-100 to-indigo-400 bg-clip-text text-transparent">
                PRO KHS
              </span>
              <span className="text-[10px] ml-1.5 px-1.5 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 font-mono">
                AI STUDIO
              </span>
            </div>
          </div>

          <div className="h-5 w-[1px] bg-editor-border hidden sm:block mx-1" />

          {/* Project Title Input */}
          {currentProject ? (
            <div className="flex items-center space-x-2">
              <input
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                onBlur={handleNameBlur}
                className="bg-transparent hover:bg-editor-panel/50 focus:bg-editor-panel border border-transparent hover:border-editor-border focus:border-indigo-500 rounded px-2 py-1 text-sm font-medium text-slate-200 focus:outline-none transition-all w-44 md:w-64"
                placeholder="Project Name..."
              />
              <span className={`text-[11px] px-2 py-0.5 rounded-full uppercase tracking-wider font-semibold border ${
                currentProject.status === 'translated'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                  : currentProject.status === 'transcribed'
                  ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400'
                  : 'bg-slate-800 border-slate-700 text-slate-400'
              }`}>
                {currentProject.status}
              </span>
            </div>
          ) : (
            <span className="text-xs text-slate-400 font-medium hidden sm:inline">
              Select or create a project to start
            </span>
          )}
        </div>

        {/* Center: Active Job Progress Pill */}
        {activeJob && (
          <div className="flex items-center space-x-3 bg-editor-panel/90 border border-indigo-500/40 rounded-full px-3.5 py-1 text-xs shadow-lg animate-pulse">
            <Loader2 className="w-3.5 h-3.5 text-indigo-400 animate-spin" />
            <span className="text-indigo-200 font-medium truncate max-w-[200px] md:max-w-xs">
              {activeJob.message}
            </span>
            <span className="text-indigo-400 font-mono font-bold">{activeJob.progress}%</span>
          </div>
        )}

        {/* Right: AI Status Indicators & Actions */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          {/* AI Status Badge */}
          <div className="hidden lg:flex items-center space-x-2 px-2.5 py-1 rounded-lg bg-editor-panel/60 border border-editor-border text-[11px]">
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            <span className="text-slate-400">AI:</span>
            {aiStatus.gemini ? (
              <span className="flex items-center text-emerald-400 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1" /> Gemini
              </span>
            ) : aiStatus.openai ? (
              <span className="flex items-center text-cyan-400 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mr-1" /> OpenAI
              </span>
            ) : (
              <span className="flex items-center text-amber-400 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mr-1" /> Free/Offline
              </span>
            )}
          </div>

          {currentProject && (
            <button
              onClick={() => setIsImportModalOpen(true)}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium shadow-md shadow-indigo-600/20 transition-all active:scale-95"
            >
              <Upload className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Import Media</span>
            </button>
          )}
        </div>
      </header>

      {/* Import Modal */}
      {currentProject && (
        <ImportVideoModal
          isOpen={isImportModalOpen}
          onClose={() => setIsImportModalOpen(false)}
          projectId={currentProject.id}
        />
      )}
    </>
  );
}
