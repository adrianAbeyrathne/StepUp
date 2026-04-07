# Frontend to Backend Connection Setup

## ✅ Changes Made

### 1. API Configuration File
**File**: `frontend/src/config/api.js`
- Defines API base URL: `http://localhost:5000/api`
- Maps all API endpoints (auth, materials, classrooms, etc.)
- Configurable via environment variable `VITE_API_URL`

### 2. API Client Service
**File**: `frontend/src/services/apiClient.js`
- HTTP client with fetch-based requests
- Automatic token handling from localStorage
- Request timeout and error handling
- Service functions for:
  - Auth (login, register)
  - Materials (CRUD operations)
  - Classrooms (CRUD operations)
  - Notifications
  - Test connection
- Example: `testConnection()`, `authService.login()`, `materialService.list()`

### 3. API Test Hook
**File**: `frontend/hooks/useAPITest.js`
- React hook for testing backend connection
- Usage: `const { status, data, error, runTest } = useAPITest()`
- Call `runTest()` to test connection

### 4. Vite Configuration Update
**File**: `vite.config.js`
- Added proxy: `/api/*` → `http://localhost:5000`
- Helps with CORS in development
- Auto-loads environment variables

### 5. Environment Variables
**File**: `.env.local`
- `VITE_API_URL=http://localhost:5000/api`
- Can override if backend runs on different port

## 🧪 Testing Connection

### Option 1: Browser Console (Easiest)
1. Frontend URL: `http://localhost:3001`
2. Open DevTools (F12) → Console tab
3. Paste this code:

```javascript
// Test 1: Direct fetch
fetch('http://localhost:5000/api/test')
  .then(r => r.json())
  .then(data => console.log('✅ Connected:', data))
  .catch(err => console.error('❌ Error:', err));
```

### Option 2: React Component Test
Create a test component to verify connection:

```jsx
import { useEffect, useState } from 'react';
import { testConnection } from './src/services/apiClient';

export function TestConnection() {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  
  const test = async () => {
    setLoading(true);
    try {
      const data = await testConnection();
      setResult(data);
    } catch (err) {
      setResult(err.message);
    }
    setLoading(false);
  };
  
  return (
    <div>
      <button onClick={test}>{loading ? 'Testing...' : 'Test API'}</button>
      {result && <pre>{JSON.stringify(result, null, 2)}</pre>}
    </div>
  );
}
```

### Option 3: Direct API Call in Component
```javascript
import { authService } from './src/services/apiClient';

// Login
const loginResult = await authService.login('user@example.com', 'password');

// Get materials
const materials = await materialService.list({ module: 'IT1001' });

// Get classroom
const classroom = await classroomService.get('classroom-id');
```

## 🛠️ Next Steps

1. **Test the connection** using one of the methods above
2. **Update AuthContext** to use `authService.login()` instead of localStorage-only
3. **Update components** to fetch real data from backend instead of using localStorage
4. **Add error handling** for network timeouts and failures
5. **Implement proper authentication** token storage and refresh

## ⚠️ Current Status

- ✅ Backend running: `http://localhost:5000`
- ✅ Frontend running: `http://localhost:3001`
- ✅ API client configured
- ⏳ Components still using localStorage (need migration)

## 📝 File Structure Created

```
frontend/
├── .env.local                           (new - env vars)
├── vite.config.js                       (updated - added proxy)
├── TEST_API_CONNECTION.js               (new - test script)
├── src/
│   ├── config/
│   │   └── api.js                      (new - API config)
│   ├── services/
│   │   └── apiClient.js                (new - API client)
│   └── hooks/
│       └── useAPITest.js               (new - test hook)
└── context/
    └── AuthContext.jsx                 (existing - needs update)
```

## 🔍 Troubleshooting

### CORS Errors?
- Ensure backend has CORS enabled (should be by default)
- Check vite.config.js proxy is active
- Backend and frontend URLs must be correct

### Connection Timeout?
- Verify backend is still running: `npm run dev` in backend folder
- Check it's listening on port 5000: `http://localhost:5000/api/test`
- Check firewall isn't blocking port 5000

### 404 on /api/test?
- Backend might not have test endpoint defined
- Check backend/server.js for route definition
