// Configuración de la web.
(function () {
  var local = location.hostname === 'localhost' || location.hostname === '127.0.0.1';

  window.WHOATPARTY = {
    apiUrl: local ? 'http://localhost:8080' : 'https://api.whoatparty.com',

    // Site key de Cloudflare Turnstile (es pública). En local, la clave de prueba de Cloudflare.
    captchaSiteKey: local ? '1x00000000000000000000AA' : 'PON_AQUI_LA_SITE_KEY_DE_TURNSTILE',

    // Enlaces de las tiendas. Mientras estén vacíos, los botones no llevan a ningún sitio.
    appStoreUrl: '',
    playStoreUrl: '',

    contactMail: 'accounts@whoatparty.com'
  };
})();
