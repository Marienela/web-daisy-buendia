/* Daisy Buendía · interacciones del sitio */
(function () {
  'use strict';

  var WA_NUMBER = '570000000000';
  var WA_MESSAGE = 'Hola Daisy, vi tu página web y estoy interesado(a) en tus servicios. Tengo un negocio de: ';

  function waLink(text) {
    return 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(text);
  }

  // 1. Botones de WhatsApp
  document.querySelectorAll('[data-wa]').forEach(function (a) {
    a.setAttribute('href', waLink(WA_MESSAGE));
    a.setAttribute('target', '_blank');
    a.setAttribute('rel', 'noopener');
  });

  // 2. Pestañas Meta / Google / TikTok
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab'));
  var budget = document.getElementById('min-budget');
  function selectTab(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      var panel = document.getElementById(t.getAttribute('aria-controls'));
      if (panel) panel.hidden = !on;
    });
    if (budget && tab.dataset.budget) budget.textContent = tab.dataset.budget;
    if (focus) tab.focus();
  }
  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { selectTab(tab); });
    tab.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') selectTab(tabs[(i + 1) % tabs.length], true);
      if (e.key === 'ArrowLeft') selectTab(tabs[(i - 1 + tabs.length) % tabs.length], true);
    });
  });

  // 3. Números que suben al llegar a Resultados
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var counters = document.querySelectorAll('[data-count]');
  function fmt(n, d) { return n.toFixed(d).replace('.', ','); }
  function animate(el) {
    var end = parseFloat(el.dataset.count);
    var dec = parseInt(el.dataset.decimals || '0', 10);
    var suf = el.dataset.suffix || '';
    var t0 = null, dur = 1800;
    function step(ts) {
      if (!t0) t0 = ts;
      var x = Math.min(1, (ts - t0) / dur);
      var eased = 1 - Math.pow(1 - x, 3);
      el.textContent = fmt(end * eased, dec) + suf;
      if (x < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if (!reduce && 'IntersectionObserver' in window && counters.length) {
    counters.forEach(function (el) {
      el.textContent = fmt(0, parseInt(el.dataset.decimals || '0', 10)) + (el.dataset.suffix || '');
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { animate(en.target); io.unobserve(en.target); }
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { io.observe(el); });
  }

  // 4. Videos: se reproducen solos (sin sonido) cuando están en pantalla
  var videos = document.querySelectorAll('.ad video');
  if ('IntersectionObserver' in window) {
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var v = en.target;
        if (en.isIntersecting) {
          v.muted = true;
          var p = v.play(); if (p && p.catch) p.catch(function () {});
        } else if (!v.paused) {
          v.pause();
        }
      });
    }, { threshold: 0.4 });
    videos.forEach(function (v) { if (!reduce) vio.observe(v); });
  }

  // 5. Formulario de diagnóstico: se envía al correo de Daisy (FormSubmit)
  var FORM_ENDPOINT = 'https://formsubmit.co/ajax/correo@ejemplo.com';
  var form = document.getElementById('form-diagnostico');
  var status = document.getElementById('form-status');
  function say(color, text, link) {
    status.hidden = false;
    status.style.color = color;
    status.innerHTML = '';
    status.appendChild(document.createTextNode(text));
    if (link) {
      var a = document.createElement('a');
      a.href = link; a.target = '_blank'; a.rel = 'noopener';
      a.textContent = 'escríbeme por WhatsApp';
      a.style.fontWeight = '800'; a.style.color = '#15161A';
      status.appendChild(a);
      status.appendChild(document.createTextNode('.'));
    }
  }
  if (form) {
    var btn = form.querySelector('button[type="submit"]');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var nombre = form.nombre.value.trim();
      var correo = form.correo.value.trim();
      var tel = form.whatsapp.value.trim();
      if (!nombre) { say('#B3261E', 'Por favor escribe tu nombre.'); form.nombre.focus(); return; }
      if (!correo && !tel) { say('#B3261E', 'Déjame tu correo o tu WhatsApp para poder responderte.'); form.correo.focus(); return; }
      if (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) { say('#B3261E', 'Revisa tu correo, parece que tiene un error.'); form.correo.focus(); return; }

      var payload = {
        _subject: 'Nuevo diagnóstico desde la web: ' + nombre,
        _template: 'table',
        _captcha: 'false',
        Nombre: nombre,
        Correo: correo || '(no indicó)',
        WhatsApp: tel || '(no indicó)',
        Servicio: form.servicio.value,
        Negocio: form.mensaje.value.trim() || '(sin detalle)',
        Origen: 'Formulario de la página web'
      };
      if (correo) payload._replyto = correo;

      btn.disabled = true;
      var label = btn.textContent;
      btn.textContent = 'Enviando…';
      fetch(FORM_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload)
      })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
        .then(function (res) {
          if (!res.ok || (res.d && String(res.d.success) === 'false')) throw new Error('fail');
          say('#1E6B47', '¡Gracias, ' + nombre + '! Recibí tu mensaje y te respondo en menos de 24 horas hábiles.');
          form.reset();
        })
        .catch(function () {
          say('#B3261E', 'No se pudo enviar el formulario. Intenta de nuevo o ', waLink(WA_MESSAGE));
        })
        .then(function () { btn.disabled = false; btn.textContent = label; });
    });
  }

  // 6. Año del pie de página
  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();
