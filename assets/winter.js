// CIP — Winter Escape: header, reveal, CTA mobile, UTM, modulo Web3Forms + evento Lead, consenso cookie.
(() => {
  const WE = window.WE || { ck: {}, msg: {} };
  const LOC = { de: 'de-DE', en: 'en-GB', fr: 'fr-FR' }[WE.lang] || 'en-GB';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // ── Header pieno dopo l'hero ──────────────────────────
  const testa = $('[data-testa]');
  const suScroll = () => testa && testa.classList.toggle('pieno', window.scrollY > window.innerHeight * 0.6);
  addEventListener('scroll', suScroll, { passive: true });
  suScroll();

  // ── Reveal on scroll ─────────────────────────────────
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((voci) => voci.forEach((v) => {
      if (v.isIntersecting) { v.target.classList.add('in'); io.unobserve(v.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    $$('.reveal').forEach((el) => io.observe(el));

    // CTA fissa mobile: visibile dopo l'hero, nascosta quando il modulo è a schermo
    const sticky = $('[data-sticky]'), hero = $('.hero'), modulo = $('#anfrage');
    if (sticky && hero && modulo) {   // solo nella landing (la pagina privacy non li ha)
      let oltreHero = false, suModulo = false;
      const agg = () => sticky.classList.toggle('su', oltreHero && !suModulo);
      new IntersectionObserver(([v]) => { oltreHero = !v.isIntersecting; agg(); }).observe(hero);
      new IntersectionObserver(([v]) => { suModulo = v.isIntersecting; agg(); }).observe(modulo);
    }
  } else {
    document.documentElement.classList.add('no-js');
  }

  // ── Video: partono sempre da soli quando sono a schermo (scelta di Juri, anche con 'riduci movimento':
  //    in quel caso resta un piccolo pulsante pausa nell'angolo). Se il browser blocca l'autoplay compare il play. ──
  const fermo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ETI = { de: ['Video abspielen', 'Video pausieren'], fr: ['Lire la vidéo', 'Mettre la vidéo en pause'] }[WE.lang] || ['Play video', 'Pause video'];
  $$('.vbox').forEach((box) => {
    const v = $('video', box), b = $('.vbox__play', box);
    const stato = () => { const g = !v.paused; box.classList.toggle('gioca', g); b.setAttribute('aria-label', ETI[g ? 1 : 0]); };
    v.addEventListener('play', stato); v.addEventListener('pause', stato);
    b.addEventListener('click', () => { v.preload = 'auto'; v.paused ? v.play().catch(() => {}) : v.pause(); });
    stato();
    if (fermo) { box.classList.add('vbox--rm'); b.hidden = false; }  // parte comunque; resta un piccolo pulsante pausa
    if (!('IntersectionObserver' in window)) { b.hidden = false; return; }
    v.preload = 'auto';
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) v.play().catch(() => { b.hidden = false; }); else v.pause();
    }, { threshold: 0.25 }).observe(v);
  });

  // ── Temperature live: Open-Meteo (gratuito, senza chiave né cookie), aggiornate ogni 10 minuti.
  //    REGOLE legali: nessuna richiesta a Open-Meteo prima di un clic del visitatore (pulsante "data-temp-btn");
  //    la scelta resta in localStorage ("we-meteo") e alle visite successive si carica da sola.
  //    Ordine = ordine delle città nella pagina (coordinate da build.py, per lingua). Se fallisce restano le medie di gennaio.
  const meteo = $('[data-meteo]');
  if (meteo && WE.tmp) {
    const COORD = WE.tmp.temp_coord;
    const url = 'https://api.open-meteo.com/v1/forecast?current=temperature_2m,weather_code,is_day,wind_speed_10m,wind_direction_10m&wind_speed_unit=kmh&timezone=auto'
      + '&latitude=' + COORD.map((c) => c[0]).join(',') + '&longitude=' + COORD.map((c) => c[1]).join(',');
    const T = WE.tmp, num = $$('[data-temp]', meteo);
    const fmt = (x) => String(Math.round(x)).replace('-', '\u2212');
    // Icone a filo (viewBox 24), disegnate per la landing: stroke = colore del testo
    const NUV = 'M7 18h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6.2 9.5 4.25 4.25 0 0 0 7 18z';
    const NUV_ALTA = 'M7 15h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6.2 6.5 4.25 4.25 0 0 0 7 15z';
    const ICO = {
      sole: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
      luna: '<path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.3 6.3 0 0 0 10 10z"/>',
      poco: '<circle cx="8.5" cy="8.5" r="3"/><path d="M8.5 2.5v1.2M2.5 8.5h1.2M4.3 4.3l.8.8M12.7 4.3l-.8.8"/><path d="M9.5 20h8a3.6 3.6 0 0 0 .4-7.17A5.2 5.2 0 0 0 8.7 12.3 3.9 3.9 0 0 0 9.5 20z"/>',
      nuvole: '<path d="' + NUV + '"/>',
      nebbia: '<path d="M4 9h16M6 13h12M4 17h16"/>',
      pioggia: '<path d="' + NUV_ALTA + '"/><path d="M9 18.5l-1 2.5M13 18.5l-1 2.5M17 18.5l-1 2.5"/>',
      neve: '<path d="' + NUV_ALTA + '"/><path d="M9 19.5v.01M13 21v.01M17 19.5v.01" stroke-width="2.4"/>',
      temporale: '<path d="' + NUV_ALTA + '"/><path d="M13 15.5l-2.2 3h3l-2.2 3"/>',
    };
    const FRECCIA = '<path d="M12 4v16M7.5 8.5L12 4l4.5 4.5"/>';
    const svg = (d) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>';
    const cielo = (code, giorno) => {
      if (code === 0) return giorno ? 'sole' : 'luna';
      if (code <= 2) return 'poco';
      if (code === 3) return 'nuvole';
      if (code === 45 || code === 48) return 'nebbia';
      if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'neve';
      if (code >= 95) return 'temporale';
      return 'pioggia';  // pioviggine 51-57, pioggia 61-67, rovesci 80-82
    };
    const righe = $$('.temp__citta', meteo).map((li) => {
      const r = document.createElement('p'); r.className = 'temp__meteo'; li.appendChild(r); r.hidden = true; return r;
    });
    async function aggiorna() {
      try {
        const r = await fetch(url, { cache: 'no-store' });
        if (!r.ok) throw new Error(r.status);
        const d = await r.json();
        const cur = (Array.isArray(d) ? d : [d]).map((x) => x.current);
        const val = cur.map((c) => c.temperature_2m);
        if (val.length !== 4 || val.some((v) => typeof v !== 'number')) throw new Error('dati');
        val.forEach((v, i) => { num[i].textContent = fmt(v); });
        cur.forEach((c, i) => {
          const k = cielo(c.weather_code, c.is_day === 1), v = Math.round(c.wind_speed_10m);
          // la freccia indica dove va il vento (direzione meteo = da dove viene, quindi +180°)
          righe[i].innerHTML = '<span>' + svg(ICO[k]) + T.temp_cielo[k] + '</span>'
            + '<span class="vento" title="' + T.temp_vento + '">'
            + svg(FRECCIA).replace('<svg ', '<svg style="transform:rotate(' + ((c.wind_direction_10m + 180) % 360) + 'deg)" ')
            + v + ' km/h</span>';
          righe[i].hidden = false;
        });
        const casa = (val[0] + val[1] + val[2]) / 3, diff = Math.round(val[3] - casa);
        $('[data-temp-label]').innerHTML = '<span class="temp__punto" aria-hidden="true"></span>' + T.temp_live;
        $('[data-temp-tit]').textContent = diff >= 2 ? T.temp_live_tit.replace('{d}', diff) : T.temp_titolo;
        $('[data-temp-media]').hidden = false;
        const ora = new Date().toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' });
        $('[data-temp-nota]').textContent = T.temp_agg.replace('{h}', ora);
      } catch (e) { /* restano le medie di gennaio già nella pagina */ }
    }
    const attiva = () => {
      const box = $('[data-temp-attiva]'); if (box) box.hidden = true;
      aggiorna();
      setInterval(() => { if (!document.hidden) aggiorna(); }, 10 * 60 * 1000);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) aggiorna(); });
    };
    let giaScelto = false;
    try { giaScelto = localStorage.getItem('we-meteo') === '1'; } catch (e) {}
    if (giaScelto) attiva();
    else {
      const b = $('[data-temp-btn]');
      if (b) b.addEventListener('click', () => { try { localStorage.setItem('we-meteo', '1'); } catch (e) {} attiva(); }, { once: true });
    }
  }

  // ── Calcolatore di percorso: Open-Meteo Geocoding (città) + OSRM (strada). Senza chiavi, dal browser del visitatore.
  const rotta = $('[data-rotta]');
  if (rotta && WE.rt) {
    const R = WE.rt, esito = $('.rotta__esito', rotta), inp = $('input', rotta), btn = $('button', rotta);
    const DEST = [42.807, 10.743];  // Punta Ala (per i km); il link Maps usa l'indirizzo esatto del CIP
    const DEST_MAPS = "Centro Ippico Punta Ala, Via dell'Equitazione, 58043 Punta Ala GR";
    const esc = (x) => String(x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const loc = LOC;
    const durata = (sec) => {
      const m = Math.round(sec / 600) * 10, h = Math.floor(m / 60), r = m % 60;
      return h + ' ' + R.h + (r ? ' ' + r + ' ' + R.min : '');
    };
    const nome = (g) => [g.name, g.admin1, g.country_code].filter(Boolean).join(', ');
    async function calcola(g, altri) {
      esito.innerHTML = '<p class="rotta__msg">' + esc(R.cerco) + '</p>';
      const maps = 'https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=' + g.latitude + ',' + g.longitude
        + '&destination=' + encodeURIComponent(DEST_MAPS);
      let corpo;
      try {
        const r = await fetch('https://router.project-osrm.org/route/v1/driving/' + g.longitude + ',' + g.latitude + ';'
          + DEST[1] + ',' + DEST[0] + '?overview=false');
        const d = await r.json();
        if (!r.ok || d.code !== 'Ok' || !d.routes || !d.routes[0]) throw new Error('osrm');
        const km = d.routes[0].distance / 1000;
        corpo = '<ul class="rotta__dati">'
          + '<li><strong>' + Math.round(km).toLocaleString(loc) + ' km</strong><span>&nbsp;</span></li>'
          + '<li><strong>' + durata(d.routes[0].duration) + '</strong><span>' + esc(R.auto) + '</span></li>'
          + '<li><strong>' + durata(km / 70 * 3600) + '</strong><span>' + esc(R.anh) + '</span></li></ul>';
      } catch (e) {
        corpo = '<p class="rotta__msg">' + esc(R.err) + '</p>';
      }
      esito.innerHTML = '<p class="rotta__tratta">' + esc(nome(g)) + ' → Punta Ala</p>' + corpo
        + '<a class="rotta__maps" href="' + esc(maps) + '" target="_blank" rel="noopener">' + esc(R.maps) + '</a>'
        + (altri.length ? '<div class="rotta__forse"><span>' + esc(R.forse) + '</span>'
          + altri.map((a, i) => '<button type="button" data-alt="' + i + '">' + esc(nome(a)) + '</button>').join('') + '</div>' : '');
      $$('[data-alt]', esito).forEach((b) => b.addEventListener('click', () => {
        const scelto = altri[+b.dataset.alt];
        calcola(scelto, [g, ...altri.filter((x) => x !== scelto)]);
      }));
    }
    rotta.addEventListener('submit', async (e) => {
      e.preventDefault();
      const q = inp.value.trim();
      if (q.length < 2) { inp.focus(); return; }
      btn.disabled = true;
      esito.innerHTML = '<p class="rotta__msg">' + esc(R.cerco) + '</p>';
      try {
        const r = await fetch('https://geocoding-api.open-meteo.com/v1/search?count=5&format=json&language=' + WE.lang
          + '&name=' + encodeURIComponent(q));
        const d = await r.json();
        const ris = (d.results || []).filter((x, i, arr) => arr.findIndex((y) => nome(y) === nome(x)) === i);
        if (!ris.length) esito.innerHTML = '<p class="rotta__msg">' + esc(R.nonc) + '</p>';
        else await calcola(ris[0], ris.slice(1).filter((x) => x.latitude > 34 && x.latitude < 72 && x.longitude > -25 && x.longitude < 45).slice(0, 3));  // alternative solo in Europa
      } catch (err) {
        esito.innerHTML = '<p class="rotta__msg">' + esc(R.err) + '</p>';
      }
      btn.disabled = false;
    });
  }

  // ── WhatsApp, telefono, mail = contatto: evento Meta "Contact" (solo se il Pixel c'è, cioè dopo il consenso) ──
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="https://wa.me/"], a[href^="tel:"], a[href^="mailto:"]');
    if (!a || !window.fbq) return;
    const via = a.href.startsWith('tel:') ? 'Telefono' : a.href.startsWith('mailto:') ? 'Email' : 'WhatsApp';
    fbq('track', 'Contact', { content_name: 'Winter Escape ' + via, content_category: WE.lang });
  });

  // ── UTM: dall'URL → sessione → campi nascosti (serve a leggere i test A/B per richiesta) ──
  const CHIAVI = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  const qs = new URLSearchParams(location.search);
  let utm = {};
  try { utm = JSON.parse(sessionStorage.getItem('we-utm')) || {}; } catch (e) {}
  if (CHIAVI.some((k) => qs.get(k))) {
    utm = Object.fromEntries(CHIAVI.map((k) => [k, qs.get(k) || '']));
    try { sessionStorage.setItem('we-utm', JSON.stringify(utm)); } catch (e) {}
  }
  $$('[data-utm]').forEach((i) => { i.value = utm[i.name] || ''; });

  // ── Modulo ───────────────────────────────────────────
  const form = $('[data-form]');
  if (form) {   // solo nella landing
  const stato = $('.form__stato', form);
  const bottone = $('button[type=submit]', form);
  const M = WE.msg;

  const segnaErrore = (campo) => {
    campo.setAttribute('aria-invalid', 'true');
    const box = campo.closest('.campo');
    if (box && !$('.errore', box)) {
      const e = document.createElement('span');
      e.className = 'errore'; e.id = campo.id ? campo.id + '-err' : '';
      e.textContent = campo.type === 'email' && campo.value ? campo.validationMessage : M.f_obbl;
      box.appendChild(e);
      if (e.id) campo.setAttribute('aria-describedby', e.id);
    }
  };
  form.addEventListener('input', (e) => {
    const c = e.target;
    if (c.getAttribute('aria-invalid') === 'true' && c.checkValidity()) {
      c.removeAttribute('aria-invalid');
      $('.errore', c.closest('.campo'))?.remove();
    }
  });

  // Anti-spam (17/12/2026): chiave fuori dall'HTML, campo trappola, tempo minimo, codice per il filtro Gmail del CIP.
  const W3 = { k: ['4c8a471a1278', 'a294', '483d', 'c303', '02427e21'].reverse().join('-'), cod: 'CIP-K7QM' };
  const inizio = Date.now();
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (form.querySelector('[name=botcheck]')?.checked || Date.now() - inizio < 3000) {
      form.replaceChildren(Object.assign(document.createElement('p'), { textContent: M.f_ok_t })); return;
    }
    const nonValidi = $$('input, select, textarea', form).filter((c) => !c.checkValidity());
    if (nonValidi.length) { nonValidi.forEach(segnaErrore); nonValidi[0].focus(); return; }

    bottone.disabled = true;
    stato.textContent = M.f_invio;
    try {
      const dati = Object.fromEntries(new FormData(form));
      dati.access_key = W3.k; dati.codice_modulo = W3.cod;
      const r = await fetch(form.action, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(dati),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || j.success === false) throw new Error(j.message || r.status);

      if (window.fbq) fbq('track', 'Lead', { content_name: 'Winter Escape', content_category: WE.lang });
      const grazie = document.createElement('div');
      grazie.className = 'form__grazie'; grazie.tabIndex = -1;
      grazie.innerHTML = '<svg class="form__spunta" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="24"/><path d="M17 29l7.5 7.5L39 21"/></svg>'
        + `<h3>${M.f_ok_t}</h3><p>${M.f_ok}</p>`;
      form.replaceChildren(grazie);
      grazie.focus();
    } catch (err) {
      stato.innerHTML = M.f_err;
      bottone.disabled = false;
    }
  });

  }

  // ── Consenso cookie: stessa logica e stessa chiave del sito (js/cookie.js), testi tradotti ──
  const CHIAVE = 'cip-consenso', PIXEL_ID = '2933320600326318', DURATA_GIORNI = 180, C = WE.ck;
  const leggi = () => {
    try {
      const v = JSON.parse(localStorage.getItem(CHIAVE));
      if (v && (Date.now() - new Date(v.data)) / 864e5 < DURATA_GIORNI) return v;
    } catch (e) {}
    return null;
  };
  let pixelCaricato = false;
  function pixel() {
    if (pixelCaricato) return; pixelCaricato = true;
    if (!/(^|\.)centroippicopuntaala\.it$/.test(location.hostname)) return;  // Pixel solo sui domini del CIP (winter. e www.), non in locale
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};
    if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;
    s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
    fbq('init', PIXEL_ID); fbq('track', 'PageView');
  }
  const salva = (marketing) => {
    try { localStorage.setItem(CHIAVE, JSON.stringify({ marketing, data: new Date().toISOString() })); } catch (e) {}
    if (marketing) pixel();
  };

  const banner = document.createElement('div');
  banner.className = 'cookie';
  banner.setAttribute('role', 'dialog');
  banner.setAttribute('aria-label', C.ck_aria);
  banner.innerHTML = `
    <p>${C.ck_testo}</p>
    <div class="cookie__dettaglio" hidden>
      <label><input type="checkbox" checked disabled> ${C.ck_nec}</label>
      <label><input type="checkbox" class="cookie__mkt"> ${C.ck_mkt}</label>
    </div>
    <div class="cookie__azioni">
      <button type="button" class="cookie__btn cookie__btn--link" data-az="preferenze">${C.ck_pref}</button>
      <button type="button" class="cookie__btn cookie__btn--pieno" data-az="rifiuta">${C.ck_rif}</button>
      <button type="button" class="cookie__btn cookie__btn--pieno" data-az="accetta">${C.ck_acc}</button>
    </div>`;
  const apri = () => {
    const c = leggi();
    $('.cookie__mkt', banner).checked = !!(c && c.marketing);
    document.body.appendChild(banner);
    requestAnimationFrame(() => banner.classList.add('aperto'));
  };
  const chiudi = () => { banner.classList.remove('aperto'); setTimeout(() => banner.remove(), 400); };
  banner.addEventListener('click', (e) => {
    const b = e.target.closest('[data-az]');
    if (!b) return;
    const det = $('.cookie__dettaglio', banner);
    if (b.dataset.az === 'preferenze') {
      if (det.hidden) { det.hidden = false; b.textContent = C.ck_salva; return; }
      salva($('.cookie__mkt', banner).checked);
    } else salva(b.dataset.az === 'accetta');
    chiudi();
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-cookie-preferenze]')) { e.preventDefault(); apri(); }
  });
  const c = leggi();
  if (!c) apri(); else if (c.marketing) pixel();
})();
