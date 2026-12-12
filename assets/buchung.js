'use strict';
(() => {
  const one = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const flow = one('#booking-flow');
  const form = one('#buchung');
  const value = name => form.elements.namedItem(name).value.trim();
  const panels = all('.panel', form);
  const steps = all('.steps button', flow);
  const next = one('#next');
  const prev = one('#prev');
  const send = one('#send');
  const destination = one('#ziel');
  const price = one('#price');
  const doc = one('#perso');
  const blocks = one('#blocks');
  const comment = one('textarea', form);
  const err = one('#error');
  const review = all('.review p');
  const provider = 'https://www.dw-formmailer.de/';
  const source = one('.form-options a');
  const originalAction = form.action;
  const canvas = one('#signature');
  const context = canvas.getContext('2d');
  const captcha = one('#captcha-img');
  const code = one('[name="captcha_code_number"]');
  const status = one('#captcha-info');
  const audio = new Audio();
  const money = new Intl.NumberFormat('de-DE', {style:'currency',currency:'EUR'});
  let current = 0, contact = '', sending = false, signed = false, pointer = null, codeReady = false;

  const departure = one('#departure');
  const cover = one('.booking-cover picture');
  const dateLine = one('#journey-dates');
  const datePanel = one('.new-departure');
  const ticketDate = one('#out-date');
  const berlin = new Intl.DateTimeFormat('sv-SE', {timeZone:'Europe/Berlin'});
  let currentTrip, luggageOnly;
  const priceFormat = new Intl.NumberFormat('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2});
  const priceHint = one('#price-help');
  function suggestPrice(option, changedTrip) {
    const luggage = value('solo_paar') === 'GEPÄCK ZUSATZ';
    if (!changedTrip && luggage === luggageOnly) return;
    luggageOnly = luggage;
    price.value = !luggage && option.dataset.price ? priceFormat.format(Number(option.dataset.price)) : '';
  }

  function travelDate(option) {
    if (!option?.dataset.start) return '';
    if (option.dataset.start >= berlin.format(new Date())) return option.dataset.dates;
    return departure.value ? departure.value.split('-').reverse().join('.') : '';
  }
  function updateTrip(option) {
    suggestPrice(option, currentTrip !== option);
    if (currentTrip !== option) {
      if (currentTrip) {
        departure.value = '';
        one('[name=gutscheinNr]').value = '';
      }
      currentTrip = option;
      const motif = option.dataset.picture || 'krabi';
      const img = one('img',cover);
      const path = 'assets/hero/' + motif;
      if (img.getAttribute('src') !== path + '.webp') {
        one('source',cover).srcset = path + '-mobil.webp';
        img.className = 'sub-photo panorama ' + motif;
        img.src = path + '.webp';
      }
    }
    const {start, country, dates} = option.dataset;
    const today = berlin.format(new Date());
    const expired = !!start && start < today;
    const tomorrow = new Date(today + 'T00:00:00Z');
    tomorrow.setUTCDate(tomorrow.getUTCDate()+1);
    departure.min = tomorrow.toISOString().slice(0,10);
    departure.disabled = !expired;
    departure.required = expired;
    datePanel.hidden = !expired;
    dateLine.hidden = !start || expired;
    one('span',dateLine).textContent = dates || '';
    if (expired) {
      one('#ask-date').href = 'kontakt.html?thema=' + encodeURIComponent(country) + '&termin=neu#anfrage';
      one('#ask-date').textContent = 'Neuen Termin für ' + country + ' anfragen';
    }
    ticketDate.hidden = !start;
    one('dt',ticketDate).textContent = expired ? 'Reisebeginn' : 'Zeitraum';
    one('dd',ticketDate).textContent = travelDate(option) || 'Noch offen';
    const hint = luggageOnly ? 'Trage nur den vereinbarten Aufpreis für das Zusatzgepäck ein.' :
      !option.dataset.price ? 'Trage den Preis ein, den dir der Club bestätigt hat.' :
      expired ? 'Preis der früheren Reise. Bitte prüfe den Preis für den neuen Termin beim Club und passe ihn bei Bedarf an.' :
      option.dataset.route === 'kroatien' ? 'Ab 1.399 € pro Person. Je nach Kabine gelten 1.399 €, 1.499 € oder 1.599 €. Bitte passe den Preis an deine Kabine an.' :
      'Frühbucherpreis pro Person. Bitte bestätige den aktuellen Preis mit dem Club und passe ihn bei Bedarf an.';
    if (priceHint.textContent !== hint) priceHint.textContent = hint;
    priceHint.classList.toggle('old-rate',expired && !luggageOnly);
  }
  // Den individuell vereinbarten Termin zusammen mit der Reise übermitteln.
  form.addEventListener('formdata', e => {
    if (!departure.disabled && departure.value && departure.validity.valid) {
      e.formData.set('reise_auswahl', destination.value + ' - ' + travelDate(destination.selectedOptions[0]));
    }
  });

  function parsePrice() {
    // Deutsche Schreibweise mit Tausenderpunkt oder einfacher Dezimalpunkt.
    let amount = price.value.trim().replace(/\s*€$/, '').replace(/\s/g, '');
    if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(amount)) amount = amount.replace(/\./g, '');
    if (!/^\d{1,9}([,.]\d{1,2})?$/.test(amount)) return NaN;
    return Number(amount.replace(',', '.'));
  }
  function updateSummary() {
    const option = destination.selectedOptions[0] || destination.options[0];
    updateTrip(option);
    const kind = one('[name="solo_paar"]:checked');
    const amount = parsePrice();
    one('#out-trip').textContent = destination.value ? option.text : 'Noch offen';
    one('#out-kind').textContent = kind ? kind.parentElement.textContent.trim() : 'Noch offen';
    one('#out-price').textContent = amount > 0 ? money.format(amount) : '–';
    one('#pair-note').hidden = kind !== all('[name="solo_paar"]')[1];
    one('#coupon-note').hidden = !value('gutscheinNr');
    one('.counter').textContent = comment.value.length + ' / 2500';
    contact = option?.dataset.contact || '';
    one('#travel-fields').hidden = !!contact;
    one('.form-buttons').hidden = !!contact;
    one('.booking-side').hidden = !!contact;
    one('#print-form').hidden = !!contact;
    const hint = one('#contact-option');
    hint.hidden = !contact;
    if (contact) {
      const group = contact === 'group';
      one('h3',hint).textContent = group ? 'Zur WhatsApp-Gruppe' : 'Unverbindlich anfragen';
      one('p',hint).textContent = group ?
        'Bitte den Club per WhatsApp um Aufnahme in die Gruppe. Dafür brauchst du keine Reise zu buchen.' :
        'Schicke dem Club deine Frage ohne Unterschrift oder Ausweisdaten. Es entsteht keine Buchung.';
      const link = one('a',hint);
      link.textContent = group ? 'WhatsApp öffnen' : 'Zum Kontaktformular';
      link.href = group ? 'https://wa.me/4916099281662?text=' + encodeURIComponent('Hallo ADRC-Team, ich möchte gerne in die WhatsApp-Gruppe aufgenommen werden.') : 'kontakt.html#anfrage';
    }
  }
  function showReview() {
    const parts = ['#out-trip','#out-kind','#out-price'].map(id => one(id).textContent);
    if (!ticketDate.hidden) parts.splice(1,0,one('dd',ticketDate).textContent);
    review[0].textContent = parts.join(' · ') + (value('gutscheinNr') ? '\nGutscheincode: ' + value('gutscheinNr') : '');
    const lines = [
      value('vorname') + ' ' + value('name') + ' · ' + all('.date-row input').map(f => f.value).join('.'),
      all('[name="Straße_Nr"]').map(f => f.value.trim()).join(' ') + ', ' + value('PLZ') + ' ' + value('Ort') + ', ' + value('Land'),
      value('email') + ' · ' + value('telefon') + (one('[name="whatsapp"]').checked ? ' · WhatsApp' : '')
    ];
    if (value('partner')) lines.push('Mitreise: ' + value('partner'));
    if (value('kommentar')) lines.push(value('kommentar'));
    review[1].textContent = lines.join('\n');
    const files = all('.files input').filter(f => f.files.length).map(f => f.labels[0].firstChild.textContent.trim());
    review[2].textContent = doc.selectedOptions[0].text + '\n' + files.join(' · ');
  }
  function idFields() {
    const lengths = [[],[11,7,7,1],[10,7,8,1],[10,7,8,4,1]][doc.selectedIndex] || [];
    blocks.replaceChildren();
    one('#id-parts').hidden = !lengths.length;
    lengths.forEach((amount,i) => {
      const label = document.createElement('label');
      label.textContent = (i === lengths.length - 1) ? 'Prüfziffer' : 'Block ' + (i + 1);
      const input = document.createElement('input');
      input.name = 'perso_Nr';
      input.type = 'text';
      input.autocomplete = 'off';
      input.spellcheck = false;
      input.autocapitalize = 'characters';
      input.required = true;
      input.maxLength = amount;
      input.placeholder = amount + ' Zeichen';
      input.addEventListener('input', () => { input.value = input.value.toUpperCase(); });
      label.append(input);
      blocks.append(label);
    });
  }

  function clearSignature() {
    context.fillStyle = '#fff';
    context.fillRect(0,0,canvas.width,canvas.height);
    signed = false;
    pointer = null;
    form.elements.page_signature.value = '';
  }
  function xy(event) {
    const rect = canvas.getBoundingClientRect();
    return [(event.clientX - rect.left) * canvas.width / rect.width,
            (event.clientY - rect.top) * canvas.height / rect.height];
  }
  canvas.addEventListener('pointerdown', e => {
    if (sending || pointer !== null || e.button !== 0) return;
    pointer = e.pointerId;
    canvas.setPointerCapture(pointer);
    context.strokeStyle = '#102537';
    context.lineWidth = 4;
    context.lineJoin = context.lineCap = 'round';
    context.beginPath();
    context.moveTo(...xy(e));
  });
  canvas.addEventListener('pointermove', e => {
    if (pointer !== e.pointerId) return;
    context.lineTo(...xy(e));
    context.stroke();
    if (!signed) clearErrors();
    signed = true;
  });
  canvas.addEventListener('lostpointercapture', () => { pointer = null; });
  one('#clear-sign').addEventListener('click', () => { clearSignature(); clearErrors(); });

  // Erst zum Abschluss eine Verbindung zum externen Formulardienst herstellen.
  function reload() {
    codeReady = false;
    code.value = '';
    audio.pause();
    status.textContent = 'Sicherheitscode wird geladen …';
    captcha.src = provider + 'image.php?ds=17&bg=FFE224&z=' + Date.now();
  }
  captcha.addEventListener('load', () => {
    codeReady = true;
    status.textContent = '';
  });
  captcha.addEventListener('error', () => {
    codeReady = false;
    status.textContent = 'Code nicht geladen. Bitte lade ihn erneut oder öffne das ';
    const link = source.cloneNode(false);
    link.textContent = 'Originalformular';
    status.append(link,'.');
  });
  one('#reload-code').addEventListener('click', () => { clearErrors(); reload(); });
  one('#play-code').addEventListener('click', async () => {
    if (!codeReady) { reload(); return; }
    audio.src = provider + 'image.php?ds=mp3&language=de&hsh=' + Date.now();
    try { await audio.play(); status.textContent = ''; }
    catch { status.textContent = 'Die Audioversion ist nicht verfügbar. Bitte versuche es erneut.'; }
  });

  function clearErrors() {
    all('[aria-invalid]',form).forEach(f => {
      f.removeAttribute('aria-invalid');
      f.removeAttribute('aria-errormessage');
    });
    err.hidden = true;
    err.textContent = '';
  }
  function error(field, text) {
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-errormessage', 'error');
    const group = field.closest('.participants, .double, .captcha, #blocks, .pick, label') || field;
    const row = group.closest('.double, .participants, #blocks') || group;
    row.after(err);
    err.hidden = false;
    err.textContent = text;
    field.focus({preventScroll:true});
    field.scrollIntoView({block:'center',behavior:'instant'});
    return false;
  }
  function checkStep(n) {
    clearErrors();
    if (n === 0) {
      if (!destination.value || contact) return error(destination,'Bitte wähle deine Reise aus.');
      updateTrip(destination.selectedOptions[0]);
      if (!departure.disabled && (!departure.validity.valid || departure.value < departure.min))
        return error(departure,'Bitte wähle den mit dem Club vereinbarten Reisebeginn in der Zukunft.');
      if (!value('solo_paar')) return error(one('[name="solo_paar"]'),'Bitte wähle deine Anmeldung aus.');
      if (!(parsePrice() > 0)) return error(price,'Bitte trage den bestätigten Preis ein, zum Beispiel 1.250,00.');
    }
    const names = {vorname:'deinen Vornamen',name:'deinen Nachnamen',PLZ:'deine Postleitzahl',Ort:'deinen Wohnort',
      telefon:'deine Mobilnummer',email:'deine E-Mail-Adresse',absender_mail_wiederholt:'deine E-Mail-Adresse erneut',
      absender_geburtstag:'dein vollständiges Geburtsdatum',Straße_Nr:'Straße und Hausnummer',Land:'dein Land'};
    if (n === 1) {
      for (const f of all('[required]',panels[n])) {
        if (!f.value.trim()) return error(f,'Bitte gib ' + names[f.name] + ' ein.');
        if (f.type === 'email' && !f.validity.valid) return error(f,'Bitte prüfe die E-Mail-Adresse.');
      }
      const [d,m,y] = all('.date-row input');
      const date = new Date(+y.value,+m.value-1,+d.value);
      if (!/^\d{4}$/.test(y.value) || +y.value < 1000 || date.getFullYear() !== +y.value ||
          date.getMonth() !== +m.value-1 || date.getDate() !== +d.value || date > new Date())
        return error(d,'Bitte gib ein gültiges Geburtsdatum ein.');
      if (value('email') !== value('absender_mail_wiederholt'))
        return error(one('[name="absender_mail_wiederholt"]'),'Die E-Mail-Adressen stimmen nicht überein.');
      if (value('telefon').replace(/\D/g,'').length < 5 || !/^[+\d\s().\/-]+$/.test(value('telefon')))
        return error(one('[name="telefon"]'),'Bitte prüfe deine Mobilnummer.');
      for (const f of [d,m]) f.value = f.value.padStart(2,'0');
    }
    if (n === 2) {
      if (!doc.value) return error(doc,'Bitte wähle deine Ausweisversion.');
      for (const f of all('input',blocks)) {
        if (!/^[A-Z0-9]+$/i.test(f.value) || f.value.length !== f.maxLength)
          return error(f,'Prüfe den markierten Block. Er muss ' + f.maxLength + ' Zeichen enthalten.');
      }
      for (const f of all('.files input')) {
        const file = f.files[0];
        if (!file && f.required) return error(f,'Bitte wähle die Datei für die ' + f.labels[0].firstChild.textContent.trim() + ' aus.');
        if (file && (!file.size || file.size >= 5 * 1024 * 1024)) return error(f,'Die Datei muss kleiner als 5 MB sein und darf nicht leer sein.');
        if (file && !/\.(jpe?g|png|pdf)$/i.test(file.name)) return error(f,'Bitte wähle eine JPG-, PNG- oder PDF-Datei.');
      }
    }
    if (n === 3) {
      const payment = one('[name="zahlung_"]');
      if (!payment.checked) return error(payment,'Bitte bestätige die Zahlungsart.');
      const open = one('.terms input:not(:checked)');
      if (open) return error(open,'Bitte lies und bestätige die markierte Erklärung, um zu buchen.');
      if (!signed) return error(canvas,'Bitte unterschreibe im Feld.');
      if (!codeReady) return error(code,'Bitte lade den Sicherheitscode neu oder nutze das Originalformular.');
      if (!code.value.trim()) return error(code,'Bitte gib den Sicherheitscode ein.');
    }
    return true;
  }
  function display(index, focus = true) {
    clearErrors();
    current = index;
    panels.forEach((panel,n) => {
      panel.hidden = n !== index;
      steps[n].disabled = n > index;
      steps[n].parentElement.classList.toggle('done',n < index);
      if (n === index) steps[n].setAttribute('aria-current','step');
      else steps[n].removeAttribute('aria-current');
    });
    prev.hidden = !index;
    next.hidden = index === 3;
    send.hidden = index !== 3;
    if (index === 3) {
      showReview();
      if (!captcha.hasAttribute('src')) reload();
    } else {
      audio.pause();
    }
    if (focus) {
      one('h2',panels[index]).focus({preventScroll:true});
      flow.scrollIntoView({block:'start',behavior:'instant'});
    }
  }
  function advance() {
    if (current >= 3 || contact || sending || !checkStep(current)) return;
    if (current === 0) price.value = parsePrice().toFixed(2).replace('.',',');
    updateSummary();
    display(current+1);
  }
  function edited() {
    clearErrors();
    if (current < 3) {
      if (signed) clearSignature();
      all('.terms input').forEach(f => { f.checked = false; });
      review.forEach(p => {p.textContent = '';});
      code.value = '';
    }
    updateSummary();
  }
  form.addEventListener('input',edited);
  form.addEventListener('change',event => {
    if (event.target === doc) idFields();
    edited();
  });
  steps.forEach((button,n) => button.addEventListener('click', () => { if (!sending && n < current) display(n); }));
  all('[data-edit]').forEach(button => button.addEventListener('click', () => display(+button.dataset.edit)));
  prev.addEventListener('click', () => { if (!sending && current) display(current-1); });
  next.addEventListener('click', advance);
  form.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT' && !e.isComposing) {
      e.preventDefault();
      if (current < 3) advance();
    }
  });
  one('#print-form').addEventListener('click', () => window.print());
  one('#reset-form').addEventListener('click', () => {
    if (sending || !window.confirm('Alle Eingaben, ausgewählten Dateien und die Unterschrift löschen?')) return;
    form.reset();
    currentTrip = null;
    review.forEach(p => {p.textContent = '';});
    idFields();
    clearSignature();
    captcha.removeAttribute('src');
    codeReady = false;
    updateSummary();
    display(0);
  });

  // Nur der ausdrückliche Klick im letzten Schritt sendet das Originalformat an DWFormmailer.
  form.addEventListener('submit', event => {
    if (sending || current !== 3 || contact || event.submitter !== send) {
      event.preventDefault();
      return;
    }
    for (let n=0; n<4; n++) {
      if (!checkStep(n)) {
        event.preventDefault();
        if (current !== n) { display(n); checkStep(n); }
        return;
      }
    }
    if (value('absender_cx_name')) {event.preventDefault();return;}
    form.elements.page_signature.value = canvas.toDataURL('image/png');
    const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2,'0')).join('');
    form.action = originalAction + '?dwsessionid=' + id;
    sending = true;
    send.disabled = true;
    const info = one('#send-info');
    info.textContent = 'Deine Buchung wird an DWFormmailer übertragen. Bitte warte auf die Antwort des Anbieters.';
    info.hidden = false;
    setTimeout(unlock,60000);
  });
  function unlock() {
    sending = false;
    send.disabled = false;
    one('#send-info').hidden = true;
    form.action = originalAction;
  }
  window.addEventListener('pageshow', event => {
    if (event.persisted || sending) {
      unlock();
      if (current === 3) reload();
    }
    updateSummary();
  });
  const route = new URLSearchParams(location.search).get('reise');
  const selected = [...destination.options].find(opt => opt.dataset.route === route);
  if (selected) {
    selected.defaultSelected = true;
    selected.selected = true;
  }
  clearSignature();
  idFields();
  updateSummary();
  display(0,false);
  flow.hidden = false;
})();
