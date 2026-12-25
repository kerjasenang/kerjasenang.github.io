/* Kerja Senang visitor counting (Google Analytics 4).
   Counts page views plus a few clicks that tell us which messages work:
   demo opens, pre-register sends, WhatsApp/email taps, job picks and language switches.
   No names, phone numbers or form text are ever sent. */
(function () {
  var ID = 'G-ZTBEYERYYP';
  if (/^(localhost|127\.)/.test(location.hostname)) return;
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
  document.head.appendChild(s);
  window.dataLayer = window.dataLayer || [];
  function gtag() { dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('js', new Date());
  gtag('config', ID);

  var lang = (document.documentElement.lang || 'en').slice(0, 2);
  function send(name, p) { p = p || {}; p.page_lang = lang; gtag('event', name, p); }
  function txt(el) { return (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60); }
  function picked() { var r = document.querySelector('[name=app]:checked'); return r ? r.value : ''; }

  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('a,button') : null;
    if (!t) return;
    if (t.getAttribute('role') === 'tab') { send('job_pick', { job: t.id.replace('t-', '') }); return; }
    var h = t.getAttribute('href') || '';
    if (t.id === 'send') { send('generate_lead', { method: 'preregister_whatsapp', app: picked() }); return; }
    var demo = h.match(/\/?([a-z-]+)-demo\//);
    if (demo) { send('demo_open', { demo: demo[1], link_text: txt(t) }); return; }
    if (/wa\.me\//.test(h)) { send('whatsapp_click', { link_text: txt(t) }); return; }
    if (/^mailto:/.test(h)) { send('email_click', { link_text: txt(t) }); return; }
    if (t.hasAttribute('data-lang')) { send('language_switch', { to: t.getAttribute('data-lang') }); return; }
    if (/#interest/.test(h)) { send('preregister_open', { app: t.getAttribute('data-pick') || decodeURIComponent((h.match(/want=([^&#]+)/) || [])[1] || '') }); }
  }, true);
})();
