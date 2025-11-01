/**
 * Branch Manager
 * 
 * Manages multi-branch operations and stock queries for MOBPC
 */

import supabase from './supabaseClient';

interface Branch {
  id: string;
  name: string;
  location: string;
  description?: string;
  manager_name?: string;
  contact_number?: string;
  is_active: boolean;
}

interface BranchStock {
  id: string;
  branch_id: string;
  product_name: string;
  category?: string;
  stock_quantity: number;
  price: number;
  sku?: string;
  description?: string;
  specifications?: Record<string, any>;
}

interface ProductAvailability {
  product_name: string;
  branches: Array<{
    branch_name: string;
    branch_location: string;
    stock_quantity: number;
    price: number;
    contact: string;
  }>;
  total_available: number;
  price_range: {
    min: number;
    max: number;
  };
}

class BranchManager {
  /**
   * Get all active branches
   */
  async getAllBranches(): Promise<Branch[]> {
    try {
      const { data, error } = await supabase
        .from('branches')
        .select('*')
        .eq('is_active', true)
        .order('name');

      if (error) {
        console.error('Error fetching branches:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Exception in getAllBranches:', error);
      return [];
    }
  }

  /**
   * Get a specific branch by ID
   */
  async getBranch(branchId: string): Promise<Branch | null> {
    try {
      const { data, error } = await supabase
        .from('branches')
        .select('*')
        .eq('id', branchId)
        .single();

      if (error) {
        console.error('Error fetching branch:', error);
        return null;
      }

      return data;
    } catch (error) {
      console.error('Exception in getBranch:', error);
      return null;
    }
  }

  /**
   * Find branch by name (supports Arabic and English)
   */
  async findBranchByName(name: string): Promise<Branch | null> {
    try {
      const { data, error } = await supabase
        .from('branches')
        .select('*')
        .ilike('name', `%${name}%`)
        .eq('is_active', true)
        .limit(1)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error finding branch:', error);
        return null;
      }

      return data;
    } catch (error) {
      console.error('Exception in findBranchByName:', error);
      return null;
    }
  }

  /**
   * Create a new branch
   */
  async createBranch(branchData: Omit<Branch, 'id' | 'is_active'>): Promise<Branch | null> {
    try {
      const { data, error } = await supabase
        .from('branches')
        .insert(branchData)
        .select()
        .single();

      if (error) {
        console.error('Error creating branch:', error);
        return null;
      }

      return data;
    } catch (error) {
      console.error('Exception in createBranch:', error);
      return null;
    }
  }

  /**
   * Update a branch
   */
  async updateBranch(branchId: string, updates: Partial<Branch>): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('branches')
        .update(updates)
        .eq('id', branchId);

      if (error) {
        console.error('Error updating branch:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Exception in updateBranch:', error);
      return false;
    }
  }

  /**
   * Delete (deactivate) a branch
   */
  async deleteBranch(branchId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('branches')
        .update({ is_active: false })
        .eq('id', branchId);

      if (error) {
        console.error('Error deleting branch:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Exception in deleteBranch:', error);
      return false;
    }
  }

  /**
   * Search for products across branches
   */
  async searchProduct(query: string, branchName?: string): Promise<ProductAvailability | null> {
    try {
      let stockQuery = supabase
        .from('branch_stocks')
        .select(`
          *,
          branches!inner(name, location, contact_number, is_active)
        `)
        .eq('branches.is_active', true)
        .gt('stock_quantity', 0);

      // Add product search
      stockQuery = stockQuery.or(`product_name.ilike.%${query}%,sku.ilike.%${query}%,category.ilike.%${query}%`);

      // Filter by branch if specified
      if (branchName) {
        const branch = await this.findBranchByName(branchName);
        if (branch) {
          stockQuery = stockQuery.eq('branch_id', branch.id);
        }
      }

      const { data, error } = await stockQuery;

      if (error) {
        console.error('Error searching products:', error);
        return null;
      }

      if (!data || data.length === 0) {
        return null;
      }

      // Aggregate results
      const productName = data[0].product_name;
      const branches = data.map((item: any) => ({
        branch_name: item.branches.name,
        branch_location: item.branches.location,
        stock_quantity: item.stock_quantity,
        price: parseFloat(item.price),
        contact: item.branches.contact_number
      }));

      const prices = branches.map(b => b.price);
      const totalAvailable = branches.reduce((sum, b) => sum + b.stock_quantity, 0);

      return {
        product_name: productName,
        branches,
        total_available: totalAvailable,
        price_range: {
          min: Math.min(...prices),
          max: Math.max(...prices)
        }
      };
    } catch (error) {
      console.error('Exception in searchProduct:', error);
      return null;
    }
  }

  /**
   * Get all products for a specific branch
   */
  async getBranchStock(branchId: string, limit: number = 100): Promise<BranchStock[]> {
    try {
      const { data, error } = await supabase
        .from('branch_stocks')
        .select('*')
        .eq('branch_id', branchId)
        .order('product_name')
        .limit(limit);

      if (error) {
        console.error('Error fetching branch stock:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Exception in getBranchStock:', error);
      return [];
    }
  }

  /**
   * Add or update stock for a branch
   */
  async upsertBranchStock(branchId: string, stockData: Omit<BranchStock, 'id' | 'branch_id'>): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('branch_stocks')
        .upsert({
          branch_id: branchId,
          ...stockData
        });

      if (error) {
        console.error('Error upserting branch stock:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Exception in upsertBranchStock:', error);
      return false;
    }
  }

  /**
   * Bulk upload stock for a branch
   */
  async bulkUploadStock(branchId: string, products: Array<Omit<BranchStock, 'id' | 'branch_id'>>): Promise<{ success: number; failed: number }> {
    let success = 0;
    let failed = 0;

    for (const product of products) {
      const result = await this.upsertBranchStock(branchId, product);
      if (result) {
        success++;
      } else {
        failed++;
      }
    }

    return { success, failed };
  }

  /**
   * Delete stock item
   */
  async deleteStockItem(stockId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('branch_stocks')
        .delete()
        .eq('id', stockId);

      if (error) {
        console.error('Error deleting stock item:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Exception in deleteStockItem:', error);
      return false;
    }
  }
}

// Export singleton instance
const branchManager = new BranchManager();
export default branchManager;
