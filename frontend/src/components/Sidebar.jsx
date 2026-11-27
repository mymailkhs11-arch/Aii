import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, Languages, BookOpen, FileText, Subtitles, 
  Mic2, SplitSquareVertical, Download, FolderGit2, Settings, 
  ChevronLeft, ChevronRight, Sparkles 
} from 'lucide-react';

const NAV_ITEMS = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/translator', label: 'Video Translator', icon: Languages, highlight: true },
  { path: '/summarizer', label: 'Story Summarizer', icon: BookOpen, highlight: true },
  { path: '/transcript', label: 'Transcript', icon: FileText },
  { path: '/subtitles', label: 'Subtitle Editor', icon: Subtitles },
  { path: '/voice-studio', label: 'AI Voice Studio', icon: Mic2 },
  { path: '/voice-separation', label: 'Voice Separation', icon: SplitSquareVertical },
  { path: '/export', label: 'Export Center', icon: Download },
  { path: '/projects', label: 'Projects', icon: FolderGit2 },
  { path: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <aside
      className={`relative border-r border-editor-border bg-editor-surface flex flex-col justify-between transition-all duration-300 z-10 shrink-0 ${
        isCollapsed ? 'w-16' : 'w-56'
      }`}
    >
      {/* Navigation links */}
      <div className="py-3 px-2 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center space-x-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all group ${
                  isActive
                    ? 'bg-gradient-to-r from-indigo-600/30 to-purple-600/20 text-indigo-300 border border-indigo-500/40 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-editor-panel/50'
                }`
              }
              title={isCollapsed ? item.label : undefined}
            >
              <Icon
                className={`w-4 h-4 shrink-0 transition-transform group-hover:scale-110 ${
                  item.highlight ? 'text-indigo-400' : ''
                }`}
              />
              {!isCollapsed && (
                <span className="truncate flex-1 tracking-wide">{item.label}</span>
              )}
            </NavLink>
          );
        })}
      </div>

      {/* Khmer Movie Recap Presets Badge */}
      {!isCollapsed && (
        <div className="m-3 p-3 rounded-xl bg-gradient-to-br from-indigo-950/40 via-purple-950/20 to-slate-900 border border-indigo-500/20">
          <div className="flex items-center space-x-1.5 text-indigo-400 text-[11px] font-semibold mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Khmer Recap Engine</span>
          </div>
          <p className="text-[10px] text-slate-400 leading-relaxed font-khmer">
            គាំទ្រការបកប្រែ & សង្ខេបរឿងខ្មែរ សម្រាប់ YouTube Recap ជាមួយសំឡេង Piseth/Sreymom
          </p>
        </div>
      )}

      {/* Collapse Toggle Footer */}
      <div className="p-2 border-t border-editor-border">
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="w-full flex items-center justify-center py-2 text-slate-400 hover:text-white rounded-lg hover:bg-editor-panel/50 transition-colors"
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>
    </aside>
  );
}
