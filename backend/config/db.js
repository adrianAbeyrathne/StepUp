const mongoose = require('mongoose')

const DEFAULT_LOCAL_URI = 'mongodb://127.0.0.1:27017/stepup'

const connectWithUri = async (uri) => {
  return mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
    connectTimeoutMS: 10000,
    socketTimeoutMS: 45000
  })
}

const connectDB = async () => {
  const primaryUri = process.env.MONGO_URI
  const fallbackUri = process.env.MONGO_URI_FALLBACK || DEFAULT_LOCAL_URI
  const isDevelopment = process.env.NODE_ENV !== 'production'

  process.env.DB_AVAILABLE = 'false'

  if (!primaryUri) {
    console.warn('MongoDB: MONGO_URI is not defined. Trying fallback Mongo URI.')
  }

  if (primaryUri) {
    try {
      const conn = await connectWithUri(primaryUri)
      process.env.DB_AVAILABLE = 'true'
      console.log(`MongoDB Connected: ${conn.connection.host}`)
      return
    } catch (error) {
      console.error(`MongoDB Connection Error: ${error.message}`)
    }
  }

  try {
    const fallbackConn = await connectWithUri(fallbackUri)
    process.env.DB_AVAILABLE = 'true'
    console.warn(`Primary Mongo URI failed. Connected to local MongoDB: ${fallbackConn.connection.host}`)
    return
  } catch (fallbackError) {
    console.error(`MongoDB Fallback Connection Error: ${fallbackError.message}`)
    if (isDevelopment) {
      console.warn('MongoDB unavailable in development. Starting server with auth fallback mode enabled.')
      return
    }
    process.exit(1)
  }
}

module.exports = connectDB
