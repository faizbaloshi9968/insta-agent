// Quick test to see if branchManager loads
console.log('Testing branchManager module...\n');

try {
    const branchManager = require('./util/branchManager');
    console.log('✅ Module loaded successfully');
    console.log('Type:', typeof branchManager);
    console.log('Constructor:', branchManager.constructor.name);
    console.log('Own properties:', Object.getOwnPropertyNames(branchManager));
    console.log('Prototype methods:', Object.getOwnPropertyNames(Object.getPrototypeOf(branchManager)));
    console.log('\nChecking methods:');
    console.log('- getAllBranches:', typeof branchManager.getAllBranches);
    console.log('- getBranch:', typeof branchManager.getBranch);
    console.log('- searchProduct:', typeof branchManager.searchProduct);
    
    // Try calling a method
    console.log('\nTrying to call getAllBranches...');
    branchManager.getAllBranches().then(branches => {
        console.log('✅ Method call successful!');
        console.log('Branches found:', branches.length);
    }).catch(err => {
        console.log('❌ Method call failed:', err.message);
    });
} catch (error) {
    console.log('❌ Failed to load module');
    console.log('Error:', error.message);
    console.log('Stack:', error.stack);
}
