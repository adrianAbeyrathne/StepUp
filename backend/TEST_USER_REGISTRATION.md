## MongoDB Test: Create a User

### 📋 Registration Endpoint Details

**Endpoint**: `POST /api/auth/register`
**Base URL**: `http://localhost:5000`
**Full URL**: `http://localhost:5000/api/auth/register`

**Required Fields**:
- `name` - User's full name (string)
- `email` - Valid email address (must be unique)
- `password` - Password (minimum 6 characters)

**Optional Fields**:
- `role` - User role: "Student" | "Tutor" | "Representative" | "Lecturer" | "Admin" (defaults to "Student")

**Response** (Success - 201):
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "token": "eyJhbGc...",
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

---

## 🧪 Test Method 1: Browser Console (Easiest)

### Step 1: Open Browser Console
1. Go to `http://localhost:3001` or `http://localhost:3000` (frontend)
2. Open DevTools (Press **F12**)
3. Go to **Console** tab

### Step 2: Paste This Code

Replace the email with a unique one each time (add timestamp for uniqueness):

```javascript
// Generate unique email
const timestamp = Date.now();
const testData = {
  name: "Test User " + timestamp,
  email: `testuser${timestamp}@stepup.local`,
  password: "testPassword123",
  role: "Student"
};

console.log('📤 Sending registration request...', testData);

fetch('http://localhost:5000/api/auth/register', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify(testData)
})
  .then(response => response.json())
  .then(data => {
    if (data.success) {
      console.log('✅ User Created Successfully!', data);
    } else {
      console.error('❌ Error:', data.message);
    }
  })
  .catch(error => console.error('❌ Network Error:', error));
```

### Expected Output in Console:
```
✅ User Created Successfully! 
{
  success: true,
  message: 'User registered successfully',
  data: {
    token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    user: {
      id: "507f1f77bcf86cd799439011",
      name: "Test User 1712422800000",
      email: "testuser1712422800000@stepup.local",
      role: "Student",
      trustScore: 100
    }
  }
}
```

---

## 🧪 Test Method 2: Postman (Recommended for API Testing)

### Step 1: Open Postman
- [Download Postman](https://www.postman.com/downloads/) if you don't have it
- Or use [Postman Web](https://web.postman.co)

### Step 2: Create Request
1. Click **+ New** → **HTTP**
2. Set:
   - **Method**: `POST`
   - **URL**: `http://localhost:5000/api/auth/register`

3. Go to **Body** tab
4. Select **raw** → **JSON**
5. Paste:

```json
{
  "name": "John Doe",
  "email": "john.doe@example.com",
  "password": "SecurePassword123",
  "role": "Student"
}
```

6. Click **Send**

### Expected Response:
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "token": "eyJhbGc...",
    "user": {
      "id": "507f1f77bcf86cd799439011",
      "name": "John Doe",
      "email": "john.doe@example.com",
      "role": "Student",
      "trustScore": 100
    }
  }
}
```

---

## 🧪 Test Method 3: cURL (Command Line)

Open any terminal and run:

```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Jane Smith",
    "email": "jane.smith@example.com", 
    "password": "SecurePass456",
    "role": "Tutor"
  }'
```

---

## ✅ Verify in MongoDB Atlas

After successful registration, verify the user was created:

### Step 1: Go to MongoDB Atlas
1. Open [MongoDB Atlas](https://account.mongodb.com/account/login)
2. Log in with your credentials
3. Go to your cluster (cluster0)
4. Click **Collections**

### Step 2: Browse Your Database
1. Select Database: **stepup** 
2. Select Collection: **users**
3. You should see your newly created user!

### Expected User Document:
```json
{
  "_id": ObjectId("507f1f77bcf86cd799439011"),
  "name": "Test User 1712422800000",
  "email": "testuser1712422800000@stepup.local",
  "password": "$2a$10$encrypted_hash_here",  // Hashed by bcrypt
  "role": "Student",
  "trustScore": 100,
  "isVerified": false,
  "createdAt": ISODate("2026-04-06T10:00:00.000Z"),
  "__v": 0
}
```

---

## 🆔 Test Different User Roles

Test creating each role type:

### Student (Default)
```javascript
{
  "name": "Alice Student",
  "email": "alice.student@stepup.local",
  "password": "Password123",
  "role": "Student"
}
```

### Tutor
```javascript
{
  "name": "Bob Tutor",
  "email": "bob.tutor@stepup.local",
  "password": "Password123",
  "role": "Tutor"
}
```

### Representative
```javascript
{
  "name": "Charlie Rep",
  "email": "charlie.rep@stepup.local",
  "password": "Password123",
  "role": "Representative"
}
```

### Admin
```javascript
{
  "name": "Diana Admin",
  "email": "diana.admin@stepup.local",
  "password": "Password123",
  "role": "Admin"
}
```

---

## ⚠️ Possible Errors & Solutions

### Error: "MongoDB Connection Error"
- ❌ Problem: Backend not connected to MongoDB
- ✅ Solution: Verify `.env` has correct `MONGO_URI`
- ✅ Solution: Check backend is running (`npm run dev`)
- ✅ Solution: Verify MongoDB connection string in MongoDB Atlas

### Error: "User with this email already exists"
- ❌ Problem: Email already registered
- ✅ Solution: Use a different email (add timestamp)
- ✅ Solution: Change timestamp in email: `testuser${Date.now()}@...`

### Error: "Name, email and password required"
- ❌ Problem: Missing required fields
- ✅ Solution: Ensure all 3 fields are present in request

### Error: "Please provide a valid email"
- ❌ Problem: Invalid email format
- ✅ Solution: Use format: `name@domain.com`

### Error: "Password must be at least 6 characters"
- ❌ Problem: Password too short
- ✅ Solution: Use password with 6+ characters

---

## 📊 Testing Checklist

- [ ] Backend running: `npm run dev` in backend folder
- [ ] MongoDB connected (test from browser console)
- [ ] Create first test user
- [ ] Check MongoDB Atlas for user document
- [ ] Verify password is hashed (not plain text)
- [ ] Test all 4 user roles (Student, Tutor, Rep, Admin)
- [ ] Verify each user has unique email
- [ ] Try duplicate email (should fail)
- [ ] Try invalid email format (should fail)
- [ ] Try short password (should fail)

---

## 🚀 Next Steps

1. **Run one of the test methods above** (Browser Console is easiest)
2. **Check MongoDB Atlas** to verify user was created
3. **Test the login endpoint** to authenticate
4. **Start building real features** once data layer is verified

Good luck! Let me know which method you choose and what results you get! 🎯
