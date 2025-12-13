class ReportTemplate {
  /**
   * Get the prompt template for AI report generation
   */
  static getReportPrompt(marketDataText) {
    return `You are a financial market analyst specializing in cryptocurrency prediction markets. Analyze the following Polymarket data and create a comprehensive, structured market report.

${marketDataText}

Generate a professional market report with the following structure:

## Executive Summary
- Brief overview of current market conditions
- Key highlights and notable changes
- Overall market sentiment

## Market Metrics
### Bitcoin (BTC) Markets
- Market count and activity levels
- Volume and liquidity analysis
- Key market trends

### Ethereum (ETH) Markets
- Market count and activity levels
- Volume and liquidity analysis
- Key market trends

## Popular Orders
- Analysis of top-performing markets
- Order flow patterns
- Market activity insights

## Trends
- Price movement analysis
- Market sentiment indicators
- Comparative analysis between BTC and ETH markets

## Short-Term Price Predictions
- Most probable BTC price range for the short term (next few days to weeks)
- Most probable ETH price range for the short term (next few days to weeks)
- Analysis based on bid/ask spreads, last trade prices, and market activity
- Confidence level for these predictions

## Insights & Predictions
- Your professional analysis of the data
- Market predictions based on current trends
- Risk factors and opportunities

Format the report clearly with proper sections and use emojis sparingly for better readability. Keep the report concise but informative, suitable for Telegram messaging.`;
  }

  /**
   * Format final report with header and footer
   */
  static formatReport(aiGeneratedContent, timestamp) {
    const header = `📊 *POLYMARKET BTC/ETH MARKET REPORT*\n`;
    const dateLine = `📅 ${new Date(timestamp).toLocaleString()}\n`;
    const separator = `\n${'─'.repeat(40)}\n\n`;
    
    return header + dateLine + separator + aiGeneratedContent + separator + `_Report generated automatically_`;
  }
}

module.exports = ReportTemplate;
