const mongoose = require('mongoose');
const logger = require('../utils/logger');

const connectDB = async () => {
  const mongoURI = process.env.MONGODB_URI || 'mongodb+srv://user_gems:pass_gems@clustergems.7ipk6ze.mongodb.net/?appName=ClusterGems';

  const options = {
    useNewUrlParser: true,
    useUnifiedTopology: true,
    autoIndex: true,
  };

  try {
    const conn = await mongoose.connect(mongoURI, options);
    logger.info(`✅ MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);

    // Connection event listeners
    mongoose.connection.on('error', (err) => {
      logger.error('MongoDB connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected. Attempting reconnect...');
    });

    mongoose.connection.on('reconnected', () => {
      logger.info('MongoDB reconnected successfully');
    });

    return conn;
  } catch (error) {
    logger.error('MongoDB connection failed:', error.message);
    throw error;
  }
};

module.exports = connectDB;
