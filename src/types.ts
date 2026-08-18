export type Item = {
  id: string;
  name: string;
  sku: string;
  stockCount: number;
  category: string;
  minThreshold: number;
};

export type Transaction = {
  id: string;
  itemId: string;
  itemName: string;
  type: 'IN' | 'OUT';
  quantity: number;
  note: string;
  timestamp: number;
};

export const STORAGE_KEY = '@true_inventory_items';
export const TRANSACTIONS_KEY = '@true_inventory_transactions';

export const INITIAL_DATA: Item[] = [
  {id: '1', name: 'Wireless Mouse', sku: 'WM-1001', stockCount: 142, category: 'Electronics', minThreshold: 5},
  {id: '2', name: 'USB-C Hub 7-in-1', sku: 'UH-2034', stockCount: 37, category: 'Accessories', minThreshold: 5},
  {id: '3', name: '27" 4K Monitor', sku: 'MN-5500', stockCount: 8, category: 'Electronics', minThreshold: 5},
  {id: '4', name: 'Mechanical Keyboard', sku: 'KB-8810', stockCount: 65, category: 'Accessories', minThreshold: 5},
  {id: '5', name: 'Ergonomic Office Chair', sku: 'CH-9021', stockCount: 0, category: 'Furniture', minThreshold: 5},
];

export const CATEGORY_COLORS: Record<string, {bg: string; text: string}> = {
  Electronics: {bg: '#E8F0FE', text: '#1A73E8'},
  Accessories: {bg: '#E6F4EA', text: '#1E8E3E'},
  Furniture: {bg: '#FEF7E0', text: '#E37400'},
};
