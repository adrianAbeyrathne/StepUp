require('dotenv').config();
const fs = require('fs');
const path = require('path');
const User = require('../models/User');
const connectDB = require('../config/db');

const ROLE_MAP = {
  student: 'Student',
  tutor: 'Tutor',
  representative: 'Representative',
  rep: 'Representative',
  lecturer: 'Lecturer',
  admin: 'Admin'
};

function normalizeRole(role) {
  const key = String(role || '').trim().toLowerCase();
  return ROLE_MAP[key] || 'Student';
}

function isBcryptHash(value) {
  return /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(String(value || ''));
}

function readUsersFromFile(filePath) {
  const absolutePath = path.isAbsolute(filePath)
    ? filePath
    : path.resolve(process.cwd(), filePath);

  if (!fs.existsSync(absolutePath)) {
    throw new Error(`Legacy users file not found: ${absolutePath}`);
  }

  const raw = fs.readFileSync(absolutePath, 'utf8');
  const parsed = JSON.parse(raw);

  if (Array.isArray(parsed)) {
    return parsed;
  }

  if (Array.isArray(parsed.users)) {
    return parsed.users;
  }

  throw new Error('Invalid legacy users file format. Use an array or { users: [] }.');
}

function normalizeLegacyUser(rawUser) {
  const name = String(rawUser?.fullName || rawUser?.name || '').trim();
  const email = String(rawUser?.email || '').trim().toLowerCase();
  const password = String(rawUser?.password || '').trim();
  const passwordHash = String(rawUser?.passwordHash || '').trim();

  const finalPassword = passwordHash || password;

  return {
    name,
    email,
    password: finalPassword,
    role: normalizeRole(rawUser?.role),
    isPreHashed: !!passwordHash || isBcryptHash(password)
  };
}

async function run() {
  const sourcePath = process.argv[2] || path.resolve(process.cwd(), 'legacy-users.json');
  const legacyUsers = readUsersFromFile(sourcePath);

  await connectDB();

  const report = {
    sourcePath,
    total: legacyUsers.length,
    imported: 0,
    skippedExisting: 0,
    skippedInvalid: 0,
    failed: 0,
    failedUsers: []
  };

  for (const entry of legacyUsers) {
    const user = normalizeLegacyUser(entry);

    if (!user.name || !user.email || !user.password) {
      report.skippedInvalid += 1;
      continue;
    }

    if (!user.isPreHashed && user.password.length < 6) {
      report.skippedInvalid += 1;
      continue;
    }

    const exists = await User.findOne({ email: user.email });
    if (exists) {
      report.skippedExisting += 1;
      continue;
    }

    try {
      await User.create({
        name: user.name,
        email: user.email,
        password: user.password,
        role: user.role
      });
      report.imported += 1;
    } catch (error) {
      report.failed += 1;
      report.failedUsers.push({
        email: user.email,
        reason: error.message
      });
    }
  }

  console.log('Legacy migration completed');
  console.log(JSON.stringify(report, null, 2));

  process.exit(0);
}

run().catch((error) => {
  console.error('Legacy migration failed:', error.message);
  process.exit(1);
});
