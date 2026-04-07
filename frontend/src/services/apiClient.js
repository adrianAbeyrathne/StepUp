// API Client Service
import { API_CONFIG, API_ENDPOINTS } from '../config/api';

class APIClient {
  constructor(config = API_CONFIG) {
    this.baseURL = config.baseURL;
    this.timeout = config.timeout || 10000;
    this.defaultHeaders = config.headers || {};
  }

  /**
   * Perform HTTP request
   */
  async request(method, endpoint, data = null, headers = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const options = {
      method,
      headers: {
        ...this.defaultHeaders,
        ...headers,
      },
    };

    // Add auth token if available
    const token = localStorage.getItem('authToken');
    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    // Add body for POST, PUT, PATCH
    if (data && ['POST', 'PUT', 'PATCH'].includes(method)) {
      options.body = JSON.stringify(data);
    }

    try {
      const response = await Promise.race([
        fetch(url, options),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Request timeout')), this.timeout)
        ),
      ]);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`API Error [${method} ${endpoint}]:`, error.message);
      throw error;
    }
  }

  // HTTP Methods
  get(endpoint, headers) {
    return this.request('GET', endpoint, null, headers);
  }

  post(endpoint, data, headers) {
    return this.request('POST', endpoint, data, headers);
  }

  put(endpoint, data, headers) {
    return this.request('PUT', endpoint, data, headers);
  }

  patch(endpoint, data, headers) {
    return this.request('PATCH', endpoint, data, headers);
  }

  delete(endpoint, headers) {
    return this.request('DELETE', endpoint, null, headers);
  }
}

// Initialize and export client
export const apiClient = new APIClient(API_CONFIG);

/**
 * API Service Functions
 */

// Test Connection
export const testConnection = async () => {
  try {
    const response = await apiClient.get(API_ENDPOINTS.test);
    console.log('Backend connection test:', response);
    return response;
  } catch (error) {
    console.error('Backend connection failed:', error);
    throw error;
  }
};

// Auth Services
export const authService = {
  login: (email, password) =>
    apiClient.post(API_ENDPOINTS.auth.login, { email, password }),

  register: (userData) =>
    apiClient.post(API_ENDPOINTS.auth.register, userData),

  verify: (token) =>
    apiClient.get(`${API_ENDPOINTS.auth.verify}?token=${token}`),
};

// Material Services
export const materialService = {
  list: (filters) =>
    apiClient.get(`${API_ENDPOINTS.materials.list}?${new URLSearchParams(filters || {})}`),

  get: (id) =>
    apiClient.get(API_ENDPOINTS.materials.get(id)),

  create: (materialData) =>
    apiClient.post(API_ENDPOINTS.materials.create, materialData),

  update: (id, materialData) =>
    apiClient.put(API_ENDPOINTS.materials.update(id), materialData),

  delete: (id) =>
    apiClient.delete(API_ENDPOINTS.materials.delete(id)),
};

// Classroom Services
export const classroomService = {
  list: (filters) =>
    apiClient.get(`${API_ENDPOINTS.classrooms.list}?${new URLSearchParams(filters || {})}`),

  get: (id) =>
    apiClient.get(API_ENDPOINTS.classrooms.get(id)),

  create: (classroomData) =>
    apiClient.post(API_ENDPOINTS.classrooms.create, classroomData),

  update: (id, classroomData) =>
    apiClient.put(API_ENDPOINTS.classrooms.update(id), classroomData),

  delete: (id) =>
    apiClient.delete(API_ENDPOINTS.classrooms.delete(id)),
};

// Notification Services
export const notificationService = {
  list: () =>
    apiClient.get(API_ENDPOINTS.notifications.list),

  markRead: (notificationIds) =>
    apiClient.post(API_ENDPOINTS.notifications.markRead, { ids: notificationIds }),
};

export default apiClient;
