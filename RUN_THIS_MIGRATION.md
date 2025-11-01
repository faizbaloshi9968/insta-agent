# 🚀 Run Customer Profiling Migration

## Quick Steps (2 minutes)

### 1. Open Supabase Dashboard
Go to: https://app.supabase.com

### 2. Select Your Project
Click on your MOBPC project

### 3. Open SQL Editor
- Click **SQL Editor** in the left sidebar
- Click **New Query**

### 4. Copy & Paste Migration
Open this file and copy ALL content:
```
supabase-migrations/003_customer_profiles.sql
```

Paste it into the SQL Editor

### 5. Run Migration
Click the **RUN** button (or press Ctrl+Enter)

### 6. Verify
You should see:
```
Success. No rows returned
```

This creates 3 tables:
- ✅ customer_profiles
- ✅ product_inquiries  
- ✅ customer_interactions

### 7. Test
Now run:
```bash
node test-customer-profiling.js
```

---

## Alternative: Use Supabase CLI

If you have Supabase CLI installed:

```bash
# Login to Supabase
supabase login

# Link to your project
supabase link --project-ref YOUR_PROJECT_ID

# Run migration
supabase db push
```

---

## Troubleshooting

**Error: "table already exists"**
- ✅ Good! It means tables are already created
- Just run the test: `node test-customer-profiling.js`

**Error: "permission denied"**
- Make sure you're using the Service Role key in .env
- Or run migration in Supabase Dashboard (recommended)

**Error: "relation does not exist"**
- The migration didn't run successfully
- Try manual method in SQL Editor
