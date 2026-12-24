'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { SAMPLE_COUPONS } from '@/data/products';
import { calculateShipping } from '@/lib/utils/format';
import type { CartItem, Coupon, Product } from '@/types/ecommerce';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
}

interface StoreContextValue {
  cart: CartItem[];
  wishlist: string[];
  coupon: Coupon | null;
  cartDrawerOpen: boolean;
  toasts: ToastMessage[];
  cartCount: number;
  subtotal: number;
  shippingFee: number;
  discountAmount: number;
  finalTotal: number;
  setCartDrawerOpen: (open: boolean) => void;
  addToCart: (product: Product, size: string, quantity?: number) => void;
  removeFromCart: (productId: string, size: string) => void;
  updateQuantity: (productId: string, size: string, quantity: number) => void;
  updateSize: (productId: string, oldSize: string, newSize: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string, productName?: string) => void;
  isWishlisted: (productId: string) => boolean;
  applyCoupon: (code: string) => { ok: boolean; message: string };
  removeCoupon: () => void;
  pushToast: (title: string, description?: string) => void;
  dismissToast: (id: string) => void;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const CART_KEY = 'lumisole_cart_v1';
const WISHLIST_KEY = 'lumisole_wishlist_v1';
const COUPON_KEY = 'lumisole_coupon_v1';

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const rawCart = localStorage.getItem(CART_KEY);
      const rawWish = localStorage.getItem(WISHLIST_KEY);
      const rawCoupon = localStorage.getItem(COUPON_KEY);
      if (rawCart) setCart(JSON.parse(rawCart) as CartItem[]);
      if (rawWish) setWishlist(JSON.parse(rawWish) as string[]);
      if (rawCoupon) setCoupon(JSON.parse(rawCoupon) as Coupon);
    } catch {
      // ignore localStorage errors
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore
    }
  }, [wishlist, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      if (coupon) {
        localStorage.setItem(COUPON_KEY, JSON.stringify(coupon));
      } else {
        localStorage.removeItem(COUPON_KEY);
      }
    } catch {
      // ignore
    }
  }, [coupon, hydrated]);

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const pushToast = (title: string, description?: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, title, description }]);
    setTimeout(() => dismissToast(id), 3600);
  };

  const addToCart = (product: Product, size: string, quantity = 1) => {
    const variant = product.variants.find((v) => v.size === size);
    const maxStock = variant?.stock ?? 5;
    if (maxStock <= 0) {
      pushToast('Size unavailable', `${product.name} (${size}) is currently out of stock.`);
      return;
    }

    setCart((prev) => {
      const idx = prev.findIndex(
        (item) => item.productId === product.id && item.size === size
      );
      if (idx > -1) {
        const next = [...prev];
        const updatedQty = Math.min(next[idx].quantity + quantity, maxStock);
        next[idx] = { ...next[idx], quantity: updatedQty, maxStock };
        return next;
      }

      return [
        ...prev,
        {
          productId: product.id,
          slug: product.slug,
          name: product.name,
          category: product.category,
          image: product.images[0],
          color: product.color,
          size,
          price: product.price,
          originalPrice: product.originalPrice,
          quantity: Math.min(quantity, maxStock),
          maxStock,
        },
      ];
    });

    pushToast('Added to Shopping Bag', `${product.name} · ${size}`);
    setCartDrawerOpen(true);
  };

  const removeFromCart = (productId: string, size: string) => {
    setCart((prev) =>
      prev.filter((item) => !(item.productId === productId && item.size === size))
    );
  };

  const updateQuantity = (productId: string, size: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId, size);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.productId === productId && item.size === size
          ? { ...item, quantity: Math.min(quantity, item.maxStock) }
          : item
      )
    );
  };

  const updateSize = (productId: string, oldSize: string, newSize: string) => {
    if (oldSize === newSize) return;
    setCart((prev) => {
      const existingNew = prev.find(
        (i) => i.productId === productId && i.size === newSize
      );
      const target = prev.find(
        (i) => i.productId === productId && i.size === oldSize
      );
      if (!target) return prev;

      if (existingNew) {
        return prev
          .filter((i) => !(i.productId === productId && i.size === oldSize))
          .map((i) =>
            i.productId === productId && i.size === newSize
              ? { ...i, quantity: Math.min(i.quantity + target.quantity, i.maxStock) }
              : i
          );
      }

      return prev.map((i) =>
        i.productId === productId && i.size === oldSize
          ? { ...i, size: newSize }
          : i
      );
    });
  };

  const clearCart = () => {
    setCart([]);
    setCoupon(null);
  };

  const toggleWishlist = (productId: string, productName?: string) => {
    setWishlist((prev) => {
      const exists = prev.includes(productId);
      const next = exists
        ? prev.filter((id) => id !== productId)
        : [...prev, productId];
      pushToast(
        exists ? 'Removed from Wishlist' : 'Saved to Wishlist',
        productName
      );
      return next;
    });
  };

  const isWishlisted = (productId: string) => wishlist.includes(productId);

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );

  const shippingFee = useMemo(() => calculateShipping(subtotal), [subtotal]);

  const discountAmount = useMemo(() => {
    if (!coupon || subtotal < coupon.minOrderAmount) return 0;
    if (coupon.discountType === 'percentage') {
      return Math.round((subtotal * coupon.discountValue) / 100);
    }
    return Math.min(coupon.discountValue, subtotal);
  }, [coupon, subtotal]);

  const finalTotal = Math.max(0, subtotal + shippingFee - discountAmount);
  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const applyCoupon = (code: string) => {
    const normalized = code.trim().toUpperCase();
    const found = SAMPLE_COUPONS.find((c) => c.code === normalized);
    if (!found) {
      return { ok: false, message: 'Invalid coupon code. Try LUMISOLE10.' };
    }
    if (subtotal < found.minOrderAmount) {
      return {
        ok: false,
        message: `Minimum order of ₹${found.minOrderAmount.toLocaleString('en-IN')} required for ${found.code}.`,
      };
    }
    setCoupon(found);
    pushToast('Coupon Applied', found.description);
    return { ok: true, message: found.description };
  };

  const removeCoupon = () => setCoupon(null);

  return (
    <StoreContext.Provider
      value={{
        cart,
        wishlist,
        coupon,
        cartDrawerOpen,
        toasts,
        cartCount,
        subtotal,
        shippingFee,
        discountAmount,
        finalTotal,
        setCartDrawerOpen,
        addToCart,
        removeFromCart,
        updateQuantity,
        updateSize,
        clearCart,
        toggleWishlist,
        isWishlisted,
        applyCoupon,
        removeCoupon,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return ctx;
}
