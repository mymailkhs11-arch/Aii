import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProjectStore } from '../stores/projectStore';
import { 
  Plus, Languages, BookOpen, Film, Clock, Sparkles, 
  ArrowRight, Play, CheckCircle2, FileVideo, Trash2, Copy 
} from 'lucide-react';
import ImportVideoModal from '../components/ImportVideoModal';

export default function Dashboard() {
  const navigate = useNavigate();
  const { projects, createProject, loadProject, deleteProject } = useProjectStore();
  const [isNewProjectModalOpen, setIsNewProjectModalOpen] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectLang, setNewProjectLang] = useState('km');
  const [activeImportId, setActiveImportId] = useState(null);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    const proj = await createProject({
      name: newProjectName.trim(),
      target_language: newProjectLang,
    });
    setNewProjectName('');
    setIsNewProjectModalOpen(false);
    navigate('/translator');
  };

  const handleOpenProject = async (proj, targetRoute = '/translator') => {
    await loadProject(proj.id);
    navigate(targetRoute);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-fade-in">
      {/* Hero Welcome Banner */}
      <div className="relative rounded-3xl bg-gradient-to-r from-indigo-950/80 via-purple-950/40 to-slate-900 border border-indigo-500/30 p-6 md:p-8 overflow-hidden shadow-2xl">
        <div className="absolute -right-10 -bottom-10 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-2xl space-y-3">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-500/40 text-indigo-300 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Film Translation & Story Studio</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
            Professional Video Translator & Khmer Movie Story Recap Studio
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed font-khmer">
            កម្មវិធីបកប្រែវីដេអូ និងសង្ខេបសាច់រឿងភាពយន្តដោយស្វ័យប្រវត្តិតាមបច្ចេកវិទ្យា AI កម្រិតខ្ពស់។ បង្កើតអក្សររត់ Subtitle និងសំឡេង Voiceover សម្រាប់ YouTube Recap យ៉ាងលឿន និងងាយស្រួល។
          </p>

          <div className="pt-2 flex flex-wrap gap-3">
            <button
              onClick={() => setIsNewProjectModalOpen(true)}
              className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs md:text-sm font-semibold shadow-lg shadow-indigo-600/30 transition-all active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Create New Project</span>
            </button>
            <button
              onClick={() => navigate('/settings')}
              className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-editor-panel/80 hover:bg-editor-panel border border-editor-border text-slate-300 hover:text-white text-xs md:text-sm font-medium transition-all"
            >
              <span>Configure AI Keys</span>
            </button>
          </div>
        </div>
      </div>

      {/* Quick Access Workflow Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Card 1: Video Translator */}
        <div
          onClick={() => navigate('/translator')}
          className="group relative rounded-2xl bg-editor-panel border border-editor-border hover:border-indigo-500/50 p-6 cursor-pointer transition-all duration-300 hover:shadow-xl hover:shadow-indigo-500/10 flex flex-col justify-between"
        >
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 group-hover:scale-110 transition-transform">
              <Languages className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white group-hover:text-indigo-300 transition-colors">
                AI Video Translator
              </h3>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Transcribe film speech, auto-generate timestamped subtitles, and translate dialogue into Khmer, English, or 10+ languages with movie narrative style.
              </p>
            </div>
          </div>
          <div className="pt-4 flex items-center text-xs font-semibold text-indigo-400 group-hover:translate-x-1 transition-transform">
            <span>Launch Translator Workspace</span>
            <ArrowRight className="w-4 h-4 ml-1.5" />
          </div>
        </div>

        {/* Card 2: Movie Story Recap */}
        <div
          onClick={() => navigate('/summarizer')}
          className="group relative rounded-2xl bg-editor-panel border border-editor-border hover:border-purple-500/50 p-6 cursor-pointer transition-all duration-300 hover:shadow-xl hover:shadow-purple-500/10 flex flex-col justify-between"
        >
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-400 group-hover:scale-110 transition-transform">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white group-hover:text-purple-300 transition-colors">
                Movie Story Summarizer
              </h3>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Analyze transcript to generate viral YouTube recap scripts, scene-by-scene summaries, emotional hooks, and ending explanations in authentic Khmer or English.
              </p>
            </div>
          </div>
          <div className="pt-4 flex items-center text-xs font-semibold text-purple-400 group-hover:translate-x-1 transition-transform">
            <span>Launch Story Summarizer</span>
            <ArrowRight className="w-4 h-4 ml-1.5" />
          </div>
        </div>
      </div>

      {/* Recent Projects Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Film className="w-4 h-4 text-indigo-400" />
            <h2 className="text-base font-bold text-white">Recent Projects</h2>
            <span className="text-xs px-2 py-0.5 rounded-full bg-editor-panel text-slate-400 font-mono">
              {projects.length}
            </span>
          </div>
          <button
            onClick={() => navigate('/projects')}
            className="text-xs text-indigo-400 hover:text-indigo-300 font-medium transition-colors"
          >
            View All Projects
          </button>
        </div>

        {projects.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-editor-border p-12 text-center bg-editor-panel/30">
            <FileVideo className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-slate-200">No Projects Yet</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1 mb-4">
              Create your first project to import video, extract dialogue, and generate Khmer movie recaps.
            </p>
            <button
              onClick={() => setIsNewProjectModalOpen(true)}
              className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-all shadow-md shadow-indigo-600/20"
            >
              <Plus className="w-4 h-4" />
              <span>Create Project</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.slice(0, 6).map((proj) => (
              <div
                key={proj.id}
                className="group rounded-2xl bg-editor-panel border border-editor-border hover:border-slate-600 overflow-hidden shadow-lg transition-all flex flex-col justify-between"
              >
                {/* Thumbnail Header */}
                <div
                  onClick={() => handleOpenProject(proj)}
                  className="relative aspect-video w-full bg-slate-900 cursor-pointer overflow-hidden flex items-center justify-center"
                >
                  {proj.thumbnail_path ? (
                    <img
                      src={proj.thumbnail_path}
                      alt={proj.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-slate-600">
                      <Film className="w-8 h-8 mb-1" />
                      <span className="text-[10px]">No Video Imported</span>
                    </div>
                  )}

                  {/* Duration Badge */}
                  {proj.duration > 0 && (
                    <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/80 backdrop-blur-xs text-[10px] font-mono text-white flex items-center space-x-1">
                      <Clock className="w-3 h-3" />
                      <span>{Math.floor(proj.duration / 60)}m {Math.floor(proj.duration % 60)}s</span>
                    </div>
                  )}

                  {/* Status Badge */}
                  <div className="absolute top-2 left-2">
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider border ${
                      proj.status === 'translated'
                        ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                        : proj.status === 'transcribed'
                        ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300'
                        : 'bg-black/60 border-slate-700 text-slate-300'
                    }`}>
                      {proj.status}
                    </span>
                  </div>
                </div>

                {/* Project Details */}
                <div className="p-4 space-y-3">
                  <div>
                    <h4
                      onClick={() => handleOpenProject(proj)}
                      className="text-sm font-bold text-white hover:text-indigo-400 cursor-pointer truncate"
                    >
                      {proj.name}
                    </h4>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">
                      Target: {proj.target_language === 'km' ? 'Khmer (ភាសាខ្មែរ)' : proj.target_language.toUpperCase()} • {proj.resolution || '1080p'}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-editor-border text-xs">
                    <button
                      onClick={() => handleOpenProject(proj, '/translator')}
                      className="text-indigo-400 hover:text-indigo-300 font-medium"
                    >
                      Open Editor
                    </button>
                    <button
                      onClick={() => handleOpenProject(proj, '/summarizer')}
                      className="text-purple-400 hover:text-purple-300 font-medium"
                    >
                      Recap Script
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* New Project Modal */}
      {isNewProjectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md bg-editor-surface border border-editor-border rounded-2xl shadow-2xl p-6 space-y-4 animate-scale-in"
          >
            <div className="flex items-center justify-between pb-3 border-b border-editor-border">
              <h3 className="text-base font-bold text-white">Create New Project</h3>
              <button
                type="button"
                onClick={() => setIsNewProjectModalOpen(false)}
                className="text-slate-400 hover:text-white text-xs"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-300 font-medium block mb-1">Project Name</label>
                <input
                  type="text"
                  required
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  placeholder="e.g. Iron Man 1 Movie Recap Khmer"
                  className="w-full bg-editor-panel border border-editor-border rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs text-slate-300 font-medium block mb-1">Target Language</label>
                <select
                  value={newProjectLang}
                  onChange={(e) => setNewProjectLang(e.target.value)}
                  className="w-full bg-editor-panel border border-editor-border rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500 font-khmer"
                >
                  <option value="km">ភាសាខ្មែរ (Khmer - Default for Movie Recap)</option>
                  <option value="en">English</option>
                  <option value="th">ไทย (Thai)</option>
                  <option value="vi">Tiếng Việt (Vietnamese)</option>
                  <option value="zh">简体中文 (Chinese)</option>
                  <option value="ja">日本語 (Japanese)</option>
                  <option value="ko">한국어 (Korean)</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-3 border-t border-editor-border">
              <button
                type="button"
                onClick={() => setIsNewProjectModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md shadow-indigo-600/30"
              >
                Create Project
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
