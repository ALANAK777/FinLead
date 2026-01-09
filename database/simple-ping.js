

const https = require('https');

async function simplePing() {
  return new Promise((resolve, reject) => {
    // Hardcoded Supabase credentials
    const supabaseUrl = 'https://cipzicduwvafplhlpprr.supabase.co';
    const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNpcHppY2R1d3ZhZnBsaGxwcHJyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTM2ODA5ODMsImV4cCI6MjA2OTI1Njk4M30.1bwFkOcb-L1GkQdAyh-dEG_o-qg2WPSvEPOdk3XLeuY';
    
    // Extract just the hostname
    const url = new URL(supabaseUrl.trim());
    
    console.log(`🏓 Finmate: Database query to ${url.hostname}`);
    console.log(`⏰ Time: ${new Date().toISOString()}`);
    
    // Query categories table - simple and lightweight
    // This actually hits the database and keeps it active
    const options = {
      hostname: url.hostname,
      port: 443,
      path: '/rest/v1/categories?select=id,name,icon,is_default&is_default=eq.true&limit=5',
      method: 'GET',
      headers: {
        'apikey': supabaseKey.trim(),
        'Authorization': `Bearer ${supabaseKey.trim()}`,
        'Content-Type': 'application/json'
      },
      timeout: 10000
    };
    
    const req = https.request(options, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        console.log(`✅ Database query response: ${res.statusCode}`);
        
        if (res.statusCode === 200) {
          try {
            const categories = JSON.parse(data);
            console.log(`💚 Database is active - Found ${categories.length} default categories`);
            console.log('\n📊 Queried Categories:');
            categories.forEach((cat, index) => {
              console.log(`   ${index + 1}. ${cat.name} ${cat.icon} (ID: ${cat.id})`);
            });
            console.log('\n� Database connection successful');
          } catch (parseError) {
            console.log('💚 Database is active and responding');
            console.log('Raw response:', data);
          }
          resolve(res.statusCode);
        } else if (res.statusCode === 206 || res.statusCode === 404) {
          console.log('✅ Database responded (query executed successfully)');
          resolve(res.statusCode);
        } else {
          console.log(`⚠️  Unexpected status code: ${res.statusCode}`);
          console.log('Response:', data);
          resolve(res.statusCode);
        }
      });
    });
    
    req.on('error', (error) => {
      console.log(`❌ Database query failed: ${error.message}`);
      console.log('⚠️  Database connection error');
      reject(error);
    });
    
    req.on('timeout', () => {
      console.log('❌ Database query timeout after 10 seconds');
      console.log('⚠️  Database may be slow or paused');
      req.destroy();
      reject(new Error('Database query timeout'));
    });
    
    req.end();
  });
}

// Run the ping
console.log('🚀 Starting Finmate Supabase Keep-Alive Ping...');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

simplePing()
  .then(() => {
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('🎉 Ping completed successfully');
    console.log('💾 Database will remain active');
    process.exit(0);
  })
  .catch((error) => {
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.error('💥 Ping failed:', error.message);
    console.error('⚠️  Database may pause due to inactivity');
    process.exit(1);
  });
