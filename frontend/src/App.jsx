import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import AppLayout from './layouts/AppLayout';

import Dashboard from './pages/Dashboard';
import VideoTranslator from './pages/VideoTranslator';
import StorySummarizer from './pages/StorySummarizer';
import Transcript from './pages/Transcript';
import SubtitleEditor from './pages/SubtitleEditor';
import VoiceStudio from './pages/VoiceStudio';
import VoiceSeparation from './pages/VoiceSeparation';
import ExportCenter from './pages/ExportCenter';
import Projects from './pages/Projects';
import Settings from './pages/Settings';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AppLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="translator" element={<VideoTranslator />} />
          <Route path="summarizer" element={<StorySummarizer />} />
          <Route path="transcript" element={<Transcript />} />
          <Route path="subtitles" element={<SubtitleEditor />} />
          <Route path="voice-studio" element={<VoiceStudio />} />
          <Route path="voice-separation" element={<VoiceSeparation />} />
          <Route path="export" element={<ExportCenter />} />
          <Route path="projects" element={<Projects />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
