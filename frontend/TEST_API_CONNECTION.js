#!/usr/bin/env node

/**
 * Quick API Connection Test
 * 
 * Run this from browser console or Node.js to test connection
 * 
 * In Browser Console:
 * 1. Go to http://localhost:3001
 * 2. Open DevTools (F12)
 * 3. Go to Console tab
 * 4. Paste and run the code below
 * 
 * Or import in your React component:
 * import { testConnection } from './services/apiClient';
 * 
 * Then call:
 * testConnection().then(response => console.log('Success:', response))
 *                 .catch(error => console.error('Error:', error));
 */

// Test 1: Direct Fetch (Browser Console Compatible)
async function testDirectFetch() {
  console.log('🔍 Test 1: Direct fetch to /api/test');
  try {
    const response = await fetch('http://localhost:5000/api/test');
    const data = await response.json();
    console.log('✅ Success:', data);
    return data;
  } catch (error) {
    console.error('❌ Error:', error.message);
    throw error;
  }
}

// Test 2: Using API Client
async function testAPIClient() {
  console.log('🔍 Test 2: Using configured API Client');
  try {
    const { testConnection } = await import('./services/apiClient.js');
    const response = await testConnection();
    console.log('✅ Success:', response);
    return response;
  } catch (error) {
    console.error('❌ Error:', error.message);
    throw error;
  }
}

// Test 3: Using Proxy (development)
async function testWithProxy() {
  console.log('🔍 Test 3: Using Vite proxy /api/test');
  try {
    const response = await fetch('/api/test');
    const data = await response.json();
    console.log('✅ Success:', data);
    return data;
  } catch (error) {
    console.error('❌ Error:', error.message);
    throw error;
  }
}

// Export for use
export { testDirectFetch, testAPIClient, testWithProxy };

// If running in Node.js, run tests
if (typeof window === 'undefined') {
  console.log('Running tests in Node.js environment...');
  testDirectFetch().catch(() => {
    console.log('ℹ️  Direct fetch test failed (expected in Node.js without proper setup)');
  });
}
