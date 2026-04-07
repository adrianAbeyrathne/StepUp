## ⚡ 30-SECOND TEST - RUN THIS NOW

### Step 1: Open Browser
- Go to `http://localhost:3001` (frontend)

### Step 2: Open Console
- Press **F12**
- Click **Console** tab

### Step 3: Copy-Paste This
```javascript
fetch('http://localhost:5000/api/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: "Test User",
    email: "test" + Date.now() + "@stepup.local",
    password: "TestPassword123",
    role: "Student"
  })
})
.then(r => r.json())
.then(d => console.log(d.success ? "✅ CREATED!" : "❌ FAILED: " + d.message))
.catch(e => console.log("❌ ERROR: " + e.message))
```

### Step 4: Expect See
- ✅ `✅ CREATED!` = SUCCESS (user saved to MongoDB)
- ❌ `❌ ERROR: ...` = Backend not responding or MongoDB error

---

## ✅ If you see "✅ CREATED!"

1. Go to MongoDB Atlas: https://cloud.mongodb.com
2. Click cluster0 → Collections
3. Database: **stepup** → Collection: **users**
4. **Your user is there!** ✅

---

## ❌ If you see error

Check:
1. Backend running? → See terminal output (MongoDB Connected: ...)
2. Port 5000? → Try `http://localhost:5000/api/test` in browser
3. MongoDB connected? → Should show in backend terminal

---

## 🎉 Congratulations!
Your full stack works:
- Backend ✅
- MongoDB ✅
- Data saved ✅
