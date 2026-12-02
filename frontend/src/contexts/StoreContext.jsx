import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { storeService } from '../services/storeService';
import { assetUrl } from '../services/api';

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [store, setStore] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const response = await storeService.getPublic();
      setStore(response.data);
    } catch {
      setStore(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const storeName = store?.store_name || 'Bromike Kitchen';
  const logoUrl = store?.logo_image ? assetUrl(store.logo_image) : null;

  return (
    <StoreContext.Provider value={{ store, loading, refresh, storeName, logoUrl }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const context = useContext(StoreContext);

  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }

  return context;
}