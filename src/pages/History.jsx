import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { Trash2, History as HistoryIcon, Search, ArrowRight, ExternalLink } from 'lucide-react';

export default function History({ setTesterRequest, setCurrentPage }) {
  const [historyList, setHistoryList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const loadHistory = async () => {
    try {
      const data = await api.getHistory();
      setHistoryList(data);
    } catch (err) {
      console.error('Failed to load history:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleClearHistory = async () => {
    if (!confirm('Are you sure you want to clear all request history?')) return;
    try {
      await api.clearHistory();
      setHistoryList([]);
    } catch (err) {
      alert('Failed to clear history');
    }
  };

  const handleLoadRequest = (req) => {
    setTesterRequest(req);
    setCurrentPage('tester');
  };

  const filteredHistory = historyList.filter(item => {
    const query = searchQuery.toLowerCase();
    return (
      item.url.toLowerCase().includes(query) ||
      item.method.toLowerCase().includes(query) ||
      item.response_status?.toString().includes(query)
    );
  });

  return (
    <div className="content-inner">
      <div style={{ marginBottom: '2rem' }}>
        <h1 className="section-title" style={{ fontSize: '2.2rem', marginBottom: '0.25rem' }}>Request History</h1>
        <p style={{ color: 'var(--text-secondary)' }}>View logs of all previous testing calls made from your client workspace.</p>
      </div>

      <div className="glass-panel" style={{ minHeight: '500px', display: 'flex', flexDirection: 'column' }}>
        <div className="history-controls">
          <div className="search-container">
            <Search size={18} style={{ color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by URL, method, status..."
            />
          </div>

          {historyList.length > 0 && (
            <button className="btn btn-danger" onClick={handleClearHistory}>
              <Trash2 size={16} />
              <span>Clear Logs</span>
            </button>
          )}
        </div>

        <div style={{ flex: 1 }}>
          {loading ? (
            <p style={{ color: 'var(--text-muted)' }}>Loading history records...</p>
          ) : historyList.length === 0 ? (
            <div className="empty-state">
              <HistoryIcon className="empty-state-icon" size={48} />
              <span className="empty-state-title">No requests found</span>
              <span className="empty-state-desc">Requests you run using the API Tester will be saved here chronologically.</span>
            </div>
          ) : filteredHistory.length === 0 ? (
            <div className="empty-state">
              <Search className="empty-state-icon" size={48} />
              <span className="empty-state-title">No search matches</span>
              <span className="empty-state-desc">Try searching for other keywords, methods, or status codes.</span>
            </div>
          ) : (
            <div className="history-list">
              {filteredHistory.map(item => (
                <div
                  key={item.id}
                  className="history-item"
                  onClick={() => handleLoadRequest(item)}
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
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                      {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                    <button
                      className="btn btn-secondary"
                      style={{ padding: '0.3rem 0.5rem', borderRadius: '6px', fontSize: '0.75rem', gap: '0.25rem' }}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleLoadRequest(item);
                      }}
                    >
                      <ExternalLink size={12} />
                      <span>Replay</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
