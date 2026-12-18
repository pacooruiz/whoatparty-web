// Web de WhoAtParty: botones de las tiendas y formulario de contacto.
(function () {
  'use strict';

  var config = window.WHOATPARTY;
  var isEnglish = document.documentElement.lang.toLowerCase().indexOf('en') === 0;
  var copy = isEnglish ? {
    captchaLanguage: 'en',
    invalid: 'Check the highlighted fields.',
    captcha: 'Wait a moment while we check that you are not a robot, then press Send again.',
    sending: 'Sending…',
    sent: 'Message sent. We will reply to your email as soon as possible.',
    badRequest: 'Check your details: one or more fields are invalid.',
    forbidden: 'We could not verify that you are not a robot. Please try again.',
    tooMany: 'You have sent several messages in a row. Try again later or email us at ',
    failed: 'We could not send your message. Try again later or email us at ',
    offline: 'We cannot connect to our server. Try again later or email us at ',
    submit: 'Send message'
  } : {
    captchaLanguage: 'es',
    invalid: 'Revisa los campos marcados.',
    captcha: 'Espera un momento a que se compruebe que no eres un robot y vuelve a pulsar Enviar.',
    sending: 'Enviando…',
    sent: 'Mensaje enviado. Te responderemos lo antes posible a tu correo.',
    badRequest: 'Revisa los datos: alguno no es válido.',
    forbidden: 'No hemos podido comprobar que no eres un robot. Inténtalo de nuevo.',
    tooMany: 'Has enviado varios mensajes seguidos. Prueba más tarde o escríbenos a ',
    failed: 'No hemos podido enviar el mensaje. Prueba más tarde o escríbenos a ',
    offline: 'No hay conexión con nuestro servidor. Prueba más tarde o escríbenos a ',
    submit: 'Enviar mensaje'
  };

  document.getElementById('year').textContent = String(new Date().getFullYear());

  // El contacto y lo de los locales estaban antes en la portada: los enlaces antiguos siguen valiendo
  if (!document.getElementById('contacto') && !document.getElementById('contact')) {
    if (location.hash === '#contacto') {
      location.replace(isEnglish ? 'venues.html#contact' : 'locales.html#contacto');
    } else if (location.hash === '#locales') {
      location.replace(isEnglish ? 'venues.html' : 'locales.html');
    }
  }

  // ---------- Tiendas ----------
  // Mientras no haya enlace, el botón no lleva a ningún sitio
  document.querySelectorAll('[data-store]').forEach(function (link) {
    var url = link.dataset.store === 'ios' ? config.appStoreUrl : config.playStoreUrl;
    if (url) {
      link.href = url;
      link.target = '_blank';
    } else {
      link.addEventListener('click', function (event) {
        event.preventDefault();
      });
    }
  });

  // ---------- Formulario ----------
  // Solo está en locales.html
  var form = document.getElementById('contact-form');
  if (!form) {
    return;
  }
  var submit = document.getElementById('f-submit');
  var status = document.getElementById('f-status');
  var message = document.getElementById('f-message');
  var count = document.getElementById('f-count');

  message.addEventListener('input', function () {
    count.textContent = message.value.length + ' / 2000';
  });

  // Al corregir algo, el aviso de error anterior ya no vale
  form.addEventListener('input', function () {
    if (status.classList.contains('form__status--error')) {
      showStatus('', null);
    }
  });

  // ---------- Captcha (Cloudflare Turnstile) ----------
  var captchaToken = '';
  var captchaWidget = null;

  window.whoatpartyCaptchaReady = function () {
    captchaWidget = window.turnstile.render('#captcha', {
      sitekey: config.captchaSiteKey,
      action: 'contact',
      theme: 'dark',
      language: copy.captchaLanguage,
      callback: function (token) {
        captchaToken = token;
      },
      'expired-callback': function () {
        captchaToken = '';
      },
      'error-callback': function () {
        captchaToken = '';
      }
    });
  };

  // Cada token vale una sola vez: después de cada envío se pide otro
  function resetCaptcha() {
    captchaToken = '';
    if (window.turnstile && captchaWidget !== null) {
      window.turnstile.reset(captchaWidget);
    }
  }

  function showStatus(text, kind) {
    status.textContent = text;
    status.className = 'form__status' + (kind ? ' form__status--' + kind : '');
  }

  function fieldValue(name) {
    var element = form.elements[name];
    return element ? element.value.trim() : '';
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    showStatus('', null);

    if (!form.checkValidity()) {
      var invalid = form.querySelector(':invalid');
      form.classList.add('form--checked');
      if (invalid) {
        invalid.focus();
      }
      showStatus(copy.invalid, 'error');
      return;
    }
    if (!captchaToken) {
      showStatus(copy.captcha, 'error');
      return;
    }

    var body = {
      type: 'LOCAL',
      name: fieldValue('name'),
      mail: fieldValue('mail'),
      phone: fieldValue('phone'),
      venue: fieldValue('venue'),
      city: fieldValue('city'),
      message: message.value.trim(),
      consent: form.elements.consent.checked,
      captcha: captchaToken,
      website: form.elements.website.value
    };

    submit.disabled = true;
    submit.textContent = copy.sending;

    fetch(config.apiUrl + '/contact', {
      method: 'POST',
      mode: 'cors',
      credentials: 'omit',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }).then(function (response) {
      if (response.status === 204) {
        form.reset();
        form.classList.remove('form--checked');
        count.textContent = '0 / 2000';
        showStatus(copy.sent, 'ok');
      } else if (response.status === 400) {
        showStatus(copy.badRequest, 'error');
      } else if (response.status === 403) {
        showStatus(copy.forbidden, 'error');
      } else if (response.status === 429) {
        showStatus(copy.tooMany + config.contactMail + '.', 'error');
      } else {
        showStatus(copy.failed + config.contactMail + '.', 'error');
      }
    }).catch(function () {
      showStatus(copy.offline + config.contactMail + '.', 'error');
    }).finally(function () {
      submit.disabled = false;
      submit.textContent = copy.submit;
      resetCaptcha();
    });
  });
})();
