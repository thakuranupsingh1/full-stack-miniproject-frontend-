import React, { useState, useEffect, useRef } from 'react';
import Editor from '@monaco-editor/react';
import { api } from '../api';
import { Play, Save, Plus, Trash2, Send, Check, AlertCircle, FileJson, Info } from 'lucide-react';

export default function APITester({ testerRequest, setTesterRequest }) {
  const [method, setMethod] = useState('GET');
  const [url, setUrl] = useState('https://jsonplaceholder.typicode.com/todos/1');
  
  // Grid variables
  const [queryParams, setQueryParams] = useState([{ key: '', value: '', active: true }]);
  const [headers, setHeaders] = useState([
    { key: 'Accept', value: '*/*', active: true },
    { key: '', value: '', active: true }
  ]);
  const [body, setBody] = useState('{\n  \n}');
  
  const [activeRequestTab, setActiveRequestTab] = useState('params');
  
  // Response states
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeResponseTab, setActiveResponseTab] = useState('body');

  // Save Request Modal states
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [saveName, setSaveName] = useState('');
  const [saveCollectionId, setSaveCollectionId] = useState('');
  const [collectionsList, setCollectionsList] = useState([]);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [isCreatingCollection, setIsCreatingCollection] = useState(false);
  const [saveStatus, setSaveStatus] = useState(null); // 'success' or 'error'

  // Ref to prevent URL-Params feedback loops
  const isUpdatingParamsFromUrl = useRef(false);
  const isUpdatingUrlFromParams = useRef(false);

  // Load request from Dashboard or Collections
  useEffect(() => {
    if (testerRequest) {
      setMethod(testerRequest.method || 'GET');
      setUrl(testerRequest.url || '');
      setBody(testerRequest.body || '{\n  \n}');
      
      if (Array.isArray(testerRequest.headers) && testerRequest.headers.length > 0) {
        // Ensure there is always an empty line at the end
        const requestHeaders = testerRequest.headers.map(h => ({ ...h }));
        if (requestHeaders[requestHeaders.length - 1].key !== '') {
          requestHeaders.push({ key: '', value: '', active: true });
        }
        setHeaders(requestHeaders);
      } else {
        setHeaders([
          { key: 'Accept', value: '*/*', active: true },
          { key: '', value: '', active: true }
        ]);
      }
      
      // Extract params from loaded URL
      isUpdatingParamsFromUrl.current = true;
      const parsedParams = parseUrlToParams(testerRequest.url || '');
      parsedParams.push({ key: '', value: '', active: true });
      setQueryParams(parsedParams);
      isUpdatingParamsFromUrl.current = false;

      // Clear previous response
      setResponse(null);
      
      // Reset loaded request
      setTesterRequest(null);
    }
  }, [testerRequest]);

  // Synchronize Query Params Grid -> URL Input
  useEffect(() => {
    if (isUpdatingParamsFromUrl.current) return;
    
    isUpdatingUrlFromParams.current = true;
    const cleanParams = queryParams.filter(p => p.key.trim() !== '' && p.active);
    
    let baseUrl = url.split('?')[0];
    if (cleanParams.length > 0) {
      const searchParams = new URLSearchParams();
      cleanParams.forEach(p => {
        searchParams.append(p.key.trim(), p.value);
      });
      setUrl(`${baseUrl}?${searchParams.toString()}`);
    } else {
      setUrl(baseUrl);
    }
    isUpdatingUrlFromParams.current = false;
  }, [queryParams]);

  // Synchronize URL Input -> Query Params Grid
  const handleUrlChange = (newUrl) => {
    setUrl(newUrl);
    
    if (isUpdatingUrlFromParams.current) return;
    
    isUpdatingParamsFromUrl.current = true;
    const parsed = parseUrlToParams(newUrl);
    // Ensure always one empty row
    parsed.push({ key: '', value: '', active: true });
    setQueryParams(parsed);
    isUpdatingParamsFromUrl.current = false;
  };

  const parseUrlToParams = (urlStr) => {
    try {
      const parsedUrl = new URL(urlStr);
      const params = [];
      parsedUrl.searchParams.forEach((val, key) => {
        params.push({ key, value: val, active: true });
      });
      return params;
    } catch (e) {
      // Fallback for incomplete URLs or relative paths
      try {
        const dummyUrl = new URL(urlStr, 'http://dummy.com');
        const params = [];
        dummyUrl.searchParams.forEach((val, key) => {
          params.push({ key, value: val, active: true });
        });
        return params;
      } catch (err) {
        return [];
      }
    }
  };

  // Helper grid line handlers
  const handleGridChange = (index, field, value, type, grid, setGrid) => {
    const updatedGrid = [...grid];
    updatedGrid[index][field] = value;
    
    // Auto-create empty last line
    if (index === grid.length - 1 && (field === 'key' || field === 'value') && value !== '') {
      updatedGrid.push({ key: '', value: '', active: true });
    }
    
    setGrid(updatedGrid);
  };

  const deleteGridRow = (index, grid, setGrid) => {
    if (grid.length === 1) {
      setGrid([{ key: '', value: '', active: true }]);
      return;
    }
    const updatedGrid = grid.filter((_, idx) => idx !== index);
    setGrid(updatedGrid);
  };

  // Validate Body JSON
  const isJsonBodyValid = () => {
    if (!body || body.trim() === '' || body.trim() === '{}') return true;
    try {
      JSON.parse(body);
      return true;
    } catch (e) {
      return false;
    }
  };

  const handleFormatJson = () => {
    try {
      const parsed = JSON.parse(body);
      setBody(JSON.stringify(parsed, null, 2));
    } catch (e) {
      alert('Cannot format invalid JSON');
    }
  };

  // Send request execution
  const handleSend = async () => {
    if (!url) return;
    setLoading(true);
    setResponse(null);
    setActiveResponseTab('body');

    // Clean headers for API proxy
    const cleanHeaders = headers.filter(h => h.key.trim() !== '' && h.active);

    try {
      const resData = await api.sendProxyRequest({
        method,
        url,
        headers: cleanHeaders,
        body: ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) ? body : null
      });
      setResponse(resData);
    } catch (err) {
      setResponse({
        status: 0,
        statusText: 'Failed to send request',
        headers: {},
        data: { error: err.message },
        isJson: true,
        time: 0,
        size: 0
      });
    } finally {
      setLoading(false);
    }
  };

  // Saved requests functions
  const openSaveModal = async () => {
    try {
      const cols = await api.getCollections();
      setCollectionsList(cols);
      
      // Generate default request name
      let defaultName = 'New Request';
      try {
        const parsedUrl = new URL(url);
        const pathSegments = parsedUrl.pathname.split('/').filter(s => s.trim() !== '');
        if (pathSegments.length > 0) {
          defaultName = `${method} - ${pathSegments[pathSegments.length - 1]}`;
        } else {
          defaultName = `${method} - ${parsedUrl.hostname}`;
        }
      } catch (e) {
        defaultName = `${method} - ${url}`;
      }

      setSaveName(defaultName);
      if (cols.length > 0) {
        setSaveCollectionId(cols[0].id.toString());
      }
      setSaveStatus(null);
      setIsSaveModalOpen(true);
    } catch (err) {
      console.error('Failed to open save modal:', err);
    }
  };

  const handleCreateCollection = async (e) => {
    e.preventDefault();
    if (!newCollectionName.trim()) return;
    
    try {
      const newCol = await api.createCollection(newCollectionName.trim());
      setCollectionsList([...collectionsList, newCol]);
      setSaveCollectionId(newCol.id.toString());
      setNewCollectionName('');
      setIsCreatingCollection(false);
    } catch (err) {
      console.error('Failed to create collection:', err);
    }
  };

  const handleSaveRequest = async () => {
    if (!saveName.trim() || !saveCollectionId) return;

    // Filter headers to only active and non-empty
    const activeHeaders = headers.filter(h => h.key.trim() !== '' && h.active);

    try {
      await api.saveRequest({
        collection_id: parseInt(saveCollectionId, 10),
        name: saveName.trim(),
        url,
        method,
        headers: activeHeaders,
        body: ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) ? body : ''
      });
      setSaveStatus('success');
      setTimeout(() => {
        setIsSaveModalOpen(false);
        setSaveStatus(null);
      }, 1000);
    } catch (err) {
      console.error('Failed to save request:', err);
      setSaveStatus('error');
    }
  };

  // Utility to determine status class
  const getStatusClass = (status) => {
    if (status >= 200 && status < 300) return 'status-success';
    if (status >= 400) return 'status-error';
    return 'status-info';
  };

  return (
    <div className="content-inner workspace-container">
      {/* Request Header Panel */}
      <div className="request-bar">
        <select
          value={method}
          onChange={(e) => setMethod(e.target.value)}
          className="method-select"
        >
          <option value="GET">GET</option>
          <option value="POST">POST</option>
          <option value="PUT">PUT</option>
          <option value="PATCH">PATCH</option>
          <option value="DELETE">DELETE</option>
        </select>
        <div className="url-input-container">
          <input
            type="text"
            className="url-input"
            value={url}
            onChange={(e) => handleUrlChange(e.target.value)}
            placeholder="Enter request URL (e.g. https://api.example.com/data)"
          />
        </div>
        <button
          className="btn btn-primary btn-send"
          onClick={handleSend}
          disabled={loading || !url}
        >
          {loading ? 'Sending...' : <><Send size={16} /> Send</>}
        </button>
        <button className="btn btn-secondary btn-save" onClick={openSaveModal} disabled={!url}>
          <Save size={16} />
          <span className="desktop-only">Save</span>
        </button>
      </div>

      {/* Workspace Split Layout */}
      <div className="tester-split">
        {/* Request Panel */}
        <div className="glass-panel pane-card">
          <div className="pane-header">
            <h2 className="pane-title">Request Options</h2>
          </div>
          
          <div className="tabs-container">
            <button
              className={`tab-btn ${activeRequestTab === 'params' ? 'active' : ''}`}
              onClick={() => setActiveRequestTab('params')}
            >
              Params ({queryParams.filter(q => q.key.trim() !== '').length})
            </button>
            <button
              className={`tab-btn ${activeRequestTab === 'headers' ? 'active' : ''}`}
              onClick={() => setActiveRequestTab('headers')}
            >
              Headers ({headers.filter(h => h.key.trim() !== '').length})
            </button>
            {['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) && (
              <button
                className={`tab-btn ${activeRequestTab === 'body' ? 'active' : ''}`}
                onClick={() => setActiveRequestTab('body')}
              >
                Body
              </button>
            )}
          </div>

          <div className="tab-content">
            {activeRequestTab === 'params' && (
              <div className="params-grid">
                {queryParams.map((param, idx) => (
                  <div key={idx} className="grid-row">
                    <input
                      type="checkbox"
                      className="grid-checkbox"
                      checked={param.active}
                      onChange={(e) => handleGridChange(idx, 'active', e.target.checked, 'params', queryParams, setQueryParams)}
                    />
                    <input
                      type="text"
                      className="grid-input"
                      value={param.key}
                      onChange={(e) => handleGridChange(idx, 'key', e.target.value, 'params', queryParams, setQueryParams)}
                      placeholder="Parameter Key"
                    />
                    <input
                      type="text"
                      className="grid-input"
                      value={param.value}
                      onChange={(e) => handleGridChange(idx, 'value', e.target.value, 'params', queryParams, setQueryParams)}
                      placeholder="Value"
                    />
                    <button
                      className="grid-delete-btn"
                      onClick={() => deleteGridRow(idx, queryParams, setQueryParams)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {activeRequestTab === 'headers' && (
              <div className="params-grid">
                {headers.map((header, idx) => (
                  <div key={idx} className="grid-row">
                    <input
                      type="checkbox"
                      className="grid-checkbox"
                      checked={header.active}
                      onChange={(e) => handleGridChange(idx, 'active', e.target.checked, 'headers', headers, setHeaders)}
                    />
                    <input
                      type="text"
                      className="grid-input"
                      value={header.key}
                      onChange={(e) => handleGridChange(idx, 'key', e.target.value, 'headers', headers, setHeaders)}
                      placeholder="Header Key"
                    />
                    <input
                      type="text"
                      className="grid-input"
                      value={header.value}
                      onChange={(e) => handleGridChange(idx, 'value', e.target.value, 'headers', headers, setHeaders)}
                      placeholder="Value"
                    />
                    <button
                      className="grid-delete-btn"
                      onClick={() => deleteGridRow(idx, headers, setHeaders)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {activeRequestTab === 'body' && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) && (
              <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
                <div className="editor-actions">
                  <button className="btn btn-secondary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }} onClick={handleFormatJson}>
                    Format JSON
                  </button>
                </div>
                <div className="editor-wrapper">
                  <Editor
                    height="100%"
                    language="json"
                    theme="vs-dark"
                    value={body}
                    onChange={(val) => setBody(val || '')}
                    options={{
                      minimap: { enabled: false },
                      scrollbar: { vertical: 'auto', horizontal: 'auto' },
                      fontSize: 13,
                      lineNumbers: 'on',
                      wordWrap: 'on',
                      formatOnPaste: true,
                      formatOnType: true
                    }}
                  />
                  <div className={`json-indicator ${isJsonBodyValid() ? 'json-valid' : 'json-invalid'}`}>
                    {isJsonBodyValid() ? 'JSON Valid' : 'JSON Invalid'}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Response Panel */}
        <div className="glass-panel pane-card">
          <div className="pane-header">
            <h2 className="pane-title">Response Viewer</h2>
          </div>

          {!response && !loading && (
            <div className="empty-state">
              <Play className="empty-state-icon" size={48} />
              <span className="empty-state-title">Hit send to fetch response</span>
              <span className="empty-state-desc">Enter a valid endpoint, configure options, and execute the request to view outputs.</span>
            </div>
          )}

          {loading && (
            <div className="empty-state">
              <div className="logo-icon" style={{ animation: 'spin 1.5s linear infinite' }}>
                <Send size={32} />
              </div>
              <span className="empty-state-title">Sending HTTP Request</span>
              <span className="empty-state-desc">Proxying payload to {url}...</span>
            </div>
          )}

          {response && !loading && (
            <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              {/* Response Stats */}
              <div className="response-status-bar">
                <div className="response-info-badge">
                  <span>Status:</span>
                  <span className={`status-badge ${getStatusClass(response.status)}`}>
                    {response.status} {response.statusText}
                  </span>
                </div>
                <div className="response-info-badge">
                  <span>Time:</span>
                  <span style={{ color: 'var(--text-primary)' }}>{response.time} ms</span>
                </div>
                <div className="response-info-badge">
                  <span>Size:</span>
                  <span style={{ color: 'var(--text-primary)' }}>
                    {response.size > 1024 ? `${(response.size / 1024).toFixed(2)} KB` : `${response.size} B`}
                  </span>
                </div>
              </div>

              {/* Response tabs */}
              <div className="tabs-container">
                <button
                  className={`tab-btn ${activeResponseTab === 'body' ? 'active' : ''}`}
                  onClick={() => setActiveResponseTab('body')}
                >
                  Response Body
                </button>
                <button
                  className={`tab-btn ${activeResponseTab === 'headers' ? 'active' : ''}`}
                  onClick={() => setActiveResponseTab('headers')}
                >
                  Headers ({Object.keys(response.headers || {}).length})
                </button>
                {!response.isJson && typeof response.data === 'string' && response.data.trim().startsWith('<') && (
                  <button
                    className={`tab-btn ${activeResponseTab === 'preview' ? 'active' : ''}`}
                    onClick={() => setActiveResponseTab('preview')}
                  >
                    HTML Preview
                  </button>
                )}
              </div>

              <div className="tab-content">
                {activeResponseTab === 'body' && (
                  <div className="editor-wrapper">
                    <Editor
                      height="100%"
                      language={response.isJson ? 'json' : 'html'}
                      theme="vs-dark"
                      value={response.isJson ? JSON.stringify(response.data, null, 2) : (typeof response.data === 'string' ? response.data : JSON.stringify(response.data))}
                      options={{
                        readOnly: true,
                        minimap: { enabled: false },
                        scrollbar: { vertical: 'auto', horizontal: 'auto' },
                        fontSize: 13,
                        wordWrap: 'on'
                      }}
                    />
                  </div>
                )}

                {activeResponseTab === 'headers' && (
                  <div style={{ overflowY: 'auto', flex: 1 }}>
                    <table className="response-headers-table">
                      <thead>
                        <tr>
                          <th>Header</th>
                          <th>Value</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Object.entries(response.headers || {}).map(([key, val]) => (
                          <tr key={key}>
                            <td style={{ color: 'var(--color-primary)' }}>{key}</td>
                            <td>{val}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {activeResponseTab === 'preview' && (
                  <div className="preview-container">
                    <iframe
                      title="HTML Response Preview"
                      className="preview-iframe"
                      srcDoc={response.data}
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Save Modal */}
      {isSaveModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Save Request</h3>
              <button className="modal-close" onClick={() => setIsSaveModalOpen(false)}>×</button>
            </div>
            
            {saveStatus === 'success' && (
              <div className="empty-state" style={{ padding: '1rem 0' }}>
                <Check size={40} style={{ color: 'var(--color-get)' }} />
                <span className="empty-state-title" style={{ color: 'var(--color-get)' }}>Saved Successfully!</span>
              </div>
            )}

            {saveStatus === 'error' && (
              <div className="empty-state" style={{ padding: '1rem 0' }}>
                <AlertCircle size={40} style={{ color: 'var(--color-delete)' }} />
                <span className="empty-state-title" style={{ color: 'var(--color-delete)' }}>Save Failed</span>
                <span className="empty-state-desc">Something went wrong. Please check your backend connection.</span>
              </div>
            )}

            {saveStatus === null && (
              <>
                <div className="form-group">
                  <label className="form-label">Request Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={saveName}
                    onChange={(e) => setSaveName(e.target.value)}
                    placeholder="Enter request name"
                  />
                </div>

                <div className="form-group">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                    <label className="form-label" style={{ margin: 0 }}>Select Collection</label>
                    <button
                      className="btn btn-secondary"
                      style={{ padding: '0.15rem 0.4rem', fontSize: '0.75rem', borderRadius: '4px' }}
                      onClick={() => setIsCreatingCollection(!isCreatingCollection)}
                    >
                      {isCreatingCollection ? 'Cancel' : 'New Collection'}
                    </button>
                  </div>

                  {isCreatingCollection ? (
                    <form onSubmit={handleCreateCollection} style={{ display: 'flex', gap: '0.25rem' }}>
                      <input
                        type="text"
                        className="form-input"
                        style={{ flex: 1, padding: '0.5rem' }}
                        value={newCollectionName}
                        onChange={(e) => setNewCollectionName(e.target.value)}
                        placeholder="Collection name..."
                        autoFocus
                      />
                      <button type="submit" className="btn btn-primary" style={{ padding: '0.5rem' }}>
                        Create
                      </button>
                    </form>
                  ) : (
                    <select
                      className="form-select"
                      value={saveCollectionId}
                      onChange={(e) => setSaveCollectionId(e.target.value)}
                    >
                      {collectionsList.map(col => (
                        <option key={col.id} value={col.id}>{col.name}</option>
                      ))}
                      {collectionsList.length === 0 && (
                        <option value="">No collections found</option>
                      )}
                    </select>
                  )}
                </div>

                <div className="modal-actions">
                  <button className="btn btn-secondary" onClick={() => setIsSaveModalOpen(false)}>
                    Cancel
                  </button>
                  <button
                    className="btn btn-primary"
                    onClick={handleSaveRequest}
                    disabled={!saveName.trim() || !saveCollectionId}
                  >
                    Save Request
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
