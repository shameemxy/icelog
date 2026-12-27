import { useEffect, useRef } from 'react';

const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

export default function Turnstile({ siteKey, onToken }) {
  const box = useRef(null);

  useEffect(() => {
    let widget;
    let script = document.querySelector(`script[src="${SCRIPT}"]`);
    if (!script) {
      script = document.createElement('script');
      script.src = SCRIPT;
      script.async = true;
      document.head.appendChild(script);
    }
    const render = () => {
      widget = window.turnstile.render(box.current, {
        sitekey: siteKey,
        theme: 'dark',
        callback: onToken,
        'expired-callback': () => onToken(''),
      });
    };
    if (window.turnstile) render();
    else script.addEventListener('load', render);

    return () => {
      script.removeEventListener('load', render);
      if (widget) window.turnstile.remove(widget);
    };
  }, [siteKey, onToken]);

  return <div ref={box} className="flex min-h-[65px] justify-center" />;
}
