import * as fs from 'fs';
import * as path from 'path';

interface CustomerProfile {
  id: string;
  name?: string;
  instagramUsername?: string;
  phoneNumber?: string;
  email?: string;
  previousPurchases: Array<{
    date: string;
    product: string;
    price: number;
  }>;
  interests: string[];
  lastContact: string;
  notes: string[];
  preferredLanguage: 'ar' | 'en' | 'both';
  vipStatus: boolean;
}

class CustomerMemory {
  private dbPath: string;
  private customers: Map<string, CustomerProfile>;

  constructor() {
    this.dbPath = path.join(__dirname, '../data/customers.json');
    this.customers = new Map();
    this.loadCustomers();
  }

  private loadCustomers() {
    try {
      if (fs.existsSync(this.dbPath)) {
        const data = fs.readFileSync(this.dbPath, 'utf-8');
        const customersArray = JSON.parse(data);
        customersArray.forEach((customer: CustomerProfile) => {
          this.customers.set(customer.id, customer);
        });
      }
    } catch (error) {
      console.error('Error loading customer database:', error);
    }
  }

  private saveCustomers() {
    try {
      const customersArray = Array.from(this.customers.values());
      fs.writeFileSync(this.dbPath, JSON.stringify(customersArray, null, 2));
    } catch (error) {
      console.error('Error saving customer database:', error);
    }
  }

  getCustomer(id: string): CustomerProfile | undefined {
    return this.customers.get(id);
  }

  updateCustomer(id: string, updates: Partial<CustomerProfile>) {
    const existing = this.customers.get(id) || {
      id,
      previousPurchases: [],
      interests: [],
      notes: [],
      lastContact: new Date().toISOString(),
      preferredLanguage: 'both',
      vipStatus: false
    };

    const updated = { ...existing, ...updates, lastContact: new Date().toISOString() };
    this.customers.set(id, updated);
    this.saveCustomers();
    return updated;
  }

  addPurchase(customerId: string, product: string, price: number) {
    const customer = this.getCustomer(customerId);
    if (customer) {
      customer.previousPurchases.push({
        date: new Date().toISOString(),
        product,
        price
      });
      this.updateCustomer(customerId, customer);
    }
  }

  addNote(customerId: string, note: string) {
    const customer = this.getCustomer(customerId);
    if (customer) {
      customer.notes.push(`[${new Date().toISOString()}] ${note}`);
      this.updateCustomer(customerId, customer);
    }
  }

  searchCustomers(query: string): CustomerProfile[] {
    const results: CustomerProfile[] = [];
    this.customers.forEach(customer => {
      if (
        customer.name?.toLowerCase().includes(query.toLowerCase()) ||
        customer.instagramUsername?.toLowerCase().includes(query.toLowerCase()) ||
        customer.email?.toLowerCase().includes(query.toLowerCase()) ||
        customer.phoneNumber?.includes(query)
      ) {
        results.push(customer);
      }
    });
    return results;
  }

  getVipCustomers(): CustomerProfile[] {
    return Array.from(this.customers.values()).filter(c => c.vipStatus);
  }

  getCustomerContext(customerId: string): string {
    const customer = this.getCustomer(customerId);
    if (!customer) return '';

    let context = `Customer: ${customer.name || 'Unknown'}`;
    if (customer.vipStatus) context += ' (VIP)';
    if (customer.previousPurchases.length > 0) {
      context += `\nPrevious purchases: ${customer.previousPurchases.length}`;
      const lastPurchase = customer.previousPurchases[customer.previousPurchases.length - 1];
      context += `\nLast purchase: ${lastPurchase.product} on ${lastPurchase.date}`;
    }
    if (customer.interests.length > 0) {
      context += `\nInterested in: ${customer.interests.join(', ')}`;
    }
    if (customer.preferredLanguage) {
      context += `\nPreferred language: ${customer.preferredLanguage}`;
    }
    return context;
  }
}

export default CustomerMemory;
