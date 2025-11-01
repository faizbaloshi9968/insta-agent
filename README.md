# 🚀 MOBPC Instagram AI Chatbot Platform

> Enterprise-grade AI-powered Instagram chatbot with Supabase backend, conversation memory, human takeover, and comprehensive admin dashboard.

## ✨ What's New in v3.1

### 🏪 **Multi-Branch Management** (NEW!)
- ✅ Full branch CRUD operations (create, read, update, delete)
- ✅ Per-branch inventory management
- ✅ CSV/Excel bulk upload per branch
- ✅ Cross-branch product search
- ✅ AI agent queries live branch data
- ✅ Intelligent branch-aware responses

### 🤖 **Enhanced AI Intelligence** (NEW!)
- ✅ Live branch stock integration
- ✅ Auto-detects product queries
- ✅ Multi-branch availability summary
- ✅ Natural conversation formatting
- ✅ Anti-repetition system (no repeated greetings)
- ✅ Emoji-rich formatted responses

### 🔒 **Security & Architecture**
- ✅ Supabase database backend (scalable & production-ready)
- ✅ Helmet.js security headers
- ✅ Rate limiting (prevent abuse)
- ✅ Secure API layer (no exposed API keys)
- ✅ Message deduplication
- ✅ Environment-based configuration

### 🧠 **Conversation Intelligence**
- ✅ Persistent conversation memory (last 5 exchanges per thread)
- ✅ Context-aware responses
- ✅ Human takeover detection (10+ trigger phrases)
- ✅ Message logging & analytics
- ✅ Thread-based conversation tracking

### 🇴🇲 **Omani Persona (Noura)**
- ✅ Natural Omani/Khaleeji Arabic dialect
- ✅ Bilingual (Arabic/English) with auto-detection
- ✅ Professional yet friendly tone
- ✅ No repetitive greetings
- ✅ 2-3 second humanized response delay

---

## 🎯 Quick Start

### 1. Install Dependencies
```bash
npm run install-all
```

### 2. Configure Environment
```bash
cp .env.example .env
# Edit .env with your credentials
```

### 3. Start Platform
```bash
npm start
```

### 4. Access the Dashboard

Open your browser and go to:

```
http://localhost:5000
```

---

## 📚 Documentation

### Setup & Deployment
- 🚀 [Complete Deployment Guide](DEPLOYMENT_GUIDE.md) - **START HERE FOR PRODUCTION**
- ⚙️ [Settings Configuration](SETTINGS_GUIDE.md)
- 📖 [Quick Start](START_HERE.md)

### Features & Management
- 🏪 **[Multi-Branch Guide](MULTI_BRANCH_GUIDE.md)** - **NEW! Branch management system**
- 🎯 [Dashboard Features](DASHBOARD_FEATURES.md)
- 🤖 [Response Quality Guide](RESPONSE_QUALITY_README.md)
- 📦 [Stock System](STOCK_SYSTEM.md)

---

## 🏗️ Architecture Overview

### Tech Stack
- **Backend**: Node.js + Express + TypeScript
- **Database**: Supabase (PostgreSQL)
- **AI Models**: Mistral AI, OpenAI (optional)
- **Frontend**: React Admin Dashboard
- **Security**: Helmet.js, Rate Limiting, CORS

### Database Schema
```
📊 conversation_memory   - Stores conversation history per thread
📋 message_logs          - Logs all Instagram messages
📚 knowledge_items       - Admin-managed knowledge base
🏪 branches              - Store branch information (NEW!)
📦 branch_stocks         - Per-branch inventory (NEW!)
```

### API Endpoints
```
POST /api/generate-response              - Generate AI response
GET  /api/conversation/:id               - Get conversation history
GET  /api/logs                           - Get message logs
POST /api/conversation/:id/needs-human   - Mark for human

# Multi-Branch APIs (NEW!)
GET  /api/branches/list                  - Get all branches
POST /api/branches/create                - Create new branch
GET  /api/branches/:id/stock             - Get branch stock
POST /api/branches/:id/bulk-upload       - Upload CSV/Excel
GET  /api/branches/search-product        - Search across branches
```

---

## 🔑 Key Features

### 1. **Conversation Memory**
- Remembers last 5 message exchanges
- Context-aware responses
- Thread-based persistence

### 2. **Human Takeover**
Automatically detects requests like:
- "I want to talk to a person"
- "أبي أتكلم مع شخص"
- Flags conversation for human intervention

### 3. **Message Deduplication**
- Prevents duplicate processing
- Unique message ID tracking

### 4. **Omani Persona**
Examples:
- "إي صح، عندنا لابتوبات ديل زينة 👍"
- "شوف، أحسن شي لك هذا الموديل"
- "تمام، بشوف لك الأسعار الحين"

### 5. **Security**
- API keys never exposed to client
- Rate limiting (100 req/15min)
- Helmet.js protection
- Secure headers

---

## 📦 Requirements

- **Node.js** v16 or higher
- **Supabase** account (database)
- **Mistral AI** API key
- **Instagram** credentials (optional)

---

## 🚀 Production Deployment

### Quick Deploy
```bash
npm run build:prod
PORT=5000 NODE_ENV=production npm start
```

### With PM2 (Recommended)
```bash
pm2 start mobpc.js --name mobpc-chatbot
pm2 save
pm2 startup
```

See [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) for detailed instructions.

---

## 🧪 Testing

```bash
# Seed sample branch data (run first!)
node seed-sample-data.js

# Test branch-aware AI agent
node test-branch-agent.js

# Test platform integration
node test-platform.js

# Test conversation memory
node test-memory-dialect.js

# Test complete system
node test-complete-system.js
```

---

## 📊 Monitoring

### Check Logs
```bash
pm2 logs mobpc-chatbot
```

### View Message Logs
```
GET http://localhost:5000/api/logs?limit=100
```

### Check Conversation
```
GET http://localhost:5000/api/conversation/:threadId
```

---

## 🛡️ Security Checklist

- ✅ API keys in `.env` (never in code)
- ✅ `.env` added to `.gitignore`
- ✅ Rate limiting enabled
- ✅ Helmet.js security headers
- ✅ CORS configured
- ✅ No secrets in frontend
- ✅ Message deduplication
- ✅ Human takeover system

---

## 📞 Support

For issues or questions:
1. Check [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md)
2. Review logs: `pm2 logs`
3. Verify `.env` configuration
4. Check Supabase dashboard

---

## 📝 License

Proprietary - MOBPC Internal Use Only

---

**Version**: 3.1.0 | **Status**: ✅ Production Ready | **Last Updated**: 2025-01-28

---

## 🆕 Quick Start with Multi-Branch

```bash
# 1. Install and configure
npm run install-all
cp .env.example .env
# Edit .env with your credentials

# 2. Seed sample branch data
node seed-sample-data.js

# 3. Start the platform
npm start

# 4. Test the branch-aware AI
node test-branch-agent.js
```

**Example Queries the AI Can Now Handle:**
- Arabic: "عندكم RTX 4070 في السيب؟"
- English: "Do you have Dell laptops in Khuwair?"
- Arabic: "شوف لي لابتوبات HP في صحار"

**AI Will Respond With:**
- ✅ Live stock availability
- ✅ Prices from Supabase
- ✅ Branch locations and contact
- ✅ Multi-branch summaries
- ✅ Natural Omani dialect
