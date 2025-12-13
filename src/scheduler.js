const cron = require('node-cron');
const PolymarketClient = require('./services/polymarketClient');
const AIService = require('./services/aiService');
const TelegramService = require('./services/telegramService');
const DataFormatter = require('./utils/dataFormatter');
const ReportTemplate = require('./utils/reportTemplate');

class ReportScheduler {
  constructor(config) {
    this.config = config;
    this.polymarketClient = new PolymarketClient(config.polymarketApiUrl);
    this.aiService = new AIService(config.ollamaUrl, config.ollamaModel);
    this.telegramService = new TelegramService(config.telegramBotToken, config.telegramChatId);
    this.isRunning = false;
    this.cronJob = null;
  }

  /**
   * Generate and send a report
   */
  async generateAndSendReport() {
    if (this.isRunning) {
      console.log('Report generation already in progress, skipping...');
      return;
    }

    this.isRunning = true;
    const startTime = Date.now();

    try {
      console.log('🔄 Starting report generation...');
      
      // Step 1: Fetch market data
      console.log('📊 Step 1/5: Fetching market data from Polymarket...');
      const marketStats = await this.polymarketClient.getMarketStatistics();
      console.log(`✅ Step 1/5: Completed - Found ${marketStats.btc.totalMarkets} BTC markets and ${marketStats.eth.totalMarkets} ETH markets`);
      
      // Step 2: Format data for AI
      console.log('📝 Step 2/5: Formatting data for AI analysis...');
      const formattedPrompt = DataFormatter.formatAsPrompt(marketStats);
      const reportPrompt = ReportTemplate.getReportPrompt(formattedPrompt);
      console.log(`✅ Step 2/5: Completed - Prompt length: ${reportPrompt.length} characters`);
      
      // Step 3: Generate AI report
      console.log('🤖 Step 3/5: Generating AI report...');
      const aiReport = await this.aiService.generateMarketReport(reportPrompt);
      console.log(`✅ Step 3/5: Completed - AI report generated (${aiReport.length} characters)`);
      
      // Step 4: Format final report
      console.log('📋 Step 4/5: Formatting final report...');
      const finalReport = ReportTemplate.formatReport(aiReport, new Date());
      console.log(`✅ Step 4/5: Completed - Final report formatted (${finalReport.length} characters)`);
      
      // Step 5: Send to Telegram
      console.log('📱 Step 5/5: Sending report to Telegram...');
      await this.telegramService.sendReport(finalReport);
      console.log('✅ Step 5/5: Completed - Report sent to Telegram successfully');
      
      const duration = ((Date.now() - startTime) / 1000).toFixed(2);
      console.log(`\n🎉 Report generation completed successfully in ${duration}s`);
      console.log(`📈 Summary: ${marketStats.btc.totalMarkets} BTC markets, ${marketStats.eth.totalMarkets} ETH markets analyzed\n`);
      
    } catch (error) {
      const duration = ((Date.now() - startTime) / 1000).toFixed(2);
      console.error(`\n❌ Error generating report after ${duration}s:`);
      console.error(`   Error: ${error.message}`);
      if (error.stack) {
        console.error(`   Stack: ${error.stack.split('\n').slice(0, 3).join('\n')}`);
      }
      
      // Send error notification to Telegram
      try {
        console.log('📱 Sending error notification to Telegram...');
        await this.telegramService.sendError(
          `Failed to generate report: ${error.message}`
        );
        console.log('✅ Error notification sent to Telegram');
      } catch (telegramError) {
        console.error('❌ Failed to send error notification:', telegramError.message);
      }
    } finally {
      this.isRunning = false;
      console.log('🔒 Report generation lock released\n');
    }
  }

  /**
   * Start the scheduler
   */
  start(intervalHours = 6) {
    if (this.cronJob) {
      console.log('Scheduler is already running');
      return;
    }

    // Convert hours to cron expression (every N hours)
    // Cron format: minute hour day month weekday
    // For every 6 hours: "0 */6 * * *"
    const cronExpression = `0 */${intervalHours} * * *`;
    
    console.log(`Starting scheduler with interval: every ${intervalHours} hours`);
    console.log(`Cron expression: ${cronExpression}`);
    
    // Always generate report on startup/restart
    console.log('\n🔄 Container started/restarted - Generating initial report...');
    this.generateAndSendReport();
    
    // Schedule recurring reports
    this.cronJob = cron.schedule(cronExpression, () => {
      console.log('Scheduled report generation triggered');
      this.generateAndSendReport();
    }, {
      scheduled: true,
      timezone: 'UTC'
    });
  }

  /**
   * Stop the scheduler
   */
  stop() {
    if (this.cronJob) {
      console.log('🛑 Stopping scheduler...');
      this.cronJob.stop();
      this.cronJob = null;
      console.log('✅ Scheduler stopped');
    } else {
      console.log('⚠️  Scheduler was not running');
    }
  }

  /**
   * Manually trigger a report
   */
  async triggerNow() {
    console.log('\n🔔 Manual report trigger requested\n');
    await this.generateAndSendReport();
  }
}

module.exports = ReportScheduler;
