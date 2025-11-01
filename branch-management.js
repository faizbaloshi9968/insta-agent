/**
 * Enhanced Branch Management System for MOBPC Dashboard
 * Handles all branch-related operations with full CRUD functionality
 */

// Global variables
let branches = [];
let currentBranchId = null;
let currentBranchStock = {};

// Initialize branch management
async function initBranchManagement() {
    await loadBranches();
    setupModalHandlers();
}

// Load branches data
async function loadBranches() {
    try {
        const response = await fetch('/api/branches/list');
        const data = await response.json();
        
        if (data.success) {
            branches = data.branches;
            
            // Load stock count for each branch
            for (let branch of branches) {
                await loadBranchStockCount(branch);
            }
        } else {
            throw new Error('Failed to load branches');
        }
        
        // Update UI
        updateBranchesTable();
        updateBranchSelects();
        updateDashboardStats();
        
    } catch (error) {
        console.error('Failed to load branches:', error);
        alert('Failed to load branches from database. Please check your connection.');
    }
}

// Load stock count for a branch
async function loadBranchStockCount(branch) {
    try {
        const response = await fetch(`/api/branches/${branch.id}/stock`);
        const data = await response.json();
        
        if (data.success) {
            branch.productCount = data.stock.length;
            branch.totalStock = data.stock.reduce((sum, item) => sum + (item.stock_quantity || 0), 0);
            
            // Calculate low stock items (quantity <= 5 and > 0)
            branch.lowStockCount = data.stock.filter(item => {
                const qty = item.stock_quantity || 0;
                return qty > 0 && qty <= 5;
            }).length;
            
            // Calculate out of stock items
            branch.outOfStockCount = data.stock.filter(item => (item.stock_quantity || 0) === 0).length;
        }
    } catch (error) {
        console.error(`Failed to load stock for branch ${branch.id}:`, error);
        branch.productCount = 0;
        branch.totalStock = 0;
        branch.lowStockCount = 0;
        branch.outOfStockCount = 0;
    }
}

// Update branches table
function updateBranchesTable() {
    const tbody = document.getElementById('branchesTableBody');
    if (!tbody) return;
    
    if (branches.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">No branches found. Click "Add New Branch" to get started.</td></tr>';
        return;
    }
    
    tbody.innerHTML = branches.map(branch => {
        const productCount = branch.productCount || 0;
        const totalStock = branch.totalStock || 0;
        const lowStockCount = branch.lowStockCount || 0;
        
        // Determine stock status badge
        let stockBadge = '';
        if (totalStock === 0) {
            stockBadge = '<span class="badge bg-danger"><i class="fas fa-exclamation-triangle"></i> No Stock</span>';
        } else if (lowStockCount > 0) {
            stockBadge = `<span class="badge bg-warning text-dark"><i class="fas fa-exclamation-circle"></i> ${lowStockCount} Low</span>`;
        } else {
            stockBadge = '<span class="badge bg-success"><i class="fas fa-check-circle"></i> Healthy</span>';
        }
        
        return `
        <tr style="transition: all 0.2s;" onmouseover="this.style.backgroundColor='#f0f8ff'" onmouseout="this.style.backgroundColor='white'">
            <td>
                <strong style="font-size: 1.05rem;">${branch.name}</strong>
                ${branch.description ? `<br><small style="color: #6c757d;">${branch.description.substring(0, 50)}${branch.description.length > 50 ? '...' : ''}</small>` : ''}
            </td>
            <td>
                <i class="fas fa-map-marker-alt" style="color: #6c757d; margin-right: 5px;"></i>${branch.location}
            </td>
            <td>
                <i class="fas fa-phone" style="color: #6c757d; margin-right: 5px;"></i>${branch.contact_number || branch.phone || 'N/A'}
            </td>
            <td style="text-align: center;">
                <div style="display: flex; flex-direction: column; gap: 5px; align-items: center;">
                    <span class="badge bg-info" style="font-size: 0.95rem; padding: 6px 12px;">${productCount} Products</span>
                    ${stockBadge}
                </div>
            </td>
            <td style="text-align: center;">
                <span style="font-size: 1.2rem; font-weight: 600; color: ${totalStock > 50 ? '#198754' : totalStock > 0 ? '#ffc107' : '#dc3545'};">
                    ${totalStock.toLocaleString()}
                </span>
                <br><small style="color: #6c757d;">Total Items</small>
            </td>
            <td style="text-align: center;">
                <div style="display: flex; gap: 6px; justify-content: center; flex-wrap: wrap;">
                    <button class="btn btn-sm btn-primary" onclick="editBranch('${branch.id}')" style="padding: 6px 12px; border-radius: 6px;" title="Edit Branch">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button class="btn btn-sm btn-info" onclick="viewBranchStock('${branch.id}')" style="padding: 6px 12px; border-radius: 6px;" title="View Stock">
                        <i class="fas fa-box"></i> Stock
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="deleteBranch('${branch.id}')" style="padding: 6px 12px; border-radius: 6px;" title="Delete Branch">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `;
    }).join('');
}

// Update branch select dropdowns
function updateBranchSelects() {
    const branchSelect = document.getElementById('branchSelect');
    if (branchSelect) {
        branchSelect.innerHTML = branches.map(branch => 
            `<option value="${branch.id}">${branch.name}</option>`
        ).join('');
    }
}

// Update dashboard statistics
function updateDashboardStats() {
    let totalProducts = 0;
    let totalStock = 0;
    
    branches.forEach(branch => {
        totalProducts += branch.productCount || 0;
        totalStock += branch.totalStock || 0;
    });
    
    // Update stats if elements exist
    const productsEl = document.getElementById('totalProducts');
    if (productsEl) productsEl.textContent = totalProducts;
    
    const stockEl = document.getElementById('totalStock');
    if (stockEl) stockEl.textContent = totalStock;
    
    const branchesEl = document.getElementById('totalBranches');
    if (branchesEl) branchesEl.textContent = branches.length;
}

// Edit branch function
async function editBranch(branchId) {
    currentBranchId = branchId;
    
    try {
        const response = await fetch(`/api/branches/${branchId}`);
        const branch = await response.json();
        
        // Show edit modal
        showEditBranchModal(branch);
    } catch (error) {
        console.error('Failed to load branch details:', error);
        // Use local data as fallback
        const branch = branches.find(b => b.id === branchId);
        if (branch) {
            showEditBranchModal(branch);
        }
    }
}

// Show edit branch modal
function showEditBranchModal(branch) {
    // Create modal if it doesn't exist
    if (!document.getElementById('editBranchModal')) {
        createEditBranchModal();
    }
    
    // Populate modal fields
    document.getElementById('editBranchId').value = branch.id;
    document.getElementById('editBranchName').value = branch.name;
    document.getElementById('editBranchLocation').value = branch.location;
    document.getElementById('editBranchDescription').value = branch.description || '';
    document.getElementById('editBranchLandmarks').value = branch.nearbyLandmarks || '';
    document.getElementById('editBranchManager').value = branch.manager || '';
    document.getElementById('editBranchPhone').value = branch.phone;
    document.getElementById('editBranchEmail').value = branch.email || '';
    document.getElementById('editBranchHours').value = branch.workingHours || 'Sun-Thu: 9AM-9PM, Fri-Sat: 10AM-10PM';
    document.getElementById('editBranchServices').value = (branch.services || ['PC Building', 'Repairs']).join(', ');
    
    // Show modal
    document.getElementById('editBranchModal').style.display = 'block';
}

// Create edit branch modal
function createEditBranchModal() {
    const modalHtml = `
        <div id="editBranchModal" class="modal" style="display: none; position: fixed; z-index: 1000; left: 0; top: 0; width: 100%; height: 100%; background-color: rgba(0,0,0,0.7); overflow-y: auto;">
            <div class="modal-content" style="background-color: white; margin: 3% auto; padding: 0; border: none; width: 90%; max-width: 700px; border-radius: 15px; box-shadow: 0 20px 60px rgba(0,0,0,0.3); animation: slideIn 0.3s ease-out;">
                
                <!-- Modal Header -->
                <div style="background: linear-gradient(135deg, #1e3c72 0%, #2a5298 100%); color: white; padding: 25px 30px; border-radius: 15px 15px 0 0; display: flex; justify-content: space-between; align-items: center;">
                    <div>
                        <h4 style="margin: 0; font-size: 1.5rem; font-weight: 600;">✏️ Edit Branch</h4>
                        <p style="margin: 5px 0 0 0; opacity: 0.9; font-size: 0.9rem;">Update branch information</p>
                    </div>
                    <button onclick="closeEditModal()" style="background: rgba(255,255,255,0.2); border: none; color: white; font-size: 24px; cursor: pointer; width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; transition: all 0.3s;" onmouseover="this.style.background='rgba(255,255,255,0.3)'" onmouseout="this.style.background='rgba(255,255,255,0.2)'">&times;</button>
                </div>
                
                <!-- Modal Body -->
                <div style="padding: 30px; max-height: 60vh; overflow-y: auto;">
                    <input type="hidden" id="editBranchId">
                    
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
                        <div style="grid-column: 1 / -1;">
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #495057; font-size: 0.95rem;">
                                <i class="fas fa-store" style="margin-right: 5px; color: #2a5298;"></i> Branch Name *
                            </label>
                            <input type="text" id="editBranchName" style="width: 100%; padding: 12px 15px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 0.95rem; transition: all 0.3s;" onfocus="this.style.borderColor='#2a5298'" onblur="this.style.borderColor='#e0e0e0'" required>
                        </div>
                        
                        <div style="grid-column: 1 / -1;">
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #495057; font-size: 0.95rem;">
                                <i class="fas fa-map-marker-alt" style="margin-right: 5px; color: #2a5298;"></i> Location *
                            </label>
                            <input type="text" id="editBranchLocation" style="width: 100%; padding: 12px 15px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 0.95rem; transition: all 0.3s;" onfocus="this.style.borderColor='#2a5298'" onblur="this.style.borderColor='#e0e0e0'" required>
                        </div>
                        
                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #495057; font-size: 0.95rem;">
                                <i class="fas fa-phone" style="margin-right: 5px; color: #2a5298;"></i> Phone *
                            </label>
                            <input type="text" id="editBranchPhone" style="width: 100%; padding: 12px 15px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 0.95rem; transition: all 0.3s;" onfocus="this.style.borderColor='#2a5298'" onblur="this.style.borderColor='#e0e0e0'" required>
                        </div>
                        
                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #495057; font-size: 0.95rem;">
                                <i class="fas fa-envelope" style="margin-right: 5px; color: #2a5298;"></i> Email
                            </label>
                            <input type="email" id="editBranchEmail" placeholder="branch@mobpc.om" style="width: 100%; padding: 12px 15px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 0.95rem; transition: all 0.3s;" onfocus="this.style.borderColor='#2a5298'" onblur="this.style.borderColor='#e0e0e0'">
                        </div>
                        
                        <div style="grid-column: 1 / -1;">
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #495057; font-size: 0.95rem;">
                                <i class="fas fa-align-left" style="margin-right: 5px; color: #2a5298;"></i> Description
                            </label>
                            <textarea id="editBranchDescription" rows="3" placeholder="e.g., Main flagship store with largest inventory" style="width: 100%; padding: 12px 15px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 0.95rem; resize: vertical; transition: all 0.3s;" onfocus="this.style.borderColor='#2a5298'" onblur="this.style.borderColor='#e0e0e0'"></textarea>
                        </div>
                        
                        <div style="grid-column: 1 / -1;">
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #495057; font-size: 0.95rem;">
                                <i class="fas fa-map-signs" style="margin-right: 5px; color: #2a5298;"></i> Nearby Landmarks
                            </label>
                            <input type="text" id="editBranchLandmarks" placeholder="e.g., Near City Centre Mall, Next to Starbucks" style="width: 100%; padding: 12px 15px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 0.95rem; transition: all 0.3s;" onfocus="this.style.borderColor='#2a5298'" onblur="this.style.borderColor='#e0e0e0'">
                        </div>
                        
                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #495057; font-size: 0.95rem;">
                                <i class="fas fa-user-tie" style="margin-right: 5px; color: #2a5298;"></i> Manager
                            </label>
                            <input type="text" id="editBranchManager" style="width: 100%; padding: 12px 15px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 0.95rem; transition: all 0.3s;" onfocus="this.style.borderColor='#2a5298'" onblur="this.style.borderColor='#e0e0e0'">
                        </div>
                        
                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #495057; font-size: 0.95rem;">
                                <i class="fas fa-clock" style="margin-right: 5px; color: #2a5298;"></i> Working Hours
                            </label>
                            <input type="text" id="editBranchHours" placeholder="Sun-Thu: 9AM-9PM" style="width: 100%; padding: 12px 15px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 0.95rem; transition: all 0.3s;" onfocus="this.style.borderColor='#2a5298'" onblur="this.style.borderColor='#e0e0e0'">
                        </div>
                        
                        <div style="grid-column: 1 / -1;">
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #495057; font-size: 0.95rem;">
                                <i class="fas fa-concierge-bell" style="margin-right: 5px; color: #2a5298;"></i> Services (comma separated)
                            </label>
                            <input type="text" id="editBranchServices" placeholder="PC Building, Repairs, Gaming Zone" style="width: 100%; padding: 12px 15px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 0.95rem; transition: all 0.3s;" onfocus="this.style.borderColor='#2a5298'" onblur="this.style.borderColor='#e0e0e0'">
                        </div>
                    </div>
                </div>
                
                <!-- Modal Footer -->
                <div style="padding: 20px 30px; background: #f8f9fa; border-top: 1px solid #dee2e6; border-radius: 0 0 15px 15px; display: flex; justify-content: flex-end; gap: 12px;">
                    <button onclick="closeEditModal()" style="padding: 12px 24px; border: 2px solid #6c757d; background: white; color: #6c757d; border-radius: 8px; font-weight: 500; cursor: pointer; transition: all 0.3s; font-size: 0.95rem;" onmouseover="this.style.background='#6c757d'; this.style.color='white'" onmouseout="this.style.background='white'; this.style.color='#6c757d'">
                        <i class="fas fa-times"></i> Cancel
                    </button>
                    <button onclick="saveBranchEdit()" style="padding: 12px 24px; border: none; background: linear-gradient(135deg, #1e3c72 0%, #2a5298 100%); color: white; border-radius: 8px; font-weight: 500; cursor: pointer; transition: all 0.3s; box-shadow: 0 4px 15px rgba(30,60,114,0.3); font-size: 0.95rem;" onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 6px 20px rgba(30,60,114,0.4)'" onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 4px 15px rgba(30,60,114,0.3)'">
                        <i class="fas fa-save"></i> Save Changes
                    </button>
                </div>
            </div>
        </div>
        
        <style>
            @keyframes slideIn {
                from {
                    opacity: 0;
                    transform: translateY(-30px);
                }
                to {
                    opacity: 1;
                    transform: translateY(0);
                }
            }
        </style>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

// Save branch edit
async function saveBranchEdit() {
    const branchId = document.getElementById('editBranchId').value;
    
    const updatedBranch = {
        name: document.getElementById('editBranchName').value,
        location: document.getElementById('editBranchLocation').value,
        description: document.getElementById('editBranchDescription').value,
        nearbyLandmarks: document.getElementById('editBranchLandmarks').value,
        manager: document.getElementById('editBranchManager').value,
        phone: document.getElementById('editBranchPhone').value,
        email: document.getElementById('editBranchEmail').value,
        workingHours: document.getElementById('editBranchHours').value,
        services: document.getElementById('editBranchServices').value.split(',').map(s => s.trim()).filter(s => s)
    };
    
    try {
        const response = await fetch(`/api/branches/${branchId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updatedBranch)
        });
        
        if (response.ok) {
            showSuccess('Branch updated successfully!');
            closeEditModal();
            loadBranches();
        } else {
            alert('Failed to update branch');
        }
    } catch (error) {
        console.error('Failed to update branch:', error);
        // Update locally as fallback
        const branchIndex = branches.findIndex(b => b.id === branchId);
        if (branchIndex !== -1) {
            branches[branchIndex] = { ...branches[branchIndex], ...updatedBranch };
            updateBranchesTable();
            showSuccess('Branch updated locally!');
            closeEditModal();
        }
    }
}

// Close edit modal
function closeEditModal() {
    const modal = document.getElementById('editBranchModal');
    if (modal) modal.style.display = 'none';
}

// Show add branch modal
function showAddBranchModal() {
    // Create modal if it doesn't exist
    if (!document.getElementById('addBranchModal')) {
        createAddBranchModal();
    }
    
    // Clear form fields
    document.getElementById('newBranchName').value = '';
    document.getElementById('newBranchLocation').value = '';
    document.getElementById('newBranchDescription').value = '';
    document.getElementById('newBranchLandmarks').value = '';
    document.getElementById('newBranchManager').value = '';
    document.getElementById('newBranchPhone').value = '';
    document.getElementById('newBranchEmail').value = '';
    document.getElementById('newBranchHours').value = 'Sun-Thu: 9AM-9PM, Fri-Sat: 10AM-10PM';
    document.getElementById('newBranchServices').value = 'PC Building, Repairs';
    
    // Show modal
    document.getElementById('addBranchModal').style.display = 'block';
}

// Create add branch modal
function createAddBranchModal() {
    const modalHtml = `
        <div id="addBranchModal" class="modal" style="display: none; position: fixed; z-index: 1000; left: 0; top: 0; width: 100%; height: 100%; background-color: rgba(0,0,0,0.7); overflow-y: auto;">
            <div class="modal-content" style="background-color: white; margin: 3% auto; padding: 0; border: none; width: 90%; max-width: 700px; border-radius: 15px; box-shadow: 0 20px 60px rgba(0,0,0,0.3); animation: slideIn 0.3s ease-out;">
                
                <!-- Modal Header -->
                <div style="background: linear-gradient(135deg, #198754 0%, #20c997 100%); color: white; padding: 25px 30px; border-radius: 15px 15px 0 0; display: flex; justify-content: space-between; align-items: center;">
                    <div>
                        <h4 style="margin: 0; font-size: 1.5rem; font-weight: 600;">➕ Add New Branch</h4>
                        <p style="margin: 5px 0 0 0; opacity: 0.9; font-size: 0.9rem;">Create a new branch location</p>
                    </div>
                    <button onclick="closeAddModal()" style="background: rgba(255,255,255,0.2); border: none; color: white; font-size: 24px; cursor: pointer; width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; transition: all 0.3s;" onmouseover="this.style.background='rgba(255,255,255,0.3)'" onmouseout="this.style.background='rgba(255,255,255,0.2)'">&times;</button>
                </div>
                
                <!-- Modal Body -->
                <div style="padding: 30px; max-height: 60vh; overflow-y: auto;">
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
                        <div style="grid-column: 1 / -1;">
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #495057; font-size: 0.95rem;">
                                <i class="fas fa-store" style="margin-right: 5px; color: #198754;"></i> Branch Name *
                            </label>
                            <input type="text" id="newBranchName" style="width: 100%; padding: 12px 15px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 0.95rem; transition: all 0.3s;" onfocus="this.style.borderColor='#198754'" onblur="this.style.borderColor='#e0e0e0'" required>
                        </div>
                        
                        <div style="grid-column: 1 / -1;">
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #495057; font-size: 0.95rem;">
                                <i class="fas fa-map-marker-alt" style="margin-right: 5px; color: #198754;"></i> Location *
                            </label>
                            <input type="text" id="newBranchLocation" style="width: 100%; padding: 12px 15px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 0.95rem; transition: all 0.3s;" onfocus="this.style.borderColor='#198754'" onblur="this.style.borderColor='#e0e0e0'" required>
                        </div>
                        
                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #495057; font-size: 0.95rem;">
                                <i class="fas fa-phone" style="margin-right: 5px; color: #198754;"></i> Phone *
                            </label>
                            <input type="text" id="newBranchPhone" style="width: 100%; padding: 12px 15px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 0.95rem; transition: all 0.3s;" onfocus="this.style.borderColor='#198754'" onblur="this.style.borderColor='#e0e0e0'" required>
                        </div>
                        
                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #495057; font-size: 0.95rem;">
                                <i class="fas fa-envelope" style="margin-right: 5px; color: #198754;"></i> Email
                            </label>
                            <input type="email" id="newBranchEmail" placeholder="branch@mobpc.om" style="width: 100%; padding: 12px 15px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 0.95rem; transition: all 0.3s;" onfocus="this.style.borderColor='#198754'" onblur="this.style.borderColor='#e0e0e0'">
                        </div>
                        
                        <div style="grid-column: 1 / -1;">
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #495057; font-size: 0.95rem;">
                                <i class="fas fa-align-left" style="margin-right: 5px; color: #198754;"></i> Description
                            </label>
                            <textarea id="newBranchDescription" rows="3" placeholder="e.g., Main flagship store with largest inventory" style="width: 100%; padding: 12px 15px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 0.95rem; resize: vertical; transition: all 0.3s;" onfocus="this.style.borderColor='#198754'" onblur="this.style.borderColor='#e0e0e0'"></textarea>
                        </div>
                        
                        <div style="grid-column: 1 / -1;">
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #495057; font-size: 0.95rem;">
                                <i class="fas fa-map-signs" style="margin-right: 5px; color: #198754;"></i> Nearby Landmarks
                            </label>
                            <input type="text" id="newBranchLandmarks" placeholder="e.g., Near City Centre Mall, Next to Starbucks" style="width: 100%; padding: 12px 15px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 0.95rem; transition: all 0.3s;" onfocus="this.style.borderColor='#198754'" onblur="this.style.borderColor='#e0e0e0'">
                        </div>
                        
                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #495057; font-size: 0.95rem;">
                                <i class="fas fa-user-tie" style="margin-right: 5px; color: #198754;"></i> Manager
                            </label>
                            <input type="text" id="newBranchManager" style="width: 100%; padding: 12px 15px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 0.95rem; transition: all 0.3s;" onfocus="this.style.borderColor='#198754'" onblur="this.style.borderColor='#e0e0e0'">
                        </div>
                        
                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #495057; font-size: 0.95rem;">
                                <i class="fas fa-clock" style="margin-right: 5px; color: #198754;"></i> Working Hours
                            </label>
                            <input type="text" id="newBranchHours" value="Sun-Thu: 9AM-9PM, Fri-Sat: 10AM-10PM" style="width: 100%; padding: 12px 15px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 0.95rem; transition: all 0.3s;" onfocus="this.style.borderColor='#198754'" onblur="this.style.borderColor='#e0e0e0'">
                        </div>
                        
                        <div style="grid-column: 1 / -1;">
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #495057; font-size: 0.95rem;">
                                <i class="fas fa-concierge-bell" style="margin-right: 5px; color: #198754;"></i> Services (comma separated)
                            </label>
                            <input type="text" id="newBranchServices" value="PC Building, Repairs" style="width: 100%; padding: 12px 15px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 0.95rem; transition: all 0.3s;" onfocus="this.style.borderColor='#198754'" onblur="this.style.borderColor='#e0e0e0'">
                        </div>
                    </div>
                </div>
                
                <!-- Modal Footer -->
                <div style="padding: 20px 30px; background: #f8f9fa; border-top: 1px solid #dee2e6; border-radius: 0 0 15px 15px; display: flex; justify-content: flex-end; gap: 12px;">
                    <button onclick="closeAddModal()" style="padding: 12px 24px; border: 2px solid #6c757d; background: white; color: #6c757d; border-radius: 8px; font-weight: 500; cursor: pointer; transition: all 0.3s; font-size: 0.95rem;" onmouseover="this.style.background='#6c757d'; this.style.color='white'" onmouseout="this.style.background='white'; this.style.color='#6c757d'">
                        <i class="fas fa-times"></i> Cancel
                    </button>
                    <button onclick="addNewBranch()" style="padding: 12px 24px; border: none; background: linear-gradient(135deg, #198754 0%, #20c997 100%); color: white; border-radius: 8px; font-weight: 500; cursor: pointer; transition: all 0.3s; box-shadow: 0 4px 15px rgba(25,135,84,0.3); font-size: 0.95rem;" onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 6px 20px rgba(25,135,84,0.4)'" onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 4px 15px rgba(25,135,84,0.3)'">
                        <i class="fas fa-plus"></i> Add Branch
                    </button>
                </div>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

// Add new branch
async function addNewBranch() {
    const newBranch = {
        name: document.getElementById('newBranchName').value,
        location: document.getElementById('newBranchLocation').value,
        description: document.getElementById('newBranchDescription').value,
        nearbyLandmarks: document.getElementById('newBranchLandmarks').value,
        manager: document.getElementById('newBranchManager').value,
        phone: document.getElementById('newBranchPhone').value,
        email: document.getElementById('newBranchEmail').value,
        workingHours: document.getElementById('newBranchHours').value,
        services: document.getElementById('newBranchServices').value.split(',').map(s => s.trim()).filter(s => s)
    };
    
    if (!newBranch.name || !newBranch.location || !newBranch.phone) {
        alert('Please fill in required fields: Name, Location, and Phone');
        return;
    }
    
    try {
        const response = await fetch('/api/branches', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newBranch)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showSuccess('Branch added successfully!');
            closeAddModal();
            loadBranches();
        } else {
            console.error('Server error:', result);
            alert('Failed to add branch: ' + (result.error || 'Unknown error'));
        }
    } catch (error) {
        console.error('Failed to add branch:', error);
        // Add locally as fallback
        newBranch.id = `branch_${Date.now()}`;
        newBranch.productCount = 0;
        newBranch.totalStock = 0;
        branches.push(newBranch);
        updateBranchesTable();
        showSuccess('Branch added (offline mode)!');
        closeAddModal();
    }
}

// Close add modal
function closeAddModal() {
    const modal = document.getElementById('addBranchModal');
    if (modal) modal.style.display = 'none';
}

// View branch stock
async function viewBranchStock(branchId) {
    currentBranchId = branchId;
    
    try {
        const response = await fetch(`/api/branches/${branchId}/stock`);
        const stockData = await response.json();
        
        showBranchStockModal(branchId, stockData);
    } catch (error) {
        console.error('Failed to load branch stock:', error);
        // Show empty stock modal
        showBranchStockModal(branchId, { stockData: {}, productCount: 0, totalStock: 0 });
    }
}

// Show branch stock modal
function showBranchStockModal(branchId, stockInfo) {
    // Create modal if it doesn't exist
    if (!document.getElementById('branchStockModal')) {
        createBranchStockModal();
    }
    
    const branch = branches.find(b => b.id === branchId);
    document.getElementById('stockModalTitle').textContent = `${branch.name} - Stock Management`;
    
    // Get stock array from response
    const stockArray = stockInfo.stock || [];
    currentBranchStock = stockArray;
    
    // Calculate analytics
    let totalProducts = stockArray.length;
    let totalStock = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;
    let totalValue = 0;
    const categories = new Set();
    
    stockArray.forEach(item => {
        const quantity = parseInt(item.stock_quantity) || 0;
        const price = parseFloat(item.price) || 0;
        
        totalStock += quantity;
        totalValue += quantity * price;
        
        if (quantity === 0) {
            outOfStockCount++;
        } else if (quantity <= 5) {
            lowStockCount++;
        }
        
        if (item.category) {
            categories.add(item.category);
        }
    });
    
    // Update analytics cards
    document.getElementById('modalTotalProducts').textContent = totalProducts;
    document.getElementById('modalTotalStock').textContent = totalStock.toLocaleString();
    document.getElementById('modalLowStock').textContent = lowStockCount;
    document.getElementById('modalOutOfStock').textContent = outOfStockCount;
    document.getElementById('modalTotalValue').textContent = totalValue.toFixed(2) + ' OMR';
    
    // Populate category filter
    const categoryFilter = document.getElementById('stockFilterCategory');
    categoryFilter.innerHTML = '<option value="all">All Categories</option>';
    Array.from(categories).sort().forEach(cat => {
        categoryFilter.innerHTML += `<option value="${cat}">${cat}</option>`;
    });
    
    // Populate stock table
    const stockTableBody = document.getElementById('stockTableBody');
    
    if (stockArray.length === 0) {
        stockTableBody.innerHTML = `
            <tr>
                <td colspan="5" style="padding: 60px; text-align: center; color: #6c757d;">
                    <i class="fas fa-box-open" style="font-size: 3rem; opacity: 0.3; margin-bottom: 15px;"></i>
                    <p style="font-size: 1.1rem; margin: 0;">No stock data available</p>
                    <p style="font-size: 0.9rem; margin-top: 10px;">Upload a CSV or Excel file to add products</p>
                </td>
            </tr>
        `;
    } else {
        renderStockTable(stockArray);
    }
    
    // Update counts
    document.getElementById('stockTotalCount').textContent = totalProducts;
    document.getElementById('stockDisplayCount').textContent = totalProducts;
    
    // Show modal
    document.getElementById('branchStockModal').style.display = 'block';
}

// Render stock table
function renderStockTable(stockArray) {
    const stockTableBody = document.getElementById('stockTableBody');
    
    stockTableBody.innerHTML = stockArray.map(item => {
        const quantity = parseInt(item.stock_quantity) || 0;
        const price = parseFloat(item.price) || 0;
        
        let statusBadge = '';
        let statusColor = '';
        
        if (quantity === 0) {
            statusBadge = '<span style="background: #dc3545; color: white; padding: 5px 12px; border-radius: 20px; font-size: 0.8rem; font-weight: 600;">Out of Stock</span>';
            statusColor = 'background-color: #fff5f5;';
        } else if (quantity <= 5) {
            statusBadge = '<span style="background: #ffc107; color: #000; padding: 5px 12px; border-radius: 20px; font-size: 0.8rem; font-weight: 600;">⚠️ Low Stock</span>';
            statusColor = 'background-color: #fffbf0;';
        } else {
            statusBadge = '<span style="background: #198754; color: white; padding: 5px 12px; border-radius: 20px; font-size: 0.8rem; font-weight: 600;">✓ In Stock</span>';
            statusColor = '';
        }
        
        return `
            <tr style="${statusColor} transition: all 0.2s;" onmouseover="this.style.backgroundColor='#f0f8ff'" onmouseout="this.style.backgroundColor='${statusColor ? statusColor.split(':')[1].trim() : 'white'}'">
                <td style="padding: 15px 30px;">
                    <div style="font-weight: 500; color: #212529;">${item.product_name || 'Unknown Product'}</div>
                    ${item.sku ? `<div style="font-size: 0.85rem; color: #6c757d; margin-top: 3px;">SKU: ${item.sku}</div>` : ''}
                </td>
                <td style="padding: 15px 20px;">
                    ${item.category ? `<span style="background: #e9ecef; padding: 4px 10px; border-radius: 5px; font-size: 0.85rem;">${item.category}</span>` : '<span style="color: #adb5bd;">—</span>'}
                </td>
                <td style="padding: 15px 20px; text-align: center;">
                    <span style="font-weight: 600; font-size: 1.05rem; color: ${quantity === 0 ? '#dc3545' : quantity <= 5 ? '#ffc107' : '#198754'};">${quantity}</span>
                </td>
                <td style="padding: 15px 20px; text-align: right;">
                    <span style="font-weight: 500; font-size: 1.05rem;">${price.toFixed(2)} <span style="font-size: 0.85rem; color: #6c757d;">OMR</span></span>
                </td>
                <td style="padding: 15px 30px; text-align: center;">
                    ${statusBadge}
                </td>
            </tr>
        `;
    }).join('');
}

// Filter stock table
function filterStockTable() {
    const searchTerm = document.getElementById('stockSearchInput').value.toLowerCase();
    const categoryFilter = document.getElementById('stockFilterCategory').value;
    const statusFilter = document.getElementById('stockFilterStatus').value;
    
    let filteredStock = currentBranchStock.filter(item => {
        // Search filter
        const matchesSearch = !searchTerm || 
            (item.product_name && item.product_name.toLowerCase().includes(searchTerm)) ||
            (item.sku && item.sku.toLowerCase().includes(searchTerm)) ||
            (item.category && item.category.toLowerCase().includes(searchTerm));
        
        // Category filter
        const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter;
        
        // Status filter
        let matchesStatus = true;
        const quantity = parseInt(item.stock_quantity) || 0;
        if (statusFilter === 'in_stock') {
            matchesStatus = quantity > 5;
        } else if (statusFilter === 'low_stock') {
            matchesStatus = quantity > 0 && quantity <= 5;
        } else if (statusFilter === 'out_of_stock') {
            matchesStatus = quantity === 0;
        }
        
        return matchesSearch && matchesCategory && matchesStatus;
    });
    
    renderStockTable(filteredStock);
    document.getElementById('stockDisplayCount').textContent = filteredStock.length;
}

// Create branch stock modal
function createBranchStockModal() {
    const modalHtml = `
        <div id="branchStockModal" class="modal" style="display: none; position: fixed; z-index: 1000; left: 0; top: 0; width: 100%; height: 100%; background-color: rgba(0,0,0,0.7); overflow-y: auto;">
            <div class="modal-content" style="background-color: white; margin: 2% auto; padding: 0; border: none; width: 95%; max-width: 1200px; border-radius: 15px; max-height: 95vh; display: flex; flex-direction: column; box-shadow: 0 20px 60px rgba(0,0,0,0.3);">
                
                <!-- Modal Header -->
                <div style="background: linear-gradient(135deg, #1e3c72 0%, #2a5298 100%); color: white; padding: 25px 30px; border-radius: 15px 15px 0 0; display: flex; justify-content: space-between; align-items: center;">
                    <div>
                        <h3 id="stockModalTitle" style="margin: 0; font-size: 1.75rem; font-weight: 600;">Branch Stock Management</h3>
                        <p style="margin: 5px 0 0 0; opacity: 0.9; font-size: 0.95rem;">View and manage inventory</p>
                    </div>
                    <button onclick="closeStockModal()" style="background: rgba(255,255,255,0.2); border: none; color: white; font-size: 28px; cursor: pointer; width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; transition: all 0.3s;" onmouseover="this.style.background='rgba(255,255,255,0.3)'" onmouseout="this.style.background='rgba(255,255,255,0.2)'">&times;</button>
                </div>

                <!-- Stock Analytics Cards -->
                <div style="padding: 25px 30px; background: #f8f9fa; border-bottom: 1px solid #dee2e6;">
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px;">
                        <div style="background: linear-gradient(135deg, #198754 0%, #20c997 100%); color: white; padding: 20px; border-radius: 12px; box-shadow: 0 4px 15px rgba(25,135,84,0.2);">
                            <div style="font-size: 0.85rem; opacity: 0.9; margin-bottom: 5px;">Total Products</div>
                            <div id="modalTotalProducts" style="font-size: 2.2rem; font-weight: bold;">0</div>
                        </div>
                        <div style="background: linear-gradient(135deg, #0dcaf0 0%, #0ea5e9 100%); color: white; padding: 20px; border-radius: 12px; box-shadow: 0 4px 15px rgba(13,202,240,0.2);">
                            <div style="font-size: 0.85rem; opacity: 0.9; margin-bottom: 5px;">Total Stock Quantity</div>
                            <div id="modalTotalStock" style="font-size: 2.2rem; font-weight: bold;">0</div>
                        </div>
                        <div style="background: linear-gradient(135deg, #ffc107 0%, #ffb300 100%); color: white; padding: 20px; border-radius: 12px; box-shadow: 0 4px 15px rgba(255,193,7,0.2);">
                            <div style="font-size: 0.85rem; opacity: 0.9; margin-bottom: 5px;">Low Stock Items</div>
                            <div id="modalLowStock" style="font-size: 2.2rem; font-weight: bold;">0</div>
                        </div>
                        <div style="background: linear-gradient(135deg, #dc3545 0%, #e63946 100%); color: white; padding: 20px; border-radius: 12px; box-shadow: 0 4px 15px rgba(220,53,69,0.2);">
                            <div style="font-size: 0.85rem; opacity: 0.9; margin-bottom: 5px;">Out of Stock</div>
                            <div id="modalOutOfStock" style="font-size: 2.2rem; font-weight: bold;">0</div>
                        </div>
                        <div style="background: linear-gradient(135deg, #6f42c1 0%, #8b5cf6 100%); color: white; padding: 20px; border-radius: 12px; box-shadow: 0 4px 15px rgba(111,66,193,0.2);">
                            <div style="font-size: 0.85rem; opacity: 0.9; margin-bottom: 5px;">Total Value</div>
                            <div id="modalTotalValue" style="font-size: 2.2rem; font-weight: bold;">0 OMR</div>
                        </div>
                    </div>
                </div>

                <!-- Search and Actions Bar -->
                <div style="padding: 20px 30px; background: white; border-bottom: 1px solid #dee2e6; display: flex; gap: 15px; flex-wrap: wrap; align-items: center;">
                    <input type="text" id="stockSearchInput" placeholder="🔍 Search products..." style="flex: 1; min-width: 250px; padding: 12px 15px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 0.95rem; transition: all 0.3s;" oninput="filterStockTable()" onfocus="this.style.borderColor='#2a5298'" onblur="this.style.borderColor='#e0e0e0'">
                    
                    <select id="stockFilterCategory" style="padding: 12px 15px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 0.95rem; min-width: 150px;" onchange="filterStockTable()">
                        <option value="all">All Categories</option>
                    </select>
                    
                    <select id="stockFilterStatus" style="padding: 12px 15px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 0.95rem; min-width: 150px;" onchange="filterStockTable()">
                        <option value="all">All Status</option>
                        <option value="in_stock">In Stock</option>
                        <option value="low_stock">Low Stock</option>
                        <option value="out_of_stock">Out of Stock</option>
                    </select>
                    
                    <button class="btn btn-success" onclick="downloadStockCSV()" style="padding: 12px 20px; border-radius: 8px; font-weight: 500; display: flex; align-items: center; gap: 8px;">
                        <i class="fas fa-download"></i> Download CSV
                    </button>
                    
                    <button class="btn btn-primary" onclick="downloadStockExcel()" style="padding: 12px 20px; border-radius: 8px; font-weight: 500; display: flex; align-items: center; gap: 8px;">
                        <i class="fas fa-file-excel"></i> Download Excel
                    </button>
                </div>

                <!-- Stock Table -->
                <div style="flex: 1; overflow-y: auto; padding: 0;">
                    <table class="table table-hover" style="margin: 0;">
                        <thead style="position: sticky; top: 0; background: #f8f9fa; z-index: 10; box-shadow: 0 2px 4px rgba(0,0,0,0.05);">
                            <tr>
                                <th style="padding: 15px 30px; font-weight: 600; color: #495057; border-bottom: 2px solid #dee2e6;">Product Name</th>
                                <th style="padding: 15px 20px; font-weight: 600; color: #495057; border-bottom: 2px solid #dee2e6;">Category</th>
                                <th style="padding: 15px 20px; font-weight: 600; color: #495057; border-bottom: 2px solid #dee2e6; text-align: center;">Stock</th>
                                <th style="padding: 15px 20px; font-weight: 600; color: #495057; border-bottom: 2px solid #dee2e6; text-align: right;">Price</th>
                                <th style="padding: 15px 30px; font-weight: 600; color: #495057; border-bottom: 2px solid #dee2e6; text-align: center;">Status</th>
                            </tr>
                        </thead>
                        <tbody id="stockTableBody">
                            <tr>
                                <td colspan="5" style="padding: 60px; text-align: center; color: #6c757d;">
                                    <i class="fas fa-box-open" style="font-size: 3rem; opacity: 0.3; margin-bottom: 15px;"></i>
                                    <p style="font-size: 1.1rem;">Loading stock data...</p>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <!-- Modal Footer -->
                <div style="padding: 20px 30px; background: #f8f9fa; border-top: 1px solid #dee2e6; border-radius: 0 0 15px 15px; display: flex; justify-content: space-between; align-items: center;">
                    <div style="color: #6c757d; font-size: 0.9rem;">
                        <i class="fas fa-info-circle"></i> Showing <span id="stockDisplayCount">0</span> of <span id="stockTotalCount">0</span> items
                    </div>
                    <div style="display: flex; gap: 10px;">
                        <button class="btn btn-outline-danger" onclick="clearBranchStock()" style="padding: 10px 20px; border-radius: 8px;">
                            <i class="fas fa-trash"></i> Clear All Stock
                        </button>
                        <button class="btn btn-secondary" onclick="closeStockModal()" style="padding: 10px 20px; border-radius: 8px;">
                            Close
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

// Close stock modal
function closeStockModal() {
    const modal = document.getElementById('branchStockModal');
    if (modal) modal.style.display = 'none';
}

// Download stock CSV
function downloadStockCSV() {
    const branch = branches.find(b => b.id === currentBranchId);
    let csvContent = "Product Name,SKU,Category,Price (OMR),Stock Quantity,Status\n";
    
    currentBranchStock.forEach(item => {
        const quantity = parseInt(item.stock_quantity) || 0;
        let status = quantity === 0 ? 'Out of Stock' : quantity <= 5 ? 'Low Stock' : 'In Stock';
        
        csvContent += `"${item.product_name || 'Unknown'}","${item.sku || ''}","${item.category || ''}","${item.price || 0}","${quantity}","${status}"\n`;
    });
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${branch.name.replace(/\s+/g, '_')}_stock_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    
    showSuccess('CSV file downloaded successfully!');
}

// Download stock Excel
function downloadStockExcel() {
    const branch = branches.find(b => b.id === currentBranchId);
    
    // Create table HTML for Excel
    let tableHTML = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
        <head>
            <meta charset="UTF-8">
            <style>
                table { border-collapse: collapse; width: 100%; }
                th { background-color: #1e3c72; color: white; font-weight: bold; padding: 10px; border: 1px solid #ddd; }
                td { padding: 8px; border: 1px solid #ddd; }
                .out-of-stock { background-color: #ffcccc; }
                .low-stock { background-color: #fff3cd; }
                .in-stock { background-color: #d4edda; }
            </style>
        </head>
        <body>
            <h2>${branch.name} - Stock Report</h2>
            <p>Generated: ${new Date().toLocaleString()}</p>
            <table>
                <thead>
                    <tr>
                        <th>Product Name</th>
                        <th>SKU</th>
                        <th>Category</th>
                        <th>Price (OMR)</th>
                        <th>Stock Quantity</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody>
    `;
    
    currentBranchStock.forEach(item => {
        const quantity = parseInt(item.stock_quantity) || 0;
        let status = quantity === 0 ? 'Out of Stock' : quantity <= 5 ? 'Low Stock' : 'In Stock';
        let rowClass = quantity === 0 ? 'out-of-stock' : quantity <= 5 ? 'low-stock' : 'in-stock';
        
        tableHTML += `
            <tr class="${rowClass}">
                <td>${item.product_name || 'Unknown'}</td>
                <td>${item.sku || ''}</td>
                <td>${item.category || ''}</td>
                <td>${item.price || 0}</td>
                <td>${quantity}</td>
                <td>${status}</td>
            </tr>
        `;
    });
    
    tableHTML += `
                </tbody>
            </table>
        </body>
        </html>
    `;
    
    const blob = new Blob([tableHTML], { type: 'application/vnd.ms-excel' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${branch.name.replace(/\s+/g, '_')}_stock_${new Date().toISOString().split('T')[0]}.xls`;
    a.click();
    window.URL.revokeObjectURL(url);
    
    showSuccess('Excel file downloaded successfully!');
}

// Show upload stock for specific branch
function showUploadStockForBranch() {
    closeStockModal();
    // Switch to stock management tab
    showTab('branch-management');
    // Set the branch select to current branch
    const branchSelect = document.getElementById('branchSelect');
    if (branchSelect) {
        branchSelect.value = currentBranchId;
    }
    // Scroll to upload section
    const uploadSection = document.querySelector('.card-header h5 .fa-upload')?.closest('.card');
    if (uploadSection) {
        uploadSection.scrollIntoView({ behavior: 'smooth' });
    }
}

// Clear branch stock
async function clearBranchStock() {
    if (!confirm('Are you sure you want to clear all stock for this branch?')) {
        return;
    }
    
    try {
        const response = await fetch(`/api/branches/${currentBranchId}/stock`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ stockData: {} })
        });
        
        if (response.ok) {
            showSuccess('Stock cleared successfully!');
            currentBranchStock = {};
            viewBranchStock(currentBranchId);
            loadBranches();
        }
    } catch (error) {
        console.error('Failed to clear stock:', error);
    }
}

// Setup modal handlers
function setupModalHandlers() {
    // Close modals when clicking outside
    window.onclick = function(event) {
        if (event.target.classList.contains('modal')) {
            event.target.style.display = 'none';
        }
    };
}

// Show success message
function showSuccess(message) {
    const successDiv = document.getElementById('successMessage') || createSuccessMessage();
    successDiv.textContent = message;
    successDiv.style.display = 'block';
    setTimeout(() => {
        successDiv.style.display = 'none';
    }, 3000);
}

// Create success message element
function createSuccessMessage() {
    const div = document.createElement('div');
    div.id = 'successMessage';
    div.className = 'success-message';
    div.style.cssText = 'position: fixed; top: 20px; right: 20px; background: #198754; color: white; padding: 15px 20px; border-radius: 5px; z-index: 9999; display: none;';
    document.body.appendChild(div);
    return div;
}

// Show tab function
function showTab(tabId) {
    // Update active nav link
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('data-tab') === tabId) {
            link.classList.add('active');
        }
    });

    // Show active tab content
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    const tabContent = document.getElementById(tabId);
    if (tabContent) {
        tabContent.classList.add('active');
    }
}

// Upload branch stock from CSV
async function uploadBranchStock() {
    const branchSelect = document.getElementById('branchSelect');
    const fileInput = document.getElementById('stockFile');
    
    if (!branchSelect || !fileInput) {
        alert('Please select a branch and file');
        return;
    }
    
    const branchId = branchSelect.value;
    const file = fileInput.files[0];
    
    if (!file) {
        alert('Please select a CSV file');
        return;
    }
    
    const formData = new FormData();
    formData.append('file', file);
    
    try {
        const response = await fetch(`/api/branches/${branchId}/bulk-upload`, {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            showSuccess(`${data.message} - Successfully added ${data.stats.success} products!`);
            fileInput.value = ''; // Clear file input
            await loadBranches(); // Reload branches to update counts
        } else {
            alert(`Upload failed: ${data.error}`);
        }
    } catch (error) {
        console.error('Upload failed:', error);
        alert('Failed to upload stock. Please try again.');
    }
}

// Show add branch modal (placeholder for now)
function showAddBranchModal() {
    const branchName = prompt('Enter branch name (Arabic or English):');
    if (!branchName) return;
    
    const location = prompt('Enter branch location:');
    if (!location) return;
    
    const managerName = prompt('Enter manager name (optional):') || '';
    const contactNumber = prompt('Enter contact number (optional):') || '';
    
    addNewBranch(branchName, location, managerName, contactNumber);
}

// Add new branch
async function addNewBranch(name, location, managerName, contactNumber) {
    try {
        const response = await fetch('/api/branches/create', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                name,
                location,
                manager_name: managerName,
                contact_number: contactNumber,
                description: `${name} branch`
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showSuccess(`Branch "${name}" created successfully!`);
            await loadBranches();
        } else {
            alert(`Failed to create branch: ${data.error}`);
        }
    } catch (error) {
        console.error('Failed to create branch:', error);
        alert('Failed to create branch. Please try again.');
    }
}

// Edit branch (placeholder)
function editBranch(branchId) {
    const branch = branches.find(b => b.id === branchId);
    if (!branch) return;
    
    const newName = prompt('Edit branch name:', branch.name);
    if (newName && newName !== branch.name) {
        updateBranch(branchId, { name: newName });
    }
}

// Update branch
async function updateBranch(branchId, updates) {
    try {
        const response = await fetch(`/api/branches/${branchId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(updates)
        });
        
        const data = await response.json();
        
        if (data.success) {
            showSuccess('Branch updated successfully!');
            await loadBranches();
        } else {
            alert(`Failed to update branch: ${data.error}`);
        }
    } catch (error) {
        console.error('Failed to update branch:', error);
        alert('Failed to update branch. Please try again.');
    }
}

// Delete branch
async function deleteBranch(branchId) {
    const branch = branches.find(b => b.id === branchId);
    if (!branch) return;
    
    if (!confirm(`Are you sure you want to delete "${branch.name}"? This will also remove all stock data for this branch.`)) {
        return;
    }
    
    try {
        const response = await fetch(`/api/branches/${branchId}`, {
            method: 'DELETE'
        });
        
        const data = await response.json();
        
        if (data.success) {
            showSuccess(`Branch "${branch.name}" deleted successfully!`);
            await loadBranches();
        } else {
            alert(`Failed to delete branch: ${data.error}`);
        }
    } catch (error) {
        console.error('Failed to delete branch:', error);
        alert('Failed to delete branch. Please try again.');
    }
}


// Initialize on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBranchManagement);
} else {
    initBranchManagement();
}
