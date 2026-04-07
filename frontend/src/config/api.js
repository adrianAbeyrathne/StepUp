// API Configuration
const API_BASE_URL = process.env.VITE_API_URL || 'http://localhost:5000/api';

export const API_CONFIG = {
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
};

export const API_ENDPOINTS = {
  // Auth
  auth: {
    login: '/auth/login',
    register: '/auth/register',
    verify: '/auth/verify',
  },
  
  // Materials
  materials: {
    list: '/materials',
    get: (id) => `/materials/${id}`,
    create: '/materials',
    update: (id) => `/materials/${id}`,
    delete: (id) => `/materials/${id}`,
  },
  
  // Classrooms
  classrooms: {
    list: '/classrooms',
    get: (id) => `/classrooms/${id}`,
    create: '/classrooms',
    update: (id) => `/classrooms/${id}`,
    delete: (id) => `/classrooms/${id}`,
  },
  
  // Verification
  verification: {
    pending: '/verification/pending',
    verify: '/verification/verify',
    reject: '/verification/reject',
  },
  
  // Notifications
  notifications: {
    list: '/notifications',
    markRead: '/notifications/mark-read',
  },
  
  // Test
  test: '/test',
};

export default API_CONFIG;
