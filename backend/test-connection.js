const mongoose = require('mongoose');
const dns = require('dns').promises;

// Test connection with detailed logging
async function testConnection() {
  console.log('=== MongoDB Connection Diagnostic ===\n');
  
  const mongoUri = process.env.MONGO_URI || 'mongodb+srv://admin:iMMqNqNtffopEoXF@cluster0.gaclcxn.mongodb.net/stepup?retryWrites=true&w=majority';
  
  console.log('1. Connection URI (exact string):');
  console.log(mongoUri);
  console.log('\n2. URI breakdown:');
  console.log('   - Username: admin');
  console.log('   - Password: iMMqNqNtffopEoXF (no special characters, URL encoding not needed)');
  console.log('   - Host: cluster0.gaclcxn.mongodb.net');
  console.log('   - Database: stepup');
  console.log('   - Options: retryWrites=true&w=majority');
  
  console.log('\n3. Testing DNS SRV resolution for cluster0.gaclcxn.mongodb.net...');
  try {
    const srvRecords = await dns.resolveSrv('_mongodb._tcp.cluster0.gaclcxn.mongodb.net');
    console.log('   ✓ DNS SRV resolution successful');
    console.log('   Records found:', srvRecords.length);
    srvRecords.forEach((record, index) => {
      console.log(`     [${index}] ${record.name}:${record.port} (priority: ${record.priority})`);
    });
  } catch (error) {
    console.log('   ✗ DNS SRV resolution failed:');
    console.log('   Error:', error.message);
    console.log('   Code:', error.code);
  }
  
  console.log('\n4. Attempting Mongoose connection...');
  console.log('   (This may hang if network is blocked - Ctrl+C to stop)\n');
  
  try {
    const conn = await mongoose.connect(mongoUri, {
      maxPoolSize: 1,
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 10000,
      connectTimeoutMS: 10000,
      retryWrites: true,
    });
    
    console.log('✓ ✓ ✓ CONNECTION SUCCESSFUL ✓ ✓ ✓');
    console.log('\nConnection details:');
    console.log('   - Host:', conn.connection.host);
    console.log('   - Port:', conn.connection.port);
    console.log('   - Database:', conn.connection.db.getName());
    console.log('   - State:', conn.connection.readyState === 1 ? 'Connected' : 'Not connected');
    
    await conn.disconnect();
    console.log('\n✓ Connection test completed and closed.');
    process.exit(0);
  } catch (error) {
    console.log('✗ ✗ ✗ CONNECTION FAILED ✗ ✗ ✗\n');
    console.log('Error Name:', error.name);
    console.log('Error Message:', error.message);
    console.log('Error Code:', error.code);
    console.log('\nFull Error:');
    console.log(error);
    
    console.log('\n=== DIAGNOSIS ===');
    if (error.message.includes('whitelisted') || error.message.includes('IP')) {
      console.log('⚠ Issue: IP address not whitelisted in MongoDB Atlas Network Access');
      console.log('   Action: Add your IP (or 0.0.0.0/0) to Atlas → Network Access');
    } else if (error.message.includes('authentication failed')) {
      console.log('⚠ Issue: Authentication failed with credentials');
      console.log('   Action: Verify username/password in .env');
    } else if (error.message.includes('ENOTFOUND') || error.message.includes('getaddrinfo')) {
      console.log('⚠ Issue: DNS resolution failed');
      console.log('   Action: Check internet connection or DNS settings');
    } else if (error.message.includes('ECONNREFUSED')) {
      console.log('⚠ Issue: Connection refused by server');
      console.log('   Action: Check if cluster is running/paused in Atlas');
    } else if (error.message.includes('ETIMEDOUT') || error.message.includes('timeout')) {
      console.log('⚠ Issue: Connection timeout');
      console.log('   Action: Check network firewall, cluster status, or IP whitelist');
    } else {
      console.log('⚠ Unknown issue. See full error above.');
    }
    
    process.exit(1);
  }
}

// Run test
require('dotenv').config();
testConnection().catch(err => {
  console.error('Unexpected error:', err);
  process.exit(1);
});
