'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, getStoredToken, setStoredToken } from '@/lib/api';
import { CartItem, Product, ProductVariant, StoreSetting, User } from '@/types';

const GUEST_CART_KEY = 'veloce_guest_cart';

interface ToastMessage {
  id: number;
  text: string;
  type: 'success' | 'error';
}

interface StoreContextValue {
  user: User | null;
  authLoading: boolean;
  cart: CartItem[];
  cartSubtotal: number;
  cartCount: number;
  wishlistIds: number[];
  wishlistItems: Product[];
  settings: StoreSetting;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  addToCart: (product: Product, quantity?: number, variant?: ProductVariant | null) => Promise<void>;
  updateCartQuantity: (
    productId: number,
    quantity: number,
    variantId?: number | null
  ) => Promise<void>;
  removeFromCart: (productId: number, variantId?: number | null) => Promise<void>;
  clearCart: () => Promise<void>;
  toggleWishlist: (productId: number) => Promise<void>;
  refreshSettings: () => Promise<void>;
  notify: (text: string, type?: 'success' | 'error') => void;
}

const defaultSettings: StoreSetting = {
  id: 1,
  storeName: process.env.NEXT_PUBLIC_APP_NAME ?? 'Veloce Store',
  storeTagline: 'Curated essentials for modern living',
  supportEmail: 'support@velocestore.local',
  currencySymbol: '$',
  taxRatePercent: 8,
  flatShippingFee: 12,
  freeShippingThreshold: 150,
};

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

function isSameCartLine(item: CartItem, productId: number, variantId?: number | null) {
  return item.productId === productId && (item.variantId ?? null) === (variantId ?? null);
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const [wishlistItems, setWishlistItems] = useState<Product[]>([]);
  const [settings, setSettings] = useState<StoreSetting>(defaultSettings);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((text: string, type: 'success' | 'error' = 'success') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const readGuestCart = (): CartItem[] => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(GUEST_CART_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  };

  const writeGuestCart = (items: CartItem[]) => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  };

  const refreshSettings = useCallback(async () => {
    try {
      const data = await apiRequest<{ settings: StoreSetting }>('/settings');
      setSettings(data.settings);
    } catch {
      // keep defaults if backend unreachable
    }
  }, []);

  const loadAuthenticatedState = useCallback(async () => {
    try {
      const guestItems = readGuestCart();
      if (guestItems.length > 0) {
        const synced = await apiRequest<{ items: CartItem[] }>('/cart/sync', {
          method: 'POST',
          body: JSON.stringify({
            items: guestItems.map((i) => ({
              productId: i.productId,
              variantId: i.variantId ?? null,
              quantity: i.quantity,
            })),
          }),
        });
        setCart(synced.items);
        writeGuestCart([]);
      } else {
        const cartData = await apiRequest<{ items: CartItem[] }>('/cart');
        setCart(cartData.items);
      }

      const wishData = await apiRequest<{ items: { productId: number; product: Product }[] }>(
        '/wishlist'
      );
      setWishlistIds(wishData.items.map((w) => w.productId));
      setWishlistItems(wishData.items.map((w) => w.product));
    } catch {
      // ignore
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const token = getStoredToken();
      if (!token) {
        const data = await apiRequest<{ user: User }>('/auth/me');
        setUser(data.user);
        await loadAuthenticatedState();
        return;
      }
      const data = await apiRequest<{ user: User }>('/auth/me');
      setUser(data.user);
      await loadAuthenticatedState();
    } catch {
      setUser(null);
      setStoredToken(null);
      setCart(readGuestCart());
      setWishlistIds([]);
      setWishlistItems([]);
    } finally {
      setAuthLoading(false);
    }
  }, [loadAuthenticatedState]);

  useEffect(() => {
    refreshSettings();
    refreshUser();
  }, [refreshSettings, refreshUser]);

  const login = async (email: string, password: string): Promise<User> => {
    const data = await apiRequest<{ user: User; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(data.token);
    setUser(data.user);
    await loadAuthenticatedState();
    notify(`Welcome back, ${data.user.name}`);
    return data.user;
  };

  const register = async (name: string, email: string, password: string): Promise<User> => {
    const data = await apiRequest<{ user: User; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    setStoredToken(data.token);
    setUser(data.user);
    await loadAuthenticatedState();
    notify('Account created successfully');
    return data.user;
  };

  const logout = async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setStoredToken(null);
    setUser(null);
    setCart([]);
    setWishlistIds([]);
    setWishlistItems([]);
    writeGuestCart([]);
    notify('Signed out');
  };

  const addToCart = async (
    product: Product,
    quantity = 1,
    variant?: ProductVariant | null
  ) => {
    const activeVariants = (product.variants ?? []).filter((v) => v.isActive);
    const chosenVariant = variant ?? (activeVariants.length > 0 ? activeVariants[0] : null);
    const availableStock = chosenVariant ? chosenVariant.stock : product.stock;

    if (availableStock < 1) {
      notify('This option is currently out of stock', 'error');
      return;
    }

    if (user) {
      const data = await apiRequest<{ items: CartItem[] }>('/cart', {
        method: 'POST',
        body: JSON.stringify({
          productId: product.id,
          variantId: chosenVariant?.id ?? null,
          quantity,
        }),
      });
      setCart(data.items);
      notify(
        chosenVariant
          ? `Added ${product.name} (${chosenVariant.name}) to bag`
          : `Added ${product.name} to bag`
      );
      return;
    }

    const lineProduct: Product = chosenVariant
      ? {
          ...product,
          price: chosenVariant.price,
          compareAtPrice: chosenVariant.compareAtPrice ?? null,
          stock: chosenVariant.stock,
          imageUrl: chosenVariant.imageUrl || product.imageUrl,
        }
      : product;

    setCart((prev) => {
      const existing = prev.find((i) => isSameCartLine(i, product.id, chosenVariant?.id));
      const next = existing
        ? prev.map((i) =>
            isSameCartLine(i, product.id, chosenVariant?.id)
              ? {
                  ...i,
                  quantity: Math.min(i.quantity + quantity, availableStock),
                  product: lineProduct,
                }
              : i
          )
        : [
            ...prev,
            {
              productId: product.id,
              variantId: chosenVariant?.id ?? null,
              variant: chosenVariant ?? null,
              quantity: Math.min(quantity, availableStock),
              product: lineProduct,
            },
          ];
      writeGuestCart(next);
      return next;
    });
    notify(
      chosenVariant
        ? `Added ${product.name} (${chosenVariant.name}) to bag`
        : `Added ${product.name} to bag`
    );
  };

  const updateCartQuantity = async (
    productId: number,
    quantity: number,
    variantId?: number | null
  ) => {
    if (user) {
      const data = await apiRequest<{ items: CartItem[] }>(`/cart/${productId}`, {
        method: 'PATCH',
        body: JSON.stringify({ quantity, variantId: variantId ?? null }),
      });
      setCart(data.items);
      return;
    }

    setCart((prev) => {
      const next =
        quantity <= 0
          ? prev.filter((i) => !isSameCartLine(i, productId, variantId))
          : prev.map((i) =>
              isSameCartLine(i, productId, variantId)
                ? { ...i, quantity: Math.min(quantity, Math.max(1, i.product.stock)) }
                : i
            );
      writeGuestCart(next);
      return next;
    });
  };

  const removeFromCart = async (productId: number, variantId?: number | null) => {
    if (user) {
      const qs = variantId ? `?variantId=${variantId}` : '';
      const data = await apiRequest<{ items: CartItem[] }>(`/cart/${productId}${qs}`, {
        method: 'DELETE',
      });
      setCart(data.items);
      notify('Removed from bag');
      return;
    }

    setCart((prev) => {
      const next = prev.filter((i) => !isSameCartLine(i, productId, variantId));
      writeGuestCart(next);
      return next;
    });
    notify('Removed from bag');
  };

  const clearCart = async () => {
    if (user) {
      await apiRequest('/cart', { method: 'DELETE' });
    }
    setCart([]);
    writeGuestCart([]);
  };

  const toggleWishlist = async (productId: number) => {
    if (!user) {
      notify('Please sign in to save items to your wishlist', 'error');
      return;
    }
    const data = await apiRequest<{ saved: boolean; productId: number }>('/wishlist/toggle', {
      method: 'POST',
      body: JSON.stringify({ productId }),
    });
    setWishlistIds((prev) =>
      data.saved ? [...new Set([...prev, productId])] : prev.filter((id) => id !== productId)
    );
    try {
      const wishData = await apiRequest<{ items: { productId: number; product: Product }[] }>(
        '/wishlist'
      );
      setWishlistIds(wishData.items.map((w) => w.productId));
      setWishlistItems(wishData.items.map((w) => w.product));
    } catch {
      // ignore
    }
    notify(data.saved ? 'Saved to wishlist' : 'Removed from wishlist');
  };

  const cartSubtotal = Number(
    cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0).toFixed(2)
  );
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <StoreContext.Provider
      value={{
        user,
        authLoading,
        cart,
        cartSubtotal,
        cartCount,
        wishlistIds,
        wishlistItems,
        settings,
        login,
        register,
        logout,
        refreshUser,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        toggleWishlist,
        refreshSettings,
        notify,
      }}
    >
      {children}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto px-4 py-3 text-sm font-medium shadow-lg border backdrop-blur-sm transition-all ${
              toast.type === 'error'
                ? 'bg-rose-950/95 text-rose-50 border-rose-800'
                : 'bg-brand-600/95 text-white border-brand-700'
            }`}
          >
            {toast.text}
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used within StoreProvider');
  }
  return ctx;
}
