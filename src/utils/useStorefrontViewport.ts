import { useEffect, useState } from 'react';

export type StorefrontViewport = 'mobile' | 'desktop';

const MOBILE_MEDIA_QUERY = '(max-width: 767px)';

export function getWindowStorefrontViewport(): StorefrontViewport {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'desktop';
  }
  return window.matchMedia(MOBILE_MEDIA_QUERY).matches ? 'mobile' : 'desktop';
}

export function useStorefrontViewport(
  forcedViewport?: StorefrontViewport
): StorefrontViewport {
  const [windowViewport, setWindowViewport] = useState<StorefrontViewport>(() =>
    forcedViewport ? forcedViewport : getWindowStorefrontViewport()
  );

  useEffect(() => {
    if (forcedViewport) return;
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }

    const mq = window.matchMedia(MOBILE_MEDIA_QUERY);
    const sync = () => {
      setWindowViewport(mq.matches ? 'mobile' : 'desktop');
    };
    sync();

    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', sync);
      return () => mq.removeEventListener('change', sync);
    }

    mq.addListener(sync);
    return () => mq.removeListener(sync);
  }, [forcedViewport]);

  return forcedViewport || windowViewport;
}
