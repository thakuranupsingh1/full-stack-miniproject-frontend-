import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { Plus, Trash2, Folder, ExternalLink, Database, Search } from 'lucide-react';

export default function Collections({ setTesterRequest, setCurrentPage }) {
  const [collections, setCollections] = useState([]);
  const [selectedCollectionId, setSelectedCollectionId] = useState(null);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const loadCollections = async () => {
    try {
      const data = await api.getCollections();
      setCollections(data);
      if (data.length > 0 && !selectedCollectionId) {
        setSelectedCollectionId(data[0].id);
      }
    } catch (err) {
      console.error('Failed to load collections:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCollections();
  }, []);

  const handleCreateCollection = async (e) => {
    e.preventDefault();
    if (!newCollectionName.trim()) return;

    try {
      const newCol = await api.createCollection(newCollectionName.trim());
      setCollections([...collections, newCol]);
      setSelectedCollectionId(newCol.id);
      setNewCollectionName('');
    } catch (err) {
      alert(err.message || 'Failed to create collection');
    }
  };

  const handleDeleteCollection = async (id, e) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this collection and all its requests?')) return;

    try {
      await api.deleteCollection(id);
      const remainingCols = collections.filter(c => c.id !== id);
      setCollections(remainingCols);
      if (selectedCollectionId === id) {
        setSelectedCollectionId(remainingCols.length > 0 ? remainingCols[0].id : null);
      }
    } catch (err) {
      alert('Failed to delete collection');
    }
  };

  const handleDeleteRequest = async (reqId, e) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this request?')) return;

    try {
      await api.deleteRequest(reqId);
      // Reload collections to update state
      loadCollections();
    } catch (err) {
      alert('Failed to delete request');
    }
  };

  const handleLoadRequest = (req) => {
    setTesterRequest(req);
    setCurrentPage('tester');
  };

  const activeCollection = collections.find(c => c.id === selectedCollectionId);

  // Filter requests inside selected collection if search query exists
  const filteredRequests = activeCollection?.requests?.filter(req => {
    const query = searchQuery.toLowerCase();
    return (
      req.name.toLowerCase().includes(query) ||
      req.url.toLowerCase().includes(query) ||
      req.method.toLowerCase().includes(query)
    );
  }) || [];

  return (
    <div className="content-inner">
      <div style={{ marginBottom: '2rem' }}>
        <h1 className="section-title" style={{ fontSize: '2.2rem', marginBottom: '0.25rem' }}>Collections</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Organize your API endpoints in customized folders and groups.</p>
      </div>

      <div className="collections-page-layout">
        {/* Left Side: Collections List */}
        <div className="glass-panel collection-sidebar-card">
          <h2 className="section-title" style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>My Collections</h2>
          
          <form onSubmit={handleCreateCollection} style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
            <input
              type="text"
              className="form-input"
              style={{ flex: 1, padding: '0.5rem 0.75rem', borderRadius: '8px' }}
              value={newCollectionName}
              onChange={(e) => setNewCollectionName(e.target.value)}
              placeholder="New collection name..."
            />
            <button type="submit" className="btn btn-primary" style={{ padding: '0.5rem', borderRadius: '8px' }}>
              <Plus size={18} />
            </button>
          </form>

          {loading ? (
            <p style={{ color: 'var(--text-muted)' }}>Loading...</p>
          ) : collections.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center', padding: '1rem 0' }}>No collections yet.</p>
          ) : (
            <div className="collections-list">
              {collections.map(col => (
                <div
                  key={col.id}
                  className={`collection-item ${selectedCollectionId === col.id ? 'active' : ''}`}
                  onClick={() => setSelectedCollectionId(col.id)}
                >
                  <div className="collection-item-left">
                    <Folder size={16} style={{ color: selectedCollectionId === col.id ? 'var(--color-primary)' : 'var(--text-secondary)' }} />
                    <span>{col.name}</span>
                  </div>
                  <div className="collection-item-left">
                    <span className="collection-count">{col.requests?.length || 0}</span>
                    <button
                      className="action-icon-btn delete"
                      onClick={(e) => handleDeleteCollection(col.id, e)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Side: Requests inside selected Collection */}
        <div className="glass-panel" style={{ minHeight: '400px', display: 'flex', flexDirection: 'column' }}>
          {activeCollection ? (
            <>
              <div className="pane-header" style={{ marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <h2 className="pane-title" style={{ fontSize: '1.4rem' }}>{activeCollection.name}</h2>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    {activeCollection.requests?.length || 0} requests saved in this collection
                  </span>
                </div>
                
                {activeCollection.requests?.length > 0 && (
                  <div className="search-container" style={{ margin: 0, padding: '0.4rem 0.75rem', borderRadius: '8px' }}>
                    <Search size={16} style={{ color: 'var(--text-muted)' }} />
                    <input
                      type="text"
                      className="search-input"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search requests..."
                    />
                  </div>
                )}
              </div>

              <div style={{ flex: 1 }}>
                {activeCollection.requests?.length === 0 ? (
                  <div className="empty-state">
                    <Database className="empty-state-icon" size={48} />
                    <span className="empty-state-title">Collection is empty</span>
                    <span className="empty-state-desc">You can save requests to this collection directly from the API Tester workspace.</span>
                  </div>
                ) : filteredRequests.length === 0 ? (
                  <div className="empty-state">
                    <Search className="empty-state-icon" size={48} />
                    <span className="empty-state-title">No search results</span>
                    <span className="empty-state-desc">Try search terms like 'GET' or URLs segments.</span>
                  </div>
                ) : (
                  <div className="requests-list">
                    {filteredRequests.map(req => (
                      <div
                        key={req.id}
                        className="saved-req-card"
                      >
                        <div className="saved-req-info" onClick={() => handleLoadRequest(req)} style={{ cursor: 'pointer' }}>
                          <div className="saved-req-title-row">
                            <span className={`method-badge ${req.method.toLowerCase()}`}>{req.method}</span>
                            <span className="saved-req-name">{req.name}</span>
                          </div>
                          <span className="req-url" style={{ marginTop: '0.25rem' }}>{req.url}</span>
                        </div>

                        <div className="collection-actions">
                          <button
                            className="btn btn-secondary"
                            style={{ padding: '0.4rem 0.7rem', borderRadius: '6px', fontSize: '0.8rem' }}
                            onClick={() => handleLoadRequest(req)}
                          >
                            <ExternalLink size={14} />
                            <span>Load</span>
                          </button>
                          <button
                            className="action-icon-btn delete"
                            style={{ padding: '0.5rem', borderRadius: '6px' }}
                            onClick={(e) => handleDeleteRequest(req.id, e)}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="empty-state" style={{ margin: 'auto' }}>
              <Folder className="empty-state-icon" size={48} />
              <span className="empty-state-title">No Collection Selected</span>
              <span className="empty-state-desc">Select an existing collection from the sidebar panel or create a new one to begin.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
