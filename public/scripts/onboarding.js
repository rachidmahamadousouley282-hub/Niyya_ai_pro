"use strict";

/* CHARIT.AI V2 — privacy-conscious age-aware onboarding */
(() => {
  const copy = {
    fr: {
      title: "Bienvenue dans CHARIT.AI",
      intro: "Configure ton profil en quelques étapes. Nous ne demandons pas ta date de naissance : seule une tranche d’âge est enregistrée.",
      age: "Ta tranche d’âge déclarée",
      agePlaceholder: "Choisis ta tranche d’âge",
      age13: "13 à 15 ans",
      age16: "16 à 17 ans",
      age18: "18 ans ou plus",
      under13: "CHARIT.AI est accessible à partir de 13 ans. Si tu as moins de 13 ans, ne crée pas de compte.",
      pseudo: "Pseudo",
      pseudoHint: "3 à 20 caractères : lettres, chiffres ou _",
      country: "Pays",
      language: "Langue",
      consent: "J’ai lu et j’accepte les Conditions d’utilisation et la Politique de confidentialité.",
      terms: "Conditions d’utilisation",
      privacy: "Politique de confidentialité",
      submit: "Terminer l’inscription",
      working: "Enregistrement…",
      error: "Impossible de terminer l’inscription.",
      close: "Fermer"
    },
    en: {
      title: "Welcome to CHARIT.AI",
      intro: "Set up your profile. We do not ask for your date of birth; only an age band is stored.",
      age: "Your self-declared age band",
      agePlaceholder: "Select your age range",
      age13: "13 to 15",
      age16: "16 to 17",
      age18: "18 or older",
      under13: "CHARIT.AI is available from age 13. If you are under 13, do not create an account.",
      pseudo: "Username",
      pseudoHint: "3–20 characters: letters, numbers or _",
      country: "Country",
      language: "Language",
      consent: "I have read and accept the Terms of Use and Privacy Policy.",
      terms: "Terms of Use",
      privacy: "Privacy Policy",
      submit: "Complete sign-up",
      working: "Saving…",
      error: "Unable to complete sign-up.",
      close: "Close"
    },
    es: {
      title: "Te damos la bienvenida a CHARIT.AI",
      intro: "Configura tu perfil. No pedimos tu fecha de nacimiento; solo guardamos un rango de edad.",
      age: "Tu rango de edad declarado",
      agePlaceholder: "Selecciona tu rango de edad",
      age13: "De 13 a 15 años",
      age16: "De 16 a 17 años",
      age18: "18 años o más",
      under13: "CHARIT.AI está disponible a partir de los 13 años. Si tienes menos de 13, no crees una cuenta.",
      pseudo: "Nombre de usuario",
      pseudoHint: "3–20 caracteres: letras, números o _",
      country: "País",
      language: "Idioma",
      consent: "He leído y acepto los Términos de uso y la Política de privacidad.",
      terms: "Términos de uso",
      privacy: "Política de privacidad",
      submit: "Completar registro",
      working: "Guardando…",
      error: "No se pudo completar el registro.",
      close: "Cerrar"
    },
    ar: {
      title: "مرحبًا بك في CHARIT.AI",
      intro: "أنشئ ملفك الشخصي. لا نطلب تاريخ ميلادك؛ نخزن فئة عمرية فقط.",
      age: "الفئة العمرية التي تصرّح بها",
      agePlaceholder: "اختر فئتك العمرية",
      age13: "من 13 إلى 15 عامًا",
      age16: "من 16 إلى 17 عامًا",
      age18: "18 عامًا أو أكثر",
      under13: "CHARIT.AI متاحة ابتداءً من عمر 13 عامًا. إذا كان عمرك أقل من 13 عامًا، فلا تنشئ حسابًا.",
      pseudo: "اسم المستخدم",
      pseudoHint: "من 3 إلى 20 حرفًا أو رقمًا أو _",
      country: "الدولة",
      language: "اللغة",
      consent: "قرأت شروط الاستخدام وسياسة الخصوصية وأوافق عليهما.",
      terms: "شروط الاستخدام",
      privacy: "سياسة الخصوصية",
      submit: "إكمال التسجيل",
      working: "جارٍ الحفظ…",
      error: "تعذر إكمال التسجيل.",
      close: "إغلاق"
    },
    de: {
      title:"Willkommen bei CHARIT.AI", intro:"Richte dein Profil ein. Wir fragen nicht nach deinem Geburtsdatum; gespeichert wird nur eine Altersgruppe.",
      age:"Deine Altersgruppe", agePlaceholder:"Altersgruppe auswählen", age13:"13 bis 15 Jahre", age16:"16 bis 17 Jahre", age18:"18 Jahre oder älter",
      under13:"CHARIT.AI ist ab 13 Jahren verfügbar. Wenn du jünger bist, erstelle kein Konto.", pseudo:"Benutzername", pseudoHint:"3–20 Zeichen: Buchstaben, Zahlen oder _",
      country:"Land", language:"Sprache", consent:"Ich habe die Nutzungsbedingungen und die Datenschutzerklärung gelesen und akzeptiere sie.",
      terms:"Nutzungsbedingungen", privacy:"Datenschutzerklärung", submit:"Registrierung abschließen", working:"Wird gespeichert…", error:"Registrierung nicht möglich.", close:"Schließen"
    },
    pt: {
      title:"Bem-vindo ao CHARIT.AI", intro:"Configura o teu perfil. Não pedimos a tua data de nascimento; guardamos apenas uma faixa etária.",
      age:"A tua faixa etária", agePlaceholder:"Seleciona a tua faixa etária", age13:"13 a 15 anos", age16:"16 a 17 anos", age18:"18 anos ou mais",
      under13:"O CHARIT.AI está disponível a partir dos 13 anos. Se tiveres menos de 13 anos, não cries uma conta.", pseudo:"Nome de utilizador", pseudoHint:"3–20 caracteres: letras, números ou _",
      country:"País", language:"Idioma", consent:"Li e aceito os Termos de utilização e a Política de privacidade.",
      terms:"Termos de utilização", privacy:"Política de privacidade", submit:"Concluir registo", working:"A guardar…", error:"Não foi possível concluir o registo.", close:"Fechar"
    }
  };

  function node(tag, className, text) {
    const item = document.createElement(tag);
    if (className) item.className = className;
    if (text !== undefined) item.textContent = text;
    return item;
  }

  function open({ onComplete, required = false } = {}) {
    document.querySelector(".niyya-modal")?.remove();
    const language = window.NiyyaI18n?.getLanguage?.() || "fr";
    const t = copy[language] || copy.fr;
    const modal = node("div", "niyya-modal onboarding-modal");
    const panel = node("section", "modal-panel onboarding-panel");
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-labelledby", "niyya-onboarding-title");

    const header = node("div", "onboarding-header");
    header.append(node("span", "eyebrow", "CHARIT.AI"));
    const close = node("button", "modal-close", "×");
    close.type = "button";
    close.setAttribute("aria-label", t.close);
    close.hidden = required;
    header.append(close);

    const title = node("h2", "", t.title);
    title.id = "niyya-onboarding-title";
    const intro = node("p", "onboarding-intro", t.intro);
    const form = node("form", "onboarding-form");

    const ageLabel = node("label", "onboarding-field");
    ageLabel.append(node("span", "onboarding-label", t.age));
    const age = node("select", "language-select");
    age.name = "ageBand";
    age.required = true;
    const agePlaceholder = node("option", "", t.agePlaceholder);
    agePlaceholder.value = "";
    agePlaceholder.selected = true;
    agePlaceholder.disabled = true;
    age.append(agePlaceholder);
    [["13_15", t.age13], ["16_17", t.age16], ["18_plus", t.age18]].forEach(([value, label]) => {
      const option = node("option", "", label);
      option.value = value;
      age.append(option);
    });
    ageLabel.append(age);

    const under13 = node("p", "onboarding-note", t.under13);
    const pseudoLabel = node("label", "onboarding-field");
    pseudoLabel.append(node("span", "onboarding-label", t.pseudo));
    const pseudo = node("input", "language-select");
    pseudo.name = "pseudonym";
    pseudo.required = true;
    pseudo.minLength = 3;
    pseudo.maxLength = 20;
    pseudo.pattern = "[A-Za-z0-9_]{3,20}";
    pseudo.autocomplete = "nickname";
    pseudo.placeholder = t.pseudoHint;
    pseudoLabel.append(pseudo);

    const countryLabel = node("label", "onboarding-field");
    countryLabel.append(node("span", "onboarding-label", t.country));
    const country = node("input", "language-select");
    country.type = "search";
    country.name = "countryName";
    country.required = true;
    country.autocomplete = "country-name";
    country.placeholder = language === "en" ? "Search for a country…" : language === "es" ? "Buscar un país…" : language === "ar" ? "ابحث عن دولة…" : language === "de" ? "Land suchen…" : language === "pt" ? "Procurar um país…" : "Rechercher un pays…";
    country.setAttribute("list", "niyya-country-options");
    const countryOptions = node("datalist");
    countryOptions.id = "niyya-country-options";
    const countryCodeByName = new Map();
    const displayNames = typeof Intl.DisplayNames === "function"
      ? new Intl.DisplayNames([language], { type: "region" })
      : null;
    const countryCodes = ["AD","AE","AF","AG","AI","AL","AM","AO","AQ","AR","AS","AT","AU","AW","AX","AZ","BA","BB","BD","BE","BF","BG","BH","BI","BJ","BL","BM","BN","BO","BQ","BR","BS","BT","BV","BW","BY","BZ","CA","CC","CD","CF","CG","CH","CI","CK","CL","CM","CN","CO","CR","CU","CV","CW","CX","CY","CZ","DE","DJ","DK","DM","DO","DZ","EC","EE","EG","EH","ER","ES","ET","FI","FJ","FK","FM","FO","FR","GA","GB","GD","GE","GF","GG","GH","GI","GL","GM","GN","GP","GQ","GR","GS","GT","GU","GW","GY","HK","HM","HN","HR","HT","HU","ID","IE","IL","IM","IN","IO","IQ","IR","IS","IT","JE","JM","JO","JP","KE","KG","KH","KI","KM","KN","KP","KR","KW","KY","KZ","LA","LB","LC","LI","LK","LR","LS","LT","LU","LV","LY","MA","MC","MD","ME","MF","MG","MH","MK","ML","MM","MN","MO","MP","MQ","MR","MS","MT","MU","MV","MW","MX","MY","MZ","NA","NC","NE","NF","NG","NI","NL","NO","NP","NR","NU","NZ","OM","PA","PE","PF","PG","PH","PK","PL","PM","PN","PR","PS","PT","PW","PY","QA","RE","RO","RS","RU","RW","SA","SB","SC","SD","SE","SG","SH","SI","SJ","SK","SL","SM","SN","SO","SR","SS","ST","SV","SX","SY","SZ","TC","TD","TF","TG","TH","TJ","TK","TL","TM","TN","TO","TR","TT","TV","TW","TZ","UA","UG","UM","US","UY","UZ","VA","VC","VE","VG","VI","VN","VU","WF","WS","YE","YT","ZA","ZM","ZW"];
    countryCodes.forEach(code => {
      const name = displayNames ? displayNames.of(code) : code;
      const option = node("option");
      option.value = name;
      countryOptions.append(option);
      countryCodeByName.set(name.toLocaleLowerCase(), code);
    });
    let selectedCountryCode = "";
    country.addEventListener("input", () => {
      selectedCountryCode = countryCodeByName.get(country.value.trim().toLocaleLowerCase()) || "";
      country.setCustomValidity(selectedCountryCode ? "" : (language === "en" ? "Choose a country from the list." : language === "es" ? "Elige un país de la lista." : language === "ar" ? "اختر دولة من القائمة." : language === "de" ? "Wähle ein Land aus der Liste." : language === "pt" ? "Escolhe um país da lista." : "Choisis un pays dans la liste."));
    });
    countryLabel.append(country, countryOptions);

    const languageLabel = node("label", "onboarding-field");
    languageLabel.append(node("span", "onboarding-label", t.language));
    const languageSelect = node("select", "language-select");
    languageSelect.name = "language";
    [["fr","Français"],["en","English"],["es","Español"],["ar","العربية"],["de","Deutsch"],["pt","Português"]].forEach(([value,label]) => {
      const option = node("option", "", label);
      option.value = value;
      option.selected = value === language;
      languageSelect.append(option);
    });
    languageLabel.append(languageSelect);

    const consentLabel = node("label", "onboarding-consent");
    const consent = node("input");
    consent.type = "checkbox";
    consent.required = true;
    const consentText = node("span", "", t.consent);
    consentLabel.append(consent, consentText);
    const links = node("p", "onboarding-links");
    const terms = node("a", "", t.terms);
    terms.href = "/terms.html";
    terms.target = "_blank";
    terms.rel = "noopener";
    const privacy = node("a", "", t.privacy);
    privacy.href = "/privacy.html";
    privacy.target = "_blank";
    privacy.rel = "noopener";
    links.append(terms, node("span", "", " · "), privacy);

    const status = node("p", "chat-status", "");
    status.setAttribute("role", "status");
    const submit = node("button", "chat-send onboarding-submit", t.submit);
    submit.type = "submit";
    form.append(ageLabel, under13, pseudoLabel, countryLabel, languageLabel, consentLabel, links, status, submit);
    panel.append(header, title, intro, form);
    modal.append(panel);
    document.body.append(modal);

    const dismiss = () => { if (!required) modal.remove(); };
    close.addEventListener("click", dismiss);
    modal.addEventListener("click", event => {
      if (!required && event.target === modal) dismiss();
    });

    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (submit.disabled) return;
      submit.disabled = true;
      status.textContent = t.working;
      try {
        await window.NiyyaAPI.completeOnboarding({
          ageBand: age.value,
          pseudonym: pseudo.value.trim(),
          country: selectedCountryCode,
          language: languageSelect.value,
          acceptedTerms: consent.checked
        });
        modal.remove();
        if (typeof onComplete === "function") onComplete();
      } catch (error) {
        status.textContent = error.message || t.error;
        submit.disabled = false;
      }
    });
    age.focus();
  }

  window.NiyyaOnboarding = Object.freeze({ open });
})();
