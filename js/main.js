/* =====================================================================
   INOVYX TECH : scripts partagés
   ===================================================================== */
(function () {
  'use strict';

  /* ---- Vidéo de fond + écran de chargement ----
     La vidéo YouTube reste invisible (photo à la place) tant que la lecture n'a pas vraiment
     commencé : on ne voit donc jamais le bouton de lecture ni le titre YouTube.
     Si la lecture automatique est refusée (iPhone en économie d'énergie, réseau faible),
     la photo reste affichée. */
  var videoJoue = false, quandVideoJoue = null;

  (function () {
    var f = document.getElementById('promoVideo');
    if (!f || !f.getAttribute('data-src')) return;
    var cadre = f.parentElement, joueur = null;
    var net = navigator.connection || {};
    if (net.saveData || /2g/.test(net.effectiveType || '')) return;   // économie de données : photo seule

    var BOUTONS = 4200;        // YouTube affiche ses boutons environ 3 s à chaque démarrage : on attend qu'ils partent
    var depuis = 0, boucle = false;

    function montrer(oui) { cadre.classList.toggle('joue', oui); }
    function relancer() { try { joueur.mute(); joueur.playVideo(); } catch (e) {} }

    window.onYouTubeIframeAPIReady = function () {
      joueur = new window.YT.Player(f, {
        events: {
          onReady: relancer,
          onStateChange: function (ev) {
            // 1 = lecture, 2 = pause, 0 = fin, 3 = mise en mémoire tampon
            if (ev.data === 1) {
              depuis = Date.now();
              if (!videoJoue) { videoJoue = true; if (quandVideoJoue) quandVideoJoue(); }
              return;
            }
            depuis = 0;
            montrer(false);
            if (ev.data === 0) { try { joueur.seekTo(0); } catch (e) {} }
            if (ev.data === 0 || ev.data === 2) relancer();
          }
        }
      });
      setInterval(function () {
        try {
          if (!depuis || boucle) return;
          var t = joueur.getCurrentTime(), d = joueur.getDuration();
          if (d && d - t < 2) {
            // fin proche : retour à la photo, puis reprise au début, sans l'écran de fin YouTube
            boucle = true;
            montrer(false);
            setTimeout(function () { try { joueur.seekTo(0); } catch (e) {} depuis = Date.now(); boucle = false; }, 950);
          } else if (Date.now() - depuis > BOUTONS) {
            montrer(true);
          }
        } catch (e) {}
      }, 200);
    };
    document.addEventListener('visibilitychange', function () { if (!document.hidden && joueur) relancer(); });

    function charger() {
      var src = f.getAttribute('data-src') + '&enablejsapi=1';
      if (/^http/.test(location.protocol)) src += '&origin=' + encodeURIComponent(location.origin);
      f.src = src;
      var api = document.createElement('script');
      api.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(api);
    }
    // 1re visite : tout de suite, l'écran de chargement l'attend. Ensuite : après le reste de la page.
    var vu = false;
    try { vu = !!sessionStorage.getItem('inovyx-splash'); } catch (e) {}
    if (!vu || document.readyState === 'complete') charger();
    else window.addEventListener('load', function () { setTimeout(charger, 200); });
  })();

  (function () {
    var splash = document.getElementById('splash');
    if (!splash) return;
    var fill = document.getElementById('splashFill');
    var MINI = 2600;        // durée minimale de l'écran de chargement (ms)
    var MAXI = 5000;        // au-delà, on affiche le site même si la vidéo n'est pas prête
    try { if (sessionStorage.getItem('inovyx-splash')) { splash.parentNode.removeChild(splash); return; } sessionStorage.setItem('inovyx-splash', '1'); } catch (e) {}

    document.body.style.overflow = 'hidden';   // bloque le scroll pendant le splash
    var debut = Date.now(), fini = false;

    // la barre avance pendant la durée minimale, puis se termine quand la vidéo est prête
    if (fill) {
      fill.style.transition = 'none';
      fill.style.width = '0%';
      void fill.offsetWidth;                    // force le reflow pour relancer la transition
      fill.style.transition = 'width ' + MINI + 'ms cubic-bezier(0.3, 0.6, 0.5, 1)';
      fill.style.width = '88%';
    }
    function fermer() {
      if (fini) return;
      fini = true;
      if (fill) { fill.style.transition = 'width 250ms ease-out'; fill.style.width = '100%'; }
      setTimeout(function () {
        splash.classList.add('hide');
        document.body.style.overflow = '';
        setTimeout(function () { if (splash.parentNode) splash.parentNode.removeChild(splash); }, 700);
      }, 260);
    }
    quandVideoJoue = function () { setTimeout(fermer, Math.max(0, MINI - (Date.now() - debut))); };
    if (videoJoue) quandVideoJoue();
    setTimeout(fermer, MAXI);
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

    /* ---- Header intelligent : apparaît quand on remonte, se cache quand on descend.
            Ordinateur : caché en haut de l'accueil (vidéo dégagée).
            Mobile et tablette : toujours visible en haut de page, sinon le menu est introuvable. ---- */
    var mobile = window.matchMedia('(max-width: 1080px)');
    var toggle = document.getElementById('menuToggle');
    var nav = document.getElementById('navMenu');
    var menuOuvert = function () { return !!nav && nav.classList.contains('active'); };
    var updateHeader = function () {};
    if (header) {
      var hasVideoHero = !!document.querySelector('.hero--video');
      var lastY = window.scrollY;
      var ticking = false;
      // État initial : caché au-dessus de la vidéo sur ordinateur, visible partout ailleurs
      if (!hasVideoHero || mobile.matches) header.classList.add('header--show');
      updateHeader = function () {
        var y = Math.max(0, window.scrollY);
        var ouvert = menuOuvert();
        header.classList.toggle('header--video', hasVideoHero && mobile.matches && y < 40 && !ouvert);
        if (ouvert || (mobile.matches && y < 40)) {
          header.classList.add('header--show');
        } else if (y < lastY - 3) {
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

    /* ---- Listes déroulantes du menu ---- */
    var ouvrirListe = function (dd, oui) {
      dd.classList.toggle('open', oui);
      var b = dd.querySelector('.nav-link');
      if (b) b.setAttribute('aria-expanded', oui ? 'true' : 'false');
    };

    /* ---- Menu mobile ---- */
    if (toggle && nav) {
      var basculerMenu = function (oui) {
        toggle.classList.toggle('active', oui);
        nav.classList.toggle('active', oui);
        root.classList.toggle('menu-ouvert', oui);
        if (header) header.classList.toggle('menu-actif', oui);
        toggle.setAttribute('aria-expanded', oui ? 'true' : 'false');
        toggle.setAttribute('aria-label', oui ? 'Fermer le menu' : 'Ouvrir le menu');
        // les secteurs sont visibles dès l'ouverture, sans appui supplémentaire
        nav.querySelectorAll('.dropdown').forEach(function (dd) { ouvrirListe(dd, oui); });
        if (oui) nav.scrollTop = 0;
        updateHeader();
      };
      toggle.addEventListener('click', function () { basculerMenu(!menuOuvert()); });
      nav.querySelectorAll('a[href]').forEach(function (a) {
        a.addEventListener('click', function () { if (menuOuvert()) basculerMenu(false); });
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && menuOuvert()) { basculerMenu(false); toggle.focus(); }
      });
      // passage en grand écran (rotation de la tablette) : on referme
      var surChangement = function () { if (menuOuvert()) basculerMenu(false); else updateHeader(); };
      if (mobile.addEventListener) mobile.addEventListener('change', surChangement);
      // retour arrière du navigateur : la page ne doit pas revenir avec le menu ouvert
      window.addEventListener('pageshow', function (e) { if (e.persisted && menuOuvert()) basculerMenu(false); });
    }

    /* ---- Dropdowns (clic = mobile / accessibilité) ---- */
    document.querySelectorAll('.dropdown > .nav-link').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        var dd = btn.parentElement;
        var wasOpen = dd.classList.contains('open');
        document.querySelectorAll('.dropdown.open').forEach(function (o) { ouvrirListe(o, false); });
        if (!wasOpen) ouvrirListe(dd, true);
      });
    });
    document.addEventListener('click', function (e) {
      if (!menuOuvert() && !e.target.closest('.dropdown')) {
        document.querySelectorAll('.dropdown.open').forEach(function (o) { ouvrirListe(o, false); });
      }
    });

    /* ---- Barre d'action mobile (affichée par la feuille de styles sous 700px) ---- */
    (function () {
      var trait = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
      var surDevis = !!document.querySelector('form[data-envoi]');
      var wa = document.querySelector('.whatsapp-float');
      var barre = document.createElement('nav');
      barre.className = 'mbar';
      barre.setAttribute('aria-label', 'Contact rapide');
      barre.innerHTML =
        '<a href="tel:+2252722365913"><svg ' + trait + '><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg>Appeler</a>' +
        '<a class="mbar-wa" href="' + (wa ? wa.href : 'https://wa.me/2250586724763') + '" target="_blank" rel="noopener">' + (wa ? wa.innerHTML : '') + 'WhatsApp</a>' +
        (surDevis
          ? '<a class="mbar-cta" href="mailto:info@inovyx.net"><svg ' + trait + '><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 5L2 7"/></svg>E-mail</a>'
          : '<a class="mbar-cta" href="devis.html"><svg ' + trait + '><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>Devis</a>');
      document.body.appendChild(barre);
      document.body.classList.add('avec-mbar');
      // la barre s'efface pendant la saisie (clavier ouvert)
      var champ = function (e) { return e.target.matches && e.target.matches('input, textarea, select'); };
      document.addEventListener('focusin', function (e) { if (champ(e)) document.body.classList.add('saisie'); });
      document.addEventListener('focusout', function (e) { if (champ(e)) document.body.classList.remove('saisie'); });
    })();

    /* ---- Révélation au scroll ---- */
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          var sibs = Array.prototype.indexOf.call(en.target.parentElement.children, en.target);
          en.target.style.transitionDelay = (en.target.dataset.delay || (sibs % 4) * 80) + 'ms';
          en.target.classList.add('in');
          en.target.classList.remove('attente');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0, rootMargin: '0px 0px -6% 0px' });
    // Seul ce qui est plus bas que l'écran est masqué en attendant : si le script ne se charge pas
    // (réseau coupé), tout le contenu reste visible.
    document.querySelectorAll('.reveal').forEach(function (el) {
      if (el.getBoundingClientRect().top < window.innerHeight) { el.classList.add('in'); return; }
      el.classList.add('attente');
      io.observe(el);
    });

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
          b.setAttribute('aria-label', 'Photo ' + (idx + 1));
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
      // balayage du doigt
      var x0 = null;
      car.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
      car.addEventListener('touchend', function (e) {
        if (x0 === null) return;
        var dx = e.changedTouches[0].clientX - x0;
        x0 = null;
        if (Math.abs(dx) > 40) { go(dx < 0 ? i + 1 : i - 1); reset(); }
      }, { passive: true });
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
