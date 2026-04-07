// Hook for testing API connection
import { useState, useEffect } from 'react';
import { testConnection } from '../services/apiClient';

export function useAPITest() {
  const [status, setStatus] = useState('idle'); // idle, loading, success, error
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const runTest = async () => {
    setStatus('loading');
    setError(null);
    try {
      const response = await testConnection();
      setData(response);
      setStatus('success');
      console.log('✅ Backend connection successful:', response);
      return response;
    } catch (err) {
      setError(err.message);
      setStatus('error');
      console.error('❌ Backend connection failed:', err.message);
      throw err;
    }
  };

  return { status, data, error, runTest };
}

export default useAPITest;
