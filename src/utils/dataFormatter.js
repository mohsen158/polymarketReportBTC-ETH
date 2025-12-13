class DataFormatter {
  /**
   * Format market data for AI processing
   */
  static formatForAI(marketStats) {
    const formatted = {
      timestamp: new Date().toISOString(),
      summary: {
        totalBTCMarkets: marketStats.btc.totalMarkets,
        totalETHMarkets: marketStats.eth.totalMarkets,
        totalBTCMarketVolume: marketStats.btc.totalVolume.toFixed(2),
        totalETHMarketVolume: marketStats.eth.totalVolume.toFixed(2),
        totalBTCLiquidity: marketStats.btc.totalLiquidity.toFixed(2),
        totalETHLiquidity: marketStats.eth.totalLiquidity.toFixed(2)
      },
      btc: {
        markets: marketStats.btc.topMarkets.map(m => ({
          title: m.title,
          volume: m.volume.toFixed(2),
          liquidity: m.liquidity.toFixed(2)
        })),
        statistics: {
          totalMarkets: marketStats.btc.totalMarkets,
          totalVolume: marketStats.btc.totalVolume.toFixed(2),
          totalLiquidity: marketStats.btc.totalLiquidity.toFixed(2),
          avgLiquidity: marketStats.btc.avgLiquidity.toFixed(2)
        }
      },
      eth: {
        markets: marketStats.eth.topMarkets.map(m => ({
          title: m.title,
          volume: m.volume.toFixed(2),
          liquidity: m.liquidity.toFixed(2)
        })),
        statistics: {
          totalMarkets: marketStats.eth.totalMarkets,
          totalVolume: marketStats.eth.totalVolume.toFixed(2),
          totalLiquidity: marketStats.eth.totalLiquidity.toFixed(2),
          avgLiquidity: marketStats.eth.avgLiquidity.toFixed(2)
        }
      },
      // All market details for AI analysis
      allMarkets: {
        btc: marketStats.markets?.btc || [],
        eth: marketStats.markets?.eth || []
      }
    };

    return formatted;
  }

  /**
   * Format data as text prompt for AI
   */
  static formatAsPrompt(marketStats) {
    const formatted = this.formatForAI(marketStats);
    
    let prompt = `Analyze the following Polymarket data for BTC and ETH markets and create a structured market report.\n\n`;
    prompt += `=== MARKET DATA ===\n\n`;
    
    prompt += `BITCOIN (BTC) MARKETS:\n`;
    prompt += `- Total Active Markets: ${formatted.btc.statistics.totalMarkets}\n`;
    prompt += `- Total Volume: $${formatted.btc.statistics.totalVolume}\n`;
    prompt += `- Total Liquidity: $${formatted.btc.statistics.totalLiquidity}\n`;
    prompt += `- Average Liquidity: $${formatted.btc.statistics.avgLiquidity}\n\n`;
    
    prompt += `Top BTC Markets:\n`;
    formatted.btc.markets.forEach((market, idx) => {
      prompt += `${idx + 1}. ${market.title}\n`;
      prompt += `   Volume: $${market.volume} | Liquidity: $${market.liquidity}\n`;
    });
    
    prompt += `\nETHEREUM (ETH) MARKETS:\n`;
    prompt += `- Total Active Markets: ${formatted.eth.statistics.totalMarkets}\n`;
    prompt += `- Total Volume: $${formatted.eth.statistics.totalVolume}\n`;
    prompt += `- Total Liquidity: $${formatted.eth.statistics.totalLiquidity}\n`;
    prompt += `- Average Liquidity: $${formatted.eth.statistics.avgLiquidity}\n\n`;
    
    prompt += `Top ETH Markets:\n`;
    formatted.eth.markets.forEach((market, idx) => {
      prompt += `${idx + 1}. ${market.title}\n`;
      prompt += `   Volume: $${market.volume} | Liquidity: $${market.liquidity}\n`;
    });
    
    // Add detailed market information
    if (formatted.allMarkets.btc && formatted.allMarkets.btc.length > 0) {
      prompt += `\n\n=== DETAILED BTC MARKET DATA ===\n`;
      formatted.allMarkets.btc.slice(0, 10).forEach((market, idx) => {
        prompt += `\n${idx + 1}. ${market.question?.title || 'N/A'}\n`;
        prompt += `   ID: ${market.id}\n`;
        prompt += `   Slug: ${market.slug || 'N/A'}\n`;
        prompt += `   Category: ${market.category || 'N/A'}\n`;
        prompt += `   Volume: $${(market.volume || 0).toFixed(2)}\n`;
        prompt += `   Volume 24hr: $${(market.volume24hr || 0).toFixed(2)}\n`;
        prompt += `   Liquidity: $${(market.liquidity || 0).toFixed(2)}\n`;
        if (market.bestBid) prompt += `   Best Bid: ${market.bestBid}\n`;
        if (market.bestAsk) prompt += `   Best Ask: ${market.bestAsk}\n`;
        if (market.spread) prompt += `   Spread: ${market.spread}\n`;
        if (market.lastTradePrice) prompt += `   Last Trade Price: ${market.lastTradePrice}\n`;
        if (market.oneDayPriceChange !== null) prompt += `   24h Price Change: ${(market.oneDayPriceChange * 100).toFixed(2)}%\n`;
        if (market.acceptingOrders) prompt += `   Accepting Orders: Yes\n`;
      });
    }
    
    if (formatted.allMarkets.eth && formatted.allMarkets.eth.length > 0) {
      prompt += `\n\n=== DETAILED ETH MARKET DATA ===\n`;
      formatted.allMarkets.eth.slice(0, 10).forEach((market, idx) => {
        prompt += `\n${idx + 1}. ${market.question?.title || 'N/A'}\n`;
        prompt += `   ID: ${market.id}\n`;
        prompt += `   Slug: ${market.slug || 'N/A'}\n`;
        prompt += `   Category: ${market.category || 'N/A'}\n`;
        prompt += `   Volume: $${(market.volume || 0).toFixed(2)}\n`;
        prompt += `   Volume 24hr: $${(market.volume24hr || 0).toFixed(2)}\n`;
        prompt += `   Liquidity: $${(market.liquidity || 0).toFixed(2)}\n`;
        if (market.bestBid) prompt += `   Best Bid: ${market.bestBid}\n`;
        if (market.bestAsk) prompt += `   Best Ask: ${market.bestAsk}\n`;
        if (market.spread) prompt += `   Spread: ${market.spread}\n`;
        if (market.lastTradePrice) prompt += `   Last Trade Price: ${market.lastTradePrice}\n`;
        if (market.oneDayPriceChange !== null) prompt += `   24h Price Change: ${(market.oneDayPriceChange * 100).toFixed(2)}%\n`;
        if (market.acceptingOrders) prompt += `   Accepting Orders: Yes\n`;
      });
    }
    
    prompt += `\n=== END MARKET DATA ===\n\n`;
    prompt += `Please provide a structured report with the following sections:\n`;
    prompt += `1. Executive Summary - Key highlights and overview\n`;
    prompt += `2. Market Metrics - Detailed statistics for BTC and ETH markets\n`;
    prompt += `3. Popular Orders - Analysis of top markets and their activity\n`;
    prompt += `4. Trends - Price movements and market sentiment analysis\n`;
    prompt += `5. Short-Term Price Predictions - Based on the market data, what is the most probable price range for BTC and ETH in the short term (next few days to weeks)? Analyze the bid/ask spreads, last trade prices, and market sentiment to provide your assessment.\n`;
    prompt += `6. Insights - Your analysis and predictions based on the data\n\n`;
    prompt += `IMPORTANT: In section 5, please provide specific price predictions for BTC and ETH based on the market data provided. Use the bid/ask prices, last trade prices, and market activity to determine the most probable short-term price ranges.`;
    prompt += `Format the report in a clear, professional manner suitable for Telegram.`;
    
    return prompt;
  }

  /**
   * Format market data as readable text
   */
  static formatAsText(marketStats) {
    const formatted = this.formatForAI(marketStats);
    
    let text = `📊 POLYMARKET BTC/ETH MARKET REPORT\n`;
    text += `Generated: ${new Date(formatted.timestamp).toLocaleString()}\n\n`;
    
    text += `=== BITCOIN MARKETS ===\n`;
    text += `Total Markets: ${formatted.btc.statistics.totalMarkets}\n`;
    text += `Total Volume: $${formatted.btc.statistics.totalVolume}\n`;
    text += `Total Liquidity: $${formatted.btc.statistics.totalLiquidity}\n\n`;
    
    text += `=== ETHEREUM MARKETS ===\n`;
    text += `Total Markets: ${formatted.eth.statistics.totalMarkets}\n`;
    text += `Total Volume: $${formatted.eth.statistics.totalVolume}\n`;
    text += `Total Liquidity: $${formatted.eth.statistics.totalLiquidity}\n`;
    
    return text;
  }
}

module.exports = DataFormatter;
