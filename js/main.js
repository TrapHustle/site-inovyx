/* =====================================================================
   INOVYX TECH : scripts partagés
   ===================================================================== */
(function () {
  'use strict';

  /* ---- Splash : court, une seule fois par session ---- */
  (function () {
    var splash = document.getElementById('splash');
    if (!splash) return;
    var fill = document.getElementById('splashFill');
    var DURATION = 800;        // durée du splash (ms)
    try { if (sessionStorage.getItem('inovyx-splash')) { splash.parentNode.removeChild(splash); return; } sessionStorage.setItem('inovyx-splash', '1'); } catch (e) {}

    document.body.style.overflow = 'hidden';   // bloque le scroll pendant le splash

    // la barre se remplit progressivement sur toute la durée
    if (fill) {
      fill.style.transition = 'none';
      fill.style.width = '0%';
      void fill.offsetWidth;                    // force le reflow pour relancer la transition
      fill.style.transition = 'width ' + DURATION + 'ms linear';
      fill.style.width = '100%';
    }

    setTimeout(function () {
      splash.classList.add('hide');
      document.body.style.overflow = '';
      setTimeout(function () { if (splash.parentNode) splash.parentNode.removeChild(splash); }, 700);
    }, DURATION);
  })();

  /* ---- Vidéo YouTube : chargée après le reste de la page ---- */
  (function () {
    var f = document.getElementById('promoVideo');
    if (!f || !f.getAttribute('data-src')) return;
    function go() { f.src = f.getAttribute('data-src'); }
    if (document.readyState === 'complete') setTimeout(go, 300);
    else window.addEventListener('load', function () { setTimeout(go, 300); });
  })();

  /* ---- Thème clair / sombre ---- */
  var root = document.documentElement;
  function applyTheme(t) { root.setAttribute('data-theme', t); }
  var saved = localStorage.getItem('inovyx-theme');
  if (saved) {
    applyTheme(saved);
  } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
    applyTheme('light');
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('.theme-toggle');
    if (!t) return;
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    localStorage.setItem('inovyx-theme', next);
  });

  document.addEventListener('DOMContentLoaded', function () {

    var header = document.querySelector('header');

    /* ---- Header intelligent : caché en haut (vidéo dégagée),
            apparaît quand on remonte, se cache quand on descend ---- */
    if (header) {
      var hasVideoHero = !!document.querySelector('.hero--video');
      var lastY = window.scrollY;
      var ticking = false;
      // État initial : caché au-dessus de la vidéo, visible sur les autres pages
      if (!hasVideoHero) header.classList.add('header--show');
      var updateHeader = function () {
        var y = window.scrollY;
        var navEl = document.getElementById('navMenu');
        if (navEl && navEl.classList.contains('active')) { header.classList.add('header--show'); lastY = y; ticking = false; return; }
        if (y < lastY - 3) {
          // on remonte → le menu apparaît et reste visible (même tout en haut)
          header.classList.add('header--show');
        } else if (y > lastY + 3) {
          // on descend → on cache pour dégager la vidéo / le contenu
          header.classList.remove('header--show');
        }
        lastY = y;
        ticking = false;
      };
      updateHeader();
      window.addEventListener('scroll', function () {
        if (!ticking) { window.requestAnimationFrame(updateHeader); ticking = true; }
      }, { passive: true });
    }

    /* ---- Menu mobile ---- */
    var toggle = document.getElementById('menuToggle');
    var nav = document.getElementById('navMenu');
    if (toggle && nav) {
      toggle.addEventListener('click', function () {
        toggle.classList.toggle('active');
        nav.classList.toggle('active');
        if (nav.classList.contains('active') && header) header.classList.add('header--show');
      });
      nav.querySelectorAll('a[href]').forEach(function (a) {
        a.addEventListener('click', function () {
          if (!a.closest('.dropdown') || a.getAttribute('href') !== '#') {
            toggle.classList.remove('active');
            nav.classList.remove('active');
          }
        });
      });
    }

    /* ---- Dropdowns (clic = mobile / accessibilité) ---- */
    document.querySelectorAll('.dropdown > .nav-link').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        var dd = btn.parentElement;
        var wasOpen = dd.classList.contains('open');
        document.querySelectorAll('.dropdown.open').forEach(function (o) { o.classList.remove('open'); });
        if (!wasOpen) dd.classList.add('open');
      });
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.dropdown')) {
        document.querySelectorAll('.dropdown.open').forEach(function (o) { o.classList.remove('open'); });
      }
    });

    /* ---- Révélation au scroll ---- */
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          var sibs = Array.prototype.indexOf.call(en.target.parentElement.children, en.target);
          en.target.style.transitionDelay = (en.target.dataset.delay || (sibs % 4) * 80) + 'ms';
          en.target.classList.add('in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });

    /* ---- Carrousel "À propos" ---- */
    document.querySelectorAll('.carousel').forEach(function (car) {
      var slides = car.querySelectorAll('.carousel-slide');
      var dotsWrap = car.querySelector('.carousel-dots');
      var i = 0, timer;
      if (!slides.length) return;
      slides.forEach(function (_, idx) {
        if (dotsWrap) {
          var b = document.createElement('button');
          if (idx === 0) b.className = 'active';
          b.addEventListener('click', function () { go(idx); reset(); });
          dotsWrap.appendChild(b);
        }
      });
      var dots = dotsWrap ? dotsWrap.querySelectorAll('button') : [];
      function go(n) {
        slides[i].classList.remove('active');
        if (dots[i]) dots[i].classList.remove('active');
        i = (n + slides.length) % slides.length;
        slides[i].classList.add('active');
        if (dots[i]) dots[i].classList.add('active');
      }
      function reset() { clearInterval(timer); timer = setInterval(function () { go(i + 1); }, 4500); }
      var prev = car.querySelector('.carousel-btn.prev');
      var next = car.querySelector('.carousel-btn.next');
      if (prev) prev.addEventListener('click', function () { go(i - 1); reset(); });
      if (next) next.addEventListener('click', function () { go(i + 1); reset(); });
      reset();
    });

    /* ---- Accordéon FAQ ---- */
    document.querySelectorAll('.faq-q').forEach(function (q) {
      q.addEventListener('click', function () {
        var item = q.parentElement;
        var ans = item.querySelector('.faq-a');
        var open = item.classList.contains('open');
        item.classList.toggle('open');
        q.setAttribute('aria-expanded', open ? 'false' : 'true');
        ans.style.maxHeight = open ? null : ans.scrollHeight + 'px';
      });
    });

    /* ---- Bouton remonter ---- */
    var toTop = document.getElementById('toTop');
    if (toTop) {
      window.addEventListener('scroll', function () {
        toTop.classList.toggle('show', window.scrollY > 600);
      }, { passive: true });
      toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
    }

    /* ---- Année du footer ---- */
    var y = document.getElementById('year');
    if (y) y.textContent = new Date().getFullYear();

    /* ---- "Autre pays" : afficher le champ libre ---- */
    var paysSel = document.getElementById('pays');
    var autrePays = document.getElementById('autrePaysField');
    if (paysSel && autrePays) {
      paysSel.addEventListener('change', function () {
        autrePays.style.display = paysSel.value === 'Autre' ? 'flex' : 'none';
      });
    }

    /* ---- Devis & contact : champs selon l'objet de la demande ---- */
    var objet = document.getElementById('objet');
    if (objet) {
      var majChamps = function () {
        document.querySelectorAll('[data-objet]').forEach(function (f) {
          var visible = f.getAttribute('data-objet').split(' ').indexOf(objet.value) !== -1;
          f.hidden = !visible;
          // un champ masqué ne doit ni bloquer l'envoi ni être transmis
          f.querySelectorAll('input, select, textarea').forEach(function (c) { c.disabled = !visible; });
        });
      };
      objet.addEventListener('change', majChamps);

      /* Pré-remplissage depuis l'adresse : devis.html?objet=partenariat&borne=KIOSK%2024&solution=ChapFlow */
      var params = new URLSearchParams(window.location.search);
      var choisir = function (select, valeur) {
        if (!select || !valeur) return;
        Array.prototype.forEach.call(select.options, function (o) {
          if ((o.value || o.text) === valeur) select.value = o.value || o.text;
        });
      };
      choisir(objet, params.get('objet'));
      choisir(document.getElementById('modele'), params.get('borne'));
      choisir(document.getElementById('solution'), params.get('solution'));
      if ((params.get('borne') || params.get('solution')) && !params.get('objet')) objet.value = 'devis';
      majChamps();
    }

    /* ---- Envoi du formulaire par e-mail (service FormSubmit) ---- */
    var DESTINATAIRE = 'jonathan.kouame@inovyx.net';
    var LIBELLES = {
      OBJET: 'Objet', NOM_AND_PREN_CONT: 'Nom et prénom', entreprise: 'Entreprise', TEL_CONT: 'Téléphone',
      EMAIL_CONT: 'E-mail', PAYS_CONT: 'Pays', 'autre-pays': 'Pays (précisé)', TYPE_BORNE: 'Solution souhaitée',
      MODELE_BORNE: 'Modèle de borne', QTE_BORNE: 'Quantité', TYPE_PARTENARIAT: 'Type de partenariat',
      MESSAGE_COMPLEMENTAIRE: 'Message'
    };
    document.querySelectorAll('form[data-envoi]').forEach(function (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var ok = form.querySelector('.form-success');
        var err = form.querySelector('.form-error');
        var btn = form.querySelector('button[type="submit"]');
        if (err) err.classList.remove('show');
        var data = {};
        new FormData(form).forEach(function (v, k) {
          if (String(v).trim() !== '') data[LIBELLES[k] || k] = v;
        });
        if (objet) data['Objet'] = objet.options[objet.selectedIndex].text;
        data['_subject'] = 'Site INOVYX : ' + (data['Objet'] || 'nouvelle demande');
        data['_replyto'] = data['E-mail'] || '';
        data['_template'] = 'table';
        data['_captcha'] = 'false';
        var libelle = btn ? btn.innerHTML : '';
        if (btn) { btn.disabled = true; btn.textContent = 'Envoi en cours...'; }
        fetch('https://formsubmit.co/ajax/' + DESTINATAIRE, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify(data)
        }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok && j.success !== 'false' && j.success !== false, j: j }; }); })
          .then(function (res) {
            if (!res.ok) throw new Error('envoi refusé');
            if (ok) { ok.classList.add('show'); ok.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
            form.reset();
            if (objet) objet.dispatchEvent(new Event('change'));
          })
          .catch(function () {
            if (err) { err.classList.add('show'); err.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
          })
          .then(function () { if (btn) { btn.disabled = false; btn.innerHTML = libelle; } });
      });
    });
  });
})();
