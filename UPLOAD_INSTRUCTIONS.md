# 📋 HOW TO UPLOAD STOCK - PROBLEM SOLVED

## 🔍 What Was Wrong

Your Excel file uploaded successfully BUT the **column names** didn't match what the system expects.

The logs showed:
```
Row 1: { product_name: undefined, price: 0, ... }
⚠️ Skipped invalid row: unnamed (price: 0)
```

This means your Excel columns have different names than expected.

---

## ✅ EXACT Column Names To Use

Your Excel file MUST have these EXACT column headers (first row):

| Product Name | Category | Stock | Price | SKU | Description |
|-------------|----------|-------|-------|-----|-------------|

**OR these alternatives work too:**
- **Product Name** → Can also be: `name`, `product_name`, `اسم المنتج`, `المنتج`
- **Price** → Can also be: `price`, `السعر`
- **Stock** → Can also be: `quantity`, `stock_quantity`, `الكمية`, `المخزون`
- **Category** → Can also be: `category`, `الفئة`

**CRITICAL:** Column names are NOT case-sensitive, so "price" = "Price" = "PRICE"

---

## 📝 Step-by-Step: Create Your Excel File

### Method 1: Use the Sample CSV I Created

1. Open `sample-stock.csv` in Excel
2. File → Save As → Excel Workbook (`.xlsx`)
3. Edit the products to match yours
4. Save
5. Upload!

### Method 2: Create From Scratch

1. **Open Excel**
2. **First Row (Headers):**
   - A1: `Product Name`
   - B1: `Category`
   - C1: `Stock`
   - D1: `Price`
   - E1: `SKU`
   - F1: `Description`

3. **Data Rows (Example):**
   ```
   Row 2: RTX 4070 | Graphics Cards | 5 | 620 | GPU001 | NVIDIA RTX 4070
   Row 3: Dell XPS 15 | Laptops | 3 | 1250 | LAP001 | Dell XPS Laptop
   ```

4. **Save as:** `stock.xlsx`

---

## 🎯 Required vs Optional Columns

### ✅ REQUIRED (Must Have):
1. **Product Name** - Can't be empty
2. **Price** - Must be a number greater than 0
3. **Stock** - Must be a number (can be 0)

### 📌 OPTIONAL (Nice to Have):
- **Category** - Helps organize
- **SKU** - Product code
- **Description** - Product details

---

## 📊 Valid Example File

```
Product Name          | Category       | Stock | Price | SKU      | Description
---------------------|----------------|-------|-------|----------|------------------
RTX 4070             | Graphics Cards | 5     | 620   | GPU001   | NVIDIA RTX 4070
Dell XPS 15          | Laptops        | 3     | 1250  | LAP001   | Dell Laptop
Gaming Mouse         | Accessories    | 10    | 35    | ACC001   | Logitech Mouse
```

---

## 🚫 Common Mistakes That Cause 0 Products

### Mistake 1: Wrong Column Names
```
❌ "Product" instead of "Product Name"
❌ "Cost" instead of "Price"
❌ "Qty" instead of "Stock"
```

**Fix:** Use EXACT names: Product Name, Price, Stock

### Mistake 2: Price is 0 or Empty
```
❌ Product Name: RTX 4070, Price: (empty)
❌ Product Name: Dell XPS, Price: 0
```

**Fix:** Price MUST be > 0

### Mistake 3: Product Name is Empty
```
❌ (empty) | Graphics Cards | 5 | 620
```

**Fix:** Product Name is REQUIRED

---

## 🧪 Testing The Upload

1. **Upload your file** via Dashboard
2. **Check the terminal/console logs** - You'll now see:
   ```
   📁 Reading file: your-file.xlsx
   📊 Parsed X rows from Excel
   🔍 First row columns: ['Product Name', 'Price', ...]
   📝 First row sample: { Product Name: 'RTX 4070', Price: 620, ... }
   Row 1: { product_name: 'RTX 4070', price: 620, ... }
   ✅ Valid products to upload: X
   📦 Upload result: X success, 0 failed
   ```

3. **If you see:**
   ```
   ⚠️ Skipped invalid row: unnamed (price: 0)
   ```
   → Your column names are wrong OR price is 0

---

## 💡 Quick Fix Right Now

1. **Open your Excel file**
2. **Check Row 1** - Does it say EXACTLY:
   - `Product Name` (or `name`)
   - `Price` (or `price`)  
   - `Stock` (or `quantity`)

3. **If not, rename them**

4. **Save and upload again**

5. **Check logs** - Should see products being uploaded

---

## 📥 What To Do Right Now

**Option A:** Use my template
```
1. Open: sample-stock.csv
2. Save as: stock.xlsx
3. Edit products
4. Upload
```

**Option B:** Fix your file
```
1. Open your Excel file
2. Row 1 should be: Product Name | Category | Stock | Price
3. Make sure products have names and prices > 0
4. Save
5. Upload again
```

**Option C:** Check what your columns are
```
Check the server logs after upload - it will show:
"🔍 First row columns: [...]"

Then rename your columns to match the supported names above
```

---

## ✅ After Upload, Verify Stock

1. Go to Branch Management
2. Click "Stock" button on the branch
3. You should see your products!

OR

4. Go to Test Chat
5. Ask: "عندكم RTX 4070؟"
6. Agent should know about it!

---

**The upload system IS working - just need correct column names!** 🎯
