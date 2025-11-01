# 🏪 Multi-Branch Management System

## Overview

The MOBPC platform now supports full multi-branch inventory management with intelligent AI responses based on live branch stock data.

---

## 🗄️ Database Schema

### Tables

#### 1. `branches`
Stores information about MOBPC store locations.

```sql
- id: UUID (primary key)
- name: TEXT (branch name, e.g., "الخوير", "السيب")
- location: TEXT (full address)
- description: TEXT (branch description)
- manager_name: TEXT (branch manager)
- contact_number: TEXT (phone number)
- is_active: BOOLEAN (active status)
- created_at: TIMESTAMP
- updated_at: TIMESTAMP
```

#### 2. `branch_stocks`
Stores product inventory for each branch.

```sql
- id: UUID (primary key)
- branch_id: UUID (foreign key to branches.id)
- product_name: TEXT
- category: TEXT
- stock_quantity: INTEGER
- price: DECIMAL(10,2)
- sku: TEXT (product code)
- description: TEXT
- specifications: JSONB (detailed specs)
- last_updated: TIMESTAMP
- created_at: TIMESTAMP
```

---

## 🔌 API Endpoints

### Branch Management

#### Get All Branches
```http
GET /api/branches/list
```

**Response:**
```json
{
  "success": true,
  "branches": [
    {
      "id": "uuid",
      "name": "الخوير",
      "location": "Khuwair, Muscat",
      "description": "Main MOBPC Store",
      "manager_name": "Ahmed Al-Balushi",
      "contact_number": "+968 2460 0000",
      "is_active": true
    }
  ]
}
```

#### Get Specific Branch
```http
GET /api/branches/:branchId
```

#### Create New Branch
```http
POST /api/branches/create
Content-Type: application/json

{
  "name": "مسقط سيتي سنتر",
  "location": "Muscat City Centre",
  "description": "Mall branch",
  "manager_name": "Salim Al-Harthi",
  "contact_number": "+968 2468 5000"
}
```

#### Update Branch
```http
PUT /api/branches/:branchId
Content-Type: application/json

{
  "description": "Updated description",
  "contact_number": "+968 2460 1111"
}
```

#### Delete Branch (Soft Delete)
```http
DELETE /api/branches/:branchId
```

---

### Stock Management

#### Get Branch Stock
```http
GET /api/branches/:branchId/stock?limit=100
```

**Response:**
```json
{
  "success": true,
  "stock": [
    {
      "id": "uuid",
      "branch_id": "uuid",
      "product_name": "RTX 4070 Gaming Graphics Card",
      "category": "Graphics Cards",
      "stock_quantity": 5,
      "price": 620.00,
      "sku": "GPU-RTX4070-001",
      "description": "NVIDIA RTX 4070 12GB GDDR6X",
      "specifications": {
        "memory": "12GB",
        "brand": "NVIDIA"
      }
    }
  ]
}
```

#### Add/Update Stock Item
```http
POST /api/branches/:branchId/stock
Content-Type: application/json

{
  "product_name": "Dell XPS 15 Laptop",
  "category": "Laptops",
  "stock_quantity": 3,
  "price": 1250.00,
  "sku": "LAP-DELL-XPS15",
  "description": "Dell XPS 15 - Intel i7, 16GB RAM"
}
```

#### Bulk Upload Stock (CSV/Excel)
```http
POST /api/branches/:branchId/bulk-upload
Content-Type: multipart/form-data

file: [CSV or Excel file]
```

**CSV Format:**
```csv
Product Name,Category,Stock,Price,SKU,Description
RTX 4070,Graphics Cards,5,620.00,GPU-RTX4070,NVIDIA RTX 4070
Dell XPS 15,Laptops,3,1250.00,LAP-DELL-XPS,Dell XPS 15 Laptop
```

#### Search Products Across Branches
```http
GET /api/branches/search-product?query=RTX%204070&branch=السيب
```

**Response:**
```json
{
  "success": true,
  "found": true,
  "availability": {
    "product_name": "RTX 4070 Gaming Graphics Card",
    "branches": [
      {
        "branch_name": "السيب",
        "branch_location": "Al Seeb, Muscat",
        "stock_quantity": 3,
        "price": 590.00,
        "contact": "+968 2468 0000"
      },
      {
        "branch_name": "الخوير",
        "branch_location": "Khuwair, Muscat",
        "stock_quantity": 5,
        "price": 620.00,
        "contact": "+968 2460 0000"
      }
    ],
    "total_available": 8,
    "price_range": {
      "min": 590.00,
      "max": 620.00
    }
  }
}
```

#### Delete Stock Item
```http
DELETE /api/branches/stock/:stockId
```

---

## 🤖 AI Agent Integration

### How It Works

The enhanced AI agent automatically:
1. **Detects product queries** in user messages
2. **Identifies branch mentions** (e.g., "في السيب", "at Khuwair")
3. **Queries Supabase** for live stock data
4. **Formats responses naturally** in the user's language

### Example Conversations

#### Arabic Query (Single Branch)
**User:** "عندكم RTX 4070 في السيب؟"

**AI Response:**
```
إي صح، RTX 4070 متوفر في فرع السيب
📍 Al Seeb, Muscat
💰 السعر: 590 ريال
📦 الكمية: 3
📞 للحجز: +968 2468 0000
```

#### Arabic Query (Multiple Branches)
**User:** "شوف لي RTX 4070 في كل الفروع"

**AI Response:**
```
RTX 4070 متوفر في السيب والخوير

💰 السعر: بين 590 إلى 620 ريال حسب المواصفات

🏪 السيب: 3 متوفر
🏪 الخوير: 5 متوفر
```

#### Product Not Found
**User:** "عندكم PlayStation 5؟"

**AI Response:**
```
ما حصلت PlayStation 5 حالياً في الفروع، بس ممكن أتحقق لك إذا حاب؟
```

---

## 🎨 Conversation Quality Features

### Anti-Repetition System
- Greetings ("أهلاً", "مرحباً") only appear once per session
- No repeated pleasantries in follow-up messages

### Natural Formatting
- Automatic emoji usage (📍 📦 💰 📞 🏪)
- Clean line breaks and bullet points
- No markdown symbols in output

### Response Tuning
- **Temperature:** 0.7 (balanced creativity)
- **Top_p:** 0.9 (diverse vocabulary)
- **Max Tokens:** 350 (concise responses)
- **Delay:** 2-3 seconds (human-like timing)

---

## 📊 Usage Examples

### Seeding Sample Data
```bash
node seed-sample-data.js
```

This populates the database with:
- RTX 4070 graphics cards
- Dell and HP laptops
- Gaming PCs
- Peripherals (keyboards, mice, monitors)

### Testing the Agent
```bash
node test-branch-agent.js
```

Runs comprehensive tests including:
- Arabic product queries
- English product queries
- Multi-branch availability
- Non-existent product handling

### Manual API Testing

#### Add a New Branch
```bash
curl -X POST http://localhost:5000/api/branches/create \
  -H "Content-Type: application/json" \
  -d '{
    "name": "مسقط سيتي سنتر",
    "location": "Muscat City Centre",
    "manager_name": "Ahmed",
    "contact_number": "+968 2468 5000"
  }'
```

#### Upload Stock CSV
```bash
curl -X POST http://localhost:5000/api/branches/{branchId}/bulk-upload \
  -F "file=@stock-data.csv"
```

#### Search for Product
```bash
curl "http://localhost:5000/api/branches/search-product?query=RTX%204070"
```

---

## 🏗️ Dashboard Integration

### Branch Selector
In the admin dashboard, add a dropdown to select branches:

```javascript
// Fetch branches
const response = await fetch('/api/branches/list');
const { branches } = await response.json();

// Display in dropdown
<select id="branch-selector">
  {branches.map(branch => (
    <option value={branch.id}>{branch.name}</option>
  ))}
</select>
```

### Stock Upload per Branch
```javascript
// Upload stock for selected branch
const branchId = document.getElementById('branch-selector').value;
const formData = new FormData();
formData.append('file', file);

const response = await fetch(`/api/branches/${branchId}/bulk-upload`, {
  method: 'POST',
  body: formData
});
```

### Stock Display Filtering
```javascript
// Show stock for selected branch only
const branchId = document.getElementById('branch-selector').value;
const response = await fetch(`/api/branches/${branchId}/stock`);
const { stock } = await response.json();
```

---

## 🔍 Advanced Features

### Product Search Algorithm
The system searches across:
- Product name (full-text search)
- SKU code
- Category
- Description

### Branch Name Variants
The AI recognizes multiple name variants:
- "الخوير" / "khuwair" / "khuwayr"
- "السيب" / "seeb" / "al seeb" / "alseeb"
- "صحار" / "sohar"

### Specifications Storage
Use JSONB for flexible product specs:
```json
{
  "processor": "Intel i7-12700H",
  "ram": "16GB DDR5",
  "storage": "512GB NVMe SSD",
  "gpu": "RTX 4060",
  "screen": "15.6\" FHD 144Hz"
}
```

---

## 🧪 Testing Checklist

- ✅ Create branches via API
- ✅ Upload stock CSV per branch
- ✅ Search products across branches
- ✅ AI detects Arabic product queries
- ✅ AI detects English product queries
- ✅ AI identifies branch mentions
- ✅ Formatted responses with emojis
- ✅ No repeated greetings
- ✅ Multi-branch availability summary
- ✅ Graceful "not found" responses

---

## 📞 Support

### Common Issues

**Q: Agent doesn't find products**
- A: Ensure branch_stocks table has data
- Run `node seed-sample-data.js` to add samples

**Q: Responses are too long**
- A: Adjust `max_tokens` in `enhancedAgent.ts`

**Q: Greetings still repeating**
- A: Check `conversationFormatter.ts` greeting state

**Q: Branch not recognized**
- A: Add variants in `enhancedAgent.ts` `branchKeywords`

---

## 🚀 Production Deployment

### Environment Variables
```env
# Already configured
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_key
MISTRAL_API_KEY=your_mistral_key
```

### Startup Commands
```bash
# Seed data (first time only)
node seed-sample-data.js

# Start platform
npm start

# Or with PM2
pm2 start mobpc.js --name mobpc-chatbot
```

---

**Version:** 3.1.0  
**Last Updated:** 2025-01-28  
**Status:** ✅ Production Ready
