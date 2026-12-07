/* BEN CARRILLO — idiomas de la home.
   Principales: English, Español, Kaqchikel, العربية. Después, los que Dios mande.
   Para agregar uno: copiar un bloque y traducir. Lo que falte se toma de `fallback` (o de inglés). */
(() => {
  const LANGS = [
    { code: 'en', name: 'English', main: true, t: {
      ticker: 'HIJO DE JAH OUT NOW 🛒 NEW SONG SOON 🛒 MERCH 🛒 JOIN THE MAILING LIST 🛒 HECHO EN GUATEMALA 🛒',
      merch: 'MERCH', music: 'MUSIC', mailing: 'MAILING LIST', tour: 'TOUR',
      newSong: 'NEW SONG', soon: 'COMING SOON', play: 'Play',
      intro: 'New music, shows and drops. Straight to you.',
      email: 'Email', location: 'Location', phone: 'Phone number', join: 'Join',
      checkEmail: 'Check your email.', preview: 'Preview only — not connected yet. Nothing was saved.',
      sending: 'Sending…', done: 'You’re in. Maltiox!', failed: 'Something failed. Try again.',
      discord: 'join the discord', lang: 'Language', random: 'Surprise me', reset: 'Reset to original',
      phoneInvalid: 'Check the phone number and the country code.', searchCountry: 'Search country or code…',
      privacy: 'Privacy', privacyNote: 'This site uses anonymous analytics.',
      consent: 'By joining you agree to receive emails and texts from Ben Carrillo. Unsubscribe anytime.', checkLocation: 'Write your city and country.', fillAll: 'Fill in all the fields.', shake: 'shake it', rearrange: 'put it back together yourself'
    }},
    { code: 'es', name: 'Español', main: true, t: {
      ticker: 'HIJO DE JAH YA SALIÓ 🛒 CANCIÓN NUEVA MUY PRONTO 🛒 MERCH 🛒 UNITE A LA LISTA DE CORREO 🛒 HECHO EN GUATEMALA 🛒',
      merch: 'MERCH', music: 'MÚSICA', mailing: 'LISTA DE CORREO', tour: 'GIRA',
      newSong: 'CANCIÓN NUEVA', soon: 'MUY PRONTO', play: 'Escuchar',
      intro: 'Música nueva, shows y lanzamientos. Directo a vos.',
      email: 'Correo', location: 'Ubicación', phone: 'Teléfono', join: 'Unirme',
      checkEmail: 'Revisá tu correo.', preview: 'Solo vista previa: todavía no está conectado. No se guardó nada.',
      sending: 'Enviando…', done: '¡Ya estás adentro! Maltiox.', failed: 'Algo falló. Intentá de nuevo.',
      discord: 'entrá al discord', lang: 'Idioma', random: 'Sorprendeme', reset: 'Restablecer original',
      phoneInvalid: 'Revisá el número y el código del país.', searchCountry: 'Buscá tu país o código…',
      privacy: 'Privacidad', privacyNote: 'Este sitio usa analíticas anónimas.',
      consent: 'Al unirte aceptás recibir correos y mensajes de Ben Carrillo. Podés darte de baja cuando quieras.', checkLocation: 'Escribí tu ciudad y país.', fillAll: 'Llená todos los campos.', shake: 'agítalo', rearrange: 'reordénalo tú mismo'
    }},
    // Kaqchikel: solo palabras documentadas (ver docs/FUENTES.md); el resto queda en español hasta revisión.
    { code: 'cak', name: 'Kaqchikel', main: true, fallback: 'es', t: {
      music: 'Q’OJOM', play: 'Ak’axanïk', email: 'Taqoya’l', lang: 'Ch’ab’äl'
    }},
    { code: 'ar', name: 'العربية', main: true, dir: 'rtl', t: {
      ticker: 'HIJO DE JAH متوفر الآن 🛒 أغنية جديدة قريبًا 🛒 المنتجات 🛒 اشترك في القائمة البريدية 🛒 صُنع في غواتيمالا 🛒',
      merch: 'المنتجات', music: 'الموسيقى', mailing: 'القائمة البريدية', tour: 'الجولات',
      newSong: 'أغنية جديدة', soon: 'قريبًا', play: 'تشغيل',
      intro: 'موسيقى جديدة وحفلات وإصدارات. مباشرة إليك.',
      email: 'البريد الإلكتروني', location: 'الموقع', phone: 'رقم الهاتف', join: 'اشترك',
      checkEmail: 'تحقق من بريدك الإلكتروني.', preview: 'معاينة فقط: لم يتم حفظ أي شيء.',
      sending: 'جارٍ الإرسال…', done: 'أنت معنا. شكرًا!', failed: 'حدث خطأ. حاول مرة أخرى.',
      discord: 'انضم إلى ديسكورد', lang: 'اللغة', random: 'فاجئني', reset: 'استعادة الأصل',
      phoneInvalid: 'تحقق من رقم الهاتف ورمز الدولة.', searchCountry: 'ابحث عن بلدك أو الرمز…',
      privacy: 'الخصوصية', privacyNote: 'يستخدم هذا الموقع تحليلات مجهولة الهوية.',
      consent: 'بالانضمام توافق على تلقي رسائل بريد إلكتروني ورسائل نصية من بن كاريو. يمكنك إلغاء الاشتراك في أي وقت.', checkLocation: 'اكتب مدينتك وبلدك.', fillAll: 'املأ جميع الحقول.', shake: 'هزّه'
    }},

    /* ---------- los raros ---------- */
    { code: 'chapin', name: 'Chapín', t: {
      ticker: 'HIJO DE JAH YA SALIÓ, ¡AHUEVO! 🛒 ROLA NUEVA YA MERO 🛒 TRAPOS 🛒 METETE AL CHISME POR CORREO 🛒 PURO CHAPÍN 🛒',
      merch: 'TRAPOS', music: 'ROLAS', mailing: 'EL CHISME POR CORREO', tour: 'LA CAMIONETA',
      newSong: 'ROLA NUEVA', soon: 'YA MERO', play: 'Dale',
      intro: 'Rolas nuevas, toquines y chismes. Directo a vos, mano.',
      email: 'Tu correo, vos', location: '¿De dónde sos?', phone: 'Tu cel', join: '¡Simón, me apunto!',
      checkEmail: 'Ese correo está chafa, revisalo.', preview: 'Todavía es de mentiras: no se guardó nada, chavo.',
      sending: 'Mandándolo…', done: '¡Ya estás adentro! Maltiox.', failed: 'Se arruinó algo. Intentale otra vez.',
      discord: 'metete al discord', lang: 'Idioma chapín', random: 'Sorprendeme, vos', reset: 'Dejalo como estaba', shake: 'agitalo', rearrange: 'reordenalo vos mismo'
    }},
    { code: 'la', name: 'Latina', t: {
      ticker: 'HIJO DE JAH NUNC EDITUM 🛒 NOVUM CARMEN MOX 🛒 MERCES 🛒 EPISTULIS NOSTRIS ADIUNGERE 🛒 FACTUM IN GUATEMALA 🛒',
      merch: 'MERCES', music: 'MUSICA', mailing: 'EPISTULAE', tour: 'ITER',
      newSong: 'NOVUM CARMEN', soon: 'MOX VENIET', play: 'Audi',
      intro: 'Nova musica, spectacula et nuntia. Recta ad te.',
      email: 'Inscriptio electronica', location: 'Locus', phone: 'Numerus telephonicus', join: 'Adiunge',
      checkEmail: 'Inscriptionem inspice.', preview: 'Exemplum tantum: nihil servatum est.',
      sending: 'Mittitur…', done: 'Intus es. Gratias!', failed: 'Aliquid erravit. Iterum tempta.',
      discord: 'Discord intra', lang: 'Lingua', random: 'Me oblecta'
    }},
    { code: 'tok', name: 'toki pona', t: {
      ticker: 'HIJO DE JAH LI LON 🛒 KALAMA MUSI SIN LI KAMA 🛒 IJO ESUN 🛒 O KAMA LON KULUPU LIPU 🛒 TAN MA GUATEMALA 🛒',
      merch: 'IJO ESUN', music: 'KALAMA MUSI', mailing: 'KULUPU LIPU', tour: 'TAWA MUSI',
      newSong: 'KALAMA MUSI SIN', soon: 'TENPO KAMA', play: 'o kute',
      intro: 'kalama musi sin en musi en sona sin. tawa sina.',
      email: 'nimi lipu', location: 'ma', phone: 'nanpa toki', join: 'o kama',
      checkEmail: 'o lukin e nimi lipu sina.', preview: 'ni li lukin taso. ala li awen.',
      sending: 'mi pana…', done: 'sina lon. pona!', failed: 'ike li kama. o pali sin.',
      discord: 'o kama tawa Discord', lang: 'toki', random: 'ijo nasa'
    }},
    { code: 'eo', name: 'Esperanto', t: {
      ticker: 'HIJO DE JAH NUN ELIRIS 🛒 NOVA KANTO BALDAŬ 🛒 VAROJ 🛒 ALIĜU AL LA RETPOŜTA LISTO 🛒 FARITA EN GVATEMALO 🛒',
      merch: 'VAROJ', music: 'MUZIKO', mailing: 'RETPOŜTA LISTO', tour: 'TURNEO',
      newSong: 'NOVA KANTO', soon: 'BALDAŬ', play: 'Ludi',
      intro: 'Nova muziko, koncertoj kaj novaĵoj. Rekte al vi.',
      email: 'Retpoŝto', location: 'Loko', phone: 'Telefonnumero', join: 'Aliĝi',
      checkEmail: 'Kontrolu vian retpoŝton.', preview: 'Nur antaŭvido: nenio estis konservita.',
      sending: 'Sendante…', done: 'Vi aliĝis. Dankon!', failed: 'Io fiaskis. Provu denove.',
      discord: 'aliĝu al la Discord', lang: 'Lingvo', random: 'Surprizu min'
    }},
    { code: 'is', name: 'Íslenska', t: {
      ticker: 'HIJO DE JAH ER KOMIN ÚT 🛒 NÝTT LAG BRÁÐUM 🛒 VARNINGUR 🛒 SKRÁÐU ÞIG Á PÓSTLISTANN 🛒 GERT Í GVATEMALA 🛒',
      merch: 'VARNINGUR', music: 'TÓNLIST', mailing: 'PÓSTLISTI', tour: 'TÓNLEIKAFERÐ',
      newSong: 'NÝTT LAG', soon: 'KEMUR BRÁÐUM', play: 'Spila',
      intro: 'Ný tónlist, tónleikar og fréttir. Beint til þín.',
      email: 'Netfang', location: 'Staðsetning', phone: 'Símanúmer', join: 'Skrá mig',
      checkEmail: 'Athugaðu netfangið.', preview: 'Aðeins sýnishorn: ekkert var vistað.',
      sending: 'Sendi…', done: 'Þú ert með. Takk!', failed: 'Eitthvað fór úrskeiðis. Reyndu aftur.',
      discord: 'vertu með á Discord', lang: 'Tungumál', random: 'Komdu mér á óvart'
    }},
    { code: 'eu', name: 'Euskara', t: {
      ticker: 'HIJO DE JAH KALEAN 🛒 ABESTI BERRIA LASTER 🛒 DENDA 🛒 BATU POSTA ZERRENDARA 🛒 GUATEMALAN EGINA 🛒',
      merch: 'DENDA', music: 'MUSIKA', mailing: 'POSTA ZERRENDA', tour: 'BIRA',
      newSong: 'ABESTI BERRIA', soon: 'LASTER', play: 'Entzun',
      intro: 'Musika berria, kontzertuak eta berriak. Zuzenean zuri.',
      email: 'Posta elektronikoa', location: 'Kokapena', phone: 'Telefono zenbakia', join: 'Batu',
      checkEmail: 'Egiaztatu zure posta.', preview: 'Aurrebista besterik ez: ez da ezer gorde.',
      sending: 'Bidaltzen…', done: 'Barruan zaude. Eskerrik asko!', failed: 'Zerbait gaizki joan da. Saiatu berriro.',
      discord: 'batu Discordera', lang: 'Hizkuntza', random: 'Harritu nazazu'
    }},
    { code: 'cy', name: 'Cymraeg', t: {
      ticker: 'HIJO DE JAH ALLAN NAWR 🛒 CÂN NEWYDD YN FUAN 🛒 NWYDDAU 🛒 YMUNA Â’R RHESTR BOSTIO 🛒 GWNAED YN GUATEMALA 🛒',
      merch: 'NWYDDAU', music: 'CERDDORIAETH', mailing: 'RHESTR BOSTIO', tour: 'TAITH',
      newSong: 'CÂN NEWYDD', soon: 'YN FUAN', play: 'Chwarae',
      intro: 'Cerddoriaeth newydd, sioeau a newyddion. Yn syth atat ti.',
      email: 'E-bost', location: 'Lleoliad', phone: 'Rhif ffôn', join: 'Ymuno',
      checkEmail: 'Gwiria dy e-bost.', preview: 'Rhagolwg yn unig: ni chadwyd dim.',
      sending: 'Yn anfon…', done: 'Rwyt ti i mewn. Diolch!', failed: 'Aeth rhywbeth o’i le. Rho gynnig arall.',
      discord: 'ymuna â’r Discord', lang: 'Iaith', random: 'Synna fi'
    }},
    { code: 'ka', name: 'ქართული', t: {
      ticker: 'HIJO DE JAH უკვე გამოვიდა 🛒 ახალი სიმღერა მალე 🛒 მერჩი 🛒 შემოგვიერთდი საფოსტო სიაში 🛒',
      merch: 'მერჩი', music: 'მუსიკა', mailing: 'საფოსტო სია', tour: 'ტური',
      newSong: 'ახალი სიმღერა', soon: 'მალე', play: 'მოსმენა',
      intro: 'ახალი მუსიკა, კონცერტები და სიახლეები. პირდაპირ შენთან.',
      email: 'ელფოსტა', location: 'მდებარეობა', phone: 'ტელეფონის ნომერი', join: 'გაწევრიანება',
      checkEmail: 'შეამოწმე ელფოსტა.', preview: 'მხოლოდ გადახედვა: არაფერი შენახულა.',
      sending: 'იგზავნება…', done: 'სიაში ხარ. მადლობა!', failed: 'რაღაც შეცდომა მოხდა. სცადე ხელახლა.',
      discord: 'შემოგვიერთდი Discord-ზე', lang: 'ენა', random: 'გამაოცე'
    }},
    { code: 'mn', name: 'Монгол', t: {
      ticker: 'HIJO DE JAH ГАРЛАА 🛒 ШИНЭ ДУУ УДАХГҮЙ 🛒 БАРАА 🛒 ИМЭЙЛ ЖАГСААЛТАД НЭГДЭЭРЭЙ 🛒',
      merch: 'БАРАА', music: 'ХӨГЖИМ', mailing: 'ИМЭЙЛ ЖАГСААЛТ', tour: 'АЯЛАН ТОГЛОЛТ',
      newSong: 'ШИНЭ ДУУ', soon: 'УДАХГҮЙ', play: 'Тоглуулах',
      intro: 'Шинэ хөгжим, тоглолт, мэдээ. Шууд танд.',
      email: 'Имэйл', location: 'Байршил', phone: 'Утасны дугаар', join: 'Нэгдэх',
      checkEmail: 'Имэйлээ шалгана уу.', preview: 'Зөвхөн урьдчилсан харагдац: юу ч хадгалагдаагүй.',
      sending: 'Илгээж байна…', done: 'Та нэгдлээ. Баярлалаа!', failed: 'Алдаа гарлаа. Дахин оролдоно уу.',
      discord: 'Discord-д нэгдээрэй', lang: 'Хэл', random: 'Гайхшруул'
    }},
    { code: 'sw', name: 'Kiswahili', t: {
      ticker: 'HIJO DE JAH IMETOKA 🛒 WIMBO MPYA HIVI KARIBUNI 🛒 BIDHAA 🛒 JIUNGE NA ORODHA YA BARUA 🛒 IMETENGENEZWA GUATEMALA 🛒',
      merch: 'BIDHAA', music: 'MUZIKI', mailing: 'ORODHA YA BARUA', tour: 'ZIARA',
      newSong: 'WIMBO MPYA', soon: 'HIVI KARIBUNI', play: 'Cheza',
      intro: 'Muziki mpya, maonyesho na habari. Moja kwa moja kwako.',
      email: 'Barua pepe', location: 'Mahali', phone: 'Namba ya simu', join: 'Jiunge',
      checkEmail: 'Angalia barua pepe yako.', preview: 'Hakiki tu: hakuna kilichohifadhiwa.',
      sending: 'Inatuma…', done: 'Umejiunga. Asante!', failed: 'Kuna tatizo. Jaribu tena.',
      discord: 'jiunge na Discord', lang: 'Lugha', random: 'Nishangaze'
    }},
    { code: 'haw', name: 'ʻŌlelo Hawaiʻi', t: {
      ticker: 'HIJO DE JAH I PUKA MAI 🛒 MELE HOU KOKOKE 🛒 MEA KŪʻAI 🛒 HANA ʻIA MA GUATEMALA 🛒',
      merch: 'MEA KŪʻAI', music: 'MELE', mailing: 'PAPA INOA LEKA', tour: 'HUAKAʻI',
      newSong: 'MELE HOU', soon: 'KOKOKE', play: 'Hoʻokani',
      intro: 'Nā mele hou, nā hōʻike a me nā nūhou. Iā ʻoe pono.',
      email: 'Leka uila', location: 'Wahi', phone: 'Helu kelepona', join: 'Komo',
      checkEmail: 'E nānā i kāu leka uila.', preview: 'He laʻana wale nō: ʻaʻohe mea i mālama ʻia.',
      sending: 'Ke hoʻouna nei…', done: 'Ua komo ʻoe. Mahalo!', failed: 'Ua hewa kekahi mea. E hoʻāʻo hou.',
      discord: 'e komo i ka Discord', lang: 'ʻŌlelo', random: 'Hoʻopūʻiwa iaʻu'
    }},
    { code: 'pirate', name: 'Pirate 🏴‍☠️', t: {
      ticker: 'HIJO DE JAH BE OUT NOW 🏴‍☠️ NEW SHANTY ON THE HORIZON 🏴‍☠️ LOOT 🏴‍☠️ JOIN THE CREW 🏴‍☠️ HECHO EN GUATEMALA 🏴‍☠️',
      merch: 'LOOT', music: 'SHANTIES', mailing: 'MESSAGE IN A BOTTLE', tour: 'VOYAGE',
      newSong: 'NEW SHANTY', soon: 'ON THE HORIZON', play: 'Hoist',
      intro: 'New shanties, voyages ’n’ booty. Straight to yer ship.',
      email: 'Yer bottle address', location: 'Yer port', phone: 'Yer parrot’s number', join: 'Aye!',
      checkEmail: 'That address be cursed, matey.', preview: 'Arr, ’tis but a drill: nothin’ was buried.',
      sending: 'Sailin’…', done: 'Welcome aboard, ye scallywag!', failed: 'Blimey, we sank. Try again.',
      discord: 'board the discord', lang: 'Pirate', random: 'Spin the wheel'
    }},
    { code: 'emoji', name: '🙂 Emoji', t: {
      ticker: '💿 HIJO DE JAH 🆕 🛒 🎶🔜 🛒 👕 🛒 📬 🛒 🇬🇹 🛒',
      merch: '👕🛍️', music: '🎵🎧', mailing: '📬✍️', tour: '🚌🎤',
      newSong: '🆕🎶', soon: '⏳🔜', play: '▶️',
      intro: '🆕🎵 🎤 📰 ➡️ 🫵',
      email: '📧', location: '📍', phone: '📱', join: '✅',
      checkEmail: '📧❓', preview: '👀 🚫💾', sending: '📤…', done: '🎉🙏', failed: '💥🔁',
      discord: '🎮💬', lang: '🗣️', random: '🎲'
    }},
    // Inglés de Australia: mismo texto, pero la página se pone de cabeza.
    { code: 'en-AU', name: 'English (Australia) 🙃', fallback: 'en', flip: true, t: {
      ticker: 'HIJO DE JAH OUT NOW, MATE 🦘 NEW SONG SOON 🦘 MERCH 🦘 JOIN THE MAILING LIST 🦘 HECHO EN GUATEMALA 🦘',
      done: 'You’re in, legend!', random: 'Give it a burl'
    }}
  ];

  const KEY = 'bc-lang';
  const byCode = c => LANGS.find(l => l.code === c);
  let cur = byCode(localStorage.getItem(KEY)) || byCode((navigator.language || 'en').split('-')[0]) || LANGS[0];
  if (!cur.main && !localStorage.getItem(KEY)) cur = LANGS[0];   // de entrada solo un idioma principal

  const t = (key, lang = cur) => {
    let l = lang;
    while (l) {
      if (l.t[key] != null) return l.t[key];
      l = l.fallback ? byCode(l.fallback) : (l.code === 'en' ? null : byCode('en'));
    }
    return key;
  };

  function apply(lang = cur) {
    cur = lang;
    try { localStorage.setItem(KEY, lang.code); } catch {}
    const html = document.documentElement;
    html.lang = lang.code === 'chapin' ? 'es-GT' : lang.code === 'pirate' || lang.code === 'emoji' ? 'en' : lang.code;
    html.classList.toggle('upside', !!lang.flip);
    document.querySelectorAll('[data-t]').forEach(el => {
      el.textContent = t(el.dataset.t);
      // árabe: solo los textos van de derecha a izquierda; la página no se voltea
      if (lang.dir) el.setAttribute('dir', lang.dir); else el.removeAttribute('dir');
    });
    document.querySelectorAll('[data-t-placeholder]').forEach(el => { el.placeholder = t(el.dataset.tPlaceholder); });
    const cl = document.getElementById('lang-current');
    if (cl) cl.textContent = lang.name;
    document.dispatchEvent(new CustomEvent('langchange', { detail: lang }));
  }

  window.i18n = { LANGS, t, apply, get lang() { return cur; }, byCode };
})();
