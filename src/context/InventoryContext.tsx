import React, {createContext, useContext, useState, useEffect} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {Item, Transaction, STORAGE_KEY, TRANSACTIONS_KEY, INITIAL_DATA} from '../types';

type InventoryContextType = {
  inventory: Item[];
  transactions: Transaction[];
  loading: boolean;
  addItem: (item: Omit<Item, 'id'>) => void;
  updateItem: (id: string, updates: Partial<Omit<Item, 'id'>>) => void;
  deleteItem: (id: string) => void;
  updateStock: (itemId: string, type: 'IN' | 'OUT', quantity: number, note: string) => boolean;
};

const InventoryContext = createContext<InventoryContextType>({
  inventory: [],
  transactions: [],
  loading: true,
  addItem: () => {},
  updateItem: () => {},
  deleteItem: () => {},
  updateStock: () => false,
});

export const useInventory = () => useContext(InventoryContext);

export const InventoryProvider = ({children}: {children: React.ReactNode}) => {
  const [inventory, setInventory] = useState<Item[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [storedItems, storedTx] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEY),
          AsyncStorage.getItem(TRANSACTIONS_KEY),
        ]);
        setInventory(storedItems ? JSON.parse(storedItems) : INITIAL_DATA);
        setTransactions(storedTx ? JSON.parse(storedTx) : []);
      } catch (e) {
        console.error('Failed to load data:', e);
        setInventory(INITIAL_DATA);
        setTransactions([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (loading) {
      return;
    }
    (async () => {
      try {
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(inventory));
      } catch (e) {
        console.error('Failed to save inventory:', e);
      }
    })();
  }, [inventory, loading]);

  useEffect(() => {
    if (loading) {
      return;
    }
    (async () => {
      try {
        await AsyncStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(transactions));
      } catch (e) {
        console.error('Failed to save transactions:', e);
      }
    })();
  }, [transactions, loading]);

  const addItem = (item: Omit<Item, 'id'>) => {
    const newItem: Item = {...item, id: String(Date.now())};
    setInventory(prev => [newItem, ...prev]);
  };

  const updateItem = (id: string, updates: Partial<Omit<Item, 'id'>>) => {
    setInventory(prev =>
      prev.map(i => (i.id === id ? {...i, ...updates} : i)),
    );
  };

  const deleteItem = (id: string) => {
    setInventory(prev => prev.filter(i => i.id !== id));
  };

  const updateStock = (itemId: string, type: 'IN' | 'OUT', quantity: number, note: string): boolean => {
    const item = inventory.find(i => i.id === itemId);
    if (!item) {
      return false;
    }

    const newCount = type === 'IN' ? item.stockCount + quantity : item.stockCount - quantity;
    if (newCount < 0) {
      return false;
    }

    setInventory(prev =>
      prev.map(i => (i.id === itemId ? {...i, stockCount: newCount} : i)),
    );

    const tx: Transaction = {
      id: String(Date.now()) + Math.random().toString(36).slice(2, 6),
      itemId,
      itemName: item.name,
      type,
      quantity,
      note: note.trim(),
      timestamp: Date.now(),
    };
    setTransactions(prev => [tx, ...prev]);

    return true;
  };

  return (
    <InventoryContext.Provider value={{inventory, transactions, loading, addItem, updateItem, deleteItem, updateStock}}>
      {children}
    </InventoryContext.Provider>
  );
};
