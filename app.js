// Web de WhoAtParty: botones de las tiendas y formulario de contacto.
(function () {
  'use strict';

  var config = window.WHOATPARTY;

  document.getElementById('year').textContent = String(new Date().getFullYear());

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
  var form = document.getElementById('contact-form');
  var submit = document.getElementById('f-submit');
  var status = document.getElementById('f-status');
  var message = document.getElementById('f-message');
  var count = document.getElementById('f-count');
  var venue = document.getElementById('f-venue');
  var city = document.getElementById('f-city');

  function selectedType() {
    return form.querySelector('input[name="type"]:checked').value;
  }

  // Los campos del local solo se ven (y solo son obligatorios) si eres un local
  function updateType() {
    var isVenue = selectedType() === 'LOCAL';
    form.querySelectorAll('[data-only="LOCAL"]').forEach(function (element) {
      element.hidden = !isVenue;
    });
    venue.required = isVenue;
    city.required = isVenue;
  }
  form.querySelectorAll('input[name="type"]').forEach(function (radio) {
    radio.addEventListener('change', updateType);
  });
  updateType();

  // Los botones "Quiero mi local" dejan elegido el tipo
  document.querySelectorAll('[data-contact-type]').forEach(function (link) {
    link.addEventListener('click', function () {
      var radio = form.querySelector('input[name="type"][value="' + link.dataset.contactType + '"]');
      if (radio) {
        radio.checked = true;
        updateType();
      }
    });
  });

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
      language: 'es',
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
      showStatus('Revisa los campos marcados.', 'error');
      return;
    }
    if (!captchaToken) {
      showStatus('Espera un momento a que se compruebe que no eres un robot y vuelve a pulsar Enviar.', 'error');
      return;
    }

    var type = selectedType();
    var body = {
      type: type,
      name: fieldValue('name'),
      mail: fieldValue('mail'),
      phone: type === 'LOCAL' ? fieldValue('phone') : '',
      venue: type === 'LOCAL' ? fieldValue('venue') : '',
      city: type === 'LOCAL' ? fieldValue('city') : '',
      message: message.value.trim(),
      consent: form.elements.consent.checked,
      captcha: captchaToken,
      website: form.elements.website.value
    };

    submit.disabled = true;
    submit.textContent = 'Enviando…';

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
        updateType();
        count.textContent = '0 / 2000';
        showStatus('Mensaje enviado. Te responderemos lo antes posible a tu correo.', 'ok');
      } else if (response.status === 400) {
        showStatus('Revisa los datos: alguno no es válido.', 'error');
      } else if (response.status === 403) {
        showStatus('No hemos podido comprobar que no eres un robot. Inténtalo de nuevo.', 'error');
      } else if (response.status === 429) {
        showStatus('Has enviado varios mensajes seguidos. Prueba más tarde o escríbenos a ' + config.contactMail + '.', 'error');
      } else {
        showStatus('No hemos podido enviar el mensaje. Prueba más tarde o escríbenos a ' + config.contactMail + '.', 'error');
      }
    }).catch(function () {
      showStatus('No hay conexión con nuestro servidor. Prueba más tarde o escríbenos a ' + config.contactMail + '.', 'error');
    }).finally(function () {
      submit.disabled = false;
      submit.textContent = 'Enviar mensaje';
      resetCaptcha();
    });
  });
})();
