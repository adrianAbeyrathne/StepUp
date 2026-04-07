## ⚡ Quick Test - Copy & Paste This Now

### 🔧 Prerequisite
- Backend running: `npm run dev` in `d:\StepUp\backend`
- MongoDB connected and accessible

---

### 📌 Browser Console Test (Fastest)

**Open DevTools**: Press `F12` on `http://localhost:3001` → Console tab

**Copy & Paste This**:

```javascript
const testData = {
  name: "MongoDB Test User " + Date.now(),
  email: `mongotest${Date.now()}@stepup.local`,
  password: "TestPassword123",
  role: "Student"
};

console.log('📤 Creating user:', testData.email);

fetch('http://localhost:5000/api/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(testData)
})
  .then(r => r.json())
  .then(d => {
    if (d.success) {
      console.log('✅ SUCCESS! User ID:', d.data.user.id);
      console.log('📧 Email:', d.data.user.email);
      console.log('🔐 Token:', d.data.token);
      console.log('Go to MongoDB Atlas → Collections → users to verify!');
    } else {
      console.log('❌ FAILED:', d.message);
    }
  })
  .catch(e => console.log('❌ ERROR:', e.message));
```

---

### 📮 Postman Test

**Request Setup**:
- Method: `POST`
- URL: `http://localhost:5000/api/auth/register`
- Body (raw JSON):

```json
{
  "name": "Test User",
  "email": "testuser@stepup.local",
  "password": "TestPassword123",
  "role": "Student"
}
```

Click **Send** → Look for `"success": true`

---

### 🔑 Backend Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/api/auth/register` | Create new user |
| POST | `/api/auth/login` | Login with email/password |
| GET | `/api/auth/profile` | Get user profile (protected) |

---

### 📍 Verify in MongoDB Atlas

1. Go to [MongoDB Atlas](https://account.mongodb.com)
2. Select **cluster0** → **Collections**
3. Database: **stepup** → Collection: **users**
4. Look for your test user!

✅ You should see:
- `_id`: Unique ID
- `name`: Your test name
- `email`: Your test email
- `password`: Hashed (encrypted)
- `role`: "Student"
- `trustScore`: 100
- `createdAt`: Timestamp

---

### ⚡ All 4 Test Users (Quick Create)

```javascript
const users = [
  { name: 'Test Student', email: `student${Date.now()}@test.com`, password: 'Pass123', role: 'Student' },
  { name: 'Test Tutor', email: `tutor${Date.now()}@test.com`, password: 'Pass123', role: 'Tutor' },
  { name: 'Test Rep', email: `rep${Date.now()}@test.com`, password: 'Pass123', role: 'Representative' },
  { name: 'Test Admin', email: `admin${Date.now()}@test.com`, password: 'Pass123', role: 'Admin' }
];

users.forEach(user => {
  fetch('http://localhost:5000/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(user)
  })
    .then(r => r.json())
    .then(d => console.log(d.success ? `✅ ${user.role} created` : `❌ ${user.role} failed`))
    .catch(e => console.log(`❌ Error: ${e.message}`));
});
```

---

### 📋 Troubleshooting

| Issue | Solution |
|-------|----------|
| "Cannot reach server" | Check backend running on :5000 |
| "MongoDB Connection Error" | Check .env MONGO_URI is correct |
| "Email already exists" | Use different email (timestamp helps) |
| "Password too short" | Use 6+ characters |
| "Invalid email" | Use format: `name@domain.com` |

**✅ Ready? Run the browser console test now!**
