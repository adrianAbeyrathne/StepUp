import React, { useState } from 'react';
import { testConnection } from '../services/apiClient';

/**
 * APIConnectionTest Component
 * 
 * A simple component to test backend connectivity
 * 
 * Add to your App or any page to verify connection:
 * <APIConnectionTest />
 */
export function APIConnectionTest() {
  const [status, setStatus] = useState('idle'); // idle, loading, success, error
  const [response, setResponse] = useState(null);
  const [error, setError] = useState(null);

  const handleTest = async () => {
    setStatus('loading');
    setError(null);
    setResponse(null);

    try {
      const data = await testConnection();
      setResponse(data);
      setStatus('success');
    } catch (err) {
      setError(err.message);
      setStatus('error');
    }
  };

  return (
    <div style={{ padding: '20px', border: '1px solid #ddd', borderRadius: '8px', margin: '20px 0' }}>
      <h3>🧪 Backend Connection Test</h3>
      
      <button 
        onClick={handleTest}
        disabled={status === 'loading'}
        style={{
          padding: '10px 20px',
          fontSize: '16px',
          cursor: status === 'loading' ? 'not-allowed' : 'pointer',
          backgroundColor: status === 'loading' ? '#ccc' : '#007bff',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
        }}
      >
        {status === 'loading' ? 'Testing...' : 'Test API Connection'}
      </button>

      {status === 'success' && (
        <div style={{ marginTop: '15px', padding: '10px', backgroundColor: '#d4edda', borderRadius: '4px' }}>
          <p style={{ color: '#155724', margin: '0 0 10px 0' }}>✅ Connection Successful!</p>
          <pre style={{ margin: '0', overflow: 'auto', fontSize: '12px' }}>
            {JSON.stringify(response, null, 2)}
          </pre>
        </div>
      )}

      {status === 'error' && (
        <div style={{ marginTop: '15px', padding: '10px', backgroundColor: '#f8d7da', borderRadius: '4px' }}>
          <p style={{ color: '#721c24', margin: '0 0 10px 0' }}>❌ Connection Failed</p>
          <pre style={{ margin: '0', overflow: 'auto', fontSize: '12px', color: '#721c24' }}>
            {error}
          </pre>
          <p style={{ fontSize: '12px', color: '#721c24', marginTop: '10px' }}>
            💡 Make sure backend is running: <code>npm run dev</code> in backend folder
          </p>
        </div>
      )}
    </div>
  );
}

export default APIConnectionTest;
