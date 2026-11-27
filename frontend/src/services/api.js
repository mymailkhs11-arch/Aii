import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

export const projectApi = {
  getProjects: () => api.get('/projects'),
  getProject: (id) => api.get(`/projects/${id}`),
  createProject: (data) => api.post('/projects', data),
  updateProject: (id, data) => api.put(`/projects/${id}`, data),
  deleteProject: (id) => api.delete(`/projects/${id}`),
  duplicateProject: (id) => api.post(`/projects/${id}/duplicate`),
  
  uploadVideo: (id, file, onUploadProgress) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post(`/projects/${id}/upload-video`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress,
    });
  },

  getWaveform: (id) => api.get(`/projects/${id}/waveform`),

  transcribe: (id, language = 'auto', mode = 'balanced') => {
    const formData = new FormData();
    formData.append('language', language);
    formData.append('mode', mode);
    return api.post(`/projects/${id}/transcribe`, formData);
  },

  translate: (id, data) => api.post(`/projects/${id}/translate`, data),

  generateSummary: (id, data) => api.post(`/projects/${id}/summarize`, data),
  getSummaries: (id) => api.get(`/projects/${id}/summaries`),

  // Subtitles
  getSubtitles: (id) => api.get(`/projects/${id}/subtitles`),
  addSubtitle: (id, data) => api.post(`/projects/${id}/subtitles`, data),
  updateSubtitle: (id, subId, data) => api.put(`/projects/${id}/subtitles/${subId}`, data),
  deleteSubtitle: (id, subId) => api.delete(`/projects/${id}/subtitles/${subId}`),
  splitSubtitle: (id, subId, splitTime) => api.post(`/projects/${id}/subtitles/split`, { sub_id: subId, split_time: splitTime }),
  mergeSubtitles: (id, subId1, subId2) => api.post(`/projects/${id}/subtitles/merge`, { sub_id_1: subId1, sub_id_2: subId2 }),
  offsetSubtitles: (id, offsetMs) => api.post(`/projects/${id}/subtitles/offset`, { offset_ms: offsetMs }),

  // TTS
  generateTTS: (id, data) => api.post(`/projects/${id}/tts`, data),
  getVoices: (language) => api.get('/voices', { params: { language } }),

  // Separation
  separateVoice: (id) => api.post(`/projects/${id}/separate-voice`),

  // Render
  renderVideo: (id, options) => api.post(`/projects/${id}/render`, options),

  // Jobs
  getJobStatus: (jobId) => api.get(`/jobs/${jobId}`),

  // System & Settings
  getHealth: () => api.get('/health'),
  getLanguages: () => api.get('/languages'),
  getSettings: () => api.get('/settings'),
  updateSettings: (data) => api.post('/settings', data),
  testConnection: (data) => api.post('/settings/test', data),
};

export default api;
