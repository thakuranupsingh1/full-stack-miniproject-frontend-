import React from 'react';
import { LayoutDashboard, Terminal, Folder, History, ChevronLeft, ChevronRight } from 'lucide-react';

export default function Sidebar({ currentPage, setCurrentPage, isCollapsed, setIsCollapsed }) {
  const menuItems = [
    { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },
    { id: 'tester', name: 'API Tester', icon: Terminal },
    { id: 'collections', name: 'Collections', icon: Folder },
    { id: 'history', name: 'Request History', icon: History }
  ];

  return (
    <div className={`sidebar ${isCollapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-header">
        {!isCollapsed && (
          <a href="#" onClick={() => setCurrentPage('dashboard')} className="logo-container">
            <div className="logo-icon">
              <Terminal size={20} />
            </div>
            <span className="logo-text">API Playground</span>
          </a>
        )}
        {isCollapsed && (
          <div className="logo-icon" style={{ margin: '0 auto' }}>
            <Terminal size={20} />
          </div>
        )}
        <button onClick={() => setIsCollapsed(!isCollapsed)} className="collapse-btn">
          {isCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
      </div>

      <nav className="sidebar-nav">
        {menuItems.map(item => {
          const Icon = item.icon;
          return (
            <a
              key={item.id}
              href="#"
              onClick={(e) => {
                e.preventDefault();
                setCurrentPage(item.id);
              }}
              className={`nav-link ${currentPage === item.id ? 'active' : ''}`}
              title={isCollapsed ? item.name : ''}
            >
              <Icon size={20} />
              {!isCollapsed && <span>{item.name}</span>}
            </a>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        {!isCollapsed ? 'v1.0.0 • API Client' : 'v1'}
      </div>
    </div>
  );
}
