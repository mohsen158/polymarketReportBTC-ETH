require('dotenv').config();

const ReportScheduler = require('./scheduler');

// Validate required environment variables
const requiredEnvVars = [
  'TELEGRAM_BOT_TOKEN',
  'TELEGRAM_CHAT_ID'
];

const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);

if (missingVars.length > 0) {
  console.error('Missing required environment variables:');
  missingVars.forEach(varName => console.error(`  - ${varName}`));
  console.error('\nPlease check your .env file and ensure all required variables are set.');
  process.exit(1);
}

// Configuration
const config = {
  telegramBotToken: process.env.TELEGRAM_BOT_TOKEN,
  telegramChatId: process.env.TELEGRAM_CHAT_ID,
  polymarketApiUrl: process.env.POLYMARKET_API_URL || 'https://gamma-api.polymarket.com',
  ollamaUrl: process.env.OLLAMA_URL || 'http://ollama:11434',
  ollamaModel: process.env.OLLAMA_MODEL || 'phi3:mini',
  reportIntervalHours: parseInt(process.env.REPORT_INTERVAL_HOURS || '6', 10),
  nodeEnv: process.env.NODE_ENV || 'production'
};

console.log('=== Polymarket BTC/ETH Reporter ===');
console.log('Configuration:');
console.log(`  Telegram Chat ID: ${config.telegramChatId}`);
console.log(`  Polymarket API URL: ${config.polymarketApiUrl}`);
console.log(`  Ollama URL: ${config.ollamaUrl}`);
console.log(`  Ollama Model: ${config.ollamaModel}`);
console.log(`  Report Interval: Every ${config.reportIntervalHours} hours`);
console.log(`  Environment: ${config.nodeEnv}`);
console.log('');

// Initialize scheduler
const scheduler = new ReportScheduler(config);

// Handle graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  scheduler.stop();
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully...');
  scheduler.stop();
  process.exit(0);
});

// Handle manual trigger signal (SIGUSR1 on Unix, SIGBREAK on Windows)
process.on('SIGUSR1', () => {
  console.log('\nManual report trigger requested...');
  scheduler.triggerNow().catch(err => {
    console.error('Error triggering manual report:', err);
  });
});

// On Windows, use SIGBREAK
if (process.platform === 'win32') {
  process.on('SIGBREAK', () => {
    console.log('\nManual report trigger requested...');
    scheduler.triggerNow().catch(err => {
      console.error('Error triggering manual report:', err);
    });
  });
}

// Start the scheduler
try {
  scheduler.start(config.reportIntervalHours);
  console.log('\n✅ Application started successfully.');
  console.log(`📊 Initial report is being generated now (on every restart)...`);
  console.log(`⏰ Scheduled reports will run every ${config.reportIntervalHours} hours`);
  console.log('Press Ctrl+C to stop.');
  console.log('\nTo trigger a report manually:');
  console.log('  - Send SIGUSR1 signal: kill -SIGUSR1 <pid>');
  console.log('  - Or use the trigger script: node src/triggerReport.js');
  console.log('  - Or restart the container: docker-compose restart app');
} catch (error) {
  console.error('Failed to start scheduler:', error);
  process.exit(1);
}
