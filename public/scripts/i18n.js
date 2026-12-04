"use strict";

/* CHARIT.AI V2 — interface language preferences */
(() => {
  const STORAGE_KEY = "niyya-interface-language";
  const supported = ["fr", "en", "es", "ar", "de", "pt"];
  const translations = {
    fr: {
      settings: "Paramètres", language: "Langue de l’interface",
      close: "Fermer", saved: "Langue enregistrée sur cet appareil.",
      heroEyebrow: "TON UNIVERS IA", heroTitle: "Un monde entier.",
      heroTitle2: "Une infinité d'histoires.",
      heroText: "Découvre des personnages, crée tes univers et commence une nouvelle aventure.",
      search: "Rechercher un personnage...", explore: "EXPLORER",
      trendingTitle: "Les tendances", categories: "Catégories", all: "Tous les personnages",
      handpicked: "SÉLECTION POUR TOI", discover: "À découvrir",
      viewAll: "Tout voir →", createEyebrow: "CRÉE TON UNIVERS",
      createTitle: "Ton imagination n'a pas de limites.",
      createText: "Donne vie à tes propres personnages et invente leurs histoires.",
      createButton: "＋ Créer un personnage", home: "Accueil",
      exploreNav: "Personnages", trendingNav: "Tendances", createNav: "Créer", favorites: "Favoris", profile: "Profil", categoryComedy: "Humour", categoryFriendship: "Amitié", categoryMystery: "Mystère", categoryOriginal: "Autres", categoryAdventure: "Aventure", categoryAnime: "Anime", categoryFantasy: "Fantaisie", categoryScienceFiction: "Science-fiction", profileTitle: "À propos", story: "Son histoire", personality: "Personnalité", traits: "Traits de caractère", greeting: "Sa première phrase", creator: "Créé par", startChat: "Commencer à discuter", profileUnavailable: "La fiche de ce personnage est momentanément indisponible.", noStory: "Son histoire sera bientôt disponible.", noGreeting: "La conversation n’a pas encore de phrase d’accueil.", fictional: "PERSONNAGE FICTIF", demoNotice: "Les personnages CHARIT.AI sont fictifs.", connecting: "Connexion à CHARIT.AI…", writeMessage: "Écris ton message…", send: "Envoyer", you: "TOI", niyya: "CHARIT.AI", startConversation: "Commence la conversation. Le quota et les conditions d’accès sont vérifiés côté serveur.", preparing: "Le personnage prépare sa réponse…", createUnavailable: "La création de personnages n’est pas encore activée. Les profils et conversations existants sont chargés depuis la base V2.", noCharacters: "Aucun personnage ne correspond à ces critères.", resetDiscovery: "Effacer les filtres", officialTag: "Personnage officiel CHARIT.AI", communityCharacterTag: "Créé par la communauté", communityArtLabel: "COMMUNAUTÉ", discoverButton: "Découvrir", genericError: "Impossible d’ouvrir cette conversation.", history: "Mes conversations", historyLoading: "Chargement de tes conversations…", historyEmpty: "Tes conversations apparaîtront ici après ton premier échange.", historyError: "Impossible de charger tes conversations.", messagesNav: "Messages", charactersLoading: "Loading characters…", charactersSlow: "The server is taking a little longer to respond…", charactersError: "Characters are temporarily unavailable. Check your connection and try again.", retryCharacters: "Try again", charactersLoading: "Chargement des personnages…", charactersSlow: "Le serveur met un peu plus de temps à répondre…", charactersError: "Les personnages ne sont pas disponibles pour le moment. Vérifie ta connexion puis réessaie.", retryCharacters: "Réessayer"
    },
    en: {
      settings: "Settings", language: "Interface language",
      close: "Close", saved: "Language saved on this device.",
      heroEyebrow: "YOUR AI UNIVERSE", heroTitle: "An entire world.",
      heroTitle2: "Endless stories.",
      heroText: "Discover characters, create your worlds and start a new adventure.",
      search: "Search for a character...", explore: "EXPLORE",
      trendingTitle: "Trending", categories: "Categories", all: "All characters",
      handpicked: "PICKED FOR YOU", discover: "Discover",
      viewAll: "View all →", createEyebrow: "CREATE YOUR UNIVERSE",
      createTitle: "Your imagination has no limits.",
      createText: "Bring your own characters to life and invent their stories.",
      createButton: "＋ Create a character", home: "Home",
      exploreNav: "Characters", trendingNav: "Trending", createNav: "Create", favorites: "Favorites", profile: "Profile", categoryComedy: "Comedy", categoryFriendship: "Friendship", categoryMystery: "Mystery", categoryOriginal: "Other", categoryAdventure: "Adventure", categoryAnime: "Anime", categoryFantasy: "Fantasy", categoryScienceFiction: "Science fiction", profileTitle: "About", story: "Backstory", personality: "Personality", traits: "Character traits", greeting: "First message", creator: "Created by", startChat: "Start chatting", profileUnavailable: "This character profile is temporarily unavailable.", noStory: "This character’s story will be available soon.", noGreeting: "No opening message has been added yet.", fictional: "FICTIONAL CHARACTER", demoNotice: "CHARIT.AI characters are fictional.", connecting: "Connecting to CHARIT.AI…", writeMessage: "Write your message…", send: "Send", you: "YOU", niyya: "CHARIT.AI", startConversation: "Start the conversation. Quotas and access rules are checked by the server.", preparing: "The character is preparing a reply…", createUnavailable: "Character creation is not available yet. Existing profiles and conversations are loaded from the V2 database.", noCharacters: "No characters match these filters.", resetDiscovery: "Clear filters", officialTag: "Official CHARIT.AI character", communityCharacterTag: "Community-created", communityArtLabel: "COMMUNITY", discoverButton: "Discover", genericError: "Unable to open this conversation.", history: "My conversations", historyLoading: "Loading your conversations…", historyEmpty: "Your conversations will appear here after your first chat.", historyError: "Unable to load your conversations.", messagesNav: "Messages"
    },
    es: {
      settings: "Configuración", language: "Idioma de la interfaz",
      close: "Cerrar", saved: "Idioma guardado en este dispositivo.",
      heroEyebrow: "TU UNIVERSO IA", heroTitle: "Un mundo entero.",
      heroTitle2: "Historias infinitas.",
      heroText: "Descubre personajes, crea tus mundos y comienza una nueva aventura.",
      search: "Buscar un personaje...", explore: "EXPLORAR",
      trendingTitle: "Tendencias", categories: "Categorías", all: "Todos los personajes",
      handpicked: "SELECCIÓN PARA TI", discover: "Por descubrir",
      viewAll: "Ver todo →", createEyebrow: "CREA TU UNIVERSO",
      createTitle: "Tu imaginación no tiene límites.",
      createText: "Da vida a tus personajes e inventa sus historias.",
      createButton: "＋ Crear un personaje", home: "Inicio",
      exploreNav: "Personajes", trendingNav: "Tendencias", createNav: "Crear", favorites: "Favoritos", profile: "Perfil", categoryComedy: "Humor", categoryFriendship: "Amistad", categoryMystery: "Misterio", categoryOriginal: "Otros", categoryAdventure: "Aventura", categoryAnime: "Anime", categoryFantasy: "Fantasía", categoryScienceFiction: "Ciencia ficción", profileTitle: "Acerca de", story: "Su historia", personality: "Personalidad", traits: "Rasgos", greeting: "Su primera frase", creator: "Creado por", startChat: "Empezar a conversar", profileUnavailable: "Este perfil no está disponible temporalmente.", noStory: "La historia estará disponible pronto.", noGreeting: "Todavía no hay un mensaje inicial.", fictional: "PERSONAJE FICTICIO", demoNotice: "Los personajes de CHARIT.AI son ficticios.", connecting: "Conectando con CHARIT.AI…", writeMessage: "Escribe tu mensaje…", send: "Enviar", you: "TÚ", niyya: "CHARIT.AI", startConversation: "Comienza la conversación. El servidor comprueba las cuotas y las condiciones de acceso.", preparing: "El personaje está preparando su respuesta…", createUnavailable: "La creación de personajes aún no está disponible. Los perfiles y conversaciones existentes se cargan desde la base de datos V2.", noCharacters: "Ningún personaje coincide con estos filtros.", resetDiscovery: "Borrar filtros", officialTag: "Personaje oficial de CHARIT.AI", communityCharacterTag: "Creado por la comunidad", communityArtLabel: "COMUNIDAD", discoverButton: "Descubrir", genericError: "No se pudo abrir esta conversación.", history: "Mis conversaciones", historyLoading: "Cargando tus conversaciones…", historyEmpty: "Tus conversaciones aparecerán aquí después del primer intercambio.", historyError: "No se pudieron cargar tus conversaciones.", messagesNav: "Mensajes", charactersLoading: "Cargando personajes…", charactersSlow: "El servidor está tardando un poco más en responder…", charactersError: "Los personajes no están disponibles por ahora. Comprueba tu conexión e inténtalo de nuevo.", retryCharacters: "Reintentar"
    },
    ar: {
      settings: "الإعدادات", language: "لغة الواجهة",
      close: "إغلاق", saved: "تم حفظ اللغة على هذا الجهاز.",
      heroEyebrow: "عالمك للذكاء الاصطناعي", heroTitle: "عالم كامل.",
      heroTitle2: "قصص لا نهاية لها.",
      heroText: "اكتشف الشخصيات وأنشئ عوالمك وابدأ مغامرة جديدة.",
      search: "ابحث عن شخصية...", explore: "استكشف",
      trendingTitle: "الرائج", categories: "الفئات", all: "كل الشخصيات",
      handpicked: "مختارة لك", discover: "اكتشف",
      viewAll: "عرض الكل ←", createEyebrow: "أنشئ عالمك",
      createTitle: "خيالك بلا حدود.",
      createText: "امنح الحياة لشخصياتك وابتكر قصصها.",
      createButton: "＋ أنشئ شخصية", home: "الرئيسية",
      exploreNav: "الشخصيات", trendingNav: "الرائج", createNav: "إنشاء", favorites: "المفضلة", profile: "الملف الشخصي", categoryComedy: "كوميديا", categoryFriendship: "صداقة", categoryMystery: "غموض", categoryOriginal: "أخرى", categoryAdventure: "مغامرة", categoryAnime: "أنمي", categoryFantasy: "فانتازيا", categoryScienceFiction: "خيال علمي", profileTitle: "نبذة", story: "قصته", personality: "الشخصية", traits: "الصفات", greeting: "الرسالة الأولى", creator: "أنشأها", startChat: "ابدأ المحادثة", profileUnavailable: "ملف هذه الشخصية غير متاح مؤقتًا.", noStory: "ستتوفر قصتها قريبًا.", noGreeting: "لم تتم إضافة رسالة ترحيب بعد.", fictional: "شخصية خيالية", demoNotice: "شخصيات CHARIT.AI خيالية.", connecting: "جارٍ الاتصال بـ CHARIT.AI…", writeMessage: "اكتب رسالتك…", send: "إرسال", you: "أنت", niyya: "CHARIT.AI", startConversation: "ابدأ المحادثة. يتحقق الخادم من الحصة وشروط الوصول.", preparing: "الشخصية تُحضّر ردها…", createUnavailable: "إنشاء الشخصيات غير متاح بعد. يتم تحميل الملفات الشخصية والمحادثات الحالية من قاعدة بيانات V2.", noCharacters: "لا توجد شخصيات تطابق عوامل التصفية هذه.", resetDiscovery: "مسح عوامل التصفية", officialTag: "شخصية رسمية من CHARIT.AI", communityCharacterTag: "من إنشاء المجتمع", communityArtLabel: "المجتمع", discoverButton: "اكتشف", genericError: "تعذّر فتح هذه المحادثة.", history: "محادثاتي", historyLoading: "جارٍ تحميل محادثاتك…", historyEmpty: "ستظهر محادثاتك هنا بعد أول محادثة.", historyError: "تعذّر تحميل محادثاتك.", messagesNav: "الرسائل", charactersLoading: "جارٍ تحميل الشخصيات…", charactersSlow: "يستغرق الخادم وقتًا أطول قليلًا للرد…", charactersError: "الشخصيات غير متاحة مؤقتًا. تحقق من الاتصال وحاول مرة أخرى.", retryCharacters: "إعادة المحاولة"
    },
    de: {
      settings:"Einstellungen", language:"Sprache der Benutzeroberfläche", close:"Schließen", saved:"Sprache auf diesem Gerät gespeichert.",
      heroEyebrow:"DEINE KI-WELT", heroTitle:"Eine ganze Welt.", heroTitle2:"Unendliche Geschichten.",
      heroText:"Entdecke Figuren, erschaffe deine Welten und beginne ein neues Abenteuer.",
      search:"Figur suchen…", explore:"ENTDECKEN", trendingTitle:"Trends", categories:"Kategorien", all:"Alle Figuren",
      handpicked:"FÜR DICH AUSGEWÄHLT", discover:"Entdecken", viewAll:"Alle ansehen →",
      createEyebrow:"ERSCHAFFE DEINE WELT", createTitle:"Deiner Fantasie sind keine Grenzen gesetzt.",
      createText:"Erwecke deine Figuren zum Leben und erfinde ihre Geschichten.", createButton:"＋ Figur erstellen",
      home:"Startseite", exploreNav:"Figuren", trendingNav:"Trends", createNav:"Erstellen", favorites:"Favoriten", profile:"Profil", messagesNav:"Nachrichten",
      viewAll:"Alle ansehen →"
    },
    pt: {
      settings:"Configurações", language:"Idioma da interface", close:"Fechar", saved:"Idioma guardado neste dispositivo.",
      heroEyebrow:"O TEU UNIVERSO IA", heroTitle:"Um mundo inteiro.", heroTitle2:"Histórias sem fim.",
      heroText:"Descobre personagens, cria os teus mundos e começa uma nova aventura.",
      search:"Procurar personagem…", explore:"EXPLORAR", trendingTitle:"Em alta", categories:"Categorias", all:"Todas as personagens",
      handpicked:"ESCOLHIDO PARA TI", discover:"À descoberta", viewAll:"Ver tudo →",
      createEyebrow:"CRIA O TEU UNIVERSO", createTitle:"A tua imaginação não tem limites.",
      createText:"Dá vida às tuas personagens e inventa as suas histórias.", createButton:"＋ Criar personagem",
      home:"Início", exploreNav:"Personagens", trendingNav:"Em alta", createNav:"Criar", favorites:"Favoritos", profile:"Perfil", messagesNav:"Mensagens"
    }
  };


  // Complete the six-language catalogue so supported languages do not silently fall back to French.
  Object.assign(translations.de, {
    categoryComedy:"Humor", categoryFriendship:"Freundschaft", categoryMystery:"Mystery", categoryOriginal:"Andere",
    categoryAdventure:"Abenteuer", categoryAnime:"Anime", categoryFantasy:"Fantasy", categoryScienceFiction:"Science-Fiction",
    profileTitle:"Über diese Figur", story:"Geschichte", personality:"Persönlichkeit", traits:"Eigenschaften",
    greeting:"Erste Nachricht", creator:"Erstellt von", startChat:"Chat starten",
    profileUnavailable:"Dieses Figurenprofil ist vorübergehend nicht verfügbar.", noStory:"Die Geschichte wird bald verfügbar sein.",
    noGreeting:"Es wurde noch keine Begrüßungsnachricht hinzugefügt.", fictional:"FIKTIVE FIGUR",
    demoNotice:"Die Figuren von CHARIT.AI sind fiktiv.", connecting:"Verbindung zu CHARIT.AI…",
    writeMessage:"Schreibe eine Nachricht…", send:"Senden", you:"DU", niyya:"CHARIT.AI",
    startConversation:"Beginne das Gespräch. Kontingent und Zugangsbedingungen werden vom Server geprüft.",
    preparing:"Die Figur bereitet eine Antwort vor…",
    createUnavailable:"Das Erstellen von Figuren ist noch nicht verfügbar. Bestehende Profile und Gespräche werden aus der V2-Datenbank geladen.",
    noCharacters:"Keine Figur entspricht diesen Filtern.", resetDiscovery:"Filter zurücksetzen",
    officialTag:"Offizielle CHARIT.AI-Figur", communityCharacterTag:"Von der Community erstellt",
    communityArtLabel:"COMMUNITY", discoverButton:"Entdecken", genericError:"Dieses Gespräch kann nicht geöffnet werden.",
    history:"Meine Gespräche", historyLoading:"Deine Gespräche werden geladen…",
    historyEmpty:"Deine Gespräche erscheinen hier nach deinem ersten Austausch.",
    historyError:"Deine Gespräche konnten nicht geladen werden.",
    charactersLoading:"Figuren werden geladen…", charactersSlow:"Der Server benötigt etwas länger für die Antwort…",
    charactersError:"Figuren sind vorübergehend nicht verfügbar. Prüfe deine Verbindung und versuche es erneut.",
    retryCharacters:"Erneut versuchen"
  });
  Object.assign(translations.pt, {
    categoryComedy:"Comédia", categoryFriendship:"Amizade", categoryMystery:"Mistério", categoryOriginal:"Outros",
    categoryAdventure:"Aventura", categoryAnime:"Anime", categoryFantasy:"Fantasia", categoryScienceFiction:"Ficção científica",
    profileTitle:"Sobre", story:"História", personality:"Personalidade", traits:"Traços de personalidade",
    greeting:"Primeira mensagem", creator:"Criado por", startChat:"Começar a conversar",
    profileUnavailable:"Este perfil de personagem está temporariamente indisponível.", noStory:"A história estará disponível em breve.",
    noGreeting:"Ainda não foi adicionada uma mensagem de boas-vindas.", fictional:"PERSONAGEM FICTÍCIO",
    demoNotice:"As personagens da CHARIT.AI são fictícias.", connecting:"A ligar à CHARIT.AI…",
    writeMessage:"Escreve a tua mensagem…", send:"Enviar", you:"TU", niyya:"CHARIT.AI",
    startConversation:"Começa a conversa. O servidor verifica a quota e as condições de acesso.",
    preparing:"A personagem está a preparar uma resposta…",
    createUnavailable:"A criação de personagens ainda não está disponível. Os perfis e conversas existentes são carregados da base de dados V2.",
    noCharacters:"Nenhuma personagem corresponde a estes filtros.", resetDiscovery:"Limpar filtros",
    officialTag:"Personagem oficial da CHARIT.AI", communityCharacterTag:"Criada pela comunidade",
    communityArtLabel:"COMUNIDADE", discoverButton:"Descobrir", genericError:"Não foi possível abrir esta conversa.",
    history:"As minhas conversas", historyLoading:"A carregar as tuas conversas…",
    historyEmpty:"As tuas conversas aparecerão aqui depois da tua primeira troca.",
    historyError:"Não foi possível carregar as tuas conversas.",
    charactersLoading:"A carregar personagens…", charactersSlow:"O servidor está a demorar um pouco mais a responder…",
    charactersError:"As personagens estão temporariamente indisponíveis. Verifica a ligação e tenta novamente.",
    retryCharacters:"Tentar novamente"
  });


  // Shared public-shell copy. Private admin/team pages intentionally do not load this catalogue.
  const shellCopy = {
    fr: {vip:"Offre VIP",homeGreeting:"Découvre. Imagine. Crée ton univers.",homeText:"Explore des personnages, échange avec eux et donne vie à tes propres histoires.",exploreCharacters:"Explorer les personnages",createMine:"＋ Créer mon personnage",possibilities:"Les possibilités sur CHARIT.AI",discover:"Découvre",discuss:"Discute",imagine:"Imagine",trendingEyebrow:"CE QUI EST POPULAIRE SUR CHARIT.AI",rankingUpdated:"Classement actualisé",rankings:"Classements",community:"Communauté",originals:"CHARIT.AI Originals",calculatingTrends:"Calcul des tendances…",exploreEyebrow:"À EXPLORER",searchLabel:"Rechercher un personnage",browse:"PARCOURIR",newItems:"Nouveautés",newCharacters:"Nouveaux personnages",loadingQuota:"Chargement du quota"},
    en: {vip:"VIP offer",homeGreeting:"Discover. Imagine. Create your world.",homeText:"Explore characters, chat with them and bring your own stories to life.",exploreCharacters:"Explore characters",createMine:"＋ Create my character",possibilities:"What you can do on CHARIT.AI",discover:"Discover",discuss:"Chat",imagine:"Imagine",trendingEyebrow:"WHAT'S POPULAR ON CHARIT.AI",rankingUpdated:"Ranking updated",rankings:"Rankings",community:"Community",originals:"CHARIT.AI Originals",calculatingTrends:"Calculating trends…",exploreEyebrow:"EXPLORE",searchLabel:"Search for a character",browse:"BROWSE",newItems:"What's new",newCharacters:"New characters",loadingQuota:"Loading quota"},
    es: {vip:"Oferta VIP",homeGreeting:"Descubre. Imagina. Crea tu universo.",homeText:"Explora personajes, habla con ellos y da vida a tus propias historias.",exploreCharacters:"Explorar personajes",createMine:"＋ Crear mi personaje",possibilities:"Lo que puedes hacer en CHARIT.AI",discover:"Descubre",discuss:"Habla",imagine:"Imagina",trendingEyebrow:"LO MÁS POPULAR EN CHARIT.AI",rankingUpdated:"Clasificación actualizada",rankings:"Clasificaciones",community:"Comunidad",originals:"CHARIT.AI Originals",calculatingTrends:"Calculando tendencias…",exploreEyebrow:"EXPLORAR",searchLabel:"Buscar un personaje",browse:"EXPLORAR CATEGORÍAS",newItems:"Novedades",newCharacters:"Nuevos personajes",loadingQuota:"Cargando cuota"},
    ar: {vip:"عرض VIP",homeGreeting:"اكتشف. تخيّل. أنشئ عالمك.",homeText:"استكشف الشخصيات وتحدث معها وأحْيِ قصصك الخاصة.",exploreCharacters:"استكشف الشخصيات",createMine:"＋ أنشئ شخصيتي",possibilities:"ما يمكنك فعله على CHARIT.AI",discover:"اكتشف",discuss:"تحدث",imagine:"تخيّل",trendingEyebrow:"الأكثر رواجًا على CHARIT.AI",rankingUpdated:"تم تحديث الترتيب",rankings:"التصنيفات",community:"المجتمع",originals:"إنتاجات CHARIT.AI الأصلية",calculatingTrends:"جارٍ حساب الاتجاهات…",exploreEyebrow:"استكشف",searchLabel:"ابحث عن شخصية",browse:"تصفّح",newItems:"الجديد",newCharacters:"شخصيات جديدة",loadingQuota:"جارٍ تحميل الحصة"},
    de: {vip:"VIP-Angebot",homeGreeting:"Entdecke. Stell dir vor. Erschaffe deine Welt.",homeText:"Entdecke Figuren, chatte mit ihnen und erwecke deine eigenen Geschichten zum Leben.",exploreCharacters:"Figuren entdecken",createMine:"＋ Meine Figur erstellen",possibilities:"Das kannst du auf CHARIT.AI tun",discover:"Entdecken",discuss:"Chatten",imagine:"Vorstellen",trendingEyebrow:"DAS IST BELIEBT AUF CHARIT.AI",rankingUpdated:"Rangliste aktualisiert",rankings:"Ranglisten",community:"Community",originals:"CHARIT.AI Originals",calculatingTrends:"Trends werden berechnet…",exploreEyebrow:"ENTDECKEN",searchLabel:"Figur suchen",browse:"DURCHSUCHEN",newItems:"Neuigkeiten",newCharacters:"Neue Figuren",loadingQuota:"Kontingent wird geladen"},
    pt: {vip:"Oferta VIP",homeGreeting:"Descobre. Imagina. Cria o teu universo.",homeText:"Explora personagens, conversa com elas e dá vida às tuas próprias histórias.",exploreCharacters:"Explorar personagens",createMine:"＋ Criar a minha personagem",possibilities:"O que podes fazer na CHARIT.AI",discover:"Descobre",discuss:"Conversa",imagine:"Imagina",trendingEyebrow:"O QUE É POPULAR NA CHARIT.AI",rankingUpdated:"Classificação atualizada",rankings:"Classificações",community:"Comunidade",originals:"CHARIT.AI Originals",calculatingTrends:"A calcular tendências…",exploreEyebrow:"EXPLORAR",searchLabel:"Procurar personagem",browse:"PERCORRER",newItems:"Novidades",newCharacters:"Novas personagens",loadingQuota:"A carregar quota"}
  };
  const uiText = {
    "Pas encore assez d'activité récente pour établir ce classement.": {en:"Not enough recent activity to rank yet.",es:"Aún no hay suficiente actividad reciente para crear esta clasificación.",ar:"لا يوجد نشاط حديث كافٍ لإعداد هذا الترتيب.",de:"Noch nicht genügend aktuelle Aktivität für eine Rangliste.",pt:"Ainda não há atividade recente suficiente para criar esta classificação."},
    "Personnage à découvrir": {en:"Character to discover",es:"Personaje por descubrir",ar:"شخصية لاكتشافها",de:"Figur zum Entdecken",pt:"Personagem a descobrir"},
    "Personnage à découvrir.": {en:"A character to discover.",es:"Un personaje por descubrir.",ar:"شخصية تستحق الاكتشاف.",de:"Eine Figur zum Entdecken.",pt:"Uma personagem a descobrir."},
    "Les tendances sont momentanément indisponibles.": {en:"Trends are temporarily unavailable.",es:"Las tendencias no están disponibles temporalmente.",ar:"الاتجاهات غير متاحة مؤقتًا.",de:"Trends sind vorübergehend nicht verfügbar.",pt:"As tendências estão temporariamente indisponíveis."},
    "Les tendances sont momentanément indisponibles": {en:"Trends are temporarily unavailable",es:"Las tendencias no están disponibles temporalmente",ar:"الاتجاهات غير متاحة مؤقتًا",de:"Trends sind vorübergehend nicht verfügbar",pt:"As tendências estão temporariamente indisponíveis"},
    " messages · 7 j": {en:" messages · 7 days",es:" mensajes · 7 días",ar:" رسالة · ٧ أيام",de:" Nachrichten · 7 Tage",pt:" mensagens · 7 dias"},
    " membres · ": {en:" members · ",es:" miembros · ",ar:" أعضاء · ",de:" Mitglieder · ",pt:" membros · "},
    " favoris": {en:" favorites",es:" favoritos",ar:" إعجابات",de:" Favoriten",pt:" favoritos"},
    " publications · ": {en:" posts · ",es:" publicaciones · ",ar:" منشورات · ",de:" Beiträge · ",pt:" publicações · "},
    " j’aime · ": {en:" likes · ",es:" me gusta · ",ar:" إعجابات · ",de:" Likes · ",pt:" gostos · "},
    " commentaires · ": {en:" comments · ",es:" comentarios · ",ar:" تعليقات · ",de:" Kommentare · ",pt:" comentários · "},
    " partages · 7 j": {en:" shares · 7 days",es:" compartidos · 7 días",ar:" مشاركات · ٧ أيام",de:" geteilte Beiträge · 7 Tage",pt:" partilhas · 7 dias"},
    " messages envoyés au total": {en:" messages sent in total",es:" mensajes enviados en total",ar:" رسالة مرسلة إجمالًا",de:" Nachrichten insgesamt gesendet",pt:" mensagens enviadas no total"},
    " comptes au total": {en:" accounts in total",es:" cuentas en total",ar:" حسابات إجمالًا",de:" Konten insgesamt",pt:" contas no total"},
    "Créé par ": {en:"Created by ",es:"Creado por ",ar:"أنشأه ",de:"Erstellt von ",pt:"Criado por "},
    "Actualisation momentanément indisponible": {en:"Refresh temporarily unavailable",es:"Actualización temporalmente no disponible",ar:"التحديث غير متاح مؤقتًا",de:"Aktualisierung vorübergehend nicht verfügbar",pt:"Atualização temporariamente indisponível"},
    "Complète ton profil pour commencer à discuter.": {en:"Complete your profile to start chatting.",es:"Completa tu perfil para empezar a chatear.",ar:"أكمل ملفك الشخصي لبدء المحادثة.",de:"Vervollständige dein Profil, um zu chatten.",pt:"Completa o teu perfil para começares a conversar."},
    "Présente-toi en quelques mots…": {en:"Introduce yourself in a few words…",es:"Preséntate en pocas palabras…",ar:"عرّف بنفسك في بضع كلمات…",de:"Stell dich in wenigen Worten vor…",pt:"Apresenta-te em poucas palavras…"},
    "Mes conversations": {en:"My conversations",es:"Mis conversaciones",ar:"محادثاتي",de:"Meine Gespräche",pt:"As minhas conversas"},
    "Espace sponsorisé": {en:"Sponsored space",es:"Espacio patrocinado",ar:"مساحة إعلانية",de:"Gesponserter Bereich",pt:"Espaço patrocinado"},
    "Connecte-toi pour voir ton quota.": {en:"Sign in to view your quota.",es:"Inicia sesión para ver tu cuota.",ar:"سجّل الدخول لعرض حصتك.",de:"Melde dich an, um dein Kontingent zu sehen.",pt:"Inicia sessão para veres a tua quota."},
    "Idées pour commencer la conversation": {en:"Ideas to start the conversation",es:"Ideas para iniciar la conversación",ar:"أفكار لبدء المحادثة",de:"Ideen für den Gesprächseinstieg",pt:"Ideias para começar a conversa"},
    "Nouveautés": {en:"What's new",es:"Novedades",ar:"الجديد",de:"Neuigkeiten",pt:"Novidades"},
    "Nouveaux personnages": {en:"New characters",es:"Nuevos personajes",ar:"شخصيات جديدة",de:"Neue Figuren",pt:"Novas personagens"},
    "Bientôt disponible": {en:"Coming soon",es:"Próximamente",ar:"قريبًا",de:"Demnächst verfügbar",pt:"Em breve"},
    "L’offre VIP sera bientôt disponible. Aucun paiement n’est possible pour le moment.": {en:"The VIP offer will be available soon. No payment is possible at this time.",es:"La oferta VIP estará disponible próximamente. Por ahora no es posible realizar ningún pago.",ar:"سيكون عرض VIP متاحًا قريبًا. لا يمكن إجراء أي دفع في الوقت الحالي.",de:"Das VIP-Angebot wird bald verfügbar sein. Eine Zahlung ist derzeit nicht möglich.",pt:"A oferta VIP estará disponível em breve. Não é possível efetuar pagamentos neste momento."},
    "Fermer": {en:"Close",es:"Cerrar",ar:"إغلاق",de:"Schließen",pt:"Fechar"},
    "CHARIT.AI · ESPACE PERSONNEL": {en:"CHARIT.AI · PERSONAL SPACE",es:"CHARIT.AI · ESPACIO PERSONAL",ar:"CHARIT.AI · المساحة الشخصية",de:"CHARIT.AI · PERSÖNLICHER BEREICH",pt:"CHARIT.AI · ESPAÇO PESSOAL"},
    "Mon profil": {en:"My profile",es:"Mi perfil",ar:"ملفي الشخصي",de:"Mein Profil",pt:"O meu perfil"},
    "Chargement de ton profil…": {en:"Loading your profile…",es:"Cargando tu perfil…",ar:"جارٍ تحميل ملفك الشخصي…",de:"Dein Profil wird geladen…",pt:"A carregar o teu perfil…"},
    "Photo de profil": {en:"Profile photo",es:"Foto de perfil",ar:"الصورة الشخصية",de:"Profilbild",pt:"Foto de perfil"},
    "Compte invité": {en:"Guest account",es:"Cuenta de invitado",ar:"حساب ضيف",de:"Gastkonto",pt:"Conta de convidado"},
    "Compte CHARIT.AI": {en:"CHARIT.AI account",es:"Cuenta CHARIT.AI",ar:"حساب CHARIT.AI",de:"CHARIT.AI-Konto",pt:"Conta CHARIT.AI"},
    "Choisir une photo de profil": {en:"Choose a profile photo",es:"Elegir una foto de perfil",ar:"اختر صورة للملف الشخصي",de:"Profilbild auswählen",pt:"Escolher uma foto de perfil"},
    "Changer ma photo": {en:"Change my photo",es:"Cambiar mi foto",ar:"تغيير صورتي",de:"Mein Foto ändern",pt:"Alterar a minha foto"},
    "Ajouter une photo": {en:"Add a photo",es:"Añadir una foto",ar:"إضافة صورة",de:"Foto hinzufügen",pt:"Adicionar uma foto"},
    "JPG, PNG ou WebP · photo privée au compte, affichée sur ton profil.": {en:"JPG, PNG or WebP · private to your account and shown on your profile.",es:"JPG, PNG o WebP · privada en tu cuenta y visible en tu perfil.",ar:"JPG أو PNG أو WebP · صورة خاصة بحسابك وتظهر في ملفك الشخصي.",de:"JPG, PNG oder WebP · privat für dein Konto und in deinem Profil sichtbar.",pt:"JPG, PNG ou WebP · privada na tua conta e apresentada no teu perfil."},
    "Publications": {en:"Posts",es:"Publicaciones",ar:"المنشورات",de:"Beiträge",pt:"Publicações"},
    "Abonnés": {en:"Followers",es:"Seguidores",ar:"المتابعون",de:"Follower",pt:"Seguidores"},
    "Abonnements": {en:"Following",es:"Seguidos",ar:"المتابَعون",de:"Abonniert",pt:"A seguir"},
    "Crée ton compte pour personnaliser ton profil et retrouver tes activités.": {en:"Create an account to customize your profile and keep track of your activity.",es:"Crea una cuenta para personalizar tu perfil y consultar tu actividad.",ar:"أنشئ حسابًا لتخصيص ملفك الشخصي ومتابعة نشاطك.",de:"Erstelle ein Konto, um dein Profil anzupassen und deine Aktivitäten wiederzufinden.",pt:"Cria uma conta para personalizares o teu perfil e acompanhares a tua atividade."},
    "Ajoute une petite présentation pour que la communauté puisse te découvrir.": {en:"Add a short bio so the community can get to know you.",es:"Añade una breve presentación para que la comunidad te conozca.",ar:"أضف نبذة قصيرة ليتمكن المجتمع من التعرف عليك.",de:"Füge eine kurze Beschreibung hinzu, damit die Community dich kennenlernen kann.",pt:"Adiciona uma breve apresentação para que a comunidade te conheça."},
    "Modifier mon profil": {en:"Edit my profile",es:"Editar mi perfil",ar:"تعديل ملفي الشخصي",de:"Mein Profil bearbeiten",pt:"Editar o meu perfil"},
    "Pseudo public": {en:"Public username",es:"Nombre público",ar:"اسم المستخدم العام",de:"Öffentlicher Benutzername",pt:"Nome público"},
    "Le pseudo public peut être changé une fois tous les 30 jours.": {en:"Your public username can be changed once every 30 days.",es:"Tu nombre público se puede cambiar una vez cada 30 días.",ar:"يمكن تغيير اسم المستخدم العام مرة كل 30 يومًا.",de:"Dein öffentlicher Benutzername kann einmal alle 30 Tage geändert werden.",pt:"O teu nome público pode ser alterado uma vez a cada 30 dias."},
    "Présentation": {en:"Bio",es:"Presentación",ar:"نبذة",de:"Beschreibung",pt:"Apresentação"},
    "Présente-toi en quelques mots…": {en:"Introduce yourself in a few words…",es:"Preséntate en pocas palabras…",ar:"عرّف بنفسك في بضع كلمات…",de:"Stell dich in wenigen Worten vor…",pt:"Apresenta-te em poucas palavras…"},
    "Enregistrer": {en:"Save",es:"Guardar",ar:"حفظ",de:"Speichern",pt:"Guardar"},
    "Mon activité": {en:"My activity",es:"Mi actividad",ar:"نشاطي",de:"Meine Aktivität",pt:"A minha atividade"},
    "Mes publications": {en:"My posts",es:"Mis publicaciones",ar:"منشوراتي",de:"Meine Beiträge",pt:"As minhas publicações"},
    "Mes personnages": {en:"My characters",es:"Mis personajes",ar:"شخصياتي",de:"Meine Figuren",pt:"As minhas personagens"},
    "Chargement de tes publications…": {en:"Loading your posts…",es:"Cargando tus publicaciones…",ar:"جارٍ تحميل منشوراتك…",de:"Deine Beiträge werden geladen…",pt:"A carregar as tuas publicações…"},
    "Chargement de tes personnages…": {en:"Loading your characters…",es:"Cargando tus personajes…",ar:"جارٍ تحميل شخصياتك…",de:"Deine Figuren werden geladen…",pt:"A carregar as tuas personagens…"},
    "Privée": {en:"Private",es:"Privada",ar:"خاص",de:"Privat",pt:"Privada"},
    "Publique": {en:"Public",es:"Pública",ar:"عام",de:"Öffentlich",pt:"Pública"},
    "Image jointe": {en:"Image attached",es:"Imagen adjunta",ar:"صورة مرفقة",de:"Bild angehängt",pt:"Imagem anexada"},
    "J’aime": {en:"Likes",es:"Me gusta",ar:"إعجابات",de:"Gefällt mir",pt:"Gostos"},
    "commentaires": {en:"comments",es:"comentarios",ar:"تعليقات",de:"Kommentare",pt:"comentários"},
    "vues": {en:"views",es:"visualizaciones",ar:"مشاهدات",de:"Aufrufe",pt:"visualizações"},
    "Supprimer": {en:"Delete",es:"Eliminar",ar:"حذف",de:"Löschen",pt:"Eliminar"},
    "Supprimer définitivement cette publication ?": {en:"Permanently delete this post?",es:"¿Eliminar esta publicación definitivamente?",ar:"هل تريد حذف هذا المنشور نهائيًا؟",de:"Diesen Beitrag endgültig löschen?",pt:"Eliminar esta publicação permanentemente?"},
    "Suppression…": {en:"Deleting…",es:"Eliminando…",ar:"جارٍ الحذف…",de:"Wird gelöscht…",pt:"A eliminar…"},
    "Tu n'as plus de publication récente à afficher.": {en:"You have no recent posts to show.",es:"No tienes publicaciones recientes que mostrar.",ar:"ليس لديك منشورات حديثة لعرضها.",de:"Du hast keine aktuellen Beiträge zum Anzeigen.",pt:"Não tens publicações recentes para mostrar."},
    "Tes publications ne sont pas disponibles pour le moment.": {en:"Your posts are unavailable right now.",es:"Tus publicaciones no están disponibles ahora.",ar:"منشوراتك غير متاحة حاليًا.",de:"Deine Beiträge sind derzeit nicht verfügbar.",pt:"As tuas publicações não estão disponíveis neste momento."},
    "Tu n'as pas encore publié dans la communauté.": {en:"You haven't posted in the community yet.",es:"Todavía no has publicado en la comunidad.",ar:"لم تنشر في المجتمع بعد.",de:"Du hast noch nichts in der Community veröffentlicht.",pt:"Ainda não publicaste na comunidade."},
    "Personnage sans nom": {en:"Unnamed character",es:"Personaje sin nombre",ar:"شخصية بلا اسم",de:"Figur ohne Namen",pt:"Personagem sem nome"},
    "Ton personnage": {en:"Your character",es:"Tu personaje",ar:"شخصيتك",de:"Deine Figur",pt:"A tua personagem"},
    "messages envoyés à ce personnage": {en:"messages sent to this character",es:"mensajes enviados a este personaje",ar:"رسائل أُرسلت إلى هذه الشخصية",de:"Nachrichten an diese Figur gesendet",pt:"mensagens enviadas a esta personagem"},
    "Brouillon privé": {en:"Private draft",es:"Borrador privado",ar:"مسودة خاصة",de:"Privater Entwurf",pt:"Rascunho privado"},
    "En vérification": {en:"Under review",es:"En revisión",ar:"قيد المراجعة",de:"Wird überprüft",pt:"Em análise"},
    "Approuvé": {en:"Approved",es:"Aprobado",ar:"تمت الموافقة",de:"Genehmigt",pt:"Aprovado"},
    "À revoir": {en:"Needs changes",es:"Revisar",ar:"يحتاج إلى مراجعة",de:"Überarbeiten",pt:"A rever"},
    "Personnage": {en:"Character",es:"Personaje",ar:"شخصية",de:"Figur",pt:"Personagem"},
    "Suppression en attente de vérification": {en:"Deletion request under review",es:"Solicitud de eliminación en revisión",ar:"طلب الحذف قيد المراجعة",de:"Löschantrag wird überprüft",pt:"Pedido de eliminação em análise"},
    "Demande refusée : ": {en:"Request declined: ",es:"Solicitud rechazada: ",ar:"تم رفض الطلب: ",de:"Antrag abgelehnt: ",pt:"Pedido recusado: "},
    "Motif du refus : ": {en:"Reason for rejection: ",es:"Motivo del rechazo: ",ar:"سبب الرفض: ",de:"Ablehnungsgrund: ",pt:"Motivo da rejeição: "},
    "Discuter": {en:"Chat",es:"Chatear",ar:"محادثة",de:"Chatten",pt:"Conversar"},
    "Modifier": {en:"Edit",es:"Editar",ar:"تعديل",de:"Bearbeiten",pt:"Editar"},
    "Envoyer une demande de suppression ? Le personnage sera masqué pendant que l’équipe CHARIT.AI examine ta demande.": {en:"Send a deletion request? The character will be hidden while the CHARIT.AI team reviews your request.",es:"¿Enviar una solicitud de eliminación? El personaje se ocultará mientras el equipo de CHARIT.AI revisa tu solicitud.",ar:"هل تريد إرسال طلب حذف؟ سيتم إخفاء الشخصية أثناء مراجعة فريق CHARIT.AI لطلبك.",de:"Löschantrag senden? Die Figur wird ausgeblendet, während das CHARIT.AI-Team deinen Antrag prüft.",pt:"Enviar um pedido de eliminação? A personagem ficará oculta enquanto a equipa CHARIT.AI analisa o teu pedido."},
    "Ta demande a été envoyée à l’équipe CHARIT.AI pour vérification.": {en:"Your request has been sent to the CHARIT.AI team for review.",es:"Tu solicitud se ha enviado al equipo de CHARIT.AI para su revisión.",ar:"تم إرسال طلبك إلى فريق CHARIT.AI للمراجعة.",de:"Dein Antrag wurde zur Prüfung an das CHARIT.AI-Team gesendet.",pt:"O teu pedido foi enviado à equipa CHARIT.AI para análise."},
    "Tes personnages ne sont pas disponibles pour le moment.": {en:"Your characters are unavailable right now.",es:"Tus personajes no están disponibles ahora.",ar:"شخصياتك غير متاحة حاليًا.",de:"Deine Figuren sind derzeit nicht verfügbar.",pt:"As tuas personagens não estão disponíveis neste momento."},
    "Tu n'as pas encore créé de personnage.": {en:"You haven't created a character yet.",es:"Todavía no has creado ningún personaje.",ar:"لم تنشئ أي شخصية بعد.",de:"Du hast noch keine Figur erstellt.",pt:"Ainda não criaste nenhuma personagem."},
    "Mon espace": {en:"My space",es:"Mi espacio",ar:"مساحتي",de:"Mein Bereich",pt:"O meu espaço"},
    "Offre VIP": {en:"VIP offer",es:"Oferta VIP",ar:"عرض VIP",de:"VIP-Angebot",pt:"Oferta VIP"},
    "Découvrir les avantages premium": {en:"Discover premium benefits",es:"Descubrir ventajas prémium",ar:"اكتشف مزايا VIP",de:"Premium-Vorteile entdecken",pt:"Descobrir vantagens premium"},
    "Messages": {en:"Messages",es:"Mensajes",ar:"الرسائل",de:"Nachrichten",pt:"Mensagens"},
    "Retrouver toutes tes discussions": {en:"Find all your conversations",es:"Encontrar todas tus conversaciones",ar:"اعثر على جميع محادثاتك",de:"Finde alle deine Gespräche",pt:"Encontrar todas as tuas conversas"},
    "Gérer les personnages que tu as créés": {en:"Manage the characters you've created",es:"Gestionar los personajes que has creado",ar:"إدارة الشخصيات التي أنشأتها",de:"Verwalte deine erstellten Figuren",pt:"Gerir as personagens que criaste"},
    "Communauté": {en:"Community",es:"Comunidad",ar:"المجتمع",de:"Community",pt:"Comunidade"},
    "Publications et membres CHARIT.AI": {en:"CHARIT.AI posts and members",es:"Publicaciones y miembros de CHARIT.AI",ar:"منشورات وأعضاء CHARIT.AI",de:"Beiträge und Mitglieder von CHARIT.AI",pt:"Publicações e membros da CHARIT.AI"},
    "Compte et sécurité": {en:"Account and security",es:"Cuenta y seguridad",ar:"الحساب والأمان",de:"Konto und Sicherheit",pt:"Conta e segurança"},
    "Connexion, mot de passe et déconnexion": {en:"Sign-in, password and sign-out",es:"Inicio de sesión, contraseña y cierre de sesión",ar:"تسجيل الدخول وكلمة المرور وتسجيل الخروج",de:"Anmeldung, Passwort und Abmeldung",pt:"Início de sessão, palavra-passe e terminar sessão"},
    "Centre d’assistance": {en:"Help center",es:"Centro de ayuda",ar:"مركز المساعدة",de:"Hilfezentrum",pt:"Centro de apoio"},
    "Contacter l’équipe CHARIT.AI et suivre tes demandes": {en:"Contact the CHARIT.AI team and track your requests",es:"Contactar con el equipo de CHARIT.AI y seguir tus solicitudes",ar:"تواصل مع فريق CHARIT.AI وتابع طلباتك",de:"Kontaktiere das CHARIT.AI-Team und verfolge deine Anfragen",pt:"Contactar a equipa CHARIT.AI e acompanhar os teus pedidos"},
    "Créer un compte ou se connecter": {en:"Create an account or sign in",es:"Crear una cuenta o iniciar sesión",ar:"إنشاء حساب أو تسجيل الدخول",de:"Konto erstellen oder anmelden",pt:"Criar conta ou iniciar sessão"}
  };
  function translateText(value) {
    if (typeof value !== "string" || current === "fr") return value;
    if (value.startsWith("Actualisé à ")) {
      const prefix = {en:"Updated at ",es:"Actualizado a las ",ar:"تم التحديث في ",de:"Aktualisiert um ",pt:"Atualizado às "}[current];
      return prefix + value.slice("Actualisé à ".length);
    }
    if (value.startsWith("Actualisation momentanément indisponible")) return uiText["Actualisation momentanément indisponible"][current];
    const exact = uiText[value];
    if (exact?.[current]) return exact[current];
    for (const [suffix, translationsByLanguage] of Object.entries(uiText)) {
      if (suffix.startsWith(" ") && value.endsWith(suffix)) return value.slice(0, -suffix.length) + (translationsByLanguage[current] || suffix);
      if (suffix.endsWith(" ") && value.startsWith(suffix)) return (translationsByLanguage[current] || suffix) + value.slice(suffix.length);
    }
    return value;
  }

  let current = supported.includes(localStorage.getItem(STORAGE_KEY))
    ? localStorage.getItem(STORAGE_KEY) : "en";

  function apply(language) {
    current = supported.includes(language) ? language : "en";
    const t = translations[current];
    document.documentElement.lang = current;
    document.documentElement.dir = current === "ar" ? "rtl" : "ltr";
    const set = (selector, value) => {
      const node = document.querySelector(selector);
      if (node && value) node.textContent = value;
    };
    const shell = shellCopy[current] || shellCopy.fr;
    set(".hero .eyebrow", t.heroEyebrow);
    const vipButton = document.getElementById("vip-offer-button");
    if (vipButton) { vipButton.lastChild.textContent = " " + shell.vip; vipButton.setAttribute("aria-label", shell.vip); }
    const homeGreeting = document.getElementById("home-greeting");
    if (homeGreeting) homeGreeting.textContent = shell.homeGreeting;
    const homeText = document.querySelector(".home-welcome p");
    if (homeText) homeText.textContent = shell.homeText;
    const homePrimary = document.querySelector(".home-action-primary");
    if (homePrimary) homePrimary.firstChild.textContent = shell.exploreCharacters + " ";
    const homeCreate = document.getElementById("home-create-character");
    if (homeCreate) homeCreate.textContent = shell.createMine;
    const promise = document.querySelector(".home-promise");
    if (promise) promise.setAttribute("aria-label", shell.possibilities);
    const promiseLabels = promise?.querySelectorAll("span");
    [shell.discover, shell.discuss, shell.imagine].forEach((label, i) => { if (promiseLabels?.[i]) promiseLabels[i].lastChild.textContent = " " + label; });
    set("#trending .section-heading .eyebrow", shell.trendingEyebrow);
    set("#trending-updated", shell.rankingUpdated);
    const trendingTabs = document.querySelectorAll(".trending-tab");
    if (trendingTabs[0]) trendingTabs[0].textContent = shell.community;
    if (trendingTabs[1]) trendingTabs[1].textContent = shell.originals;
    const trendingStatus = document.querySelector("#trending-rail .chat-status");
    if (trendingStatus) trendingStatus.textContent = shell.calculatingTrends;
    const discoverEyebrow = document.querySelector("#discover .section-heading .eyebrow");
    if (discoverEyebrow) discoverEyebrow.textContent = shell.exploreEyebrow;
    const browseHeading = document.querySelector("#character-categories .section-heading .eyebrow");
    if (browseHeading) browseHeading.textContent = shell.browse;
    const searchInput = document.getElementById("character-search");
    if (searchInput) searchInput.setAttribute("aria-label", shell.searchLabel);
    document.querySelectorAll("[data-nav-dot='community']").forEach(node => node.setAttribute("aria-label", shell.newItems));
    document.querySelectorAll("[data-nav-dot='discover']").forEach(node => node.setAttribute("aria-label", shell.newCharacters));
    const heroTitle = document.querySelector(".hero h1");
    if (heroTitle) {
      heroTitle.replaceChildren(document.createTextNode(t.heroTitle));
      heroTitle.append(document.createElement("br"));
      const span = document.createElement("span");
      span.textContent = t.heroTitle2;
      heroTitle.append(span);
    }
    set(".hero > p", t.heroText);
    const search = document.getElementById("character-search");
    if (search) search.placeholder = t.search;
    const trendingHeading = document.querySelector("#trending .section-heading h2");
    if (trendingHeading) trendingHeading.textContent = t.trendingTitle || translations.fr.trendingTitle;
    const discoverHeading = document.querySelector("#discover .section-heading h2");
    if (discoverHeading) discoverHeading.textContent = t.discover;
    const categoriesHeading = document.querySelector("#character-categories .section-heading h2");
    if (categoriesHeading) categoriesHeading.textContent = t.categories;
    set(".category[data-category='all']", "✦ " + t.all);
    set(".creator-banner .eyebrow", t.createEyebrow);
    const creatorTitle = document.querySelector(".creator-banner h2");
    if (creatorTitle) {
      creatorTitle.replaceChildren(document.createTextNode(t.createTitle));
    }
    set(".creator-banner p", t.createText);
    set("#create-character", t.createButton);
    const navLabels = document.querySelectorAll(".bottom-nav .nav-item > .nav-label");
    [t.home, t.exploreNav, t.trendingNav, t.createNav, t.messagesNav, t.profile].forEach((label, i) => {
      if (navLabels[i]) navLabels[i].textContent = label;
    });
    const historyButton = document.getElementById("conversations-button");
    if (historyButton) {
      historyButton.setAttribute("aria-label", t.history);
      historyButton.title = t.history;
    }
    const button = document.getElementById("settings-button");
    if (button) {
      button.setAttribute("aria-label", t.settings);
      button.title = t.settings;
    }
    document.querySelectorAll(".section-heading > a").forEach(link => {
      link.textContent = t.viewAll;
    });
    const eyebrow = document.querySelectorAll(".section-heading .eyebrow");
    if (eyebrow[0]) eyebrow[0].textContent = t.explore;
    if (eyebrow[1]) eyebrow[1].textContent = t.handpicked;
    document.dispatchEvent(new CustomEvent("niyya:language-changed", { detail: { language: current } }));
  }

  const THEME_STORAGE_KEY = "niyya-theme";

  function getTheme() {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === "light" ? "light" : "dark";
    } catch {
      return document.documentElement.dataset.theme === "light" ? "light" : "dark";
    }
  }

  function applyTheme(theme) {
    const selected = theme === "light" ? "light" : "dark";
    document.documentElement.dataset.theme = selected;
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.content = selected === "light" ? "#f4f5f8" : "#080808";
    try { localStorage.setItem(THEME_STORAGE_KEY, selected); } catch {}
    document.dispatchEvent(new CustomEvent("niyya:theme-changed", { detail: { theme: selected } }));
    return selected;
  }

  window.NiyyaTheme = Object.freeze({ get: getTheme, apply: applyTheme });

  function openSettings() {
    document.querySelector(".niyya-modal")?.remove();
    const t = translations[current];
    const modal = document.createElement("div");
    modal.className = "niyya-modal";
    const panel = document.createElement("section");
    panel.className = "modal-panel language-settings";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    const title = document.createElement("h2");
    title.textContent = t.settings;

    const languageLabel = document.createElement("label");
    languageLabel.textContent = t.language;
    languageLabel.htmlFor = "niyya-language-select";
    const languageSelect = document.createElement("select");
    languageSelect.id = "niyya-language-select";
    languageSelect.className = "language-select";
    [["fr","Français"],["en","English"],["es","Español"],["ar","العربية"],["de","Deutsch"],["pt","Português"]].forEach(([value,name]) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = name;
      option.selected = value === current;
      languageSelect.append(option);
    });

    const lengthLabel = document.createElement("label");
    lengthLabel.textContent = current === "en" ? "Reply length" : current === "es" ? "Longitud de las respuestas" : current === "ar" ? "طول الردود" : current === "de" ? "Antwortlänge" : current === "pt" ? "Tamanho das respostas" : "Longueur des réponses";
    lengthLabel.htmlFor = "niyya-response-length";
    const lengthSelect = document.createElement("select");
    lengthSelect.id = "niyya-response-length";
    lengthSelect.className = "language-select";
    const lengthOptions = current === "en"
      ? [["short","Short"],["normal","Balanced"],["long","Detailed"]]
      : current === "es"
        ? [["short","Cortas"],["normal","Equilibradas"],["long","Detalladas"]]
        : current === "ar"
          ? [["short","قصيرة"],["normal","متوازنة"],["long","مفصلة"]]
          : current === "de" ? [["short","Kurz"],["normal","Ausgewogen"],["long","Detailliert"]]
          : current === "pt" ? [["short","Curtas"],["normal","Equilibradas"],["long","Detalhadas"]]
          : [["short","Courtes"],["normal","Équilibrées"],["long","Détaillées"]];
    lengthOptions.forEach(([value,name]) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = name;
      lengthSelect.append(option);
    });

    const themeLabel = document.createElement("label");
    themeLabel.textContent = current === "en" ? "Appearance" : current === "es" ? "Apariencia" : current === "ar" ? "المظهر" : current === "de" ? "Darstellung" : current === "pt" ? "Aparência" : "Apparence";
    themeLabel.htmlFor = "niyya-theme-select";
    const themeSelect = document.createElement("select");
    themeSelect.id = "niyya-theme-select";
    themeSelect.className = "language-select";
    const renderThemeOptions = () => {
      const options = current === "en"
        ? [["dark","Dark"],["light","Light"]]
        : current === "es"
          ? [["dark","Oscuro"],["light","Claro"]]
          : current === "ar"
            ? [["dark","داكن"],["light","فاتح"]]
            : current === "de" ? [["dark","Dunkel"],["light","Hell"]]
            : current === "pt" ? [["dark","Escuro"],["light","Claro"]]
            : [["dark","Sombre"],["light","Clair"]];
      themeSelect.replaceChildren();
      options.forEach(([value,name]) => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = name;
        option.selected = value === getTheme();
        themeSelect.append(option);
      });
    };
    renderThemeOptions();
    themeSelect.addEventListener("change", () => applyTheme(themeSelect.value));

    const pauseLabel = document.createElement("label");
    pauseLabel.className = "settings-toggle";
    const pauseCheckbox = document.createElement("input");
    pauseCheckbox.type = "checkbox";
    pauseCheckbox.id = "niyya-thinking-pause";
    const pauseText = document.createElement("span");
    pauseText.textContent = current === "en" ? "Show thinking indicator" : current === "es" ? "Mostrar indicador de reflexión" : current === "ar" ? "إظهار مؤشر التفكير" : current === "de" ? "Denkhinweis anzeigen" : current === "pt" ? "Mostrar indicador de pensamento" : "Afficher l’indicateur de réflexion";
    pauseLabel.append(pauseCheckbox, pauseText);
    pauseCheckbox.addEventListener("change", () => save({ thinkingPause: pauseCheckbox.checked }));

    const policyLinks = document.createElement("div");
    policyLinks.className = "settings-policy-links";
    const termsLink = document.createElement("a");
    termsLink.href = "/terms.html";
    termsLink.textContent = current === "en" ? "Terms of use" : current === "es" ? "Términos de uso" : current === "ar" ? "شروط الاستخدام" : current === "de" ? "Nutzungsbedingungen" : current === "pt" ? "Termos de uso" : "Conditions d’utilisation";
    const privacyLink = document.createElement("a");
    privacyLink.href = "/privacy.html";
    privacyLink.textContent = current === "en" ? "Privacy policy" : current === "es" ? "Política de privacidad" : current === "ar" ? "سياسة الخصوصية" : current === "de" ? "Datenschutzerklärung" : current === "pt" ? "Política de privacidade" : "Politique de confidentialité";
    policyLinks.append(termsLink, privacyLink);

    const note = document.createElement("p");
    note.className = "language-saved";
    note.setAttribute("role", "status");
    note.textContent = t.saved;
    const close = document.createElement("button");
    close.type = "button";
    close.className = "chat-send";
    close.textContent = t.close;
    close.addEventListener("click", () => modal.remove());

    let settingsReady = false;
    let saveInProgress = false;
    const ensureSettingsSession = async () => {
      try {
        await window.NiyyaAPI.getSession();
      } catch {
        await window.NiyyaAPI.createGuest();
      }
    };
    const save = async payload => {
      if (!settingsReady || saveInProgress) return;
      saveInProgress = true;
      note.textContent = current === "en" ? "Saving…" : current === "es" ? "Guardando…" : current === "ar" ? "جارٍ الحفظ…" : current === "de" ? "Wird gespeichert…" : current === "pt" ? "A guardar…" : "Enregistrement…";
      try {
        await window.NiyyaAPI.updateSettings(payload);
        if (Object.prototype.hasOwnProperty.call(payload, "thinkingPause")) {
          localStorage.setItem("niyya-thinking-pause", payload.thinkingPause ? "1" : "0");
        }
        note.textContent = translations[current].saved;
      } catch (error) {
        note.textContent = error.message || (current === "en" ? "Could not save settings." : "Impossible d’enregistrer les paramètres.");
      } finally {
        saveInProgress = false;
      }
    };

    languageSelect.addEventListener("change", async () => {
      const next = languageSelect.value;
      try {
        await ensureSettingsSession();
        await window.NiyyaAPI.updateSettings({ language: next });
        localStorage.setItem(STORAGE_KEY, next);
        apply(next);
        const updated = translations[current];
        title.textContent = updated.settings;
        languageLabel.textContent = updated.language;
        lengthLabel.textContent = current === "en" ? "Reply length" : current === "es" ? "Longitud de las respuestas" : current === "ar" ? "طول الردود" : current === "de" ? "Antwortlänge" : current === "pt" ? "Tamanho das respostas" : "Longueur des réponses";
        themeLabel.textContent = current === "en" ? "Appearance" : current === "es" ? "Apariencia" : current === "ar" ? "المظهر" : current === "de" ? "Darstellung" : current === "pt" ? "Aparência" : "Apparence";
        renderThemeOptions();
        pauseText.textContent = current === "en" ? "Show thinking indicator" : current === "es" ? "Mostrar indicador de reflexión" : current === "ar" ? "إظهار مؤشر التفكير" : current === "de" ? "Denkhinweis anzeigen" : current === "pt" ? "Mostrar indicador de pensamento" : "Afficher l’indicateur de réflexion";
        termsLink.textContent = current === "en" ? "Terms of use" : current === "es" ? "Términos de uso" : current === "ar" ? "شروط الاستخدام" : current === "de" ? "Nutzungsbedingungen" : current === "pt" ? "Termos de uso" : "Conditions d’utilisation";
        privacyLink.textContent = current === "en" ? "Privacy policy" : current === "es" ? "Política de privacidad" : current === "ar" ? "سياسة الخصوصية" : current === "de" ? "Datenschutzerklärung" : current === "pt" ? "Política de privacidade" : "Politique de confidentialité";
        note.textContent = updated.saved;
        close.textContent = updated.close;
        const nextOptions = current === "en"
          ? [["short","Short"],["normal","Balanced"],["long","Detailed"]]
          : current === "es"
            ? [["short","Cortas"],["normal","Equilibradas"],["long","Detalladas"]]
            : current === "ar"
              ? [["short","قصيرة"],["normal","متوازنة"],["long","مفصلة"]]
              : current === "de" ? [["short","Kurz"],["normal","Ausgewogen"],["long","Detailliert"]]
              : current === "pt" ? [["short","Curtas"],["normal","Equilibradas"],["long","Detalhadas"]]
              : [["short","Courtes"],["normal","Équilibrées"],["long","Détaillées"]];
        const selectedLength = lengthSelect.value || "normal";
        lengthSelect.replaceChildren();
        nextOptions.forEach(([value,name]) => {
          const option = document.createElement("option");
          option.value = value;
          option.textContent = name;
          option.selected = value === selectedLength;
          lengthSelect.append(option);
        });
      } catch (error) {
        note.textContent = error.message || "Impossible d’enregistrer la langue.";
        languageSelect.value = current;
      }
    });
    lengthSelect.addEventListener("change", () => save({ responseLength: lengthSelect.value }));

    panel.append(title, languageLabel, languageSelect, lengthLabel, lengthSelect, themeLabel, themeSelect, pauseLabel, policyLinks, note, close);
    modal.append(panel);
    modal.addEventListener("click", event => {
      if (event.target === modal) modal.remove();
    });
    document.body.append(modal);

    ensureSettingsSession()
      .then(() => window.NiyyaAPI.getSettings())
      .then(data => {
        const settings = data.settings || {};
        if (!localStorage.getItem(STORAGE_KEY) && supported.includes(settings.language)) {
          apply(settings.language);
          languageSelect.value = settings.language;
          title.textContent = translations[current].settings;
          languageLabel.textContent = translations[current].language;
          close.textContent = translations[current].close;
        }
        lengthSelect.value = ["short","normal","long"].includes(settings.responseLength)
          ? settings.responseLength : "normal";
        pauseCheckbox.checked = settings.thinkingPause !== false;
        localStorage.setItem("niyya-thinking-pause", pauseCheckbox.checked ? "1" : "0");
        settingsReady = true;
      })
      .catch(error => {
        note.textContent = error.message || "Impossible de charger les paramètres.";
      });
  }

  document.addEventListener("DOMContentLoaded", () => {
    apply(current);
    applyTheme(getTheme());
    document.getElementById("settings-button")?.addEventListener("click", openSettings);
    window.NiyyaAPI?.getSession()
      .then(() => window.NiyyaAPI.getSettings())
      .then(data => {
        const settings = data.settings || {};
        if (!localStorage.getItem(STORAGE_KEY) && supported.includes(settings.language)) {
          apply(settings.language);
        }
        if (typeof settings.thinkingPause === "boolean") {
          localStorage.setItem("niyya-thinking-pause", settings.thinkingPause ? "1" : "0");
        }
      })
      .catch(() => {});
  });

  window.NiyyaI18n = Object.freeze({
    getLanguage: () => current,
    translate: key => translations[current][key] || translations.fr[key] || key,
    translateText,
    apply
  });
})();
