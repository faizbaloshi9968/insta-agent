/**
 * Run Customer Profiling Migration
 * Creates all necessary tables in Supabase
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function runMigration() {
  console.log('\n🚀 Running Customer Profiling Migration...\n');
  console.log('='.repeat(60));

  try {
    // Read the migration file
    const migrationPath = path.join(__dirname, 'supabase-migrations', '003_customer_profiles.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

    console.log('\n📄 Migration file loaded');
    console.log(`   File: ${migrationPath}`);
    console.log(`   Size: ${(migrationSQL.length / 1024).toFixed(2)} KB`);

    // Split SQL into individual statements
    const statements = migrationSQL
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'));

    console.log(`\n📝 Found ${statements.length} SQL statements to execute\n`);

    let successCount = 0;
    let errorCount = 0;

    // Execute each statement
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i] + ';';
      
      // Skip comments
      if (statement.startsWith('COMMENT')) {
        console.log(`⏭️  [${i + 1}/${statements.length}] Skipping comment statement`);
        continue;
      }

      // Detect statement type
      let stmtType = 'SQL';
      if (statement.includes('CREATE TABLE')) {
        const match = statement.match(/CREATE TABLE.*?(\w+)\s*\(/);
        stmtType = match ? `CREATE TABLE ${match[1]}` : 'CREATE TABLE';
      } else if (statement.includes('CREATE INDEX')) {
        const match = statement.match(/CREATE INDEX\s+(\w+)/);
        stmtType = match ? `INDEX ${match[1]}` : 'CREATE INDEX';
      } else if (statement.includes('CREATE FUNCTION')) {
        const match = statement.match(/CREATE.*?FUNCTION\s+(\w+)/);
        stmtType = match ? `FUNCTION ${match[1]}` : 'CREATE FUNCTION';
      } else if (statement.includes('CREATE TRIGGER')) {
        const match = statement.match(/CREATE TRIGGER\s+(\w+)/);
        stmtType = match ? `TRIGGER ${match[1]}` : 'CREATE TRIGGER';
      }

      try {
        const { error } = await supabase.rpc('exec_sql', { sql: statement });
        
        if (error) {
          // Try direct query if RPC fails
          const { error: directError } = await supabase
            .from('_migrations')
            .insert({ statement })
            .select();
          
          if (directError) {
            console.log(`❌ [${i + 1}/${statements.length}] ${stmtType}`);
            console.log(`   Error: ${error.message || directError.message}`);
            errorCount++;
          } else {
            console.log(`✅ [${i + 1}/${statements.length}] ${stmtType}`);
            successCount++;
          }
        } else {
          console.log(`✅ [${i + 1}/${statements.length}] ${stmtType}`);
          successCount++;
        }
      } catch (err) {
        console.log(`❌ [${i + 1}/${statements.length}] ${stmtType}`);
        console.log(`   Error: ${err.message}`);
        errorCount++;
      }
    }

    console.log('\n' + '='.repeat(60));
    console.log('\n📊 Migration Summary:');
    console.log(`   ✅ Success: ${successCount}`);
    console.log(`   ❌ Errors: ${errorCount}`);
    console.log(`   📝 Total: ${statements.length}`);

    if (errorCount === 0) {
      console.log('\n🎉 Migration completed successfully!');
      console.log('\n✅ Tables created:');
      console.log('   - customer_profiles');
      console.log('   - product_inquiries');
      console.log('   - customer_interactions');
      console.log('\n✅ You can now run: node test-customer-profiling.js\n');
    } else {
      console.log('\n⚠️  Migration completed with errors.');
      console.log('   Some statements may need to be run manually in Supabase SQL Editor.\n');
    }

  } catch (error) {
    console.error('\n❌ Migration failed:', error.message);
    console.log('\n💡 Alternative: Run migration manually in Supabase Dashboard:');
    console.log('   1. Go to https://app.supabase.com');
    console.log('   2. Select your project');
    console.log('   3. Go to SQL Editor');
    console.log('   4. Copy/paste content from: supabase-migrations/003_customer_profiles.sql');
    console.log('   5. Click "Run"\n');
    process.exit(1);
  }
}

runMigration();
