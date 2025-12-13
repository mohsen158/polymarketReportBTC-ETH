#!/usr/bin/env node

/**
 * Manual report trigger script
 * Usage: node src/triggerReport.js
 */

require('dotenv').config();

const PolymarketClient = require('./services/polymarketClient');
const AIService = require('./services/aiService');
const TelegramService = require('./services/telegramService');
const DataFormatter = require('./utils/dataFormatter');
const ReportTemplate = require('./utils/reportTemplate');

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
  ollamaModel: process.env.OLLAMA_MODEL || 'phi3:mini'
};

async function generateReport() {
  const startTime = Date.now();
  
  try {
    console.log('=== Manual Report Trigger ===\n');
    
    // Initialize services
    const polymarketClient = new PolymarketClient(config.polymarketApiUrl);
    const aiService = new AIService(config.ollamaUrl, config.ollamaModel);
    const telegramService = new TelegramService(config.telegramBotToken, config.telegramChatId);
    
    // Step 1: Fetch market data
    console.log('📊 Fetching market data from Polymarket...');
    const marketStats = await polymarketClient.getMarketStatistics();
    console.log(`✓ Found ${marketStats.btc.totalMarkets} BTC markets and ${marketStats.eth.totalMarkets} ETH markets\n`);
    
    // Step 2: Format data for AI
    console.log('🤖 Formatting data for AI analysis...');
    const formattedPrompt = DataFormatter.formatAsPrompt(marketStats);
    const reportPrompt = ReportTemplate.getReportPrompt(formattedPrompt);
    
    // Step 3: Generate AI report
    console.log('🧠 Generating AI report...');
    const aiReport = await aiService.generateMarketReport(reportPrompt);
    
    // Step 4: Format final report
    const finalReport = ReportTemplate.formatReport(aiReport, new Date());
    
    // Step 5: Send to Telegram
    console.log('📱 Sending report to Telegram...');
    await telegramService.sendReport(finalReport);
    
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`\n✅ Report generated and sent successfully in ${duration}s`);
    process.exit(0);
    
  } catch (error) {
    console.error('\n❌ Error generating report:', error.message);
    if (error.stack) {
      console.error(error.stack);
    }
    process.exit(1);
  }
}

// Run the report generation
generateReport();
