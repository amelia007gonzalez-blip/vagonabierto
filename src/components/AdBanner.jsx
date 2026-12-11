import { useEffect, useRef, useState } from 'react';

const AD_CLIENT = import.meta.env.VITE_ADSENSE_CLIENT || 'ca-pub-8658194944123749';
const AD_SLOT = import.meta.env.VITE_ADSENSE_SLOT;
const AD_SCRIPT_ID = 'adsense-script';

const AdBanner = () => {
  const hasSlot = Boolean(AD_CLIENT && AD_SLOT);
  const [adFilled, setAdFilled] = useState(false);
  const insRef = useRef(null);

  useEffect(() => {
    if (!AD_CLIENT) return;

    if (!document.getElementById(AD_SCRIPT_ID) && !document.querySelector('script[src*="adsbygoogle.js"]')) {
      const script = document.createElement('script');
      script.id = AD_SCRIPT_ID;
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${AD_CLIENT}`;
      document.head.appendChild(script);
    }

    if (!hasSlot) return;

    const ins = insRef.current;
    if (!ins) return;

    const checkAdStatus = () => {
      const status = ins.getAttribute('data-ad-status');
      if (status === 'unfilled') {
        setAdFilled(false);
        return;
      }
      if (status === 'filled') {
        setAdFilled(true);
        return;
      }
      const iframe = ins.querySelector('iframe');
      if (iframe && iframe.offsetHeight > 0) {
        setAdFilled(true);
      }
    };

    const observer = new MutationObserver(checkAdStatus);
    observer.observe(ins, {
      attributes: true,
      attributeFilter: ['data-ad-status', 'style'],
      childList: true,
      subtree: true,
    });

    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Ignora reintentos duplicados de AdSense en montajes estrictos
    }

    checkAdStatus();

    return () => observer.disconnect();
  }, [hasSlot]);

  if (!hasSlot) return null;

  return (
    <aside
      aria-label="Publicidad"
      aria-hidden={!adFilled}
      className={
        adFilled
          ? 'w-full bg-zinc-950 border-t border-zinc-800/80 px-4 py-3 transition-opacity duration-300 opacity-100'
          : 'w-full max-h-0 overflow-hidden opacity-0 pointer-events-none'
      }
    >
      <div className="container mx-auto max-w-5xl">
        <ins
          ref={insRef}
          className="adsbygoogle block w-full"
          style={{ display: 'block' }}
          data-ad-client={AD_CLIENT}
          data-ad-slot={AD_SLOT}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </div>
    </aside>
  );
};

export default AdBanner;
