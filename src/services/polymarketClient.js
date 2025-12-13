const axios = require('axios');

class PolymarketClient {
  constructor(apiBaseUrl = 'https://gamma-api.polymarket.com') {
    this.apiBaseUrl = apiBaseUrl;
  }

  /**
   * Fetch markets related to BTC and ETH using Polymarket REST API
   */
  async fetchBTCMarkets() {
    try {
      // Use Polymarket's Gamma API endpoint for markets
      const response = await axios.get(`${this.apiBaseUrl}/markets`, {
        params: {
          closed: false,
          active: true,
          limit: 20000
        },
        timeout: 15000
      });
      
      // Gamma API returns array directly
      const allMarkets = Array.isArray(response.data) ? response.data : [];
      
      // Sort by volume24hr descending (most active first) if available
      allMarkets.sort((a, b) => {
        const volA = a.volume24hr || a.volumeNum || 0;
        const volB = b.volume24hr || b.volumeNum || 0;
        return volB - volA;
      });
      
      // Filter for BTC-related markets - strict crypto filtering
      const btcMarkets = allMarkets.filter(m => {
        const question = (m.question || '').toLowerCase();
        const description = (m.description || '').toLowerCase();
        
        // Check tags array (tags is an array of objects with label/slug)
        const tagLabels = (m.tags || []).map(t => 
          (typeof t === 'string' ? t : (t.label || t.slug || '')).toLowerCase()
        ).join(' ');
        
        // Check category
        const category = (m.category || '').toLowerCase();
        
        // Strict matching - must contain bitcoin/btc AND be crypto-related
        const hasBitcoin = question.includes('bitcoin') || question.includes('btc') ||
                          description.includes('bitcoin') || description.includes('btc') ||
                          tagLabels.includes('bitcoin') || tagLabels.includes('btc');
        
        const isCrypto = category.includes('crypto') || 
                        tagLabels.includes('crypto') ||
                        question.includes('crypto') ||
                        description.includes('cryptocurrency');
        
        // Must have bitcoin reference AND be crypto-related (or explicitly bitcoin)
        return hasBitcoin && (isCrypto || question.includes('bitcoin') || question.includes('btc'));
      }).slice(0, 20);

      // Transform to match expected format
      return btcMarkets.map(m => ({
        id: m.conditionId || m.id,
        slug: m.slug || null,
        category: m.category || null,
        question: {
          id: m.questionID || m.conditionId,
          title: m.question || m.title || 'N/A',
          outcomes: m.outcomes ? (typeof m.outcomes === 'string' ? JSON.parse(m.outcomes) : m.outcomes) : []
        },
        volume: m.volumeNum || m.volume24hr || m.volume24hrClob || parseFloat(m.volume || 0),
        liquidity: m.liquidityNum || m.liquidityClob || parseFloat(m.liquidity || 0),
        endDate: m.endDateIso || m.endDate || null,
        startDate: m.startDateIso || m.startDate || null,
        active: m.active === true,
        tags: m.tags || [],
        createdAt: m.createdAt || null,
        // Bid/Ask data
        bestBid: m.bestBid || null,
        bestAsk: m.bestAsk || null,
        spread: m.spread || null,
        lastTradePrice: m.lastTradePrice || null,
        // Price change data
        oneHourPriceChange: m.oneHourPriceChange || null,
        oneDayPriceChange: m.oneDayPriceChange || null,
        oneWeekPriceChange: m.oneWeekPriceChange || null,
        oneMonthPriceChange: m.oneMonthPriceChange || null,
        oneYearPriceChange: m.oneYearPriceChange || null,
        // Order book data
        enableOrderBook: m.enableOrderBook || false,
        acceptingOrders: m.acceptingOrders || false,
        // Volume breakdown
        volume24hr: m.volume24hr || null,
        volume1wk: m.volume1wk || null,
        volume1mo: m.volume1mo || null,
        volume1yr: m.volume1yr || null,
        volumeClob: m.volumeClob || null,
        volumeAmm: m.volumeAmm || null,
        // Liquidity breakdown
        liquidityClob: m.liquidityClob || null,
        liquidityAmm: m.liquidityAmm || null
      }));
    } catch (error) {
      console.error('Error fetching BTC markets:', error.message);
      // Fallback: return empty array instead of throwing
      return [];
    }
  }

  /**
   * Fetch markets related to ETH
   */
  async fetchETHMarkets() {
    try {
      // Use Polymarket's Gamma API endpoint for markets
      const response = await axios.get(`${this.apiBaseUrl}/markets`, {
        params: {
          closed: false,
          active: true,
          limit: 2000
        },
        timeout: 15000
      });

      // Gamma API returns array directly
      const allMarkets = Array.isArray(response.data) ? response.data : [];
      
      // Sort by volume24hr descending (most active first) if available
      allMarkets.sort((a, b) => {
        const volA = a.volume24hr || a.volumeNum || 0;
        const volB = b.volume24hr || b.volumeNum || 0;
        return volB - volA;
      });
      
      // Filter for ETH-related markets - strict crypto filtering
      const ethMarkets = allMarkets.filter(m => {
        const question = (m.question || '').toLowerCase();
        const description = (m.description || '').toLowerCase();
        
        // Check tags array (tags is an array of objects with label/slug)
        const tagLabels = (m.tags || []).map(t => 
          (typeof t === 'string' ? t : (t.label || t.slug || '')).toLowerCase()
        ).join(' ');
        
        // Check category
        const category = (m.category || '').toLowerCase();
        
        // Exclude common false positives
        const falsePositives = ['there', 'whether', 'lethargy', 'lethal', 'leather', 'together', 'neither'];
        const hasFalsePositive = falsePositives.some(fp => question.includes(fp) || description.includes(fp));
        if (hasFalsePositive && !question.includes('ethereum') && !question.includes('$eth') && !question.includes('$ETH')) {
          return false;
        }
        
        // Only match explicit Ethereum cryptocurrency references
        const hasEthereum = question.includes('ethereum') || 
                           question.includes('$eth') ||
                           question.includes('$ETH') ||
                           description.includes('ethereum') ||
                           description.includes('$eth') ||
                           description.includes('$ETH');
        
        // Check tags for ethereum (but be careful with substring matches)
        const hasEthTag = (m.tags || []).some(t => {
          const tagStr = typeof t === 'string' ? t : (t.label || t.slug || '');
          return tagStr.toLowerCase() === 'ethereum' || tagStr.toLowerCase() === 'eth' || tagStr.toLowerCase() === 'crypto';
        });
        
        // Check if it's crypto-related
        const isCrypto = category.includes('crypto') || 
                        tagLabels.includes('crypto') ||
                        question.includes('cryptocurrency') ||
                        description.includes('cryptocurrency') ||
                        question.includes('crypto');
        
        // Must have explicit ethereum reference OR eth tag, AND be crypto-related
        return (hasEthereum || hasEthTag) && (isCrypto || hasEthereum);
      }).slice(0, 20);

      // Transform to match expected format
      return ethMarkets.map(m => ({
        id: m.conditionId || m.id,
        slug: m.slug || null,
        category: m.category || null,
        question: {
          id: m.questionID || m.conditionId,
          title: m.question || m.title || 'N/A',
          outcomes: m.outcomes ? (typeof m.outcomes === 'string' ? JSON.parse(m.outcomes) : m.outcomes) : []
        },
        volume: m.volumeNum || m.volume24hr || m.volume24hrClob || parseFloat(m.volume || 0),
        liquidity: m.liquidityNum || m.liquidityClob || parseFloat(m.liquidity || 0),
        endDate: m.endDateIso || m.endDate || null,
        startDate: m.startDateIso || m.startDate || null,
        active: m.active === true,
        tags: m.tags || [],
        createdAt: m.createdAt || null,
        // Bid/Ask data
        bestBid: m.bestBid || null,
        bestAsk: m.bestAsk || null,
        spread: m.spread || null,
        lastTradePrice: m.lastTradePrice || null,
        // Price change data
        oneHourPriceChange: m.oneHourPriceChange || null,
        oneDayPriceChange: m.oneDayPriceChange || null,
        oneWeekPriceChange: m.oneWeekPriceChange || null,
        oneMonthPriceChange: m.oneMonthPriceChange || null,
        oneYearPriceChange: m.oneYearPriceChange || null,
        // Order book data
        enableOrderBook: m.enableOrderBook || false,
        acceptingOrders: m.acceptingOrders || false,
        // Volume breakdown
        volume24hr: m.volume24hr || null,
        volume1wk: m.volume1wk || null,
        volume1mo: m.volume1mo || null,
        volume1yr: m.volume1yr || null,
        volumeClob: m.volumeClob || null,
        volumeAmm: m.volumeAmm || null,
        // Liquidity breakdown
        liquidityClob: m.liquidityClob || null,
        liquidityAmm: m.liquidityAmm || null
      }));
    } catch (error) {
      console.error('Error fetching ETH markets:', error.message);
      // Fallback: return empty array instead of throwing
      return [];
    }
  }

  /**
   * Fetch all BTC and ETH markets
   */
  async fetchAllMarkets() {
    try {
      const [btcMarkets, ethMarkets] = await Promise.all([
        this.fetchBTCMarkets(),
        this.fetchETHMarkets()
      ]);
      console.log("btcMarkets",btcMarkets.length,btcMarkets)
      console.log("ethMarkets",ethMarkets)
      return {
        btc: btcMarkets,
        eth: ethMarkets,
        totalMarkets: btcMarkets.length + ethMarkets.length
      };
    } catch (error) {
      console.error('Error fetching all markets:', error);
      throw error;
    }
  }

  /**
   * Fetch popular orders for a specific market
   */
  async fetchMarketOrders(marketId) {
    try {
      const response = await axios.get(`${this.apiBaseUrl}/markets/${marketId}`, {
        timeout: 10000
      });

      return {
        market: response.data,
        orders: response.data.orders || []
      };
    } catch (error) {
      console.error(`Error fetching orders for market ${marketId}:`, error.message);
      return { market: null, orders: [] };
    }
  }

  /**
   * Get market statistics
   */
  async getMarketStatistics() {
    try {
      const markets = await this.fetchAllMarkets();
      
      const stats = {
        btc: {
          totalMarkets: markets.btc.length,
          totalVolume: markets.btc.reduce((sum, m) => sum + parseFloat(m.volume || 0), 0),
          totalLiquidity: markets.btc.reduce((sum, m) => sum + parseFloat(m.liquidity || 0), 0),
          avgLiquidity: 0,
          topMarkets: markets.btc.slice(0, 5).map(m => ({
            title: m.question?.title || 'N/A',
            volume: parseFloat(m.volume || 0),
            liquidity: parseFloat(m.liquidity || 0)
          }))
        },
        eth: {
          totalMarkets: markets.eth.length,
          totalVolume: markets.eth.reduce((sum, m) => sum + parseFloat(m.volume || 0), 0),
          totalLiquidity: markets.eth.reduce((sum, m) => sum + parseFloat(m.liquidity || 0), 0),
          avgLiquidity: 0,
          topMarkets: markets.eth.slice(0, 5).map(m => ({
            title: m.question?.title || 'N/A',
            volume: parseFloat(m.volume || 0),
            liquidity: parseFloat(m.liquidity || 0)
          }))
        }
      };

      // Calculate averages
      if (stats.btc.totalMarkets > 0) {
        stats.btc.avgLiquidity = stats.btc.totalLiquidity / stats.btc.totalMarkets;
      }
      if (stats.eth.totalMarkets > 0) {
        stats.eth.avgLiquidity = stats.eth.totalLiquidity / stats.eth.totalMarkets;
      }

      return {
        ...stats,
        markets: markets
      };
    } catch (error) {
      console.error('Error getting market statistics:', error);
      throw error;
    }
  }
}

module.exports = PolymarketClient;
