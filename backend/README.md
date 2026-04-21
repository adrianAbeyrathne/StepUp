# StepUp Backend API

Production-ready REST API backend for **StepUp** - a Collaborative Academic Growth Ecosystem for Sri Lankan university students.

This module handles **Content Lifecycle & Integrity Management** + **Collaborative Classroom Creation System**.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [Running the Server](#running-the-server)
- [API Documentation](#api-documentation)
  - [Authentication](#authentication)
  - [Materials](#materials)
  - [Verification](#verification)
  - [Versions](#versions)
  - [Reports](#reports)
  - [Classrooms](#classrooms)
  - [Notifications](#notifications)
- [Database Models](#database-models)
- [Security](#security)
- [Error Handling](#error-handling)
- [Project Structure](#project-structure)

---

## Features

### Content Lifecycle Management
- ✅ Material upload with role-based restrictions
- ✅ Content verification workflow (Pending → Verified/Rejected/Under Review)
- ✅ Version control for materials
- ✅ Content reporting and moderation system
- ✅ Trust score system (rewards verification, penalizes removed content)
- ✅ Download tracking and analytics

### Collaborative Classrooms
- ✅ Private and Shared classroom creation
- ✅ Member management (invite, join requests, approve/reject)
- ✅ Material sharing within classrooms
- ✅ Discussion threads with nested replies
- ✅ Session scheduling for peer tutoring
- ✅ Pinned resources for quick access

### Notifications
- ✅ Real-time notification system
- ✅ Notification types: Verification updates, Classroom invites, Material updates, Reports, Join requests
- ✅ Read/unread tracking

---

## Tech Stack

- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** MongoDB with Mongoose ODM
- **Authentication:** JWT (JSON Web Tokens)
- **Password Hashing:** bcryptjs
- **File Uploads:** Multer
- **Validation:** express-validator
- **Security:** helmet, cors, express-rate-limit

---

## Prerequisites

- Node.js (v14 or higher)
- MongoDB (v4.4 or higher) - Local or MongoDB Atlas
- npm or yarn

---

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd StepUp
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Create environment file**
   ```bash
   cp .env.example .env
   ```

4. **Configure environment variables** (see [Configuration](#configuration))

5. **Ensure MongoDB is running**
   - For local MongoDB: `mongod`
   - For MongoDB Atlas: Use your connection string

---

## Configuration

Edit the `.env` file with your configuration:

```env
# Server Configuration
PORT=5600
NODE_ENV=development

# Database
MONGO_URI=mongodb://localhost:27017/stepup
# For MongoDB Atlas:
# MONGO_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/stepup

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRE=7d

# File Upload Configuration
MAX_FILE_SIZE=10485760
FILE_UPLOAD_PATH=./uploads
```

**Important:** Change `JWT_SECRET` to a strong random string in production.

---

## Running the Server

### Development Mode (with auto-restart)
```bash
npm run dev
```

### Production Mode
```bash
npm start
```

The server will run on `http://localhost:5600` (or your configured PORT).

### Health Check
```bash
curl http://localhost:5600/health
```

---

## API Documentation

Base URL: `http://localhost:5600/api`

All endpoints return JSON in the following format:
```json
{
  "success": true/false,
  "message": "Description",
  "data": { ... }
}
```

---

## Authentication

### Register User
**POST** `/api/auth/register`

**Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "role": "Student" // Optional: Student, Tutor, Representative, Lecturer, Admin
}
```

**Response:**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "...",
      "name": "John Doe",
      "email": "john@example.com",
      "role": "Student",
      "trustScore": 100
    }
  }
}
```

---

### Login
**POST** `/api/auth/login`

**Body:**
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

**Response:** Same as Register

---

### Get Profile
**GET** `/api/auth/profile`

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "...",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "Student",
    "trustScore": 100,
    "isVerified": false,
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

---

### Update Profile
**PUT** `/api/auth/profile`

**Headers:** `Authorization: Bearer <token>`

**Body:**
```json
{
  "name": "John Updated",
  "email": "john.new@example.com"
}
```

---

### Forgot Password
**POST** `/api/auth/forgot-password`

**Body:**
```json
{
  "email": "john@example.com"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Password reset token generated...",
  "data": {
    "resetToken": "abc123...",
    "resetUrl": "/api/auth/reset-password/abc123..."
  }
}
```

---

### Reset Password
**POST** `/api/auth/reset-password`

**Body:**
```json
{
  "token": "abc123...",
  "newPassword": "newpassword123"
}
```

---

## Materials

### Upload Material
**POST** `/api/materials/upload`

**Headers:** `Authorization: Bearer <token>`

**Body (multipart/form-data):**
- `title` (string, required)
- `description` (string)
- `module` (string, required)
- `year` (number, required)
- `topic` (string)
- `contentType` (string, required) - One of: "Notes", "Past Papers", "Recordings", "Summaries"
- `file` (file, required)

**Role Restrictions:**
- Students can only upload "Notes" and "Summaries"
- Tutors, Representatives, Lecturers, Admins can upload all types

**Response:**
```json
{
  "success": true,
  "message": "Material uploaded successfully...",
  "data": {
    "_id": "...",
    "title": "Calculus Notes",
    "contentType": "Notes",
    "status": "Pending",
    "currentVersion": 1,
    ...
  }
}
```

---

### Get Materials
**GET** `/api/materials`

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `module` (string) - Filter by module
- `year` (number) - Filter by year
- `topic` (string) - Filter by topic
- `contentType` (string) - Filter by content type
- `status` (string) - Filter by status
- `search` (string) - Search in title/description
- `sort` (string) - "newest" (default), "mostDownloaded", "mostRelevant"
- `page` (number) - Page number (default: 1)
- `limit` (number) - Items per page (default: 20, max: 100)

**Response:**
```json
{
  "success": true,
  "data": {
    "materials": [...],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 50,
      "pages": 3
    }
  }
}
```

---

### Get Material by ID
**GET** `/api/materials/:id`

**Headers:** `Authorization: Bearer <token>`

---

### Update Material
**PUT** `/api/materials/:id`

**Headers:** `Authorization: Bearer <token>`

**Access:** Owner or Admin, only if status is "Pending"

**Body:**
```json
{
  "title": "Updated Title",
  "description": "Updated description",
  "module": "Updated Module",
  "year": 2024,
  "topic": "Updated Topic"
}
```

---

### Delete Material
**DELETE** `/api/materials/:id`

**Headers:** `Authorization: Bearer <token>`

**Access:**
- Owner can delete if status is "Pending"
- Admin can delete any material

---

### Download Material
**GET** `/api/materials/:id/download`

**Headers:** `Authorization: Bearer <token>`

**Note:** Only "Verified" materials can be downloaded. Increments download count.

**Response:**
```json
{
  "success": true,
  "message": "Download ready",
  "data": {
    "downloadUrl": "/uploads/Notes/...",
    "filename": "...",
    "contentType": "Notes"
  }
}
```

---

## Verification

### Verify Material
**PUT** `/api/verification/:id/verify`

**Headers:** `Authorization: Bearer <token>`

**Access:** Lecturer, Representative, Admin

**Effect:**
- Changes status to "Verified"
- Increases uploader trust score by 5

---

### Reject Material
**PUT** `/api/verification/:id/reject`

**Headers:** `Authorization: Bearer <token>`

**Access:** Lecturer, Representative, Admin

**Body (optional):**
```json
{
  "reason": "Content is incorrect"
}
```

---

### Mark Material Under Review
**PUT** `/api/verification/:id/review`

**Headers:** `Authorization: Bearer <token>`

**Access:** Admin only

---

### Get Pending Materials
**GET** `/api/verification/pending`

**Headers:** `Authorization: Bearer <token>`

**Access:** Lecturer, Representative, Admin

**Query Parameters:**
- `page` (number)
- `limit` (number)

---

## Versions

### Upload New Version
**POST** `/api/versions/:materialId/upload`

**Headers:** `Authorization: Bearer <token>`

**Access:** Material owner or Admin

**Body (multipart/form-data):**
- `file` (file, required)
- `changelog` (string) - Description of changes

**Effect:**
- Increments material version
- Creates new version entry
- TODO: Notifies users who downloaded previous versions

---

### Get Version History
**GET** `/api/versions/:materialId`

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "data": {
    "material": {
      "id": "...",
      "title": "...",
      "currentVersion": 3
    },
    "versions": [
      {
        "versionNumber": 3,
        "fileUrl": "...",
        "changelog": "Fixed errors",
        "uploadedBy": {...},
        "createdAt": "..."
      },
      ...
    ]
  }
}
```

---

### Download Specific Version
**GET** `/api/versions/:materialId/:versionNumber/download`

**Headers:** `Authorization: Bearer <token>`

---

## Reports

### Submit Report
**POST** `/api/reports`

**Headers:** `Authorization: Bearer <token>`

**Body:**
```json
{
  "materialId": "...",
  "reason": "Incorrect Content", // or "Inappropriate", "Duplicate", "Copyright Issue", "Other"
  "additionalInfo": "Optional details about the report"
}
```

**Effect:**
- Creates report
- Automatically changes material status to "Under Review"
- Notifies admins

**Note:** A user cannot report the same material twice.

---

### Get All Reports
**GET** `/api/reports`

**Headers:** `Authorization: Bearer <token>`

**Access:** Admin only

**Query Parameters:**
- `status` (string) - Filter by status
- `materialId` (string) - Filter by material
- `reportedBy` (string) - Filter by reporter
- `page` (number)
- `limit` (number)

---

### Approve Report (Keep Material)
**PUT** `/api/reports/:id/approve`

**Headers:** `Authorization: Bearer <token>`

**Access:** Admin only

**Effect:**
- Marks report as "Resolved"
- Sets adminAction to "Approved"
- Changes material status to "Verified"

---

### Hide Material
**PUT** `/api/reports/:id/hide`

**Headers:** `Authorization: Bearer <token>`

**Access:** Admin only

**Effect:**
- Marks report as "Resolved"
- Sets adminAction to "Hidden"
- Hides material from public view (status = "Rejected", isHidden = true)

---

### Remove Material
**PUT** `/api/reports/:id/remove`

**Headers:** `Authorization: Bearer <token>`

**Access:** Admin only

**Effect:**
- Marks report as "Resolved"
- Sets adminAction to "Removed"
- Deletes material and file from server
- Decreases uploader trust score by 10

---

## Classrooms

### Create Classroom
**POST** `/api/classrooms`

**Headers:** `Authorization: Bearer <token>`

**Body:**
```json
{
  "name": "Advanced Calculus Study Group",
  "description": "Collaborative learning for Calculus II",
  "module": "MATH202",
  "privacy": "Private", // or "Shared"
  "tags": ["Study Group", "Revision"] // Optional
}
```

**Effect:** Creator is automatically added as Owner member with Active status.

---

### Get Shared Classrooms
**GET** `/api/classrooms`

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `module` (string)
- `tag` (string)
- `search` (string)
- `page` (number)
- `limit` (number)

**Returns:** All classrooms with privacy = "Shared"

---

### Get My Classrooms
**GET** `/api/classrooms/my`

**Headers:** `Authorization: Bearer <token>`

**Returns:** All classrooms where user has Active membership (owned or member)

---

### Get Classroom by ID
**GET** `/api/classrooms/:id`

**Headers:** `Authorization: Bearer <token>`

**Access:** Active members only (or Admin)

---

### Update Classroom
**PUT** `/api/classrooms/:id`

**Headers:** `Authorization: Bearer <token>`

**Access:** Owner only

**Body:**
```json
{
  "name": "Updated Name",
  "description": "Updated description",
  "module": "MATH203",
  "privacy": "Shared",
  "tags": ["Group Project"]
}
```

---

### Delete Classroom
**DELETE** `/api/classrooms/:id`

**Headers:** `Authorization: Bearer <token>`

**Access:** Owner or Admin

**Effect:** Deletes classroom and all related data (members, materials, discussions, sessions)

---

## Classroom Members

### Invite Member
**POST** `/api/classrooms/:id/invite`

**Headers:** `Authorization: Bearer <token>`

**Access:** Owner only

**Body:**
```json
{
  "email": "user@example.com"
}
```

**Effect:** Creates Pending membership, sends notification to invited user

---

### Send Join Request
**POST** `/api/classrooms/:id/join`

**Headers:** `Authorization: Bearer <token>`

**Access:** Any user (only for Shared classrooms)

**Effect:** Creates Pending membership, sends notification to classroom owner

---

### Approve Join Request
**PUT** `/api/classrooms/:id/requests/:userId/approve`

**Headers:** `Authorization: Bearer <token>`

**Access:** Owner only

---

### Reject Join Request
**PUT** `/api/classrooms/:id/requests/:userId/reject`

**Headers:** `Authorization: Bearer <token>`

**Access:** Owner only

---

### Remove Member
**DELETE** `/api/classrooms/:id/members/:userId`

**Headers:** `Authorization: Bearer <token>`

**Access:** Owner only

**Note:** Cannot remove the owner

---

### Get Members
**GET** `/api/classrooms/:id/members`

**Headers:** `Authorization: Bearer <token>`

**Access:** Active members only

---

## Classroom Materials

### Share Material
**POST** `/api/classrooms/:id/materials`

**Headers:** `Authorization: Bearer <token>`

**Access:** Active members only

**Body (multipart/form-data):**
- `title` (string, required)
- `type` (string, required) - "File", "Note", or "Link"
- `file` (file) - Required if type = "File"
- `link` (string) - Required if type = "Link"

---

### Get Classroom Materials
**GET** `/api/classrooms/:id/materials`

**Headers:** `Authorization: Bearer <token>`

**Access:** Active members only

---

### Delete Classroom Material
**DELETE** `/api/classrooms/:id/materials/:materialId`

**Headers:** `Authorization: Bearer <token>`

**Access:** Uploader or classroom owner

---

## Classroom Discussions

### Post Discussion/Reply
**POST** `/api/classrooms/:id/discussions`

**Headers:** `Authorization: Bearer <token>`

**Access:** Active members only

**Body:**
```json
{
  "content": "What topics should we cover in the next session?",
  "parentId": "..." // Optional - for threaded replies
}
```

---

### Get Discussions
**GET** `/api/classrooms/:id/discussions`

**Headers:** `Authorization: Bearer <token>`

**Access:** Active members only

---

### Delete Discussion
**DELETE** `/api/classrooms/:id/discussions/:discussionId`

**Headers:** `Authorization: Bearer <token>`

**Access:** Poster or classroom owner

**Effect:** Also deletes all replies to this discussion

---

## Classroom Sessions

### Schedule Session
**POST** `/api/classrooms/:id/sessions`

**Headers:** `Authorization: Bearer <token>`

**Access:** Active members only

**Body:**
```json
{
  "title": "Calculus Review Session",
  "description": "Covering derivatives and integrals",
  "date": "2024-02-15",
  "time": "14:00",
  "duration": 90 // in minutes
}
```

**Effect:** TODO: Notifies all classroom members

---

### Get Sessions
**GET** `/api/classrooms/:id/sessions`

**Headers:** `Authorization: Bearer <token>`

**Access:** Active members only

---

### Cancel Session
**DELETE** `/api/classrooms/:id/sessions/:sessionId`

**Headers:** `Authorization: Bearer <token>`

**Access:** Scheduler or classroom owner

**Effect:** TODO: Notifies all members about cancellation

---

## Classroom Pinned Resources

### Pin Material
**PUT** `/api/classrooms/:id/pin/:materialId`

**Headers:** `Authorization: Bearer <token>`

**Access:** Owner only

**Limit:** Maximum 5 pinned materials per classroom

---

### Unpin Material
**PUT** `/api/classrooms/:id/unpin/:materialId`

**Headers:** `Authorization: Bearer <token>`

**Access:** Owner only

---

## Notifications

### Get Notifications
**GET** `/api/notifications`

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `unread` (boolean) - Filter unread notifications (true/false)
- `page` (number)
- `limit` (number)

**Response:**
```json
{
  "success": true,
  "data": {
    "notifications": [...],
    "unreadCount": 5,
    "pagination": {...}
  }
}
```

---

### Mark Notification as Read
**PUT** `/api/notifications/:id/read`

**Headers:** `Authorization: Bearer <token>`

---

### Mark All Notifications as Read
**PUT** `/api/notifications/read-all`

**Headers:** `Authorization: Bearer <token>`

---

## Database Models

### User
- name, email, password (hashed)
- role: Student, Tutor, Representative, Lecturer, Admin
- trustScore (0-100)
- isVerified, resetPasswordToken, resetPasswordExpire
- createdAt

### Material
- title, description, module, year, topic
- contentType: Notes, Past Papers, Recordings, Summaries
- fileUrl, uploadedBy, status, downloadCount, currentVersion
- isHidden, createdAt, updatedAt

### MaterialVersion
- materialId, versionNumber, fileUrl, changelog
- uploadedBy, createdAt

### Report
- materialId, reportedBy, reason
- status: Pending, Reviewed, Resolved
- adminAction: None, Approved, Hidden, Removed
- additionalInfo, createdAt

### Classroom
- name, description, module
- privacy: Private, Shared
- tags, owner, pinnedResources
- createdAt, updatedAt

### ClassroomMember
- classroomId, userId
- role: Owner, Member
- status: Active, Pending, Removed
- joinedAt

### ClassroomMaterial
- classroomId, uploadedBy, title
- fileUrl, link, type (File/Note/Link)
- createdAt

### ClassroomDiscussion
- classroomId, postedBy, content
- parentId (for threaded replies)
- createdAt

### ClassroomSession
- classroomId, scheduledBy, title, description
- date, time, duration
- createdAt

### Notification
- userId, message, type, isRead
- metadata, createdAt

---

## Security

### Implemented Security Measures

1. **JWT Authentication**
   - Stateless token-based authentication
   - 7-day token expiry by default
   - Tokens required for all protected routes

2. **Password Security**
   - Passwords hashed with bcrypt (10 salt rounds)
   - Never returned in API responses
   - Secure reset token generation

3. **Rate Limiting**
   - General API: 100 requests per 15 minutes per IP
   - Auth endpoints: 10 requests per 15 minutes per IP

4. **Security Headers**
   - Helmet.js for security headers
   - CORS configuration

5. **Input Validation**
   - express-validator for request validation
   - File type and size restrictions
   - Mongoose schema validation

6. **Role-Based Access Control**
   - Middleware enforces role restrictions
   - Resource ownership checks

7. **File Upload Security**
   - File type whitelist (PDF, DOC, DOCX, MP3, MP4)
   - File size limit (10MB)
   - Unique filename generation
   - Path traversal prevention

8. **NoSQL Injection Protection**
   - Mongoose built-in sanitization
   - Input validation

---

## Error Handling

### HTTP Status Codes

- **200** - OK (successful GET, PUT, DELETE)
- **201** - Created (successful POST)
- **400** - Bad Request (validation errors, missing fields)
- **401** - Unauthorized (missing or invalid token)
- **403** - Forbidden (insufficient permissions)
- **404** - Not Found (resource doesn't exist)
- **500** - Internal Server Error (server-side errors)

### Error Response Format

```json
{
  "success": false,
  "message": "Error description",
  "errors": [...] // For validation errors
}
```

---

## Project Structure

```
d:\StepUp/
├── config/
│   └── db.js                    # MongoDB connection
├── middleware/
│   ├── authMiddleware.js        # JWT verification
│   └── roleMiddleware.js        # Role-based access control
├── models/                       # 10 Mongoose models
│   ├── User.js
│   ├── Material.js
│   ├── MaterialVersion.js
│   ├── Report.js
│   ├── Classroom.js
│   ├── ClassroomMember.js
│   ├── ClassroomMaterial.js
│   ├── ClassroomDiscussion.js
│   ├── ClassroomSession.js
│   └── Notification.js
├── controllers/                  # Business logic
│   ├── authController.js
│   ├── materialController.js
│   ├── verificationController.js
│   ├── versionController.js
│   ├── reportController.js
│   ├── classroomController.js
│   └── notificationController.js
├── routes/                       # API route definitions
│   ├── authRoutes.js
│   ├── materialRoutes.js
│   ├── verificationRoutes.js
│   ├── versionRoutes.js
│   ├── reportRoutes.js
│   ├── classroomRoutes.js
│   └── notificationRoutes.js
├── uploads/                      # File storage
├── .env                          # Environment variables
├── .env.example                  # Environment template
├── .gitignore
├── package.json
├── server.js                     # Entry point
└── README.md                     # This file
```

---

## Future Enhancements

### Planned Features (Not Yet Implemented)

1. **Notification Integration**
   - Email notifications via SendGrid/AWS SES
   - WebSocket real-time notifications
   - Notification preferences

2. **Cloud Storage**
   - S3/Cloudinary integration for file uploads
   - CDN for faster file delivery

3. **Advanced Search**
   - Full-text search with MongoDB Atlas Search
   - Elasticsearch integration

4. **Analytics**
   - User dashboard with statistics
   - Material popularity tracking
   - Classroom activity metrics

5. **Social Features**
   - User following/followers
   - Material bookmarking
   - Comments and ratings

6. **OAuth Integration**
   - Google/Microsoft SSO
   - University email verification

---

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## License

This project is licensed under the MIT License.

---

## Support

For issues and questions:
- Create an issue in the repository
- Contact: support@stepup.lk

---

## Acknowledgments

Built for Sri Lankan university students to enhance collaborative learning and knowledge sharing.

---

**StepUp Backend v1.0.0** - Empowering Academic Excellence Through Collaboration
