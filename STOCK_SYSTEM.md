# MOBPC Stock System Guide

This document explains how to use the stock management system that has been integrated with the Instagram AI chatbot.

## Quick Start

Use the following command to start the stock dashboard:

```
node run-dashboard.js
```

Then open your browser to: http://localhost:3000

## Features

1. **Intelligent CSV/Excel Parsing**
   - Upload any inventory file regardless of format
   - The system automatically detects column meanings
   - Works with any naming convention (e.g., "SKU", "Product Code", "ID", etc.)

2. **Dashboard**
   - Visual interface for uploading inventory files
   - View inventory statistics
   - Search for products
   - See product details

3. **Instagram Chatbot Integration**
   - When customers ask about products, the chatbot uses the latest inventory data
   - Supports both English and Arabic product queries
   - Can answer questions about availability, pricing, and specifications

## How to Use

### Stock Dashboard (Standalone Mode)

1. Run `node run-dashboard.js` 
2. Open http://localhost:3000 in your browser
3. Use the upload area to add your inventory files (CSV or Excel)
4. The system will process the file and show statistics

### Using with Instagram Chatbot

The Instagram chatbot and stock system integration is still under development.
For now, use the standalone dashboard and chatbot separately:

1. For the stock dashboard: `node run-dashboard.js`
2. For the Instagram chatbot: `npm run chat`

### Supported File Formats

The system can handle various CSV and Excel formats, including:

- Standard format with columns like SKU, Name, Price, Stock
- Different naming conventions (Product Code, Item Number, etc.)
- Files with minimal columns (just IDs, names, prices, quantities)
- Files with different price formats (including currency symbols)

## Example Files

Example inventory files are available in the `data/test-stocks/` directory:

- `standard.csv` - Standard format with SKU, Name, etc.
- `different.csv` - Different column naming convention
- `minimal.csv` - Minimal columns format
- `supplier_format.csv` - Supplier format with different names

## Next Steps

Future improvements planned:

1. Complete integration of the dashboard and chatbot
2. Add product image support
3. Add inventory history tracking
4. User authentication for the dashboard

## Troubleshooting

If you encounter any issues:

1. Make sure all required directories exist (`data/uploads/`, `data/memory/`, etc.)
2. Check that you have all required npm packages installed
3. Verify the file format of your inventory data (must be CSV or Excel)
