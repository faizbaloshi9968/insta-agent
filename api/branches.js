/**
 * Branch Management API
 * Handles all branch-related operations for MOBPC
 */

const express = require('express');
const fs = require('fs');
const path = require('path');

const router = express.Router();

// Path to branches data file
const BRANCHES_FILE = path.join(__dirname, '..', 'data', 'branches.json');

// Initialize branches file if it doesn't exist
function initializeBranchesFile() {
    const dir = path.dirname(BRANCHES_FILE);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
    
    if (!fs.existsSync(BRANCHES_FILE)) {
        const defaultBranches = [
            {
                id: 'muscat_main',
                name: 'Muscat Main Store',
                location: 'Al Khuwair, Near City Centre',
                description: 'Our flagship store with the largest inventory and demo area',
                nearbyLandmarks: 'City Centre Mall, Al Khuwair Roundabout',
                phone: '+968 2444 5555',
                email: 'muscat@mobpc.om',
                workingHours: 'Sun-Thu: 9AM-10PM, Fri-Sat: 10AM-11PM',
                manager: 'Ahmed Al-Rashdi',
                services: ['PC Building', 'Repairs', 'Consultations', 'Gaming Zone'],
                productCount: 0,
                totalStock: 0,
                stockData: {},
                coordinates: {
                    lat: 23.5880,
                    lng: 58.3829
                }
            },
            {
                id: 'salalah_branch',
                name: 'Salalah Branch',
                location: 'Salalah City Center, Ground Floor',
                description: 'Southern region branch serving Dhofar governorate',
                nearbyLandmarks: 'Salalah Gardens Mall, Sultan Qaboos Mosque',
                phone: '+968 2333 4444',
                email: 'salalah@mobpc.om',
                workingHours: 'Sun-Thu: 9AM-9PM, Fri-Sat: 10AM-10PM',
                manager: 'Khalid Al-Mahri',
                services: ['PC Building', 'Repairs', 'Consultations'],
                productCount: 0,
                totalStock: 0,
                stockData: {},
                coordinates: {
                    lat: 17.0151,
                    lng: 54.0924
                }
            },
            {
                id: 'sohar_branch',
                name: 'Sohar Branch',
                location: 'Sohar Mall, First Floor',
                description: 'North Batinah branch with focus on gaming products',
                nearbyLandmarks: 'Sohar Port, Sohar University',
                phone: '+968 2666 7777',
                email: 'sohar@mobpc.om',
                workingHours: 'Sun-Thu: 9AM-9PM, Fri-Sat: 10AM-10PM',
                manager: 'Mohammed Al-Balushi',
                services: ['PC Building', 'Repairs'],
                productCount: 0,
                totalStock: 0,
                stockData: {},
                coordinates: {
                    lat: 24.3643,
                    lng: 56.7469
                }
            }
        ];
        fs.writeFileSync(BRANCHES_FILE, JSON.stringify(defaultBranches, null, 2));
    }
}

// Initialize on startup
initializeBranchesFile();

// Get all branches
router.get('/', (req, res) => {
    try {
        const branches = JSON.parse(fs.readFileSync(BRANCHES_FILE, 'utf8'));
        res.json(branches);
    } catch (error) {
        console.error('Error reading branches:', error);
        res.status(500).json({ error: 'Failed to load branches' });
    }
});

// Get single branch
router.get('/:id', (req, res) => {
    try {
        const branches = JSON.parse(fs.readFileSync(BRANCHES_FILE, 'utf8'));
        const branch = branches.find(b => b.id === req.params.id);
        
        if (!branch) {
            return res.status(404).json({ error: 'Branch not found' });
        }
        
        res.json(branch);
    } catch (error) {
        console.error('Error reading branch:', error);
        res.status(500).json({ error: 'Failed to load branch' });
    }
});

// Create new branch
router.post('/', (req, res) => {
    try {
        const branches = JSON.parse(fs.readFileSync(BRANCHES_FILE, 'utf8'));
        
        // Validate required fields
        if (!req.body.name || !req.body.location || !req.body.phone) {
            return res.status(400).json({ 
                error: 'Required fields missing: name, location, and phone are required' 
            });
        }
        
        // Generate unique ID if not provided
        const branchId = req.body.id || `branch_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        const newBranch = {
            id: branchId,
            name: req.body.name,
            location: req.body.location,
            description: req.body.description || '',
            nearbyLandmarks: req.body.nearbyLandmarks || '',
            phone: req.body.phone,
            email: req.body.email || '',
            workingHours: req.body.workingHours || 'Sun-Thu: 9AM-9PM, Fri-Sat: 10AM-10PM',
            manager: req.body.manager || '',
            services: req.body.services || [],
            productCount: 0,
            totalStock: 0,
            stockData: {},
            coordinates: req.body.coordinates || { lat: 0, lng: 0 }
        };
        
        branches.push(newBranch);
        fs.writeFileSync(BRANCHES_FILE, JSON.stringify(branches, null, 2));
        
        console.log('Branch created successfully:', newBranch.name);
        res.json({ success: true, branch: newBranch });
    } catch (error) {
        console.error('Error creating branch:', error);
        res.status(500).json({ error: 'Failed to create branch: ' + error.message });
    }
});

// Update branch
router.put('/:id', (req, res) => {
    try {
        const branches = JSON.parse(fs.readFileSync(BRANCHES_FILE, 'utf8'));
        const branchIndex = branches.findIndex(b => b.id === req.params.id);
        
        if (branchIndex === -1) {
            return res.status(404).json({ error: 'Branch not found' });
        }
        
        // Update branch while preserving stock data
        branches[branchIndex] = {
            ...branches[branchIndex],
            ...req.body,
            id: branches[branchIndex].id, // Preserve ID
            stockData: branches[branchIndex].stockData, // Preserve stock data
            productCount: branches[branchIndex].productCount,
            totalStock: branches[branchIndex].totalStock
        };
        
        fs.writeFileSync(BRANCHES_FILE, JSON.stringify(branches, null, 2));
        
        res.json({ success: true, branch: branches[branchIndex] });
    } catch (error) {
        console.error('Error updating branch:', error);
        res.status(500).json({ error: 'Failed to update branch' });
    }
});

// Delete branch
router.delete('/:id', (req, res) => {
    try {
        let branches = JSON.parse(fs.readFileSync(BRANCHES_FILE, 'utf8'));
        const initialLength = branches.length;
        
        branches = branches.filter(b => b.id !== req.params.id);
        
        if (branches.length === initialLength) {
            return res.status(404).json({ error: 'Branch not found' });
        }
        
        fs.writeFileSync(BRANCHES_FILE, JSON.stringify(branches, null, 2));
        
        res.json({ success: true, message: 'Branch deleted successfully' });
    } catch (error) {
        console.error('Error deleting branch:', error);
        res.status(500).json({ error: 'Failed to delete branch' });
    }
});

// Get branch stock
router.get('/:id/stock', (req, res) => {
    try {
        const branches = JSON.parse(fs.readFileSync(BRANCHES_FILE, 'utf8'));
        const branch = branches.find(b => b.id === req.params.id);
        
        if (!branch) {
            return res.status(404).json({ error: 'Branch not found' });
        }
        
        res.json({
            branchId: branch.id,
            branchName: branch.name,
            stockData: branch.stockData || {},
            productCount: branch.productCount || 0,
            totalStock: branch.totalStock || 0
        });
    } catch (error) {
        console.error('Error reading branch stock:', error);
        res.status(500).json({ error: 'Failed to load branch stock' });
    }
});

// Update branch stock
router.post('/:id/stock', (req, res) => {
    try {
        const branches = JSON.parse(fs.readFileSync(BRANCHES_FILE, 'utf8'));
        const branchIndex = branches.findIndex(b => b.id === req.params.id);
        
        if (branchIndex === -1) {
            return res.status(404).json({ error: 'Branch not found' });
        }
        
        // Update stock data
        branches[branchIndex].stockData = req.body.stockData || {};
        
        // Calculate totals
        const stockData = branches[branchIndex].stockData;
        branches[branchIndex].productCount = Object.keys(stockData).length;
        branches[branchIndex].totalStock = Object.values(stockData).reduce((sum, item) => {
            return sum + (item.quantity || 0);
        }, 0);
        
        fs.writeFileSync(BRANCHES_FILE, JSON.stringify(branches, null, 2));
        
        res.json({ 
            success: true, 
            message: 'Stock updated successfully',
            productCount: branches[branchIndex].productCount,
            totalStock: branches[branchIndex].totalStock
        });
    } catch (error) {
        console.error('Error updating branch stock:', error);
        res.status(500).json({ error: 'Failed to update branch stock' });
    }
});

module.exports = router;
