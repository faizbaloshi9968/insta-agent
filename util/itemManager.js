/**
 * Item Manager for MOBPC Platform
 * 
 * Provides functionality to create, update and delete items
 * from the stock management system.
 */

class ItemManager {
  /**
   * Create a new ItemManager instance
   * 
   * @param {Object} stockManager - The stock manager instance to use
   */
  constructor(stockManager) {
    this.stockManager = stockManager;
  }

  /**
   * Update an item in the stock
   * 
   * @param {string} id - Item ID to update
   * @param {Object} updates - Fields to update
   * @returns {boolean} Success status
   */
  updateItem(id, updates) {
    try {
      const item = this.stockManager.checkStock(id);
      
      if (!item) {
        return false;
      }

      // Update the item properties
      Object.keys(updates).forEach(key => {
        if (key !== 'id') { // Don't allow changing the ID
          item[key] = updates[key];
        }
      });
      
      // Update the lastUpdated timestamp
      item.lastUpdated = new Date().toISOString();

      return true;
    } catch (error) {
      console.error('Error updating item:', error);
      return false;
    }
  }

  /**
   * Delete an item from stock
   * 
   * @param {string} id - Item ID to delete
   * @returns {boolean} Success status
   */
  deleteItem(id) {
    try {
      // Access the stockData Map from the stock manager
      if (!this.stockManager.stockData.has(id)) {
        return false;
      }
      
      this.stockManager.stockData.delete(id);
      return true;
    } catch (error) {
      console.error('Error deleting item:', error);
      return false;
    }
  }

  /**
   * Add a new item to stock
   * 
   * @param {Object} item - The item to add
   * @returns {boolean} Success status
   */
  addItem(item) {
    try {
      if (!item.id || !item.name) {
        return false;
      }

      // Set default values if not provided
      item.stock = item.stock !== undefined ? item.stock : 0;
      item.price = item.price !== undefined ? item.price : 0;
      item.lastUpdated = new Date().toISOString();
      item.originalData = { ...item };
      
      this.stockManager.stockData.set(item.id, item);
      return true;
    } catch (error) {
      console.error('Error adding item:', error);
      return false;
    }
  }
}

module.exports = ItemManager;
