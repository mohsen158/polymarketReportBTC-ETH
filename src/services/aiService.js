const axios = require('axios');

class AIService {
  constructor(ollamaUrl, model = 'phi3:mini') {
    this.ollamaUrl = ollamaUrl;
    this.model = model;
  }

  /**
   * Check if Ollama service is available
   */
  async checkHealth() {
    try {
      console.log(`🔍 AI: Checking Ollama health at ${this.ollamaUrl}...`);
      const response = await axios.get(`${this.ollamaUrl}/api/tags`);
      const isHealthy = response.status === 200;
      if (isHealthy) {
        console.log(`✅ AI: Ollama service is healthy`);
      }
      return isHealthy;
    } catch (error) {
      console.error(`❌ AI: Ollama health check failed: ${error.message}`);
      return false;
    }
  }

  /**
   * Ensure the model is available, pull if needed
   */
  async ensureModel() {
    try {
      console.log(`🔍 AI: Checking if model ${this.model} is available...`);
      const response = await axios.get(`${this.ollamaUrl}/api/tags`);
      const models = response.data.models || [];
      
      console.log(`   Found ${models.length} model(s) available`);
      if (models.length > 0) {
        console.log(`   Available models: ${models.map(m => m.name).join(', ')}`);
      }
      
      const modelExists = models.some(m => {
        const modelName = m.name || '';
        return modelName === this.model || 
               modelName.includes(this.model.split(':')[0]) ||
               modelName.startsWith(this.model.split(':')[0]);
      });
      
      if (!modelExists) {
        console.log(`📥 AI: Model ${this.model} not found in available models. Pulling model...`);
        console.log(`   This may take several minutes on first run (model size: ~2-3GB)...`);
        const pullStartTime = Date.now();
        
        try {
          await axios.post(`${this.ollamaUrl}/api/pull`, {
            name: this.model,
            stream: false
          }, {
            timeout: 600000 // 10 minute timeout for model pull
          });
          const pullDuration = ((Date.now() - pullStartTime) / 1000).toFixed(2);
          console.log(`✅ AI: Model ${this.model} pulled successfully in ${pullDuration}s`);
        } catch (pullError) {
          const pullDuration = ((Date.now() - pullStartTime) / 1000).toFixed(2);
          console.error(`❌ AI: Failed to pull model after ${pullDuration}s:`, pullError.message);
          throw new Error(`Failed to pull model ${this.model}: ${pullError.message}`);
        }
      } else {
        const foundModel = models.find(m => m.name === this.model || m.name.includes(this.model.split(':')[0]));
        console.log(`✅ AI: Model ${foundModel?.name || this.model} is already available`);
      }
    } catch (error) {
      console.error(`❌ AI: Error ensuring model ${this.model}:`, error.message);
      // Continue anyway, model might already be available
    }
  }

  /**
   * Generate report using Ollama
   */
  async generateReport(prompt) {
    const startTime = Date.now();
    try {
      console.log(`🤖 AI: Checking model availability (${this.model})...`);
      // Ensure model is available
      await this.ensureModel();
      console.log(`✅ AI: Model ${this.model} is ready`);

      // Calculate appropriate max tokens based on prompt length and context window
      // Rough estimate: 1 token ≈ 4 characters, so 10k chars ≈ 2500 tokens
      // Model context window is 4096 tokens (includes both prompt + generated tokens)
      const estimatedPromptTokens = Math.ceil(prompt.length / 4);
      const contextWindow = 4096; // Model's context window size
      const buffer = 100; // Safety buffer
      // Calculate max tokens: context window - prompt tokens - buffer
      // Ensure at least 1000 tokens for output, but never exceed context window
      const maxTokens = Math.max(1000, Math.min(contextWindow - estimatedPromptTokens - buffer, 3000));
      
      const requestBody = {
        model: this.model,
        prompt: prompt,
        format: "json",
        stream: false,
        options: {
          temperature: 0.5, // Lower temperature for faster, more deterministic generation
          top_p: 0.9,
          top_k: 40,
          num_predict: maxTokens,
          num_thread: 8, // Use more CPU threads for faster inference
          numa: false, // Disable NUMA for better performance in containers
          use_mmap: true, // Use memory mapping for faster model loading
          use_mlock: false // Don't lock memory (can cause issues in containers)
        }
      };

      console.log(`🤖 AI: Sending request to Ollama...`);
      console.log(`   - Model: ${this.model}`);
      console.log(`   - Prompt length: ${prompt.length} characters (~${estimatedPromptTokens} tokens)`);
      console.log(`   - Context window: ${contextWindow} tokens`);
      console.log(`   - Max tokens (num_predict): ${maxTokens} (context: ${contextWindow} - prompt: ${estimatedPromptTokens} - buffer: ${buffer})`);
      console.log(`   - Temperature: ${requestBody.options.temperature} (lower = faster)`);
      console.log(`   - CPU threads: ${requestBody.options.num_thread}`);
      
      const response = await axios.post(
        `${this.ollamaUrl}/api/generate`,
        requestBody,
        {
          timeout: 420000 // 2 minute timeout for report generation
        }
      );

      const duration = ((Date.now() - startTime) / 1000).toFixed(2);
      
      if (response.data && response.data.response) {
        const responseLength = response.data.response.length;
        console.log(`✅ AI: Response received in ${duration}s`);
        console.log(`   - Response length: ${responseLength} characters`);
        if (response.data.eval_count) {
          console.log(`   - Tokens generated: ${response.data.eval_count}`);
        }
        if (response.data.eval_duration) {
          const evalTime = (response.data.eval_duration / 1000000000).toFixed(2);
          console.log(`   - Evaluation time: ${evalTime}s`);
        }
        return response.data.response.trim();
      } else {
        throw new Error('Invalid response from Ollama');
      }
    } catch (error) {
      const duration = ((Date.now() - startTime) / 1000).toFixed(2);
      console.error(`❌ AI: Error after ${duration}s - ${error.message}`);
      
      // If it's a timeout or connection error, provide fallback
      if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
        throw new Error(`Cannot connect to Ollama service at ${this.ollamaUrl}. Make sure Ollama is running.`);
      }
      
      throw error;
    }
  }

  /**
   * Generate market report from formatted data
   */
  async generateMarketReport(marketDataPrompt) {
    const startTime = Date.now();
    try {
      console.log(`\n🤖 AI: Starting market report generation...`);
      
      const healthCheck = await this.checkHealth();
      if (!healthCheck) {
        throw new Error('Ollama service is not available');
      }

      console.log(`🤖 AI: Generating report from market data...`);
      const report = await this.generateReport(marketDataPrompt);
      
      const totalDuration = ((Date.now() - startTime) / 1000).toFixed(2);
      console.log(`✅ AI: Market report generation completed in ${totalDuration}s\n`);
      
      return report;
    } catch (error) {
      const totalDuration = ((Date.now() - startTime) / 1000).toFixed(2);
      console.error(`❌ AI: Market report generation failed after ${totalDuration}s:`, error.message);
      throw error;
    }
  }
}

module.exports = AIService;
