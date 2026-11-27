import React, { useState, useEffect } from 'react';
import { useProjectStore } from '../stores/projectStore';
import { projectApi } from '../services/api';
import { toast } from '../stores/toastStore';
import { 
  Mic2, Sparkles, Volume2, Play, Pause, 
  Download, RefreshCw, Sliders 
} from 'lucide-react';

export default function VoiceStudio() {
  const { currentProject, summaries, loadProject } = useProjectStore();
  const [voices, setVoices] = useState([]);
  const [selectedVoice, setSelectedVoice] = useState('km-KH-PisethNeural');
  const [sourceType, setSourceType] = useState('summary'); // summary, subtitles, custom
  const [customText, setCustomText] = useState('');
  const [speed, setSpeed] = useState(1.0);
  const [pitch, setPitch] = useState(0.0);
  const [volume, setVolume] = useState(1.0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [voiceTracks, setVoiceTracks] = useState([]);

  useEffect(() => {
    projectApi.getVoices().then((res) => {
      setVoices(res.data);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (currentProject) {
      setVoiceTracks(currentProject.voice_tracks || []);
    }
  }, [currentProject]);

  const handleGenerateTTS = async () => {
    if (!currentProject) {
      toast.warning('Please select a project first');
      return;
    }
    try {
      setIsGenerating(true);
      const res = await projectApi.generateTTS(currentProject.id, {
        source_type: sourceType,
        text: customText,
        voice_name: selectedVoice,
        language: selectedVoice.startsWith('km') ? 'km' : 'en',
        speed: parseFloat(speed),
        pitch: parseFloat(pitch),
        volume: parseFloat(volume),
      });

      toast.success('AI Voiceover generated successfully!');
      await loadProject(currentProject.id);
      setIsGenerating(false);
    } catch (err) {
      setIsGenerating(false);
      toast.error(err.response?.data?.detail || 'Failed to generate voiceover');
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-fade-in pb-12">
      {/* Header */}
      <div className="bg-editor-panel rounded-2xl border border-editor-border p-5 shadow-xl space-y-1">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-lg bg-pink-500/20 border border-pink-500/30 flex items-center justify-center text-pink-400">
            <Mic2 className="w-4 h-4" />
          </div>
          <h1 className="text-lg font-bold text-white">AI Voice Studio (Text-to-Speech)</h1>
        </div>
        <p className="text-xs text-slate-400 font-khmer">
          បង្កើតសំឡេងនិទានរឿងភាពយន្តជាភាសាខ្មែរ (Piseth / Sreymom) និងភាសាអង់គ្លេសពី Story Recap ឬ Subtitle។
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: TTS Voice Configuration (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-editor-panel rounded-2xl border border-editor-border p-5 shadow-xl space-y-4">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-1.5">
              <Sliders className="w-3.5 h-3.5 text-pink-400" />
              <span>Voice Controls</span>
            </h3>

            {/* Voice Model Selection */}
            <div>
              <label className="text-xs text-slate-300 font-medium block mb-1">Speaker Voice</label>
              <select
                value={selectedVoice}
                onChange={(e) => setSelectedVoice(e.target.value)}
                className="w-full bg-editor-surface border border-editor-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-pink-500 font-khmer"
              >
                {voices.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.gender})
                  </option>
                ))}
              </select>
            </div>

            {/* Source Content */}
            <div>
              <label className="text-xs text-slate-300 font-medium block mb-1">Source Content</label>
              <div className="grid grid-cols-3 gap-1.5 text-xs">
                {[
                  { id: 'summary', label: 'Story Script' },
                  { id: 'subtitles', label: 'Subtitles' },
                  { id: 'custom', label: 'Custom Text' },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSourceType(s.id)}
                    className={`py-2 px-1 rounded-xl text-center font-medium border transition-all ${
                      sourceType === s.id
                        ? 'bg-pink-600/20 border-pink-500/50 text-pink-200'
                        : 'bg-editor-surface border-editor-border text-slate-400'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Text Area if selected */}
            {sourceType === 'custom' && (
              <div>
                <label className="text-[10px] text-slate-400 block mb-1">Custom Text to Synthesize</label>
                <textarea
                  rows={4}
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  placeholder="Enter script text to speak..."
                  className="w-full bg-editor-surface border border-editor-border rounded-xl p-3 text-xs text-white focus:outline-none font-khmer resize-none"
                />
              </div>
            )}

            {/* Sliders: Speed, Pitch, Volume */}
            <div className="space-y-3 pt-2 border-t border-editor-border/60">
              <div>
                <div className="flex justify-between text-[11px] text-slate-300 mb-1">
                  <span>Voice Speed</span>
                  <span className="font-mono text-pink-400">{speed}x</span>
                </div>
                <input
                  type="range"
                  min={0.6}
                  max={1.6}
                  step={0.05}
                  value={speed}
                  onChange={(e) => setSpeed(parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-slate-800 rounded accent-pink-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-slate-300 mb-1">
                  <span>Voice Pitch</span>
                  <span className="font-mono text-pink-400">{pitch}Hz</span>
                </div>
                <input
                  type="range"
                  min={-20}
                  max={20}
                  step={1}
                  value={pitch}
                  onChange={(e) => setPitch(parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-slate-800 rounded accent-pink-500"
                />
              </div>
            </div>

            {/* Generate Button */}
            <button
              onClick={handleGenerateTTS}
              disabled={isGenerating}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 disabled:opacity-50 text-white text-xs font-semibold shadow-lg shadow-pink-600/30 transition-all active:scale-95 flex items-center justify-center space-x-2"
            >
              <Mic2 className="w-4 h-4" />
              <span>{isGenerating ? 'Synthesizing Audio...' : 'Generate Voiceover'}</span>
            </button>
          </div>
        </div>

        {/* Right: Generated Audio Tracks Player (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-editor-panel rounded-2xl border border-editor-border p-5 shadow-xl min-h-[460px] flex flex-col justify-between">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-3">
              Generated Audio Tracks ({voiceTracks.length})
            </h3>

            <div className="flex-1 space-y-3 overflow-y-auto">
              {voiceTracks.length === 0 ? (
                <div className="h-64 flex flex-col items-center justify-center text-slate-500 text-xs">
                  <Volume2 className="w-10 h-10 text-slate-600 mb-2" />
                  <span>No voiceover tracks generated yet.</span>
                </div>
              ) : (
                voiceTracks.map((track) => (
                  <div
                    key={track.id}
                    className="p-4 rounded-xl bg-editor-surface border border-editor-border/80 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-xs font-bold text-white">{track.title}</h4>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          Voice: {track.voice_name} • Speed: {track.speed}x • {track.duration.toFixed(1)}s
                        </p>
                      </div>
                      <a
                        href={track.audio_path}
                        download
                        className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
                        title="Download audio track"
                      >
                        <Download className="w-4 h-4" />
                      </a>
                    </div>

                    <audio
                      controls
                      src={track.audio_path}
                      className="w-full h-8 rounded accent-pink-500"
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
