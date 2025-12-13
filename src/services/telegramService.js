const TelegramBot = require('node-telegram-bot-api');

class TelegramService {
  constructor(botToken, chatId) {
    if (!botToken || !chatId) {
      throw new Error('Telegram bot token and chat ID are required');
    }
    
    this.bot = new TelegramBot(botToken, { polling: false });
    this.chatId = chatId;
  }

  /**
   * Send a message to Telegram
   */
  async sendMessage(text, options = {}) {
    try {
      const messageOptions = {
        parse_mode: 'Markdown',
        disable_web_page_preview: true,
        ...options
      };

      // Telegram has a 4096 character limit per message
      // Split long messages if needed
      if (text.length > 4096) {
        const chunks = this.splitMessage(text, 4000); // Leave some buffer
        for (const chunk of chunks) {
          await this.bot.sendMessage(this.chatId, chunk, messageOptions);
          // Small delay between messages to avoid rate limiting
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      } else {
        await this.bot.sendMessage(this.chatId, text, messageOptions);
      }

      console.log('Message sent to Telegram successfully');
      return true;
    } catch (error) {
      console.error('Error sending Telegram message:', error.message);
      throw error;
    }
  }

  /**
   * Split long message into chunks
   */
  splitMessage(text, maxLength) {
    const chunks = [];
    let currentChunk = '';

    // Split by paragraphs first
    const paragraphs = text.split('\n\n');
    
    for (const paragraph of paragraphs) {
      if (currentChunk.length + paragraph.length + 2 <= maxLength) {
        currentChunk += (currentChunk ? '\n\n' : '') + paragraph;
      } else {
        if (currentChunk) {
          chunks.push(currentChunk);
        }
        // If single paragraph is too long, split by sentences
        if (paragraph.length > maxLength) {
          const sentences = paragraph.split(/[.!?]\s+/);
          let sentenceChunk = '';
          for (const sentence of sentences) {
            if (sentenceChunk.length + sentence.length + 2 <= maxLength) {
              sentenceChunk += (sentenceChunk ? '. ' : '') + sentence;
            } else {
              if (sentenceChunk) chunks.push(sentenceChunk);
              sentenceChunk = sentence;
            }
          }
          currentChunk = sentenceChunk;
        } else {
          currentChunk = paragraph;
        }
      }
    }
    
    if (currentChunk) {
      chunks.push(currentChunk);
    }

    return chunks.length > 0 ? chunks : [text];
  }

  /**
   * Send report to Telegram
   */
  async sendReport(reportContent) {
    try {
      await this.sendMessage(reportContent);
      return true;
    } catch (error) {
      console.error('Error sending report to Telegram:', error);
      throw error;
    }
  }

  /**
   * Send error notification
   */
  async sendError(errorMessage) {
    try {
      const errorText = `⚠️ *Error*\n\n${errorMessage}`;
      await this.sendMessage(errorText);
    } catch (error) {
      console.error('Error sending error notification:', error);
    }
  }

  /**
   * Test connection
   */
  async testConnection() {
    try {
      await this.bot.getMe();
      return true;
    } catch (error) {
      console.error('Telegram connection test failed:', error.message);
      return false;
    }
  }
}

module.exports = TelegramService;
