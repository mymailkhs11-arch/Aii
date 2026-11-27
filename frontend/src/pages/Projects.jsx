import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProjectStore } from '../stores/projectStore';
import { projectApi } from '../services/api';
import { toast } from '../stores/toastStore';
import { 
  FolderGit2, Plus, Film, Clock, Trash2, 
  Copy, Search, ArrowRight, ExternalLink 
} from 'lucide-react';

export default function Projects() {
  const navigate = useNavigate();
  const { projects, createProject, loadProject, deleteProject } = useProjectStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [targetLang, setTargetLang] = useState('km');

  const filtered = projects.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    const proj = await createProject({
      name: newProjectName.trim(),
      target_language: targetLang,
    });
    setNewProjectName('');
    setIsModalOpen(false);
    navigate('/translator');
  };

  const handleDuplicate = async (id) => {
    try {
      await projectApi.duplicateProject(id);
      toast.success('Project duplicated!');
      useProjectStore.getState().loadProjects();
    } catch (err) {
      toast.error('Failed to duplicate project');
    }
  };

  const handleOpen = async (proj) => {
    await loadProject(proj.id);
    navigate('/translator');
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-fade-in pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-editor-panel rounded-2xl border border-editor-border p-5 shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <FolderGit2 className="w-4 h-4" />
            </div>
            <h1 className="text-lg font-bold text-white">Project Manager</h1>
          </div>
          <p className="text-xs text-slate-400">
            Create, duplicate, manage, and inspect all local film translation projects.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md shadow-indigo-600/30 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>New Project</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
        <input
          type="text"
          placeholder="Search projects..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-editor-panel border border-editor-border rounded-xl pl-9 pr-4 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
        />
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((proj) => (
          <div
            key={proj.id}
            className="group rounded-2xl bg-editor-panel border border-editor-border hover:border-indigo-500/50 overflow-hidden shadow-lg transition-all flex flex-col justify-between"
          >
            {/* Thumbnail */}
            <div
              onClick={() => handleOpen(proj)}
              className="relative aspect-video w-full bg-slate-900 cursor-pointer overflow-hidden flex items-center justify-center"
            >
              {proj.thumbnail_path ? (
                <img
                  src={proj.thumbnail_path}
                  alt={proj.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              ) : (
                <Film className="w-8 h-8 text-slate-600" />
              )}

              {proj.duration > 0 && (
                <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/80 backdrop-blur-xs text-[10px] font-mono text-white flex items-center space-x-1">
                  <Clock className="w-3 h-3" />
                  <span>{Math.floor(proj.duration / 60)}m {Math.floor(proj.duration % 60)}s</span>
                </div>
              )}
            </div>

            {/* Info */}
            <div className="p-4 space-y-3">
              <div>
                <h4
                  onClick={() => handleOpen(proj)}
                  className="text-sm font-bold text-white hover:text-indigo-400 cursor-pointer truncate"
                >
                  {proj.name}
                </h4>
                <p className="text-[11px] text-slate-400 truncate mt-0.5">
                  Target: {proj.target_language.toUpperCase()} • {proj.resolution || '1080p'}
                </p>
              </div>

              {/* Actions Footer */}
              <div className="flex items-center justify-between pt-2 border-t border-editor-border">
                <button
                  onClick={() => handleOpen(proj)}
                  className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold"
                >
                  Open Project
                </button>

                <div className="flex items-center space-x-1">
                  <button
                    onClick={() => handleDuplicate(proj.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-editor-surface transition-colors"
                    title="Duplicate Project"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => deleteProject(proj.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-editor-surface transition-colors"
                    title="Delete Project"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md bg-editor-surface border border-editor-border rounded-2xl shadow-2xl p-6 space-y-4"
          >
            <h3 className="text-base font-bold text-white">Create New Project</h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-300 font-medium block mb-1">Project Name</label>
                <input
                  type="text"
                  required
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  className="w-full bg-editor-panel border border-editor-border rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-slate-300 font-medium block mb-1">Target Language</label>
                <select
                  value={targetLang}
                  onChange={(e) => setTargetLang(e.target.value)}
                  className="w-full bg-editor-panel border border-editor-border rounded-xl px-3 py-2 text-white font-khmer focus:outline-none"
                >
                  <option value="km">ភាសាខ្មែរ (Khmer)</option>
                  <option value="en">English</option>
                  <option value="th">ไทย (Thai)</option>
                  <option value="vi">Tiếng Việt (Vietnamese)</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-3 border-t border-editor-border">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs text-slate-400"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
              >
                Create
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
