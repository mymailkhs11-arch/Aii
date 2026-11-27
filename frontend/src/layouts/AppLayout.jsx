import React, { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import Toast from '../components/Toast';
import { useProjectStore } from '../stores/projectStore';

export default function AppLayout() {
  const { currentProject, loadProjects, projects } = useProjectStore();

  useEffect(() => {
    loadProjects();
  }, []);

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-editor-bg text-editor-text">
      {/* Top Header */}
      <Navbar />

      {/* Main Workspace: Sidebar + Dynamic Route Page */}
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-y-auto bg-editor-bg p-4 md:p-6">
          <Outlet />
        </main>
      </div>

      {/* Toast Notifications */}
      <Toast />
    </div>
  );
}
