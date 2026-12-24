(() => {
    const storageKey = 'disc-tools-consent-v4';
    let consent;
    try { consent = JSON.parse(localStorage.getItem(storageKey)); } catch { consent = null; }
    const style = document.createElement('style');
    style.textContent = '.dt-consent{position:fixed;left:16px;bottom:16px;z-index:9999;max-width:380px;background:#12151d;color:#e8ebf2;border:1px solid rgba(255,255,255,.14);border-radius:14px;padding:18px;font:14px/1.5 system-ui,sans-serif;box-shadow:0 18px 50px rgba(0,0,0,.5)}.dt-consent h2{font-size:16px;margin:0 0 8px}.dt-consent p{margin:0 0 14px;color:#a6b0c5}.dt-consent-actions{display:flex;gap:8px;flex-wrap:wrap}.dt-consent button{background:#232936;color:#fff;border:1px solid rgba(255,255,255,.16);border-radius:9px;padding:8px 13px;cursor:pointer;font:inherit}.dt-consent button[data-consent="all"]{background:#5865f2;border-color:#5865f2}.dt-consent a{color:#a6b0c5;display:inline-block;margin-top:12px}.dt-consent-options[hidden]{display:none}.dt-consent-options{margin-top:12px;display:flex;flex-direction:column;gap:8px;align-items:flex-start}.dt-cookie-settings{background:none;border:0;padding:0;color:#a6b0c5;cursor:pointer;font:inherit;font-size:14px}';
    document.head.append(style);
    const panel = document.createElement('aside');
    panel.className = 'dt-consent';
    panel.setAttribute('aria-labelledby', 'dt-consent-title');
    panel.hidden = !!consent;
    panel.innerHTML = '<h2 id="dt-consent-title">Cookies &amp; advertising</h2>' +
        '<p>Essential storage keeps this site working. With your permission, Google AdSense can show ads. Premium members do not see ads.</p>' +
        '<div class="dt-consent-actions"><button type="button" data-consent="all">Accept all</button><button type="button" data-consent="essential">Only essentials</button><button type="button" data-consent="select" aria-expanded="false">Select</button></div>' +
        '<div class="dt-consent-options" hidden><label><input type="checkbox" checked disabled> Essential storage (always active)</label><label><input type="checkbox" data-ad-consent> Google AdSense advertising</label><button type="button" data-consent="save">Save selection</button></div>' +
        '<a href="https://disc-tools.de/legal/privacy-policy/">Privacy policy</a>';
    document.body.append(panel);
    const settings = document.createElement('button');
    settings.className = 'dt-cookie-settings';
    settings.type = 'button';
    settings.textContent = 'Cookie settings';
    settings.addEventListener('click', () => { panel.hidden = false; });
    (document.querySelector('.ufooter-brand') || document.querySelector('footer') || document.body).append(settings);
    const options = panel.querySelector('.dt-consent-options');
    const adToggle = panel.querySelector('[data-ad-consent]');
    const slots = [...document.querySelectorAll('.ad-slot')];
    let adsLoaded = false;
    let adStatus = null;
    async function isNonPremium() {
        if (adStatus !== null) return adStatus;
        try {
            const authResponse = await fetch('https://disc-tools.de/api/auth/me', { credentials: 'include', cache: 'no-store' });
            if (!authResponse.ok) return (adStatus = true);
            const auth = await authResponse.json();
            if (!auth?.user?.id) return (adStatus = true);
            const statusResponse = await fetch('https://disc-tools.de/api/premium/status/' + encodeURIComponent(auth.user.id), { credentials: 'include', cache: 'no-store' });
            if (!statusResponse.ok) return (adStatus = false);
            adStatus = (await statusResponse.json()).premium !== true;
            return adStatus;
        } catch { return (adStatus = false); }
    }
    async function startAds() {
        if (!consent?.advertising || !slots.length || adsLoaded || !(await isNonPremium())) return;
        adsLoaded = true;
        const script = document.createElement('script');
        script.async = true;
        script.crossOrigin = 'anonymous';
        script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6223306610300371';
        script.addEventListener('load', () => {
            if (!consent?.advertising) return;
            for (const slot of slots) {
                slot.hidden = false;
                try { (window.adsbygoogle = window.adsbygoogle || []).push({}); }
                catch { slot.hidden = true; }
            }
        }, { once: true });
        document.head.append(script);
    }
    function save(nextConsent) {
        const revoke = adsLoaded && !nextConsent.advertising;
        consent = { essential: true, advertising: nextConsent.advertising };
        try { localStorage.setItem(storageKey, JSON.stringify(consent)); } catch {}
        panel.hidden = true;
        if (revoke) { location.reload(); return; }
        void startAds();
    }
    panel.addEventListener('click', event => {
        const button = event.target.closest('[data-consent]');
        if (!button) return;
        if (button.dataset.consent === 'select') {
            options.hidden = !options.hidden;
            button.setAttribute('aria-expanded', String(!options.hidden));
            adToggle.checked = consent?.advertising === true;
        } else if (button.dataset.consent === 'save') {
            save({ advertising: adToggle.checked });
        } else {
            save({ advertising: button.dataset.consent === 'all' });
        }
    });
    slots.forEach(slot => { slot.hidden = true; });
    void startAds();
})();
