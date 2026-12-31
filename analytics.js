// Google Analytics 4. Loaded only by the public catalogue pages.
(() => {
  const id = 'G-29WKZLG8ZH';
  if (!['flix4day.com','www.flix4day.com'].includes(location.hostname) || window.top !== window ||
      navigator.globalPrivacyControl || navigator.doNotTrack === '1' || window['ga-disable-' + id] || document.getElementById('flix-ga4')) return;
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function(){ window.dataLayer.push(arguments); };
  const gtag = window.gtag;
  const ads = {ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'};
  // EEA, UK and Switzerland require opt-in consent, so they stay cookieless there.
  const optIn = ['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IS','IE','IT','LV','LI','LT','LU','MT','NL','NO','PL','PT','RO','SK','SI','ES','SE','GB','CH'];
  gtag('consent','default',{...ads,analytics_storage:'denied',region:optIn});
  gtag('consent','default',{...ads,analytics_storage:'granted'});
  gtag('js',new Date());
  gtag('config',id,{allow_google_signals:false,allow_ad_personalization_signals:false});
  const script = document.createElement('script');
  script.id = 'flix-ga4'; script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
  document.head.append(script);
})();
