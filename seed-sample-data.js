/**
 * Sample Data Seeder
 * 
 * Adds sample products to branch_stocks for testing
 */

require('dotenv').config();

async function seedSampleData() {
  console.log('🌱 Seeding sample branch stock data...\n');
  
  try {
    const branchManager = require('./util/branchManager');
    
    // Get branches
    const branches = await branchManager.getAllBranches();
    
    if (branches.length === 0) {
      console.log('❌ No branches found. Please run migrations first.');
      return;
    }
    
    console.log(`📍 Found ${branches.length} branches:`);
    branches.forEach(b => console.log(`   - ${b.name} (${b.location})`));
    
    // Sample products for each branch
    const sampleProducts = {
      'الخوير': [
        {
          product_name: 'RTX 4070 Gaming Graphics Card',
          category: 'Graphics Cards',
          stock_quantity: 5,
          price: 620.000,
          sku: 'GPU-RTX4070-001',
          description: 'NVIDIA RTX 4070 12GB GDDR6X',
          specifications: { memory: '12GB', brand: 'NVIDIA', series: 'RTX 4070' }
        },
        {
          product_name: 'Dell XPS 15 Laptop',
          category: 'Laptops',
          stock_quantity: 3,
          price: 1250.000,
          sku: 'LAP-DELL-XPS15',
          description: 'Dell XPS 15 - Intel i7, 16GB RAM, 512GB SSD',
          specifications: { processor: 'Intel i7', ram: '16GB', storage: '512GB SSD' }
        },
        {
          product_name: 'Logitech MX Master 3S Mouse',
          category: 'Peripherals',
          stock_quantity: 12,
          price: 45.000,
          sku: 'MOUSE-LOG-MX3S',
          description: 'Wireless ergonomic mouse with precision scrolling',
          specifications: { type: 'Wireless', dpi: '8000' }
        },
        {
          product_name: 'Samsung 27" 4K Monitor',
          category: 'Monitors',
          stock_quantity: 8,
          price: 320.000,
          sku: 'MON-SAM-27-4K',
          description: 'Samsung 27 inch 4K UHD Monitor',
          specifications: { size: '27"', resolution: '3840x2160', panel: 'IPS' }
        }
      ],
      'السيب': [
        {
          product_name: 'RTX 4070 Gaming Graphics Card',
          category: 'Graphics Cards',
          stock_quantity: 3,
          price: 590.000,
          sku: 'GPU-RTX4070-002',
          description: 'NVIDIA RTX 4070 12GB GDDR6X - Seeb Special',
          specifications: { memory: '12GB', brand: 'NVIDIA', series: 'RTX 4070' }
        },
        {
          product_name: 'Gaming PC - RTX 4060 Build',
          category: 'Gaming PCs',
          stock_quantity: 4,
          price: 1450.000,
          sku: 'PC-GAMING-4060',
          description: 'Custom gaming PC with RTX 4060, Ryzen 7, 32GB RAM',
          specifications: { gpu: 'RTX 4060', cpu: 'Ryzen 7', ram: '32GB' }
        },
        {
          product_name: 'Razer BlackWidow V3 Keyboard',
          category: 'Peripherals',
          stock_quantity: 7,
          price: 75.000,
          sku: 'KB-RAZ-BW3',
          description: 'Mechanical gaming keyboard with RGB',
          specifications: { type: 'Mechanical', switches: 'Green', backlight: 'RGB' }
        }
      ],
      'صحار': [
        {
          product_name: 'HP ProBook 450 G9 Laptop',
          category: 'Laptops',
          stock_quantity: 6,
          price: 580.000,
          sku: 'LAP-HP-PB450',
          description: 'HP ProBook for business - Intel i5, 8GB RAM',
          specifications: { processor: 'Intel i5', ram: '8GB', storage: '256GB SSD' }
        },
        {
          product_name: 'Lenovo ThinkPad E14',
          category: 'Laptops',
          stock_quantity: 5,
          price: 520.000,
          sku: 'LAP-LEN-E14',
          description: 'Lenovo ThinkPad E14 - Perfect for office work',
          specifications: { processor: 'Intel i5', ram: '8GB', storage: '512GB SSD' }
        },
        {
          product_name: 'Canon Pixma Printer',
          category: 'Office Equipment',
          stock_quantity: 10,
          price: 95.000,
          sku: 'PRINT-CAN-PIXMA',
          description: 'All-in-one inkjet printer with WiFi',
          specifications: { type: 'Inkjet', functions: 'Print/Scan/Copy' }
        }
      ]
    };
    
    // Insert products
    let totalInserted = 0;
    
    for (const branch of branches) {
      const products = sampleProducts[branch.name] || [];
      
      if (products.length === 0) {
        console.log(`\n⚠️  No sample data for ${branch.name}`);
        continue;
      }
      
      console.log(`\n📦 Adding ${products.length} products to ${branch.name}...`);
      
      const result = await branchManager.bulkUploadStock(branch.id, products);
      
      console.log(`   ✅ Success: ${result.success} items`);
      if (result.failed > 0) {
        console.log(`   ❌ Failed: ${result.failed} items`);
      }
      
      totalInserted += result.success;
    }
    
    console.log(`\n✨ Sample data seeding complete!`);
    console.log(`   Total products added: ${totalInserted}`);
    console.log(`\n💡 You can now test product queries like:`);
    console.log(`   - "عندكم RTX 4070 في السيب؟"`);
    console.log(`   - "Do you have Dell laptops in Khuwair?"`);
    console.log(`   - "شوف لي لابتوبات HP في صحار"`);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding data:', error);
    process.exit(1);
  }
}

// Run seeder
seedSampleData();
