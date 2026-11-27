import { create } from 'zustand';
import { projectApi } from '../services/api';
import { toast } from './toastStore';

export const useProjectStore = create((set, get) => ({
  projects: [],
  currentProject: null,
  subtitles: [],
  summaries: [],
  voiceTracks: [],
  separation: null,
  
  // Playback state
  currentTime: 0,
  duration: 0,
  isPlaying: false,
  playbackSpeed: 1.0,
  volume: 1.0,
  isMuted: false,

  // Subtitle styling state for preview
  subtitleStyle: {
    fontSize: 24,
    color: '#ffffff',
    outlineColor: '#000000',
    outlineWidth: 2,
    position: 'bottom',
    fontFamily: 'Kantumruy Pro',
    backgroundBox: false,
    showSubtitles: true,
    displayMode: 'translated', // 'original', 'translated', 'dual'
  },

  // Active background job
  activeJob: null,
  isLoading: false,

  // Setters
  setCurrentTime: (time) => set({ currentTime: Math.max(0, time) }),
  setDuration: (dur) => set({ duration: dur }),
  setIsPlaying: (playing) => set({ isPlaying: playing }),
  setPlaybackSpeed: (speed) => set({ playbackSpeed: speed }),
  setVolume: (vol) => set({ volume: vol }),
  setIsMuted: (muted) => set({ isMuted: muted }),
  setSubtitleStyle: (styleUpdate) =>
    set((state) => ({ subtitleStyle: { ...state.subtitleStyle, ...styleUpdate } })),

  // Actions
  loadProjects: async () => {
    try {
      set({ isLoading: true });
      const res = await projectApi.getProjects();
      set({ projects: res.data, isLoading: false });
    } catch (err) {
      set({ isLoading: false });
      console.error('Failed to load projects', err);
    }
  },

  loadProject: async (projectId) => {
    try {
      set({ isLoading: true });
      const res = await projectApi.getProject(projectId);
      const proj = res.data;
      set({
        currentProject: proj,
        subtitles: proj.subtitles || [],
        summaries: proj.summaries || [],
        voiceTracks: proj.voice_tracks || [],
        separation: proj.separation || null,
        duration: proj.duration || 0,
        isLoading: false,
      });
      return proj;
    } catch (err) {
      set({ isLoading: false });
      toast.error('Failed to load project details');
      console.error(err);
      return null;
    }
  },

  createProject: async (data) => {
    try {
      const res = await projectApi.createProject(data);
      const newProj = res.data;
      set((state) => ({ projects: [newProj, ...state.projects], currentProject: newProj }));
      toast.success(`Project "${newProj.name}" created!`);
      return newProj;
    } catch (err) {
      toast.error('Failed to create project');
      throw err;
    }
  },

  updateProject: async (id, data) => {
    try {
      const res = await projectApi.updateProject(id, data);
      const updated = res.data;
      set((state) => ({
        currentProject: state.currentProject?.id === id ? { ...state.currentProject, ...updated } : state.currentProject,
        projects: state.projects.map((p) => (p.id === id ? updated : p)),
      }));
      toast.success('Project saved');
      return updated;
    } catch (err) {
      toast.error('Failed to save project');
      throw err;
    }
  },

  deleteProject: async (id) => {
    try {
      await projectApi.deleteProject(id);
      set((state) => ({
        projects: state.projects.filter((p) => p.id !== id),
        currentProject: state.currentProject?.id === id ? null : state.currentProject,
      }));
      toast.success('Project deleted');
    } catch (err) {
      toast.error('Failed to delete project');
      throw err;
    }
  },

  // Subtitle Actions
  updateSubtitleLocal: (subId, field, value) => {
    set((state) => ({
      subtitles: state.subtitles.map((s) => (s.id === subId ? { ...s, [field]: value, is_edited: true } : s)),
    }));
  },

  saveSubtitle: async (subId, updateData) => {
    const proj = get().currentProject;
    if (!proj) return;
    try {
      const res = await projectApi.updateSubtitle(proj.id, subId, updateData);
      set((state) => ({
        subtitles: state.subtitles.map((s) => (s.id === subId ? res.data : s)),
      }));
    } catch (err) {
      toast.error('Failed to save subtitle update');
    }
  },

  addSubtitle: async (subData) => {
    const proj = get().currentProject;
    if (!proj) return;
    try {
      const res = await projectApi.addSubtitle(proj.id, subData);
      set((state) => ({
        subtitles: [...state.subtitles, res.data].sort((a, b) => a.start_time - b.start_time),
      }));
      toast.success('Subtitle added');
    } catch (err) {
      toast.error('Failed to add subtitle');
    }
  },

  deleteSubtitle: async (subId) => {
    const proj = get().currentProject;
    if (!proj) return;
    try {
      await projectApi.deleteSubtitle(proj.id, subId);
      set((state) => ({
        subtitles: state.subtitles.filter((s) => s.id !== subId),
      }));
      toast.success('Subtitle deleted');
    } catch (err) {
      toast.error('Failed to delete subtitle');
    }
  },

  // Job Polling
  pollJob: (jobId, onComplete) => {
    set({ activeJob: { id: jobId, progress: 0, status: 'running', message: 'Starting process...' } });
    
    const interval = setInterval(async () => {
      try {
        const res = await projectApi.getJobStatus(jobId);
        const job = res.data;
        set({ activeJob: job });

        if (job.status === 'completed') {
          clearInterval(interval);
          toast.success(job.message || 'Processing complete!');
          if (onComplete) onComplete(job);
          setTimeout(() => set({ activeJob: null }), 3000);
        } else if (job.status === 'failed') {
          clearInterval(interval);
          toast.error(job.message || 'Process failed');
          setTimeout(() => set({ activeJob: null }), 4000);
        }
      } catch (err) {
        clearInterval(interval);
        set({ activeJob: null });
      }
    }, 1500);
  },
}));
