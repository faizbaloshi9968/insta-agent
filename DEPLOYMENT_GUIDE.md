# 🚀 MOBPC Instagram AI Chatbot - Production Deployment Guide

## 📋 Table of Contents
1. [Prerequisites](#prerequisites)
2. [Environment Setup](#environment-setup)
3. [Database Configuration](#database-configuration)
4. [Installation](#installation)
5. [Configuration](#configuration)
6. [Running the Platform](#running-the-platform)
7. [Production Deployment](#production-deployment)
8. [Security Considerations](#security-considerations)
9. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Software
- **Node.js** v16 or higher
- **npm** v8 or higher
- **Git** (for version control)

### Required Accounts
- **Supabase** account (for database) - [Sign up here](https://supabase.com)
- **Mistral AI** API key - [Get it here](https://console.mistral.ai)
- **OpenAI** API key (optional) - [Get it here](https://platform.openai.com)
- **Instagram** account credentials

---

## Environment Setup

### 1. Clone the Repository
```bash
git clone <your-repo-url>
cd instagram-ai-chatbot-main
```

### 2. Install Dependencies
```bash
npm run install-all
```

This command installs dependencies for both the backend and the React admin dashboard.

---

## Database Configuration

### 1. Create Supabase Project
1. Go to [Supabase](https://supabase.com)
2. Create a new project
3. Wait for the database to initialize

### 2. Get Supabase Credentials
From your Supabase project dashboard:
- **Project URL**: Settings → API → Project URL
- **Anon Key**: Settings → API → Project API keys → `anon` `public`

### 3. Database Tables
The platform automatically creates the following tables:
- `conversation_memory` - Stores Instagram conversation history
- `message_logs` - Logs all incoming/outgoing messages
- `knowledge_items` - Admin-managed knowledge base

**Note**: Tables are created via migrations when you first run the platform.

---

## Configuration

### 1. Create Environment File
Copy the example environment file:
```bash
cp .env.example .env
```

### 2. Configure `.env` File
Edit `.env` with your credentials:

```env
# Instagram Credentials
IG_USERNAME=your_instagram_username
IG_PASSWORD=your_instagram_password

# AI Model API Keys
MISTRAL_API_KEY=your_mistral_api_key
OPENAI_API_KEY=your_openai_api_key_optional
HUGGINGFACE_API_KEY=your_huggingface_api_key_optional
GROQ_API_KEY=your_groq_api_key_optional

# Supabase Configuration (REQUIRED)
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your_supabase_anon_key

# Server Configuration
NODE_ENV=production
PORT=5000

# Rate Limiting (Optional)
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### 3. Security Checklist
- ✅ Never commit `.env` file to version control
- ✅ Use strong passwords for Instagram account
- ✅ Keep API keys secure
- ✅ Rotate credentials periodically

---

## Running the Platform

### Development Mode
```bash
npm run dev
```
- Runs with hot reload
- Logs verbose output
- Good for testing

### Production Mode
```bash
npm start
```
- Optimized for performance
- Starts all services automatically

### Build for Production
```bash
npm run build:prod
```
- Builds React dashboard
- Compiles TypeScript files
- Prepares for deployment

---

## Production Deployment

### Option 1: VPS/Cloud Server (Recommended)

#### Step 1: Server Setup
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install PM2 (process manager)
sudo npm install -g pm2
```

#### Step 2: Deploy Application
```bash
# Clone repository
git clone <your-repo>
cd instagram-ai-chatbot-main

# Install dependencies
npm run install-all

# Build production assets
npm run build:prod

# Configure environment
nano .env  # Add your credentials

# Start with PM2
pm2 start mobpc.js --name "mobpc-chatbot"
pm2 save
pm2 startup
```

#### Step 3: Configure Nginx (Optional)
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### Option 2: Docker Deployment

Create `Dockerfile`:
```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

EXPOSE 5000

CMD ["npm", "start"]
```

Build and run:
```bash
docker build -t mobpc-chatbot .
docker run -d -p 5000:5000 --env-file .env mobpc-chatbot
```

---

## Security Considerations

### 1. API Security
- ✅ Rate limiting enabled (15 min / 100 requests)
- ✅ Helmet.js for HTTP headers
- ✅ CORS configured
- ✅ No API keys exposed to frontend

### 2. Instagram Security
- ✅ 10-second delay between messages (human-like timing)
- ✅ Message deduplication prevents double processing
- ✅ Automatic human takeover when requested

### 3. Database Security
- ✅ Supabase Row Level Security (RLS)
- ✅ Anon key for public access only
- ✅ Service key never exposed to client

### 4. Environment Variables
```bash
# Secure your .env file
chmod 600 .env
```

---

## Platform Features

### ✅ Core Features Implemented

#### 1. Conversation Memory
- Stores last 5 message pairs per thread
- Context-aware responses
- Persistent across sessions

#### 2. Message Deduplication
- Prevents duplicate message processing
- Uses Supabase message_logs table

#### 3. Human Takeover
Triggers when user says:
- "talk to a person"
- "أبي أتكلم مع شخص"
- "customer service"
- And 10+ other variants

#### 4. Omani Persona (Noura)
- Natural Omani/Khaleeji Arabic
- Bilingual (Arabic/English)
- Professional yet friendly
- No repetitive greetings

#### 5. Security
- Helmet.js protection
- Rate limiting
- Secure API endpoints
- No client-side API keys

#### 6. Message Logging
- All messages logged to Supabase
- Searchable by thread
- Debugging and analytics

---

## API Endpoints

### Secure AI Response Generation
```
POST /api/generate-response
Body: {
  "thread_id": "string",
  "message": "string",
  "user_id": "string (optional)"
}
```

### Get Conversation History
```
GET /api/conversation/:threadId
```

### Get Message Logs
```
GET /api/logs?limit=100
GET /api/logs/:threadId?limit=50
```

### Mark for Human Assistance
```
POST /api/conversation/:threadId/needs-human
```

---

## Troubleshooting

### Instagram Connection Issues
```bash
# Check credentials
echo $IG_USERNAME
echo $IG_PASSWORD

# View logs
pm2 logs mobpc-chatbot

# Restart service
pm2 restart mobpc-chatbot
```

### Database Connection Issues
```bash
# Verify Supabase URL
curl https://your-project.supabase.co

# Check environment
node -e "require('dotenv').config(); console.log(process.env.SUPABASE_URL)"
```

### Build Issues
```bash
# Clear cache and rebuild
rm -rf node_modules
rm -rf admin-dashboard/node_modules
npm run install-all
npm run build:prod
```

---

## Monitoring

### PM2 Dashboard
```bash
pm2 monit                 # Real-time monitoring
pm2 logs mobpc-chatbot    # View logs
pm2 status                # Check status
```

### Health Check
```bash
curl http://localhost:5000/api/logs?limit=1
```

---

## Support

For issues or questions:
1. Check logs: `pm2 logs`
2. Review Supabase dashboard for database errors
3. Verify all environment variables are set
4. Check API key validity

---

## License
Proprietary - MOBPC Internal Use Only

**Last Updated**: 2025-01-28
