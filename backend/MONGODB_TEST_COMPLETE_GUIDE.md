# 🎯 Complete MongoDB Test Guide - StepUp

## ✅ Current Status

| Component | Status | Details |
|-----------|--------|---------|
| **Backend** | ✅ Running | `http://localhost:5000` |
| **MongoDB** | ✅ Connected | `cluster0.tljpzbh.mongodb.net` |
| **Frontend** | ✅ Running | `http://localhost:3001` |
| **Database** | ✅ Ready | `stepup` database, empty collections |

---

## 🏗️ System Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Browser (Frontend)                   │
│              http://localhost:3001                      │
│  ┌──────────────────────────────────────────────────┐  │
│  │  React SPA + API Client                          │  │
│  │  DevTools Console (F12)                          │  │
│  └─────────────────────┬──────────────────────────┘  │
└────────────────────────┼──────────────────────────────┘
                         │ HTTP/JSON
                         │ POST /api/auth/register
                         ↓
┌─────────────────────────────────────────────────────────┐
│              Backend (Node.js + Express)                │
│              http://localhost:5000                      │
│  ┌──────────────────────────────────────────────────┐  │
│  │  Routes: /api/auth/register                      │  │
│  │  Controller: authController.js                   │  │
│  │  Model: User (name, email, password, role)       │  │
│  └─────────────────────┬──────────────────────────┘  │
└────────────────────────┼──────────────────────────────┘
                         │ MongoDB Driver
                         │ Save User Document
                         ↓
┌─────────────────────────────────────────────────────────┐
│            MongoDB Atlas (Cloud Database)               │
│         cluster0.tljpzbh.mongodb.net                    │
│  ┌──────────────────────────────────────────────────┐  │
│  │  Database: stepup                                │  │
│  │  Collection: users                               │  │
│  │  Document: { _id, name, email, password, ... }  │  │
│  └──────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

---

## 📋 Registration Request/Response Flow

### Request (Browser → Backend)
```
POST /api/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecurePassword123",
  "role": "Student"  // optional
}
```

### Processing (Backend)
1. ✅ Validate: All required fields present
2. ✅ Check: Email not already registered
3. ✅ Hash: Password encrypted with bcrypt
4. ✅ Save: User document created in MongoDB
5. ✅ Generate: JWT token for authentication
6. ✅ Return: Success response with token

### Response (Backend → Browser)
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "507f1f77bcf86cd799439011",
      "name": "John Doe",
      "email": "john@example.com",
      "role": "Student",
      "trustScore": 100
    }
  }
}
```

### In MongoDB (Persisted)
```json
{
  "_id": ObjectId("507f1f77bcf86cd799439011"),
  "name": "John Doe",
  "email": "john@example.com",
  "password": "$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcg7b3XeKeUxWdeS86E36P4/DJm",  // hashed
  "role": "Student",
  "trustScore": 100,
  "isVerified": false,
  "createdAt": ISODate("2026-04-06T12:30:45.123Z"),
  "__v": 0
}
```

---

## 🧪 READY TO TEST - Choose Your Method

### **METHOD 1: Browser Console (⭐ EASIEST)**

**Steps**:
1. Open Frontend: `http://localhost:3001`
2. Press `F12` → Go to `Console` tab
3. Paste the code below
4. Press Enter
5. Check response in console

**Code to Paste**:
```javascript
const testData = {
  name: "MongoDB Test " + Date.now(),
  email: `test${Date.now()}@stepup.local`,
  password: "TestPass123",
  role: "Student"
};

console.log('📤 Registering user:', testData.email);

fetch('http://localhost:5000/api/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(testData)
})
  .then(response => response.json())
  .then(data => {
    if (data.success) {
      console.log('✅ SUCCESS!');
      console.log('User ID:', data.data.user.id);
      console.log('Email:', data.data.user.email);
      console.log('Token:', data.data.token.substring(0, 50) + '...');
      console.log('\n🔍 Now check MongoDB Atlas:');
      console.log('  1. Go to: https://cloud.mongodb.com');
      console.log('  2. Cluster → Collections');
      console.log('  3. Database: stepup → Collection: users');
      console.log('  4. You should see your new user!');
    } else {
      console.log('❌ FAILED:', data.message);
    }
  })
  .catch(error => console.error('❌ ERROR:', error));
```

**Expected Console Output**:
```
📤 Registering user: test1712422800000@stepup.local
✅ SUCCESS!
User ID: 507f1f77bcf86cd799439011
Email: test1712422800000@stepup.local
Token: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

🔍 Now check MongoDB Atlas:
  1. Go to: https://cloud.mongodb.com
  2. Cluster → Collections
  3. Database: stepup → Collection: users
  4. You should see your new user!
```

---

### **METHOD 2: Postman**

**Setup**:
1. Open Postman (or go to web.postman.co)
2. Click **+ New** → **HTTP**
3. Fill in:
   - **Method**: POST
   - **URL**: `http://localhost:5000/api/auth/register`

4. **Headers Tab**: Add `Content-Type: application/json`
5. **Body Tab** → Select **raw** → **JSON**
6. Paste:

```json
{
  "name": "Test User from Postman",
  "email": "postman_test@stepup.local",
  "password": "TestPassword123",
  "role": "Tutor"
}
```

7. Click **Send**
8. Look for green **200** status and `"success": true`

---

### **METHOD 3: Terminal / PowerShell**

**Run this in PowerShell**:

```powershell
$body = @{
    name = "Terminal Test User"
    email = "terminal_test@stepup.local"
    password = "TestPassword123"
    role = "Student"
} | ConvertTo-Json

$response = Invoke-WebRequest -Uri "http://localhost:5000/api/auth/register" `
  -Method POST `
  -Headers @{"Content-Type"="application/json"} `
  -Body $body

Write-Host "✅ Response:" -ForegroundColor Green
$response.Content | ConvertFrom-Json | ConvertTo-Json -Depth 10
```

---

## 🔍 Verify in MongoDB Atlas

### Step 1: Open MongoDB Atlas
1. Go to https://account.mongodb.com
2. Login with your credentials
3. Click **cluster0**

### Step 2: Browse Collections
1. Click **Collections** (or **Browse Collections**)
2. Select Database: **stepup**
3. Select Collection: **users**
4. **You should see your test user!**

### Step 3: Inspect User Document
Click on a user document to see all fields:
- `_id`: MongoDB ObjectID
- `name`: Your test name
- `email`: Your test email  
- `password`: **HASHED** (not plain text - this is good!)
- `role`: Student/Tutor/Admin/etc
- `trustScore`: 100
- `isVerified`: false
- `createdAt`: Timestamp

---

## 🎯 Success Criteria Checklist

- [ ] 1. Backend responds with **201 Created** status
- [ ] 2. Response includes `"success": true`
- [ ] 3. Response includes `token` (JWT)
- [ ] 4. Response includes `user.id`
- [ ] 5. **Password is HASHED** in MongoDB (not plain text)
- [ ] 6. User document appears in MongoDB Atlas
- [ ] 7. `trustScore` is 100
- [ ] 8. `isVerified` is false (needs email verification)
- [ ] 9. User can be created with different roles
- [ ] 10. Duplicate emails are rejected

---

## 🆘 Troubleshooting

### ❌ "Cannot reach server" / Connection refused
**Problem**: Backend not running  
**Fix**:
```powershell
cd d:\StepUp\backend
npm run dev
```

### ❌ "MongoDB Connection Error"
**Problem**: MongoDB connection string wrong or cluster down  
**Fix**:
1. Check `.env` file has correct `MONGO_URI`
2. Verify MongoDB Atlas cluster is running
3. Check IP whitelist includes your IP (or 0.0.0.0)

### ❌ "User with this email already exists"
**Problem**: Email was already registered  
**Fix**: Use unique email, e.g., `test${Date.now()}@stepup.local`

### ❌ "Name, email and password required"
**Problem**: Missing required fields  
**Fix**: Ensure all 3 fields in request body

### ❌ "Please provide a valid email"
**Problem**: Email format invalid  
**Fix**: Use format `name@domain.com`

### ❌ "Password must at least 6 characters"
**Problem**: Password too short  
**Fix**: Use 6+ character password

---

## 📊 Test Data Summary

After successful tests, your MongoDB should contain:

```
Database: stepup
├── Collection: users
│   ├── Document 1: Student
│   ├── Document 2: Tutor
│   ├── Document 3: Representative
│   └── Document 4: Admin
└── Collection: [empty]
    ├── classrooms
    ├── materials
    ├── notifications
    └── ...
```

---

## 🚀 Next Steps

After verifying users are saving to MongoDB:

1. **Test Login**:
   ```javascript
   {
     "email": "test@stepup.local",
     "password": "TestPassword123"
   }
   ```
   POST to `/api/auth/login`

2. **Create Test Materials**: POST to `/api/materials`

3. **Create Test Classrooms**: POST to `/api/classrooms`

4. **Build Frontend Integration**: Update React to use real API calls

---

## 📚 Key Files

| File | Purpose |
|------|---------|
| `backend/routes/authRoutes.js` | Auth endpoints mapping |
| `backend/controllers/authController.js` | Registration logic |
| `backend/models/User.js` | User schema & validation |
| `backend/.env` | MongoDB connection string |

---

**✅ YOU'RE READY! Pick a test method above and run it now!** 🎉
