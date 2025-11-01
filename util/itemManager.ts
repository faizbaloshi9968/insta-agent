// Additional Stock Management functions to complement SmartStockManager

import { SmartStockManager } from './smartStockManager';

// This file adds functionality to update and delete items
// since SmartStockManager doesn't have these capabilities
export class ItemManager {
  private stockManager: SmartStockManager;

  constructor(stockManager: SmartStockManager) {
    this.stockManager = stockManager;
  }

  /**
   * Update an item in the stock
   */
  public updateItem(id: string, updates: Partial<any>): boolean {
    try {
      const item = this.stockManager.checkStock(id);
      
      if (!item) {
        return false;
      }

      // Update the item properties
      Object.keys(updates).forEach(key => {
        if (key !== 'id') { // Don't allow changing the ID
          // @ts-ignore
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
   */
  public deleteItem(id: string): boolean {
    try {
      // Access the private stockData Map using a workaround
      // @ts-ignore
      if (!this.stockManager.stockData.has(id)) {
        return false;
      }
      
      // @ts-ignore
      this.stockManager.stockData.delete(id);
      return true;
    } catch (error) {
      console.error('Error deleting item:', error);
      return false;
    }
  }

  /**
   * Add a new item to stock
   */
  public addItem(item: any): boolean {
    try {
      if (!item.id || !item.name) {
        return false;
      }

      // Set default values if not provided
      item.stock = item.stock !== undefined ? item.stock : 0;
      item.price = item.price !== undefined ? item.price : 0;
      item.lastUpdated = new Date().toISOString();
      item.originalData = { ...item };
      
      // @ts-ignore
      this.stockManager.stockData.set(item.id, item);
      return true;
    } catch (error) {
      console.error('Error adding item:', error);
      return false;
    }
  }
}

// Create a singleton instance
export default ItemManager;
