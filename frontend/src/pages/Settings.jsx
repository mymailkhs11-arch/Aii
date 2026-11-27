import React, { useState, useEffect } from 'react';
import { projectApi } from '../services/api';
import { toast } from '../stores/toastStore';
import { 
  Settings as SettingsIcon, Key, Cpu, Sparkles, 
  CheckCircle2, AlertCircle, RefreshCw, ShieldCheck 
} from 'lucide-react';

export default function Settings() {
  const [settings, setSettings] = useState({
    gemini_api_key: '',
    gemini_model: 'gemini-2.5-flash',
    openai_api_key: '',
    openai_base_url: 'https://api.openai.com/v1',
    openai_model: 'gpt-4o-mini',
    local_whisper_engine: 'none',
  });

  const [loading, setLoading] = useState(false);
  const [testResult, setTestResult] = useState(null);

  useEffect(() => {
    projectApi.getSettings().then((res) => {
      setSettings((prev) => ({
        ...prev,
        gemini_model: res.data.gemini_model || 'gemini-2.5-flash',
        openai_base_url: res.data.openai_base_url || 'https://api.openai.com/v1',
        openai_model: res.data.openai_model || 'gpt-4o-mini',
        local_whisper_engine: res.data.local_whisper_engine || 'none',
      }));
    }).catch(() => {});
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      await projectApi.updateSettings(settings);
      toast.success('AI Settings saved securely to backend!');
      setLoading(false);
    } catch (err) {
      setLoading(false);
      toast.error('Failed to save settings');
    }
  };

  const handleTestConnection = async (provider) => {
    try {
      setTestResult({ provider, status: 'testing' });
      const payload = {
        provider,
        key: provider === 'gemini' ? settings.gemini_api_key : settings.openai_api_key,
        base_url: settings.openai_base_url,
      };
      const res = await projectApi.testConnection(payload);
      setTestResult({ provider, status: res.data.success ? 'success' : 'failed', message: res.data.message });
      if (res.data.success) {
        toast.success(res.data.message);
      } else {
        toast.error(res.data.message);
      }
    } catch (err) {
      setTestResult({ provider, status: 'failed', message: 'Connection test error' });
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in pb-12">
      {/* Header */}
      <div className="bg-editor-panel rounded-2xl border border-editor-border p-5 shadow-xl space-y-1">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
            <SettingsIcon className="w-4 h-4" />
          </div>
          <h1 className="text-lg font-bold text-white">AI Provider Settings & Keys</h1>
        </div>
        <p className="text-xs text-slate-400">
          Configure API credentials securely. Keys are stored safely on the local backend and never exposed in the client.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Gemini API Card */}
        <div className="bg-editor-panel rounded-2xl border border-editor-border p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-editor-border/60">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-purple-400" />
              <h2 className="text-sm font-bold text-white">Google Gemini API (Recommended)</h2>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-semibold">
              Khmer & Multimodal STT
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="text-slate-300 font-medium block mb-1">Gemini API Key</label>
              <input
                type="password"
                placeholder="AIzaSy..."
                value={settings.gemini_api_key}
                onChange={(e) => setSettings({ ...settings, gemini_api_key: e.target.value })}
                className="w-full bg-editor-surface border border-editor-border rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-purple-500"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">
                Leave empty to keep current saved key.
              </span>
            </div>

            <div>
              <label className="text-slate-300 font-medium block mb-1">Gemini Model</label>
              <select
                value={settings.gemini_model}
                onChange={(e) => setSettings({ ...settings, gemini_model: e.target.value })}
                className="w-full bg-editor-surface border border-editor-border rounded-xl px-3 py-2 text-white focus:outline-none focus:border-purple-500"
              >
                <option value="gemini-2.5-flash">gemini-2.5-flash (Fast & Accurate)</option>
                <option value="gemini-1.5-flash">gemini-1.5-flash</option>
                <option value="gemini-1.5-pro">gemini-1.5-pro</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={() => handleTestConnection('gemini')}
              className="px-3.5 py-1.5 rounded-xl bg-editor-surface hover:bg-slate-700 border border-editor-border text-xs text-purple-300 font-medium transition-colors"
            >
              Test Gemini Connection
            </button>
          </div>
        </div>

        {/* OpenAI-Compatible API Card */}
        <div className="bg-editor-panel rounded-2xl border border-editor-border p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-editor-border/60">
            <div className="flex items-center space-x-2">
              <Key className="w-4 h-4 text-cyan-400" />
              <h2 className="text-sm font-bold text-white">OpenAI-Compatible API</h2>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 font-semibold">
              Custom Base URL / Local LLMs
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="text-slate-300 font-medium block mb-1">API Key</label>
              <input
                type="password"
                placeholder="sk-..."
                value={settings.openai_api_key}
                onChange={(e) => setSettings({ ...settings, openai_api_key: e.target.value })}
                className="w-full bg-editor-surface border border-editor-border rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="text-slate-300 font-medium block mb-1">Base URL</label>
              <input
                type="text"
                placeholder="https://api.openai.com/v1"
                value={settings.openai_base_url}
                onChange={(e) => setSettings({ ...settings, openai_base_url: e.target.value })}
                className="w-full bg-editor-surface border border-editor-border rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="text-slate-300 font-medium block mb-1">Model Name</label>
              <input
                type="text"
                placeholder="gpt-4o-mini"
                value={settings.openai_model}
                onChange={(e) => setSettings({ ...settings, openai_model: e.target.value })}
                className="w-full bg-editor-surface border border-editor-border rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={() => handleTestConnection('openai')}
              className="px-3.5 py-1.5 rounded-xl bg-editor-surface hover:bg-slate-700 border border-editor-border text-xs text-cyan-300 font-medium transition-colors"
            >
              Test OpenAI Connection
            </button>
          </div>
        </div>

        {/* Local Whisper Engine Card */}
        <div className="bg-editor-panel rounded-2xl border border-editor-border p-6 shadow-xl space-y-4">
          <div className="flex items-center space-x-2 pb-3 border-b border-editor-border/60">
            <Cpu className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-bold text-white">Local Whisper Speech Engine</h2>
          </div>

          <div className="text-xs space-y-2">
            <label className="text-slate-300 font-medium block mb-1">Local Processing Engine</label>
            <select
              value={settings.local_whisper_engine}
              onChange={(e) => setSettings({ ...settings, local_whisper_engine: e.target.value })}
              className="w-full bg-editor-surface border border-editor-border rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="none">None (Use Gemini / Cloud APIs & Local DSP Fallback)</option>
              <option value="whisper">OpenAI Whisper (Local PyTorch)</option>
              <option value="faster_whisper">Faster-Whisper (CTranslate2 Local)</option>
            </select>
          </div>
        </div>

        {/* Submit */}
        <div className="flex items-center justify-end space-x-3">
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-lg shadow-indigo-600/30 transition-all active:scale-95 flex items-center space-x-2"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{loading ? 'Saving Settings...' : 'Save Configuration'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
