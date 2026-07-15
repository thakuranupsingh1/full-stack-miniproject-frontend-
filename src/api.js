/**
 * API client library to communicate with the local backend
 */

const API_BASE_URL = import.meta.env.DEV 
  ? '' 
  : 'https://fullstack-miniproject-backend.onrender.com';

// Helper to make fetch calls and handle JSON responses
async function request(url, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  const response = await fetch(`${API_BASE_URL}${url}`, {
    ...options,
    headers
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `HTTP error! Status: ${response.status}`);
  }

  return await response.json();
}

export const api = {
  // Proxy Request
  async sendProxyRequest({ method, url, headers, body }) {
    return request('/api/proxy', {
      method: 'POST',
      body: JSON.stringify({ method, url, headers, body })
    });
  },

  // Collections
  async getCollections() {
    return request('/api/collections');
  },

  async createCollection(name) {
    return request('/api/collections', {
      method: 'POST',
      body: JSON.stringify({ name })
    });
  },

  async deleteCollection(id) {
    return request(`/api/collections/${id}`, {
      method: 'DELETE'
    });
  },

  // Saved Requests
  async saveRequest({ collection_id, name, url, method, headers, body }) {
    return request('/api/requests', {
      method: 'POST',
      body: JSON.stringify({ collection_id, name, url, method, headers, body })
    });
  },

  async deleteRequest(id) {
    return request(`/api/requests/${id}`, {
      method: 'DELETE'
    });
  },

  // History
  async getHistory() {
    return request('/api/history');
  },

  async clearHistory() {
    return request('/api/history', {
      method: 'DELETE'
    });
  }
};
