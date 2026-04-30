import React, { createContext, useContext, useState, useCallback } from 'react';

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState({
    restaurantId: null,
    restaurantName: '',
    items: [],
  });

  const addItem = useCallback((item, restaurantId, restaurantName) => {
    setCart((prev) => {
      // Prevent mixing restaurants
      if (prev.restaurantId && prev.restaurantId !== restaurantId) {
        const ok = window.confirm(
          `Your cart has items from ${prev.restaurantName}. Starting a new cart from ${restaurantName}?`
        );
        if (!ok) return prev;
        return {
          restaurantId,
          restaurantName,
          items: [{ ...item, quantity: 1 }],
        };
      }

      const existingIdx = prev.items.findIndex((i) => i._id === item._id);
      if (existingIdx > -1) {
        const updated = [...prev.items];
        updated[existingIdx] = { ...updated[existingIdx], quantity: updated[existingIdx].quantity + 1 };
        return { ...prev, items: updated };
      }

      return {
        restaurantId: restaurantId || prev.restaurantId,
        restaurantName: restaurantName || prev.restaurantName,
        items: [...prev.items, { ...item, quantity: 1 }],
      };
    });
  }, []);

  const removeItem = useCallback((itemId) => {
    setCart((prev) => {
      const updated = prev.items.filter((i) => i._id !== itemId);
      return { ...prev, items: updated, restaurantId: updated.length ? prev.restaurantId : null };
    });
  }, []);

  const updateQty = useCallback((itemId, qty) => {
    if (qty < 1) return removeItem(itemId);
    setCart((prev) => ({
      ...prev,
      items: prev.items.map((i) => i._id === itemId ? { ...i, quantity: qty } : i),
    }));
  }, [removeItem]);

  const clearCart = useCallback(() => {
    setCart({ restaurantId: null, restaurantName: '', items: [] });
  }, []);

  const totalItems = cart.items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = cart.items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  return (
    <CartContext.Provider value={{ cart, addItem, removeItem, updateQty, clearCart, totalItems, subtotal }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};
