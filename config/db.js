const mongoose = require('mongoose');
require('dotenv').config();

const connectDB = async () => {
  try {
    await mongoose.connect('mongodb+srv://10lenazurba:kzJQHuH9uLi5dwYD@testlocation.ubyydxq.mongodb.net/?retryWrites=true&w=majority&appName=TestLocation');
    console.log('✅ MongoDB Connected');
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error.message);
    process.exit(1);
  }
};

module.exports = connectDB;

// mongodb+srv://mandoobipro:hitVsSRmOM6fY2Dc@clustermandoobitest.whytk90.mongodb.net/myDatabaseName?retryWrites=true&w=majority&appName=ClusterMandoobitest