import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { Play, Folder, History, CheckCircle, Clock, Database, ArrowRight, Terminal } from 'lucide-react';

export default function Dashboard({ setCurrentPage, setTesterRequest }) {
  const [stats, setStats] = useState({
    totalRequests: 0,
    savedRequests: 0,
    successRate: 0,
    avgTime: 0
  });
  const [recentHistory, setRecentHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboardData() {
      try {
        const history = await api.getHistory();
        const collections = await api.getCollections();

        // Calculate stats
        const totalReqs = history.length;
        
        let savedCount = 0;
        collections.forEach(col => {
          savedCount += col.requests ? col.requests.length : 0;
        });

        // Success rate: percentage of status code between 200 and 299 in history
        const successHistory = history.filter(h => h.response_status >= 200 && h.response_status < 300);
        const rate = totalReqs > 0 ? Math.round((successHistory.length / totalReqs) * 100) : 0;

        // Average response time
        const validTimeHistory = history.filter(h => h.response_time > 0);
        const totalTime = validTimeHistory.reduce((sum, h) => sum + h.response_time, 0);
        const avg = validTimeHistory.length > 0 ? Math.round(totalTime / validTimeHistory.length) : 0;

        setStats({
          totalRequests: totalReqs,
          savedRequests: savedCount,
          successRate: rate,
          avgTime: avg
        });

        setRecentHistory(history.slice(0, 5)); // Show top 5 recent requests
      } catch (err) {
        console.error('Error loading dashboard stats:', err);
      } finally {
        setLoading(false);
      }
    }

    loadDashboardData();
  }, []);

  const handleQuickLoad = (req) => {
    setTesterRequest(req);
    setCurrentPage('tester');
  };

  return (
    <div className="content-inner">
      <div style={{ marginBottom: '2rem' }}>
        <h1 className="section-title" style={{ fontSize: '2.2rem', marginBottom: '0.25rem' }}>API Playground</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Welcome to your lightweight local API testing suite. Forward requests, save workflows, and inspect payloads.</p>
      </div>

      {/* Stats Cards */}
      <div className="dashboard-grid">
        <div className="glass-panel stat-card">
          <div className="stat-icon icon-blue">
            <History size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-val">{stats.totalRequests}</span>
            <span className="stat-lbl">History Requests</span>
          </div>
        </div>

        <div className="glass-panel stat-card">
          <div className="stat-icon icon-purple">
            <Folder size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-val">{stats.savedRequests}</span>
            <span className="stat-lbl">Saved Requests</span>
          </div>
        </div>

        <div className="glass-panel stat-card">
          <div className="stat-icon icon-green">
            <CheckCircle size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-val">{stats.successRate}%</span>
            <span className="stat-lbl">Success Rate</span>
          </div>
        </div>

        <div className="glass-panel stat-card">
          <div className="stat-icon icon-amber">
            <Clock size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-val">{stats.avgTime} ms</span>
            <span className="stat-lbl">Avg Response Time</span>
          </div>
        </div>
      </div>

      <div className="dashboard-sections">
        {/* Recent History Panel */}
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column' }}>
          <h2 className="section-title" style={{ fontSize: '1.25rem' }}>Recent Requests</h2>
          <div style={{ flex: 1 }}>
            {loading ? (
              <p style={{ color: 'var(--text-muted)' }}>Loading recent activities...</p>
            ) : recentHistory.length === 0 ? (
              <div className="empty-state" style={{ padding: '2rem 1rem' }}>
                <History className="empty-state-icon" size={40} />
                <span className="empty-state-title">No Request History</span>
                <span className="empty-state-desc">HTTP requests you execute in the tester page will appear here.</span>
              </div>
            ) : (
              <div className="history-list">
                {recentHistory.map(item => (
                  <div
                    key={item.id}
                    className="history-item"
                    onClick={() => handleQuickLoad(item)}
                  >
                    <div className="req-badge-group">
                      <span className={`method-badge ${item.method.toLowerCase()}`}>{item.method}</span>
                      <span className="req-url">{item.url}</span>
                    </div>
                    <div className="req-meta">
                      <span className={`status-badge ${item.response_status >= 200 && item.response_status < 300 ? 'status-success' : 'status-error'}`}>
                        {item.response_status}
                      </span>
                      <span>{item.response_time} ms</span>
                      <ArrowRight size={14} style={{ color: 'var(--text-muted)' }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Quick Launch Panel */}
        <div className="glass-panel quick-start-panel">
          <h2 className="section-title" style={{ fontSize: '1.25rem' }}>Quick Actions</h2>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
            Jump directly into constructing requests, testing parameters, or managing endpoints.
          </p>
          <button className="btn btn-primary" onClick={() => handleQuickLoad({ method: 'GET', url: 'https://jsonplaceholder.typicode.com/todos/1' })}>
            <Play size={16} />
            <span>Launch GET Test URL</span>
          </button>
          <button className="btn btn-secondary" onClick={() => handleQuickLoad({ method: 'POST', url: 'https://httpbin.org/post', body: '{\n  "title": "foo",\n  "body": "bar",\n  "userId": 1\n}' })}>
            <Terminal size={16} />
            <span>Launch POST Test URL</span>
          </button>
          <button className="btn btn-secondary" onClick={() => setCurrentPage('collections')}>
            <Database size={16} />
            <span>Manage Collections</span>
          </button>
        </div>
      </div>
    </div>
  );
}
