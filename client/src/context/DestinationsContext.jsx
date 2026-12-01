import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { fetchDestinations } from '../services/api';
import { FALLBACK_DESTINATIONS } from '../data/fallbackDestinations';

const DestinationsContext = createContext(null);

export function DestinationsProvider({ children }) {
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isFallback, setIsFallback] = useState(false);
  const [notice, setNotice] = useState('');
  const [initialFetchDone, setInitialFetchDone] = useState(false);

  const loadDestinations = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const data = await fetchDestinations(6000);
      if (Array.isArray(data) && data.length > 0) {
        setDestinations(data);
        setIsFallback(false);
        setNotice('');
      } else {
        setDestinations(FALLBACK_DESTINATIONS);
        setIsFallback(true);
        setNotice('Chưa có dữ liệu từ máy chủ — đang hiển thị bộ sưu tập biên tập mẫu.');
      }
    } catch {
      setDestinations((prev) => (prev.length > 0 ? prev : FALLBACK_DESTINATIONS));
      setIsFallback(true);
      setNotice(
        'Máy chủ đang khởi động hoặc ngoại tuyến — tự động hiển thị lưu trữ biên tập cục bộ.'
      );
    } finally {
      setLoading(false);
      setInitialFetchDone(true);
    }
  }, []);

  useEffect(() => {
    loadDestinations();
  }, [loadDestinations]);

  const getBySlug = useCallback(
    (slug) => destinations.find((item) => item.slug === slug) || null,
    [destinations]
  );

  return (
    <DestinationsContext.Provider
      value={{
        destinations,
        loading,
        initialFetchDone,
        isFallback,
        notice,
        dismissNotice: () => setNotice(''),
        refreshDestinations: () => loadDestinations({ silent: true }),
        getBySlug,
      }}
    >
      {children}
    </DestinationsContext.Provider>
  );
}

export function useDestinations() {
  const ctx = useContext(DestinationsContext);
  if (!ctx) throw new Error('useDestinations phải được sử dụng bên trong DestinationsProvider');
  return ctx;
}
