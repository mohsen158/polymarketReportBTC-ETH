# Polymarket BTC/ETH Reporter

Automated market report generator that fetches BTC and ETH market data from Polymarket, analyzes it using a local AI model (Ollama), and sends structured reports to Telegram every 6 hours.

## Features

- 🔄 Automated reporting every 6 hours (configurable)
- 📊 Fetches BTC and ETH market data from Polymarket GraphQL subgraph
- 🤖 AI-powered analysis using local Ollama models (no external API dependencies)
- 📱 Telegram integration for report delivery
- 🐳 Docker Compose setup for easy deployment
- 🔒 All processing happens locally - no data sent to external services

## Architecture

- **Node.js Service**: Fetches data from Polymarket and orchestrates report generation
- **Ollama Service**: Local AI inference engine running in Docker
- **Telegram Bot**: Sends formatted reports to your Telegram channel
- **Scheduler**: Runs reports automatically using cron

## Prerequisites

- Docker and Docker Compose installed
- Telegram Bot Token (get from [@BotFather](https://t.me/botfather))
- Telegram Chat ID (where reports will be sent)

## Quick Start

1. **Clone or navigate to the project directory**

2. **Set up environment variables**

   Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

   Edit `.env` and fill in your values:
   ```env
   TELEGRAM_BOT_TOKEN=your_bot_token_here
   TELEGRAM_CHAT_ID=your_chat_id_here
   ```

3. **Start the services**

   ```bash
   docker-compose up -d
   ```

   The first run will:
   - Pull the Ollama Docker image
   - Download the AI model (phi3:mini, ~2GB)
   - Build the Node.js application
   - Generate and send an initial report immediately
   - Start the scheduler for periodic reports every 6 hours

   **Note:** Every time you restart the container (`docker-compose restart app`), a new report will be generated immediately on startup.

4. **Check logs**

   ```bash
   # View all logs
   docker-compose logs -f

   # View app logs only
   docker-compose logs -f app

   # View Ollama logs only
   docker-compose logs -f ollama
   ```

## Getting Telegram Credentials

### Bot Token

1. Open Telegram and search for [@BotFather](https://t.me/botfather)
2. Send `/newbot` and follow the instructions
3. Choose a name and username for your bot
4. Copy the bot token provided (looks like: `123456789:ABCdefGHIjklMNOpqrsTUVwxyz`)

### Chat ID

There are several ways to get your Telegram Chat ID:

#### Method 1: Using getUpdates API (Easiest)

1. **First, get your bot token** from BotFather (see above)

2. **Send a message to your bot**:
   - Search for your bot by its username (e.g., `@YourBotName`)
   - Start a conversation and send any message (e.g., "Hello")

3. **Get your Chat ID**:
   - Open this URL in your browser (replace `YOUR_BOT_TOKEN` with your actual token):
     ```
     https://api.telegram.org/botYOUR_BOT_TOKEN/getUpdates
     ```
   - You'll see a JSON response. Look for `"chat":{"id":123456789}`
   - The number after `"id":` is your Chat ID

**Example response:**
```json
{
  "ok": true,
  "result": [{
    "message": {
      "chat": {
        "id": 123456789,
        "first_name": "Your Name",
        "type": "private"
      }
    }
  }]
}
```

#### Method 2: Using @userinfobot (For Personal Chats)

1. Search for [@userinfobot](https://t.me/userinfobot) on Telegram
2. Start a conversation with it
3. It will immediately reply with your Chat ID

#### Method 3: For Channels/Groups

1. **Add your bot as an administrator** to the channel/group:
   - Go to channel/group settings
   - Add Members → Search for your bot
   - Make it an administrator

2. **Send a message** to the channel/group

3. **Get the Chat ID**:
   - Visit: `https://api.telegram.org/botYOUR_BOT_TOKEN/getUpdates`
   - Look for `"chat":{"id":-1001234567890}` (channel IDs are usually negative)
   - Copy the ID (including the minus sign if present)

#### Method 4: Using @RawDataBot

1. Search for [@RawDataBot](https://t.me/RawDataBot) on Telegram
2. Forward any message to it, or add it to a group/channel
3. It will show you all the chat information including the ID

### Quick Test

After setting up your `.env` file with both `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`, you can test it:

```bash
# Send a test message
curl "https://api.telegram.org/botYOUR_BOT_TOKEN/sendMessage?chat_id=YOUR_CHAT_ID&text=Test"
```

If successful, you'll receive a "Test" message in Telegram!

## Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `TELEGRAM_BOT_TOKEN` | Your Telegram bot token | Required |
| `TELEGRAM_CHAT_ID` | Telegram chat/channel ID | Required |
| `POLYMARKET_SUBGRAPH_URL` | Polymarket GraphQL endpoint | `https://api.goldsky.com/api/public/polymarket/staging/gn/` |
| `OLLAMA_URL` | Ollama service URL | `http://ollama:11434` |
| `OLLAMA_MODEL` | AI model to use | `phi3:mini` |
| `REPORT_INTERVAL_HOURS` | Hours between reports | `6` |
| `NODE_ENV` | Environment mode | `production` |

### Available AI Models

You can change the model by setting `OLLAMA_MODEL` in your `.env` file. Recommended lightweight models:

- `phi3:mini` (3.8B) - Default, fastest, good quality
- `tinyllama` (1.1B) - Smallest, fastest, basic quality
- `gemma:2b` (2B) - Good balance
- `qwen2:0.5b` (0.5B) - Ultra-lightweight

To use a different model, update `.env`:
```env
OLLAMA_MODEL=tinyllama
```

Then restart:
```bash
docker-compose restart app
```

The model will be automatically downloaded on first use.

## Report Format

Reports include:

1. **Executive Summary** - Key highlights and overview
2. **Market Metrics** - Detailed statistics for BTC and ETH markets
3. **Popular Orders** - Analysis of top markets and activity
4. **Trends** - Price movements and market sentiment
5. **Insights & Predictions** - AI-generated analysis

## Manual Report Generation

You can trigger a report immediately without waiting for the scheduled interval:

### Method 1: Using the trigger script (Recommended)

**From host machine:**
```bash
# Using npm script
npm run trigger

# Or directly
node src/triggerReport.js
```

**From Docker container:**
```bash
docker-compose exec app npm run trigger
# Or
docker-compose exec app node src/triggerReport.js
```

### Method 2: Using process signal

**Find the process ID:**
```bash
# Get container PID
docker inspect --format '{{.State.Pid}}' polymarket-reporter
```

**Send trigger signal:**
```bash
# On Linux/Mac
kill -SIGUSR1 <pid>

# Or using docker exec
docker-compose exec app sh -c "kill -SIGUSR1 1"
```

### Method 3: Restart the container

```bash
# Restart ALWAYS triggers an immediate report on startup
docker-compose restart app
```

**This is the recommended way** - every container restart automatically generates a fresh report.

### Method 4: One-time execution without scheduler

If you just want to generate a single report without starting the scheduler:

```bash
node src/triggerReport.js
```

This will generate and send one report, then exit.

## Stopping the Service

```bash
# Stop services
docker-compose down

# Stop and remove volumes (removes downloaded AI models)
docker-compose down -v
```

## Troubleshooting

### Ollama service not starting

Check if port 11434 is available:
```bash
lsof -i :11434
```

If occupied, change the port mapping in `docker-compose.yml`.

### Model download fails

The model download happens automatically. If it fails:
1. Check Ollama logs: `docker-compose logs ollama`
2. Ensure you have enough disk space (~3-5GB for models)
3. Try a smaller model like `tinyllama`

### Telegram messages not sending

1. Verify bot token is correct
2. Verify chat ID is correct
3. Ensure bot has permission to send messages to the chat/channel
4. Check app logs: `docker-compose logs app`

### Reports not generating

1. Check all environment variables are set correctly
2. Verify Polymarket API is accessible
3. Check logs for errors: `docker-compose logs -f app`

## Development

To run locally without Docker:

1. Install Node.js dependencies:
   ```bash
   npm install
   ```

2. Start Ollama locally or use Docker:
   ```bash
   docker run -d -v ollama:/root/.ollama -p 11434:11434 --name ollama ollama/ollama
   ```

3. Set up `.env` file

4. Run the application:
   ```bash
   npm start
   ```

## Project Structure

```
polymarketReportBTC-ETH/
├── src/
│   ├── services/
│   │   ├── polymarketClient.js    # Polymarket GraphQL client
│   │   ├── aiService.js            # Ollama AI service client
│   │   └── telegramService.js     # Telegram bot integration
│   ├── utils/
│   │   ├── dataFormatter.js       # Data formatting utilities
│   │   └── reportTemplate.js      # Report templates
│   ├── scheduler.js                # Cron scheduler
│   └── index.js                    # Main entry point
├── docker-compose.yml              # Docker Compose configuration
├── Dockerfile                      # Node.js app Dockerfile
├── package.json                    # Dependencies
├── .env.example                    # Environment variables template
└── README.md                       # This file
```

## License

MIT

## Support

For issues or questions, check the logs first:
```bash
docker-compose logs -f
```
