import React, { useState } from 'react';
import { useProjectStore } from '../stores/projectStore';
import { projectApi } from '../services/api';
import { toast } from '../stores/toastStore';
import VideoPlayer from '../components/VideoPlayer';
import { 
  Subtitles, Plus, Trash2, Split, Merge, 
  Search, ArrowUpDown, Download, Check 
} from 'lucide-react';

export default function SubtitleEditor() {
  const { currentProject, subtitles, updateSubtitleLocal, saveSubtitle, addSubtitle, deleteSubtitle, loadProject, currentTime, setCurrentTime } = useProjectStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');
  const [selectedSubIds, setSelectedSubIds] = useState([]);
  const [offsetMs, setOffsetMs] = useState(0);

  const filteredSubtitles = subtitles.filter(
    (s) =>
      s.original_text.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.translated_text && s.translated_text.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleAddNewRow = async () => {
    if (!currentProject) return;
    const lastSub = subtitles[subtitles.length - 1];
    const newStart = lastSub ? lastSub.end_time + 0.5 : currentTime;
    await addSubtitle({
      index: subtitles.length + 1,
      start_time: round(newStart, 2),
      end_time: round(newStart + 2.5, 2),
      original_text: 'New subtitle dialogue',
      translated_text: '',
      speaker: 'Speaker 1',
    });
  };

  const handleSplit = async (subId) => {
    if (!currentProject) return;
    try {
      await projectApi.splitSubtitle(currentProject.id, subId, currentTime);
      toast.success('Subtitle split at current time!');
      await loadProject(currentProject.id);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to split subtitle');
    }
  };

  const handleMerge = async () => {
    if (selectedSubIds.length !== 2 || !currentProject) {
      toast.warning('Please select exactly 2 adjacent subtitles to merge.');
      return;
    }
    try {
      await projectApi.mergeSubtitles(currentProject.id, selectedSubIds[0], selectedSubIds[1]);
      toast.success('Subtitles merged successfully!');
      setSelectedSubIds([]);
      await loadProject(currentProject.id);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to merge');
    }
  };

  const handleApplyOffset = async () => {
    if (!currentProject || offsetMs === 0) return;
    try {
      await projectApi.offsetSubtitles(currentProject.id, parseInt(offsetMs));
      toast.success(`Shifted subtitles by ${offsetMs}ms`);
      setOffsetMs(0);
      await loadProject(currentProject.id);
    } catch (err) {
      toast.error('Failed to offset subtitles');
    }
  };

  const handleFindReplace = () => {
    if (!searchQuery) return;
    let count = 0;
    subtitles.forEach((s) => {
      if (s.original_text.includes(searchQuery)) {
        const updated = s.original_text.replaceAll(searchQuery, replaceQuery);
        updateSubtitleLocal(s.id, 'original_text', updated);
        saveSubtitle(s.id, { original_text: updated });
        count++;
      }
      if (s.translated_text && s.translated_text.includes(searchQuery)) {
        const updatedTrans = s.translated_text.replaceAll(searchQuery, replaceQuery);
        updateSubtitleLocal(s.id, 'translated_text', updatedTrans);
        saveSubtitle(s.id, { translated_text: updatedTrans });
        count++;
      }
    });
    toast.success(`Replaced ${count} occurrences.`);
  };

  const toggleSelectSub = (id) => {
    if (selectedSubIds.includes(id)) {
      setSelectedSubIds(selectedSubIds.filter((s) => s !== id));
    } else {
      if (selectedSubIds.length >= 2) {
        setSelectedSubIds([selectedSubIds[1], id]);
      } else {
        setSelectedSubIds([...selectedSubIds, id]);
      }
    }
  };

  const round = (val, dec = 2) => Math.round(val * Math.pow(10, dec)) / Math.pow(10, dec);

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-fade-in pb-12">
      {/* Top Video Preview & Actions Header */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6">
          <VideoPlayer />
        </div>

        {/* Toolbar & Search/Replace Panel */}
        <div className="lg:col-span-6 flex flex-col justify-between space-y-4">
          <div className="bg-editor-panel rounded-2xl border border-editor-border p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Subtitles className="w-4 h-4 text-indigo-400" />
                <h2 className="text-sm font-bold text-white">Subtitle Table Editor</h2>
              </div>
              <button
                onClick={handleAddNewRow}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Row</span>
              </button>
            </div>

            {/* Find and Replace */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <input
                type="text"
                placeholder="Find text..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-editor-surface border border-editor-border rounded-xl px-3 py-1.5 text-white focus:outline-none focus:border-indigo-500"
              />
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  placeholder="Replace with..."
                  value={replaceQuery}
                  onChange={(e) => setReplaceQuery(e.target.value)}
                  className="w-full bg-editor-surface border border-editor-border rounded-xl px-3 py-1.5 text-white focus:outline-none focus:border-indigo-500 font-khmer"
                />
                <button
                  onClick={handleFindReplace}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs shrink-0 font-medium"
                >
                  Replace
                </button>
              </div>
            </div>

            {/* Time Offset & Merge Toolbar */}
            <div className="pt-2 border-t border-editor-border flex flex-wrap items-center justify-between gap-3 text-xs">
              {/* Timing Offset */}
              <div className="flex items-center space-x-2">
                <span className="text-[11px] text-slate-400">Shift Sync:</span>
                <input
                  type="number"
                  step={50}
                  placeholder="+/- ms"
                  value={offsetMs}
                  onChange={(e) => setOffsetMs(e.target.value)}
                  className="w-20 bg-editor-surface border border-editor-border rounded-lg px-2 py-1 text-xs text-white font-mono text-center"
                />
                <button
                  onClick={handleApplyOffset}
                  className="px-2.5 py-1 rounded-lg bg-editor-surface hover:bg-slate-700 text-indigo-300 border border-editor-border font-medium"
                >
                  Apply Offset
                </button>
              </div>

              {/* Merge Action */}
              <button
                onClick={handleMerge}
                disabled={selectedSubIds.length !== 2}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-purple-600/30 border border-purple-500/50 hover:bg-purple-600/50 disabled:opacity-40 text-purple-200 text-xs font-medium"
              >
                <Merge className="w-3.5 h-3.5" />
                <span>Merge ({selectedSubIds.length}/2 Selected)</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Subtitles Table */}
      <div className="bg-editor-panel rounded-2xl border border-editor-border overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-editor-border bg-editor-surface/80 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-3 w-10 text-center">Sel</th>
                <th className="py-3 px-3 w-12 text-center">#</th>
                <th className="py-3 px-3 w-28">Start (s)</th>
                <th className="py-3 px-3 w-28">End (s)</th>
                <th className="py-3 px-4">Original Dialogue</th>
                <th className="py-3 px-4">Translated Subtitle (Khmer)</th>
                <th className="py-3 px-3 w-24 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-editor-border/60">
              {filteredSubtitles.map((sub, idx) => {
                const isSelected = selectedSubIds.includes(sub.id);
                const isCurrent = currentTime >= sub.start_time && currentTime <= sub.end_time;

                return (
                  <tr
                    key={sub.id}
                    className={`transition-colors ${
                      isCurrent
                        ? 'bg-indigo-600/10'
                        : isSelected
                        ? 'bg-purple-950/20'
                        : 'hover:bg-editor-surface/40'
                    }`}
                  >
                    {/* Checkbox */}
                    <td className="py-2.5 px-3 text-center">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectSub(sub.id)}
                        className="rounded border-slate-700 text-purple-600 focus:ring-0"
                      />
                    </td>

                    {/* Index */}
                    <td
                      onClick={() => setCurrentTime(sub.start_time)}
                      className="py-2.5 px-3 text-center font-mono font-bold text-slate-500 hover:text-indigo-400 cursor-pointer"
                    >
                      {idx + 1}
                    </td>

                    {/* Start Time */}
                    <td className="py-2.5 px-3">
                      <input
                        type="number"
                        step={0.1}
                        value={sub.start_time}
                        onChange={(e) => updateSubtitleLocal(sub.id, 'start_time', parseFloat(e.target.value) || 0)}
                        onBlur={() => saveSubtitle(sub.id, { start_time: sub.start_time })}
                        className="w-20 bg-editor-surface border border-editor-border rounded px-2 py-1 font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                      />
                    </td>

                    {/* End Time */}
                    <td className="py-2.5 px-3">
                      <input
                        type="number"
                        step={0.1}
                        value={sub.end_time}
                        onChange={(e) => updateSubtitleLocal(sub.id, 'end_time', parseFloat(e.target.value) || 0)}
                        onBlur={() => saveSubtitle(sub.id, { end_time: sub.end_time })}
                        className="w-20 bg-editor-surface border border-editor-border rounded px-2 py-1 font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                      />
                    </td>

                    {/* Original Text */}
                    <td className="py-2.5 px-4">
                      <input
                        type="text"
                        value={sub.original_text}
                        onChange={(e) => updateSubtitleLocal(sub.id, 'original_text', e.target.value)}
                        onBlur={() => saveSubtitle(sub.id, { original_text: sub.original_text })}
                        className="w-full bg-transparent border-b border-transparent hover:border-editor-border focus:border-indigo-500 text-slate-200 px-1 py-0.5 focus:outline-none"
                      />
                    </td>

                    {/* Translated Text */}
                    <td className="py-2.5 px-4">
                      <input
                        type="text"
                        value={sub.translated_text || ''}
                        onChange={(e) => updateSubtitleLocal(sub.id, 'translated_text', e.target.value)}
                        onBlur={() => saveSubtitle(sub.id, { translated_text: sub.translated_text })}
                        className="w-full bg-transparent border-b border-transparent hover:border-editor-border focus:border-indigo-500 text-indigo-300 font-khmer px-1 py-0.5 focus:outline-none"
                      />
                    </td>

                    {/* Actions */}
                    <td className="py-2.5 px-3 text-right">
                      <div className="flex items-center justify-end space-x-1.5">
                        <button
                          onClick={() => handleSplit(sub.id)}
                          className="p-1 text-slate-400 hover:text-indigo-400 rounded hover:bg-editor-surface transition-colors"
                          title="Split at current playhead time"
                        >
                          <Split className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => deleteSubtitle(sub.id)}
                          className="p-1 text-slate-400 hover:text-rose-400 rounded hover:bg-editor-surface transition-colors"
                          title="Delete subtitle row"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
