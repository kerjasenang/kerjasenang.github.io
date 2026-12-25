/* Kerja Senang demo bar: one yellow bar on every demo with Back, Home, Other demos and Pre-register.
   Add to a demo page with: <script src="/assets/demo-bar.js" defer></script>
   The demo is worked out from the folder name (/<product>-demo/). A page that defines window.demoReset gets a Reset button. */
(function () {
  var DEMOS = [
    { id: 'ejen-desk', name: 'Ejen Desk', what: 'property agents', msg: 'with made-up listings and customers.' },
    { id: 'kerja-desk', name: 'Kerja Desk', what: 'service companies', msg: 'with a made-up aircond company.' },
    { id: 'sales-desk', name: 'Sales Desk', what: 'car sales advisors', msg: 'with sample data. Try anything, nothing is real.' },
    { id: 'duit-desk', name: 'Duit Desk', what: 'money & business', msg: 'with sample data. Try anything, nothing is real.' },
    { id: 'renewal-quote-bot', name: 'Renewal Quote Bot', what: 'insurance renewals', msg: 'with made-up customers. The bot fills in customer details and drafts the message.' }
  ];
  var m = location.pathname.match(/^\/([a-z-]+)-demo\//);
  var cur = null;
  for (var i = 0; i < DEMOS.length; i++) if (m && DEMOS[i].id === m[1]) cur = DEMOS[i];
  if (!cur) return;
  var productPage = '/products/' + cur.id + '.html';

  // Where to go back to: the site page the visitor came from (kept for reloads), else the product page.
  var key = 'ks-demo-back:' + cur.id, back = null;
  try {
    var r = document.referrer ? new URL(document.referrer) : null;
    if (r && r.origin === location.origin && !/-demo\//.test(r.pathname)) {
      back = r.pathname + r.search + r.hash;
      sessionStorage.setItem(key, back);
    } else back = sessionStorage.getItem(key);
  } catch (e) {}
  if (!back) back = productPage;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function build() {
    if (document.querySelector('.ks-demobar')) return;
    var others = DEMOS.filter(function (d) { return d.id !== cur.id; }).map(function (d) {
      return '<a href="/' + d.id + '-demo/?v=2"><b>' + esc(d.name) + '</b><small>' + esc(d.what) + '</small></a>';
    }).join('');
    var bar = document.createElement('div');
    bar.className = 'ks-demobar';
    bar.setAttribute('role', 'navigation');
    bar.setAttribute('aria-label', 'Demo');
    bar.innerHTML =
      '<div class="kd-row">' +
        '<a class="kd-back" href="' + esc(back) + '">← Back</a>' +
        '<a class="kd-home" href="/">Home</a>' +
        '<details class="kd-more"><summary>Other demos ▾</summary><div class="kd-menu">' + others +
          '<a href="/#products"><b>All our apps</b><small>Kerja Senang home</small></a></div></details>' +
        '<a class="kd-pre" href="/?want=' + encodeURIComponent(cur.name) + '#interest">Pre-register →</a>' +
      '</div>' +
      '<div class="kd-msg">👀 <b>' + esc(cur.name) + ' demo</b> ' + esc(cur.msg) + ' <a href="' + productPage + '">About ' + esc(cur.name) + '</a>' +
        (typeof window.demoReset === 'function' ? ' <button type="button" class="kd-reset">Reset sample data</button>' : '') + '</div>';
    document.body.insertBefore(bar, document.body.firstChild);
    var rb = bar.querySelector('.kd-reset');
    if (rb) rb.addEventListener('click', function () { window.demoReset(); });
    var det = bar.querySelector('.kd-more');
    document.addEventListener('click', function (e) { if (det.open && !det.contains(e.target)) det.open = false; });

    var st = document.createElement('style');
    st.textContent =
      '.ks-demobar{position:relative;z-index:2147483000;background:#F9C74F;color:#14161F;font:600 13px/1.35 Manrope,system-ui,-apple-system,sans-serif;padding:6px 10px;border-bottom:1px solid rgba(0,0,0,.12)}' +
      /* an open pop-up goes on top of the bar, or its close button is covered on phones */
      'body:has(.sheetbg.on,.veil.on,.sheet-bg) .ks-demobar{z-index:1}' +
      '.ks-demobar a{color:#0b3a57;text-decoration:none}' +
      '.ks-demobar .kd-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:center}' +
      '.ks-demobar .kd-row>a,.ks-demobar summary{display:inline-flex;align-items:center;min-height:32px;padding:0 11px;border-radius:9px;background:rgba(255,255,255,.55);border:1px solid rgba(20,22,31,.25);font-family:inherit;font-size:13px;font-weight:800;line-height:1;color:#0b3a57;cursor:pointer;white-space:nowrap}' +
      '.ks-demobar .kd-back{background:#0b3a57;color:#fff;border-color:#0b3a57}' +
      '.ks-demobar .kd-pre{background:#0077B6;color:#fff;border-color:#0077B6}' +
      '.ks-demobar summary{list-style:none;margin:0}.ks-demobar summary::-webkit-details-marker{display:none}.ks-demobar summary::after,.ks-demobar summary::before{content:none!important;display:none!important}' +
      '.ks-demobar .kd-reset{border:1px solid rgba(20,22,31,.35);background:none;border-radius:7px;padding:2px 8px;font:inherit;font-size:12px;color:#14161F;cursor:pointer;margin-left:4px}' +
      '.ks-demobar details{position:relative;margin:0;padding:0;border:0;background:none;box-shadow:none}' +
      '.ks-demobar .kd-menu{position:absolute;left:0;top:calc(100% + 6px);min-width:220px;max-width:calc(100vw - 20px);background:#fff;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.2);padding:6px;display:flex;flex-direction:column;text-align:left}' +
      '.ks-demobar .kd-menu a{display:flex;flex-direction:column;padding:9px 11px;border-radius:8px}' +
      '.ks-demobar .kd-menu a:hover{background:#eef6fb}' +
      '.ks-demobar .kd-menu small{font-weight:500;color:#555;font-size:12px}' +
      '.ks-demobar .kd-msg{text-align:center;margin-top:5px;font-weight:600}' +
      '.ks-demobar .kd-msg a{font-weight:800;text-decoration:underline}' +
      '@media(max-width:520px){.ks-demobar .kd-msg{font-size:12px}.ks-demobar .kd-row>a,.ks-demobar summary,.ks-demobar button{padding:0 9px}}';
    document.head.appendChild(st);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
