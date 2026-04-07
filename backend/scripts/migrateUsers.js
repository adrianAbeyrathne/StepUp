const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')
require('dotenv').config()

const userSchema = new mongoose.Schema({
  name: String,
  email: String,
  password: String,
  role: String,
  trustScore: { type: Number, default: 100 },
  isVerified: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
})

const User = mongoose.models.User ||
  mongoose.model('User', userSchema)

const usersToMigrate = [
  {
    name: 'Tom Hardy',
    email: 'tomhardy@gmail.com',
    password: 'Password123!',
    role: 'Student'
  },
  {
    name: 'Chuck Norris',
    email: 'chucknorris@gmail.com',
    password: 'Password123!',
    role: 'Student'
  },
  {
    name: 'John Walker',
    email: 'johnwalker@gmail.com',
    password: 'Password123!',
    role: 'Student'
  },
  {
    name: 'John Wick',
    email: 'johnwick@gmail.com',
    password: 'Password123!',
    role: 'Student'
  },
  {
    name: 'StepUp Admin',
    email: 'stepupadmin1@gmail.com',
    password: 'Admin123!',
    role: 'Admin'
  },
  {
    name: 'Trevor Wallace',
    email: 'trevorwallace@gmail.com',
    password: 'Password123!',
    role: 'Student'
  },
]

const migrate = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI)
    console.log('Connected to MongoDB')

    for (const userData of usersToMigrate) {
      const exists = await User.findOne({
        email: userData.email
      })

      if (exists) {
        console.log(
          `User already exists: ${userData.email}`
        )
        continue
      }

      const salt = await bcrypt.genSalt(10)
      const hashedPassword = await bcrypt.hash(
        userData.password, salt
      )

      const user = new User({
        name: userData.name,
        email: userData.email,
        password: hashedPassword,
        role: userData.role,
        trustScore: 100,
        isVerified: userData.role === 'Admin',
        createdAt: new Date()
      })

      await user.save()
      console.log(
        `✅ Created: ${userData.name} (${userData.email})`
      )
    }

    console.log('Migration complete!')
    process.exit(0)
  } catch (error) {
    console.error('Migration failed:', error.message)
    process.exit(1)
  }
}

migrate()
