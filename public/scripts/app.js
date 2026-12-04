/* =================================
   CHARIT.AI V2 — MAIN APPLICATION
================================= */

document.addEventListener("DOMContentLoaded", () => {
  const THEME_STORAGE_KEY = "charitai-theme";
  function applyAppearance(theme, persist = true) {
    const selected = theme === "light" ? "light" : "dark";
    document.documentElement.dataset.theme = selected;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", selected === "light" ? "#f5f7fb" : "#050505");
    if (persist) {
      try { localStorage.setItem(THEME_STORAGE_KEY, selected); } catch {}
    }
    document.querySelectorAll("[data-theme-choice]").forEach(button => {
      const active = button.dataset.themeChoice === selected;
      button.setAttribute("aria-pressed", String(active));
    });
  }
  let savedAppearance = "dark";
  try { savedAppearance = localStorage.getItem(THEME_STORAGE_KEY) || "dark"; } catch {}
  applyAppearance(savedAppearance, false);
  const searchInput = document.getElementById("character-search");
  const grid = document.getElementById("character-grid");

  let characters = [];
  let discoveryOrder = [];
  let favoriteIds = new Set();
  let activeView = "discover";
  let activeCategory = "all";
  let guestReady = false;
  let activeConversation = null;
  let activeCharacterId = null;

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = window.NiyyaI18n?.translateText?.(text) || text;
    return node;
  }

  async function compressProfileAvatar(file) {
    if (!file || !/^image\/(jpeg|png|webp)$/i.test(file.type) || file.size > 8 * 1024 * 1024) {
      throw new Error("Choisis une image JPG, PNG ou WebP de moins de 8 Mo.");
    }
    return new Promise((resolve, reject) => {
      const objectUrl = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => {
        URL.revokeObjectURL(objectUrl);
        const scale = Math.min(1, 256 / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const context = canvas.getContext("2d");
        if (!context) return reject(new Error("Impossible de préparer cette image."));
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const qualities = [0.82, 0.72, 0.62, 0.52];
        const encode = index => canvas.toBlob(blob => {
          if (!blob) return reject(new Error("Impossible de compresser cette image."));
          if (blob.size > 60 * 1024 && index < qualities.length - 1) return encode(index + 1);
          if (blob.size > 60 * 1024) return reject(new Error("Cette photo est trop lourde. Essaie une image plus simple."));
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ""));
          reader.onerror = () => reject(new Error("Impossible de lire cette image."));
          reader.readAsDataURL(blob);
        }, "image/jpeg", qualities[index]);
        encode(0);
      };
      image.onerror = () => { URL.revokeObjectURL(objectUrl); reject(new Error("Cette image ne peut pas être ouverte.")); };
      image.src = objectUrl;
    });
  }

  const t = key => window.NiyyaI18n?.translate(key) || key;

  // Keep overlays aligned with the visible iOS Safari viewport when the keyboard opens.
  function syncVisibleViewport() {
    const viewport = window.visualViewport;
    const height = viewport?.height || window.innerHeight;
    const top = viewport?.offsetTop || 0;
    document.documentElement.style.setProperty("--niyya-viewport-height", height + "px");
    document.documentElement.style.setProperty("--niyya-viewport-top", top + "px");
  }
  syncVisibleViewport();
  window.addEventListener("resize", syncVisibleViewport, { passive: true });
  window.visualViewport?.addEventListener("resize", syncVisibleViewport, { passive: true });
  window.visualViewport?.addEventListener("scroll", syncVisibleViewport, { passive: true });

  // Immobilise l'accueil derrière les fenêtres, notamment sur Safari iOS.
  let modalPageLocked = false;
  let modalScrollY = 0;
  let previousBodyStyle = null;

  function lockPageBehindModal() {
    if (!modalPageLocked) {
      modalScrollY = window.scrollY || window.pageYOffset || 0;
      previousBodyStyle = document.body.getAttribute("style");
      document.documentElement.classList.add("niyya-modal-open");
      document.body.classList.add("niyya-modal-open");
      document.body.style.position = "fixed";
      document.body.style.top = "-" + modalScrollY + "px";
      document.body.style.left = "0";
      document.body.style.right = "0";
      document.body.style.width = "100%";
      document.body.style.overflow = "hidden";
      const shell = document.querySelector(".app-shell");
      if (shell) {
        shell.setAttribute("aria-hidden", "true");
        shell.inert = true;
      }
      modalPageLocked = true;
    }
    syncVisibleViewport();
  }

  function unlockPageAfterModal() {
    if (!modalPageLocked) return;
    document.documentElement.classList.remove("niyya-modal-open");
    document.body.classList.remove("niyya-modal-open");
    if (previousBodyStyle === null) document.body.removeAttribute("style");
    else document.body.setAttribute("style", previousBodyStyle);
    const shell = document.querySelector(".app-shell");
    if (shell) {
      shell.removeAttribute("aria-hidden");
      shell.inert = false;
    }
    modalPageLocked = false;
    window.scrollTo(0, modalScrollY);
    previousBodyStyle = null;
  }

  const modalObserver = new MutationObserver(() => {
    const blockingModal = document.querySelector(".niyya-modal:not(.creator-fullscreen-modal):not(.chat-fullscreen-modal)");
    if (blockingModal) lockPageBehindModal();
    else unlockPageAfterModal();
  });
  modalObserver.observe(document.body, { childList: true });

  function setActiveNav(href) {
    document.querySelectorAll(".bottom-nav .nav-item").forEach(link => {
      const selected = link.getAttribute("href") === href;
      link.classList.toggle("selected", selected);
      if (selected) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }

  let trendingData = { trending: [], official: [] };
  let trendingScope = "all";
  function renderTrending() {
    const rail = document.getElementById("trending-rail");
    if (!rail) return;
    const items = trendingScope === "official" ? trendingData.official : trendingData.trending;
    rail.replaceChildren();
    if (!items.length) {
      rail.append(element("p", "trending-empty", "Pas encore assez d'activité récente pour établir ce classement."));
      return;
    }
    items.forEach(character => {
      const card = element("article", "trending-card");
      card.setAttribute("role", "button"); card.tabIndex = 0;
      const rank = element("span", "trending-rank", "#" + character.rank);
      const art = element("div", "trending-art");
      if (character.avatar_url) {
        const image = element("img", "", ""); image.src = character.avatar_url;
        image.alt = ""; image.loading = "lazy"; art.append(image);
      } else art.append(element("span", "", (character.name || "N").slice(0,1).toUpperCase()));
      const info = element("div", "trending-info");
      info.append(element("h3", "", character.name));
      info.append(element("p", "", character.tagline || "Personnage à découvrir"));
      info.append(element("span", "trending-metrics", Number(character.message_count || 0).toLocaleString() + " messages envoyés au total"));
      info.append(element("span", "trending-metrics", Number(character.total_users || 0).toLocaleString() + " comptes au total"));
      info.append(element("span", "trending-metrics", Number(character.messages_7d || 0).toLocaleString() + " messages · 7 j"));
      info.append(element("span", "trending-metrics", Number(character.users_7d||0).toLocaleString() + " membres · " + Number(character.favorites_7d||0).toLocaleString() + " favoris"));
      if (Number(character.community_posts_7d||0)+Number(character.community_likes_7d||0)+Number(character.community_comments_7d||0)+Number(character.community_shares_7d||0)>0) info.append(element("span", "trending-metrics", Number(character.community_posts_7d||0).toLocaleString()+" publications · "+Number(character.community_likes_7d||0).toLocaleString()+" j’aime · "+Number(character.community_comments_7d||0).toLocaleString()+" commentaires · "+Number(character.community_shares_7d||0).toLocaleString()+" partages · 7 j"));
      if (character.growth_pct !== null && character.growth_pct > 0)
        info.append(element("span", "trending-growth", "↗ +" + character.growth_pct + "%"));
      card.append(rank, art, info);
      const open = () => openProfile(character, card);
      card.addEventListener("click", open);
      card.addEventListener("keydown", event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); open(); } });
      rail.append(card);
    });
  }
  async function loadTrending() {
    const rail = document.getElementById("trending-rail");
    if (!rail) return;
    try {
      const data = await window.NiyyaAPI.getTrendingCharacters();
      trendingData = { trending: Array.isArray(data.trending) ? data.trending : [], official: Array.isArray(data.official) ? data.official : [] };
      const updatedLabel = document.getElementById("trending-updated");
      const updatedAt = data.updated_at ? new Date(data.updated_at) : new Date();
      if (updatedLabel && !Number.isNaN(updatedAt.getTime())) {
        const stamp = "Actualisé à " + updatedAt.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
        updatedLabel.textContent = window.NiyyaI18n?.translateText?.(stamp) || stamp;
      }
      renderTrending();
    } catch (error) {
      const updatedLabel = document.getElementById("trending-updated");
      if (updatedLabel) updatedLabel.textContent = window.NiyyaI18n?.translateText?.("Actualisation momentanément indisponible") || "Actualisation momentanément indisponible";
      console.warn("Actualisation des tendances indisponible :", error.message);
      rail.replaceChildren(element("p", "trending-empty", "Les tendances sont momentanément indisponibles."));
    }
  }
  document.querySelectorAll("[data-trending-scope]").forEach(button => button.addEventListener("click", () => {
    trendingScope = button.dataset.trendingScope === "official" ? "official" : "all";
    document.querySelectorAll("[data-trending-scope]").forEach(tab => tab.classList.toggle("active", tab === button));
    renderTrending();
  }));

  function renderCharacters() {
    const term = searchInput.value.trim().toLocaleLowerCase();
    grid.replaceChildren();
    grid.setAttribute("aria-busy", "false");

    const orderedCharacters = discoveryOrder.length === characters.length
      ? discoveryOrder
      : characters;
    const filtered = orderedCharacters.filter(character => {
      const category = (character.category || "all").toLowerCase();
      const matchesCategory = activeCategory === "all" ||
        category === activeCategory;
      const searchable = [
        character.name, character.tagline, character.short_bio,
        character.backstory, character.category,
        ...(Array.isArray(character.tags) ? character.tags : [])
      ];
      const matchesSearch = searchable
        .some(value => String(value || "").toLocaleLowerCase().includes(term));
      const matchesView = activeView !== "favorites" || favoriteIds.has(character.id);
      return matchesCategory && matchesSearch && matchesView;
    });

    if (!filtered.length) {
      const empty = element("div", "empty-state discovery-empty");
      empty.append(element("p", "", t("noCharacters")));
      const reset = element("button", "discovery-reset", t("resetDiscovery"));
      reset.type = "button";
      reset.addEventListener("click", () => {
        searchInput.value = "";
        activeCategory = "all";
        renderCategories();
        renderCharacters();
        searchInput.focus();
      });
      empty.append(reset);
      grid.append(empty);
      return;
    }

    filtered.forEach((character, index) => {
      const card = element("article", "character-card");
      card.dataset.category = character.category || "all";
      const art = element("div", "character-art art-" + ["one","two","three","four"][index % 4]);
      const isOfficialCharacter = character.creator_pseudonym === "CHARIT.AI";
      const label = element("span", "art-label",
        isOfficialCharacter ? "CHARIT.AI ORIGINAL" : t("communityArtLabel"));
      art.append(label);
      if (character.avatar_url) {
        const portrait = element("img", "character-portrait");
        portrait.src = character.avatar_url;
        portrait.alt = character.name || "Portrait du personnage";
        portrait.loading = "lazy";
        portrait.decoding = "async";
        portrait.addEventListener("error", () => {
          portrait.remove();
          art.append(element("span", "character-symbol", (character.name || "N").slice(0,1).toUpperCase()));
        }, { once: true });
        art.append(portrait);
      } else {
        art.append(element("span", "character-symbol", (character.name || "N").slice(0,1).toUpperCase()));
      }

      const info = element("div", "character-info");
      info.append(
        element("h3", "", character.name),
        element("p", "", character.tagline || "Un personnage à découvrir."),
        element("span", "character-tag",
          isOfficialCharacter ? t("officialTag") : t("communityCharacterTag"))
      );
      if (!isOfficialCharacter && character.creator_pseudonym) {
        info.append(element("span", "character-creator", "Créé par " + character.creator_pseudonym));
      }
      info.append(element("span", "character-message-count",
        Number(character.message_count || 0).toLocaleString() + " messages"));
      const button = element("button", "chat-button", t("discoverButton"));
      button.type = "button";
      button.addEventListener("click", () => openProfile(character, button));
      info.append(button);
      const favorite = element("button", "favorite-toggle" + (favoriteIds.has(character.id) ? " is-favorite" : ""), (favoriteIds.has(character.id) ? "♥" : "♡") + " " + String(character.like_count || 0));
      favorite.type = "button";
      favorite.dataset.favoriteId = character.id;
      favorite.dataset.likeCount = String(character.like_count || 0);
      favorite.setAttribute("aria-label", favoriteIds.has(character.id) ? "Retirer ton J'aime" : "J'aime ce personnage");
      favorite.setAttribute("aria-pressed", favoriteIds.has(character.id) ? "true" : "false");
      favorite.addEventListener("click", () => toggleFavorite(character, favorite));
      card.append(art, info, favorite);
      grid.append(card);
    });
  }

  function paintFavorite(characterId, saved) {
    document.querySelectorAll('[data-favorite-id="' + characterId + '"]').forEach(control => {
      control.classList.toggle("is-favorite", saved);
      control.setAttribute("aria-pressed", saved ? "true" : "false");
      const count = Number(control.dataset.likeCount || 0);
      if (control.classList.contains("profile-favorite")) {
        control.textContent = (saved ? "♥ J'aime" : "♡ J'aime") + (count ? " · " + count : "");
      } else {
        control.textContent = (saved ? "♥" : "♡") + " " + count;
        control.setAttribute("aria-label", saved ? "Retirer ton J'aime" : "J'aime ce personnage");
      }
    });
    if (activeView === "favorites" && !saved) {
      document.querySelectorAll('.character-card [data-favorite-id="' + characterId + '"]')
        .forEach(control => control.closest(".character-card")?.remove());
      if (!grid.querySelector(".character-card")) {
        grid.append(element("p", "empty-state", t("noCharacters")));
      }
    }
  }

  async function toggleFavorite(character, button) {
    if (!character?.id || button?.dataset.busy === "true") return;
    const wasSaved = favoriteIds.has(character.id);
    const saved = !wasSaved;
    favoriteIds[saved ? "add" : "delete"](character.id);
    document.querySelectorAll('[data-favorite-id="' + character.id + '"]')
      .forEach(control => { control.dataset.busy = "true"; control.disabled = true; });
    paintFavorite(character.id, saved);
    try {
      await ensureGuest();
      const result = saved
        ? await window.NiyyaAPI.addFavorite(character.id)
        : await window.NiyyaAPI.removeFavorite(character.id);
      if (result.likeCount !== undefined) {
        document.querySelectorAll('[data-favorite-id="' + character.id + '"]')
          .forEach(control => { control.dataset.likeCount = String(result.likeCount); });
        characters.forEach(item => {
          if (item.id === character.id) item.like_count = result.likeCount;
        });
        paintFavorite(character.id, saved);
      }
    } catch (error) {
      favoriteIds[wasSaved ? "add" : "delete"](character.id);
      paintFavorite(character.id, wasSaved);
      showToast(error.message || t("genericError"));
    } finally {
      document.querySelectorAll('[data-favorite-id="' + character.id + '"]')
        .forEach(control => { control.dataset.busy = "false"; control.disabled = false; });
    }
  }

  function showToast(message) {
    document.querySelector(".niyya-toast")?.remove();
    const toast = element("div", "niyya-toast", message);
    document.body.append(toast);
    window.setTimeout(() => toast.remove(), 3200);
  }

  function renderCategories() {
    const list = document.querySelector(".category-list");
    if (!list) return;
    list.replaceChildren();
    const categories = ["all", ...new Set(
      characters.map(character => String(character.category || "original").toLowerCase())
    )];
    categories.forEach(category => {
      const key = category === "all" ? "all" :
        category === "comedy" ? "categoryComedy" :
        category === "friendship" ? "categoryFriendship" :
        category === "mystery" ? "categoryMystery" :
        category === "adventure" ? "categoryAdventure" :
        category === "anime" ? "categoryAnime" :
        category === "fantasy" ? "categoryFantasy" :
        category === "science-fiction" ? "categoryScienceFiction" :
        "categoryOriginal";
      const button = element("button", "category" + (activeCategory === category ? " active" : ""),
        (category === "all" ? "✦ " : "") + t(key));
      button.type = "button";
      button.dataset.category = category;
      button.addEventListener("click", () => {
        activeCategory = category;
        list.querySelectorAll(".category").forEach(item =>
          item.classList.toggle("active", item === button));
        renderCharacters();
      });
      list.append(button);
    });
  }


  function shuffleDiscoveryCharacters(source = characters) {
    const shuffled = [...source];
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
    }
    return shuffled;
  }

  let activeHistoryCleanup = null;
  async function openConversationHistory() {
    activeHistoryCleanup?.();
    setActiveNav("#messages");
    window.location.hash = "messages";
    document.querySelector(".niyya-modal")?.remove();
    document.querySelector(".niyya-account-page")?.remove();
    const page = element("div", "niyya-messages-page");
    const panel = element("section", "modal-panel history-panel niyya-messages-panel");
    panel.setAttribute("aria-label", "Mes conversations");
    const header = element("div", "history-heading");
    header.append(element("span", "eyebrow", "CHARIT.AI"), element("h2", "", t("history")));
    const list = element("div", "history-list");
    list.append(element("p", "chat-status", t("historyLoading")));
    panel.append(header, list); page.append(panel); document.body.append(page);
    let refreshInProgress = false, refreshTimer = null;
    const refreshHistory = async () => {
      if (!page.isConnected || document.hidden || refreshInProgress) return;
      refreshInProgress = true;
      try {
        const data = await window.NiyyaAPI.getConversations();
        if (!page.isConnected) return;
        const conversations = Array.isArray(data.conversations) ? data.conversations : [];
        const rows = [];
        if (!conversations.length) rows.push(element("p", "empty-state", t("historyEmpty")));
        const adSlot = element("aside", "history-ad-slot");
        adSlot.dataset.adSlot = "history"; adSlot.hidden = true;
        adSlot.setAttribute("aria-hidden", "true"); adSlot.setAttribute("aria-label", "Espace sponsorisé");
        rows.push(adSlot);
        conversations.forEach(conversation => {
          const row = element("button", "history-row"); row.type = "button";
          const avatar = element("span", "history-avatar", (conversation.character_name || "N").slice(0,1).toUpperCase());
          if (conversation.character_avatar) {
            const portrait = element("img", "history-avatar-image");
            portrait.src = conversation.character_avatar;
            portrait.alt = "";
            portrait.loading = "lazy";
            portrait.addEventListener("error", () => portrait.remove(), { once: true });
            avatar.replaceChildren(portrait);
          }
          const details = element("span", "history-details");
          details.append(element("strong", "", conversation.character_name || "Personnage"), element("small", "", conversation.title || "Conversation"));
          const date = conversation.updated_at ? new Date(conversation.updated_at).toLocaleDateString(window.NiyyaI18n?.getLanguage() || "en", {day:"numeric",month:"short"}) : "";
          row.append(avatar, details, element("span", "history-date", date));
          row.addEventListener("click", async () => {
            row.disabled = true;
            try {
              const result = await window.NiyyaAPI.getCharacter(conversation.character_id);
              if (!result.character) throw new Error("Personnage introuvable.");
              activeHistoryCleanup?.(); openChat(result.character, null, conversation.id);
            } catch (error) { row.disabled = false; showToast(error.message || "Impossible d'ouvrir cette conversation."); }
          });
          rows.push(row);
        });
        list.replaceChildren(...rows);
      } catch (error) {
        if (!list.querySelector(".history-row")) list.replaceChildren(element("p", "empty-state", error.message || t("historyError")));
      } finally { refreshInProgress = false; }
    };
    const refreshOnReturn = () => { if (!document.hidden) refreshHistory(); };
    const cleanup = () => {
      if (refreshTimer) clearInterval(refreshTimer);
      window.removeEventListener("focus", refreshOnReturn);
      document.removeEventListener("visibilitychange", refreshOnReturn);
      page.remove();
      if (activeHistoryCleanup === cleanup) activeHistoryCleanup = null;
    };
    activeHistoryCleanup = cleanup;
    document.querySelector(".bottom-nav")?.addEventListener("click", cleanup, {once:true});
    window.addEventListener("focus", refreshOnReturn);
    document.addEventListener("visibilitychange", refreshOnReturn);
    try { await ensureGuest(); await refreshHistory(); refreshTimer = setInterval(refreshHistory, 30000); }
    catch (error) { list.replaceChildren(element("p", "empty-state", error.message || t("historyError"))); }
  }

  async function refreshQuota() {
    const badge = document.getElementById("quota-balance");
    if (!badge) return;
    try {
      const data = await window.NiyyaAPI.getQuota();
      const rewardedButton = document.getElementById("rewarded-ad-button");
      if (rewardedButton?.dataset.initialized === "true") {
        rewardedButton.hidden = data.tier === "vip" ||
          Number(data.remaining ?? 1) > 0 ||
          Number(data.rewardedVideosRemaining || 0) <= 0 ||
          Number(data.globalResponsesRemaining || 0) < 10;
      }
      const lang = window.NiyyaI18n?.getLanguage() || "en";
      if (data.tier === "vip") {
        badge.textContent = lang === "en" ? "VIP · Extended access" :
          lang === "es" ? "VIP · Acceso ampliado" :
          lang === "ar" ? "VIP · وصول موسّع" : "VIP · Accès étendu";
        badge.title = lang === "en" ? "VIP access is active; subject to fair-use protections." :
          lang === "es" ? "El acceso VIP está activo, sujeto a reglas de uso razonable." :
          lang === "ar" ? "اشتراك VIP نشط وفق قواعد الاستخدام العادل." : "Accès VIP actif, soumis aux règles d’utilisation raisonnable.";
      } else {
        const labels = {
          fr: `${data.remaining} messages restants`,
          en: `${data.remaining} messages remaining`,
          es: `${data.remaining} mensajes restantes`,
          ar: `${data.remaining} رسالة متبقية`
        };
        badge.textContent = String(data.remaining);
        badge.setAttribute("aria-label", labels[lang] || labels.fr);
        badge.title = labels[lang] || labels.fr;
      }
      return data;
    } catch {
      badge.textContent = "—";
      badge.setAttribute("aria-label", "Connecte-toi pour voir ton quota.");
      badge.title = "Connecte-toi pour voir ton quota.";
      return null;
    }
  }

  async function ensureGuest() {
    if (guestReady) return;
    try {
      await window.NiyyaAPI.getSession();
    } catch {
      await window.NiyyaAPI.createGuest();
    }
    guestReady = true;
  }

  function openChatShell(character) {
    setActiveNav("#messages");
    window.location.hash = "messages";
    document.querySelector(".niyya-modal")?.remove();
    const modal = element("div", "niyya-modal chat-fullscreen-modal");
    const panel = element("section", "modal-panel chat-panel chat-fullscreen-panel");
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-label", "Conversation avec " + character.name);

    const header = element("div", "chat-header");
    const titleWrap = element("div", "chat-title-wrap");
    const avatar = element("div", "chat-header-avatar");
    avatar.setAttribute("aria-hidden", "true");
    const fallbackAvatar = () => {
      avatar.replaceChildren(element("span", "chat-header-avatar-fallback",
        (character.name || "N").slice(0, 1).toUpperCase()));
    };
    if (character.avatar_url) {
      const avatarImage = element("img", "chat-header-avatar-image");
      avatarImage.src = character.avatar_url;
      avatarImage.alt = "";
      avatarImage.loading = "lazy";
      avatarImage.addEventListener("error", fallbackAvatar, { once: true });
      avatar.append(avatarImage);
    } else {
      fallbackAvatar();
    }
    const titleCopy = element("div", "chat-title-copy");
    titleCopy.append(element("span", "eyebrow", t("fictional")),
      element("h2", "", character.name),
      element("p", "chat-subtitle", character.tagline || ""));
    titleWrap.append(avatar, titleCopy);
    const actions = element("div", "chat-header-actions");
    const profile = element("button", "profile-link-button", t("profileTitle"));
    profile.type = "button";
    profile.disabled = false;
    profile.addEventListener("click", () => openProfile(character, profile));
    actions.append(profile);
    header.append(titleWrap, actions);

    const messages = element("div", "chat-messages");
    messages.setAttribute("aria-live", "polite");
    messages.append(element("p", "chat-notice",
      t("demoNotice")));
    const form = element("form", "chat-composer");
    const input = element("textarea", "chat-input");
    input.rows = 1;
    input.maxLength = 12000;
    input.placeholder = t("writeMessage");
    input.setAttribute("aria-label", t("writeMessage"));
    const send = element("button", "chat-send", t("send"));
    send.type = "submit";
    form.append(input, send);

    panel.append(header, messages, form);
    modal.append(panel);
    document.body.append(modal);

    return { modal, messages, form, input, send, profile };
  }

  function addMessage(container, role, content, characterName = "CHARIT.AI") {
    const bubble = element("div", "chat-message " + role);
    const speaker = role === "user" ? t("you") : (characterName || "Personnage");
    bubble.append(element("span", "chat-role", speaker));
    bubble.append(element("p", "", content));
    container.append(bubble);
    container.scrollTop = container.scrollHeight;
  }

  // Affiche la réponse progressivement, mot par mot, une fois la réponse
  // complète reçue et contrôlée par le serveur.
  async function addMessageTyping(container, content, characterName = "CHARIT.AI") {
    const bubble = element("div", "chat-message assistant is-typing");
    const speaker = characterName || "Personnage";
    const paragraph = element("p", "");
    bubble.append(element("span", "chat-role", speaker), paragraph);
    container.append(bubble);

    const words = String(content || "").match(/\S+\s*/g) || [String(content || "")];
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    const delay = words.length > 70 ? 16 : 28;
    let visibleText = "";

    for (const word of words) {
      if (!bubble.isConnected) return;
      visibleText += word;
      paragraph.textContent = visibleText;
      container.scrollTop = container.scrollHeight;
      if (!reducedMotion) {
        await new Promise(resolve => window.setTimeout(resolve, delay));
      }
    }
    bubble.classList.remove("is-typing");
  }

  async function openProfile(character, trigger, resumeConversationId = null) {
    if (!character?.id) return;
    if (trigger) trigger.disabled = true;
    try {
      await ensureGuest();
      await window.NiyyaAPI.recordCharacterView(character.id);
    } catch {
      // L'ouverture de la fiche reste possible si la mesure statistique échoue.
    }
    document.querySelector(".niyya-modal")?.remove();
    const modal = element("div", "niyya-modal profile-fullscreen-modal");
    const panel = element("section", "modal-panel profile-panel");
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-label", t("profileTitle") + " " + character.name);

    const top = element("div", "profile-top");
    const art = element("div", "profile-art");
    if (character.avatar_url) {
      const image = element("img", "profile-avatar");
      image.src = character.avatar_url;
      image.alt = character.name;
      image.loading = "lazy";
      art.append(image);
    } else {
      art.append(element("span", "profile-monogram",
        (character.name || "N").slice(0, 1).toUpperCase()));
    }
    const language = window.NiyyaI18n?.getLanguage() || "en";
    const localized = character.profile_i18n?.[language] || character.profile_i18n?.en || character.profile_i18n?.fr || {};
    const topInfo = element("div", "profile-top-info");
    topInfo.append(
      element("span", "eyebrow", localized.category || String(character.category || "original").toUpperCase()),
      element("h2", "", character.name),
      element("p", "profile-tagline", character.tagline || "")
    );
    const close = element("button", "modal-close", "×");
    close.type = "button";
    close.setAttribute("aria-label", t("close"));
    top.append(art, topInfo, close);

    const body = element("div", "profile-body");
    const about = element("section", "profile-section");
    about.append(element("h3", "", t("profileTitle")),
      element("p", "", localized.short_bio || character.short_bio || t("noStory")));
    const story = element("section", "profile-section");
    story.append(element("h3", "", t("story")),
      element("p", "", localized.backstory || character.backstory || t("noStory")));
    const personality = element("section", "profile-section");
    personality.append(element("h3", "", t("personality")));
    const traits = Array.isArray(localized.traits) ? localized.traits : (Array.isArray(character.personality_traits) ? character.personality_traits : []);
    if (traits.length) {
      const chips = element("div", "profile-traits");
      traits.slice(0, 12).forEach(trait => chips.append(element("span", "profile-trait", trait)));
      personality.append(chips);
    } else {
      personality.append(element("p", "", character.tagline || t("noStory")));
    }
    const tags = Array.isArray(localized.tags) ? localized.tags : (Array.isArray(character.tags) ? character.tags : []);
    if (tags.length) {
      const tagSection = element("section", "profile-section");
      tagSection.append(element("h3", "", t("categories")));
      const chips = element("div", "profile-traits");
      tags.slice(0, 12).forEach(tag => chips.append(element("span", "profile-trait", tag)));
      tagSection.append(chips);
      body.append(tagSection);
    }
    const greeting = element("section", "profile-greeting");
    greeting.append(element("h3", "", t("greeting")),
      element("p", "", localized.greeting || character.greeting || t("noGreeting")));
    const creator = element("p", "profile-creator",
      t("creator") + ": " + (character.creator_pseudonym || "CHARIT.AI"));
    const messageCount = element("p", "profile-creator",
      Number(character.message_count || 0).toLocaleString() + " messages envoyés à ce personnage");
    body.append(about, story, personality, greeting, creator, messageCount);

    const footer = element("div", "profile-footer");
    const start = element("button", "chat-send profile-start", t("startChat"));
    start.type = "button";
    start.addEventListener("click", () => {
      openChat(character, start, resumeConversationId);
    });
    const favorite = element("button", "favorite-toggle profile-favorite" + (favoriteIds.has(character.id) ? " is-favorite" : ""), (favoriteIds.has(character.id) ? "♥ J'aime" : "♡ J'aime") + (character.like_count ? " · " + character.like_count : ""));
    favorite.type = "button";
    favorite.dataset.favoriteId = character.id;
    favorite.dataset.likeCount = String(character.like_count || 0);
    favorite.setAttribute("aria-pressed", favoriteIds.has(character.id) ? "true" : "false");
    favorite.addEventListener("click", () => toggleFavorite(character, favorite));
    footer.append(favorite, start);
    panel.append(top, body, footer);
    modal.append(panel);
    close.addEventListener("click", () => modal.remove());
    modal.addEventListener("click", event => { if (event.target === modal) modal.remove(); });
    document.body.append(modal);
    if (trigger) trigger.disabled = false;
  }

  async function openChat(character, trigger, existingConversationId = null) {
    const characterId = character && String(character.id || "");
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(characterId)) {
      throw new Error("Identifiant de personnage invalide. Recharge « Mes créations » puis réessaie.");
    }
    if (trigger) trigger.disabled = true;
    const ui = openChatShell(character);
    let conversationId = null;
    ui.profile.addEventListener("click", () => openProfile(character, ui.profile, conversationId));
    const status = element("p", "chat-status", t("connecting"));
    ui.messages.append(status);

    try {
      await ensureGuest();
      const onboarding = await window.NiyyaAPI.getQuota();
      if (!onboarding.onboarded) {
        status.textContent = "Complète ton profil pour commencer à discuter.";
        ui.input.disabled = true;
        ui.send.disabled = true;
        if (window.NiyyaOnboarding?.open) {
          window.NiyyaOnboarding.open({
            onComplete: () => openChat(character, null, existingConversationId)
          });
        }
        return;
      }
      if (existingConversationId) {
        conversationId = existingConversationId;
      } else {
        const created = await window.NiyyaAPI.createConversation(character.id);
        conversationId = created.conversation.id;
      }
      activeConversation = conversationId;
      activeCharacterId = character.id;
      ui.profile.disabled = false;
      const history = await window.NiyyaAPI.getMessages(conversationId);
      status.remove();
      (history.messages || []).forEach(message =>
        addMessage(ui.messages, message.role, message.content, character.name));
      if (!history.messages?.length) {
        const greeting = character.greeting ||
          "Une nouvelle histoire commence ici. Par quoi veux-tu commencer ?";
        addMessage(ui.messages, "assistant", greeting, character.name);

        const startersBySlug = {
          clara: [
            "Lance-moi un défi vraiment inattendu.",
            "Raconte-moi l'idée la plus folle que tu aies eue.",
            "Inventons une histoire pleine de rebondissements."
          ],
          kenza: [
            "Quel indice as-tu découvert ?",
            "Propose-moi une énigme à résoudre.",
            "Je veux comprendre ce que tu as trouvé."
          ],
          lea: [
            "J'ai une idée dont j'aimerais te parler.",
            "Aide-moi à imaginer un projet original.",
            "Inventons quelque chose ensemble."
          ],
          kael: [
            "Examinons cette mystérieuse boussole.",
            "Je choisis la tour noyée.",
            "Montre-moi les indices de la carte."
          ]
        };
        const starters = startersBySlug[String(character.slug || "").toLowerCase()] || [
          "Raconte-moi quelque chose d'inattendu.",
          "Propose-moi un défi.",
          "Inventons une histoire ensemble."
        ];
        const suggestions = element("div", "chat-starters");
        suggestions.setAttribute("aria-label", "Idées pour commencer la conversation");
        starters.forEach(prompt => {
          const chip = element("button", "chat-starter", prompt);
          chip.type = "button";
          chip.addEventListener("click", () => {
            ui.input.value = prompt;
            ui.input.focus();
          });
          suggestions.append(chip);
        });
        ui.messages.append(suggestions);
      }

      const resizeChatInput = () => {
        ui.input.style.height = "auto";
        ui.input.style.height = Math.min(ui.input.scrollHeight, 120) + "px";
      };
      ui.input.addEventListener("input", resizeChatInput);
      ui.input.addEventListener("keydown", event => {
        if (event.key !== "Enter" || event.shiftKey || event.isComposing || event.keyCode === 229) return;
        event.preventDefault();
        if (typeof ui.form.requestSubmit === "function") ui.form.requestSubmit();
        else ui.send.click();
      });
      ui.form.addEventListener("submit", async event => {
        event.preventDefault();
        const text = ui.input.value.trim();
        if (!text || ui.send.disabled || !conversationId) return;
        ui.input.value = "";
        resizeChatInput();
        ui.messages.querySelector(".chat-starters")?.remove();
        addMessage(ui.messages, "user", text, character.name);
        ui.send.disabled = true;
        const showThinking = localStorage.getItem("niyya-thinking-pause") !== "0";
        const waiting = showThinking ? element("p", "chat-status", t("preparing")) : null;
        if (waiting) ui.messages.append(waiting);
        try {
          const result = await window.NiyyaAPI.sendMessage(conversationId, text, window.NiyyaI18n?.getLanguage() || "en");
          waiting?.remove();
          await addMessageTyping(ui.messages, result.reply, character.name);
          if (result.memorySaved) showToast("Souvenir enregistré pour ce personnage.");
          const quotaAfterReply = await refreshQuota();
          if (Number(quotaAfterReply?.remaining) === 0) {
            await appendRewardedAdPrompt(ui.messages, ui.input, ui.send);
          }
        } catch (error) {
          waiting?.remove();
          addMessage(ui.messages, "assistant", error.message, character.name);
          if (/quota/i.test(error.message || "")) {
            const latestQuota = await refreshQuota();
            if (Number(latestQuota?.remaining) === 0) {
              await appendRewardedAdPrompt(ui.messages, ui.input, ui.send);
            }
          }
          if (/quota|18 ans|profil|inscription/i.test(error.message)) {
            ui.input.disabled = true;
            ui.send.disabled = true;
          }
        } finally {
          ui.send.disabled = ui.input.disabled;
          if (ui.modal.isConnected && !ui.input.disabled) ui.input.focus();
        }
      });
      ui.input.focus();
    } catch (error) {
      status.textContent = error.message || t("genericError");
    } finally {
      if (trigger) trigger.disabled = false;
    }
  }

  async function refreshNotificationBadge() {
    const homeDot = document.querySelector('.bottom-nav [data-nav-dot="community"]');
    const discoverDot = document.querySelector('.bottom-nav [data-nav-dot="discover"]');
    if (!homeDot && !discoverDot) return;
    try {
      const response = await fetch("/api/community/badges", {
        credentials: "same-origin",
        headers: { Accept: "application/json" },
        cache: "no-store"
      });
      if (!response.ok) throw new Error("badges unavailable");
      const data = await response.json();
      const unread = Math.max(0, Number(data.unread_notifications) || 0);
      const newPosts = Math.max(0, Number(data.new_posts) || 0);
      const newCharacters = Math.max(0, Number(data.new_characters) || 0);
      if (homeDot) {
        homeDot.hidden = unread + newPosts === 0;
        homeDot.setAttribute("aria-label", "Nouveautés sur CHARIT.AI");
      }
      if (discoverDot) {
        discoverDot.hidden = newCharacters === 0;
        discoverDot.setAttribute("aria-label", "Nouveaux personnages à découvrir");
      }
      window.dispatchEvent(new CustomEvent("niyya:badges-updated", {
        detail: { unread_notifications: unread, new_posts: newPosts, new_characters: newCharacters }
      }));
    } catch {
      if (homeDot) homeDot.hidden = true;
      if (discoverDot) discoverDot.hidden = true;
    }
  }
  refreshNotificationBadge();
  window.addEventListener("focus", refreshNotificationBadge);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshNotificationBadge(); });
  window.addEventListener("niyya:notifications-updated", refreshNotificationBadge);
  window.setInterval(refreshNotificationBadge, 60000);

  const homeHero = document.querySelector(".home-hero");
  searchInput.addEventListener("input", () => {
    const searching = Boolean(searchInput.value.trim());
    homeHero?.classList.toggle("is-searching", searching);
    renderCharacters();
  });



  document.getElementById("vip-offer-button")?.addEventListener("click", openVipOffers);

  function openVipOffers() {
    const modal = element("div", "niyya-modal niyya-vip-modal");
    const panel = element("section", "modal-panel niyya-vip-panel");
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-labelledby", "niyya-vip-title");
    const header = element("div", "niyya-profile-header");
    const heading = element("div");
    heading.append(element("span", "eyebrow", "CHARIT.AI VIP"));
    const close = element("button", "modal-close", "×");
    close.type = "button";
    close.setAttribute("aria-label", window.NiyyaI18n?.translateText?.("Fermer") || "Fermer");
    const title = element("h2", "", "Bientôt disponible");
    title.id = "niyya-vip-title";
    heading.append(title);
    header.append(heading, close);
    const body = element("div", "niyya-profile-content");
    const plan = element("section", "niyya-vip-plan niyya-vip-featured");
    plan.append(
      element("strong", "niyya-vip-price", "Bientôt disponible"),
      element("p", "niyya-vip-note", "L’offre VIP sera bientôt disponible. Aucun paiement n’est possible pour le moment.")
    );
    body.append(plan);
    panel.append(header, body);
    modal.append(panel);
    document.body.append(modal);
    const dismiss = () => modal.remove();
    close.addEventListener("click", dismiss);
    modal.addEventListener("click", event => {
      if (event.target === modal) dismiss();
    });
  }

  async function openAccount() {
    document.querySelector(".niyya-modal")?.remove();
    activeHistoryCleanup?.();
    document.querySelector(".niyya-account-page")?.remove();
    const modal = element("div", "niyya-account-page");
    const panel = element("section", "modal-panel niyya-profile-panel");
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-labelledby", "niyya-profile-title");
    const header = element("div", "niyya-profile-header");
    const heading = element("div");
    heading.append(element("span", "eyebrow", "CHARIT.AI · ESPACE PERSONNEL"));
    const title = element("h2", "", "Mon profil");
    title.id = "niyya-profile-title";
    heading.append(title);
    header.append(heading);
    const content = element("div", "niyya-profile-content");
    content.append(element("p", "chat-status", "Chargement de ton profil…"));
    panel.append(header, content);
    modal.append(panel);
    document.body.append(modal);
    const dismiss = () => modal.remove();

    const accountNameWithBadges = account => {
      const line = element("span", "community-name-line");
      line.append(element("strong", "", account?.pseudonym || user.pseudonym || "Membre CHARIT.AI"));
      const makeSvg = (className, label, shapePath, shapeFill, markPath, markFill) => {
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("class", className);
        svg.setAttribute("role", "img");
        svg.setAttribute("aria-label", label);
        const shape = document.createElementNS("http://www.w3.org/2000/svg", "path");
        shape.setAttribute("d", shapePath);
        shape.setAttribute("fill", shapeFill);
        svg.append(shape);
        if (markPath) {
          const mark = document.createElementNS("http://www.w3.org/2000/svg", "path");
          mark.setAttribute("d", markPath);
          mark.setAttribute("fill", "none");
          mark.setAttribute("stroke", markFill || "#fff");
          mark.setAttribute("stroke-width", "2");
          mark.setAttribute("stroke-linecap", "round");
          mark.setAttribute("stroke-linejoin", "round");
          svg.append(mark);
        }
        return svg;
      };
      if (account?.is_founder) line.append(makeSvg("community-founder-badge", "Créateur de CHARIT.AI",
        "M12 1.8 21 5v6.1c0 5.3-3.6 9.1-9 11.1-5.4-2-9-5.8-9-11.1V5Z", "#D9A441",
        "m6.8 9 3.1 2.7L12 7.2l2.1 4.5L17.2 9l-1 7H7.8Z", "#172033"));
      if (account?.is_admin) line.append(makeSvg("community-admin-badge", "Administrateur CHARIT.AI",
        "M12 2 20 5v6c0 5-3.3 8.8-8 11-4.7-2.2-8-6-8-11V5Z", "#596579",
        "M8.2 15.8 12 8l3.8 7.8M9.6 13.1h4.8", "#fff"));
      if (account?.is_official || account?.is_verified) line.append(makeSvg("community-verified-badge",
        account?.is_official ? "Compte officiel CHARIT.AI" : "Identité vérifiée",
        "M12 1.8 14.7 4l3.5-.1 1.1 3.3 2.8 2.1-1.1 3.3 1.1 3.3-2.8 2.1-1.1 3.3-3.5-.1L12 23l-2.7-2.2-3.5.1-1.1-3.3-2.8-2.1L3 12.2 1.9 8.9l2.8-2.1 1.1-3.3 3.5.1Z", "#2588F5",
        "m7.5 12.2 3 3 6.2-6.4", "#fff"));
      if (account?.special_badge === "special") line.append(makeSvg("community-special-member-badge",
        "Badge CHARIT.AI attribué par la direction",
        "M12 1.8 14.7 4l3.5-.1 1.1 3.3 2.8 2.1-1.1 3.3 1.1 3.3-2.8 2.1-1.1 3.3-3.5-.1L12 23l-2.7-2.2-3.5.1-1.1-3.3-2.8-2.1L3 12.2 1.9 8.9l2.8-2.1 1.1-3.3 3.5.1Z", "#2588F5",
        "m7.5 12.2 3 3 6.2-6.4", "#fff"));
      return line;
    };

    const addMenu = (label, detail, symbol, action) => {
      const button = element("button", "niyya-profile-menu-item");
      button.type = "button";
      const icon = element("span", "niyya-profile-menu-icon");
      if (symbol === "messages") {
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("aria-hidden", "true");
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", "M21 11.5a8.5 8.5 0 0 1-8.5 8.5H5l-2 2v-6.5a8.5 8.5 0 1 1 18-4Z M8 10h8 M8 14h5");
        path.setAttribute("fill", "none");
        path.setAttribute("stroke", "currentColor");
        path.setAttribute("stroke-width", "1.8");
        path.setAttribute("stroke-linecap", "round");
        path.setAttribute("stroke-linejoin", "round");
        svg.append(path); icon.append(svg);
      } else icon.textContent = symbol;
      const copy = element("span", "niyya-profile-menu-copy");
      copy.append(element("strong", "", label), element("small", "", detail));
      button.append(icon, copy, element("span", "niyya-profile-chevron", "›"));
      button.addEventListener("click", () => { dismiss(); action(); });
      content.append(button);
    };

    try {
      await ensureGuest();
      const session = await window.NiyyaAPI.getSession();
      const user = session.user || {};
      let profile = null;
      if (!user.isGuest) {
        try {
          const result = await fetch("/api/community/profiles/me", { credentials: "same-origin", headers: { Accept: "application/json" } });
          const data = await result.json();
          if (result.ok) profile = data.profile;
        } catch {}
      }
      content.replaceChildren();
      const identity = element("section", "niyya-profile-identity");
      const avatar = element("div", "niyya-profile-avatar");
      const paintProfileAvatar = source => {
        avatar.replaceChildren();
        if (source) {
          const image = element("img", "niyya-profile-avatar-image");
          image.src = source; image.alt = "Photo de profil"; image.loading = "lazy";
          avatar.append(image);
        } else avatar.textContent = (profile?.pseudonym || user.pseudonym || user.email || "N").slice(0,1).toUpperCase();
      };
      paintProfileAvatar(profile?.profile_avatar_url);
      const identityCopy = element("div", "niyya-profile-identity-copy");
      const identityName = accountNameWithBadges(profile || user);
      identityCopy.append(
        identityName,
        element("p", "", user.isGuest ? "Compte invité" : (user.email || "Compte CHARIT.AI"))
      );
      identity.append(avatar, identityCopy);
      content.append(identity);

      if (!user.isGuest && profile) {
        const photoActions = element("div", "niyya-profile-photo-actions");
        const picker = element("input", "niyya-profile-photo-input");
        picker.type = "file"; picker.accept = "image/jpeg,image/png,image/webp";
        picker.setAttribute("aria-label", "Choisir une photo de profil");
        const choosePhoto = element("button", "profile-link-button", profile.profile_avatar_url ? "Changer ma photo" : "Ajouter une photo");
        choosePhoto.type = "button";
        choosePhoto.addEventListener("click", () => picker.click());
        const photoStatus = element("small", "niyya-profile-photo-status", "JPG, PNG ou WebP · photo privée au compte, affichée sur ton profil.");
        picker.addEventListener("change", async () => {
          const selected = picker.files?.[0];
          if (!selected) return;
          choosePhoto.disabled = true; photoStatus.textContent = "Préparation et enregistrement…";
          try {
            const profileAvatarData = await compressProfileAvatar(selected);
            const response = await fetch("/api/community/profiles/me", {
              method: "PATCH", credentials: "same-origin",
              headers: { "Content-Type": "application/json", Accept: "application/json" },
              body: JSON.stringify({ profileAvatarData })
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(data.error || "Impossible d’enregistrer la photo.");
            profile = data.profile; paintProfileAvatar(profile.profile_avatar_url);
            choosePhoto.textContent = "Changer ma photo";
            photoStatus.textContent = "Photo de profil mise à jour.";
            window.dispatchEvent(new CustomEvent("niyya:data-changed", { detail: { resource: "profile" } }));
          } catch (error) { photoStatus.textContent = error.message; }
          finally { choosePhoto.disabled = false; picker.value = ""; }
        });
        photoActions.append(picker, choosePhoto);
        if (profile.profile_avatar_url) {
          const removePhoto = element("button", "profile-link-button", "Supprimer");
          removePhoto.type = "button";
          removePhoto.addEventListener("click", async () => {
            removePhoto.disabled = true; photoStatus.textContent = "Suppression…";
            try {
              const response = await fetch("/api/community/profiles/me", {
                method: "PATCH", credentials: "same-origin",
                headers: { "Content-Type": "application/json", Accept: "application/json" },
                body: JSON.stringify({ removeProfileAvatar: true })
              });
              const data = await response.json().catch(() => ({}));
              if (!response.ok) throw new Error(data.error || "Impossible de supprimer la photo.");
              profile = data.profile; paintProfileAvatar(null);
              choosePhoto.textContent = "Ajouter une photo"; removePhoto.remove();
              photoStatus.textContent = "Photo de profil supprimée.";
              window.dispatchEvent(new CustomEvent("niyya:data-changed", { detail: { resource: "profile" } }));
            } catch (error) { photoStatus.textContent = error.message; }
            finally { removePhoto.disabled = false; }
          });
          photoActions.append(removePhoto);
        }
        identityCopy.append(photoActions, photoStatus);
      }

      const stats = element("div", "niyya-profile-stats");
      const stat = (value, label) => {
        const item = element("div", "niyya-profile-stat");
        item.append(element("strong", "", String(value)), element("span", "", label));
        stats.append(item);
      };
      stat(profile?.post_count ?? "—", "Publications");
      stat(profile?.follower_count ?? "—", "Abonnés");
      stat(profile?.following_count ?? "—", "Abonnements");
      content.append(stats);

      const bio = element("p", "niyya-profile-bio", profile?.bio || (user.isGuest
        ? "Crée ton compte pour personnaliser ton profil et retrouver tes activités."
        : "Ajoute une petite présentation pour que la communauté puisse te découvrir."));
      content.append(bio);

      if (!user.isGuest && profile) {
        const edit = element("details", "niyya-profile-edit");
        const summary = element("summary", "", "Modifier mon profil");
        const form = element("form", "niyya-profile-edit-form");
        const pseudoLabel = element("label", "account-field", "Pseudo public");
        const pseudo = element("input", "account-input");
        pseudo.value = profile.pseudonym || "";
        pseudo.minLength = 3; pseudo.maxLength = 20; pseudo.required = true;
        pseudo.pattern = "[A-Za-z0-9_]{3,20}";
        const pseudoCooldown=element("small","account-field-hint","");
        const nextPseudoChange=profile.next_pseudonym_change_at?new Date(profile.next_pseudonym_change_at):null;
        if(nextPseudoChange&&nextPseudoChange.getTime()>Date.now()){
          pseudo.readOnly=true;
          pseudoCooldown.textContent="Pseudo verrouillé jusqu’au "+nextPseudoChange.toLocaleDateString("fr-FR")+". Ta présentation reste modifiable.";
        }else pseudoCooldown.textContent="Le pseudo public peut être changé une fois tous les 30 jours.";
        pseudoLabel.append(pseudo,pseudoCooldown);
        const bioLabel = element("label", "account-field", "Présentation");
        const bioInput = element("textarea", "account-input");
        bioInput.rows = 3; bioInput.maxLength = 180;
        bioInput.value = profile.bio || "";
        bioInput.placeholder = "Présente-toi en quelques mots…";
        bioLabel.append(bioInput);
        const status = element("p", "chat-status", "");
        status.setAttribute("role", "status");
        const save = element("button", "chat-send account-submit", "Enregistrer");
        save.type = "submit";
        form.append(pseudoLabel, bioLabel, status, save);
        form.addEventListener("submit", async event => {
          event.preventDefault();
          if (save.disabled) return;
          save.disabled = true; status.textContent = "Enregistrement…";
          try {
            const response = await fetch("/api/community/profiles/me", {
              method: "PATCH", credentials: "same-origin",
              headers: { "Content-Type": "application/json", Accept: "application/json" },
              body: JSON.stringify({ pseudonym: pseudo.value, bio: bioInput.value })
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || "Impossible d'enregistrer le profil.");
            profile = data.profile;
            identityName.replaceWith(accountNameWithBadges(profile));
            paintProfileAvatar(profile.profile_avatar_url);
            bio.textContent = profile.bio || "Aucune présentation pour le moment.";
            status.textContent = "Profil mis à jour.";
            window.dispatchEvent(new CustomEvent("niyya:data-changed",{detail:{resource:"profile"}}));
          } catch (error) {
            status.textContent=error.message;
            if(error.retryAt)status.textContent+=" Nouvelle modification possible après le "+new Date(error.retryAt).toLocaleString("fr-FR")+".";
          }
          finally { save.disabled = false; }
        });
        edit.append(summary, form);
        content.append(edit);
      }

      if (!user.isGuest && user.id) {
        const activityTitle = element("h3", "niyya-profile-section-title", "Mon activité");
        content.append(activityTitle);
        const activityGrid = element("div", "niyya-profile-activity");
        const postsSection = element("section", "niyya-profile-activity-section");
        postsSection.append(element("h4", "", "Mes publications"));
        const postsList = element("div", "niyya-profile-activity-list");
        postsList.append(element("p", "chat-status", "Chargement de tes publications…"));
        postsSection.append(postsList);
        const charactersSection = element("section", "niyya-profile-activity-section");
        charactersSection.append(element("h4", "", "Mes personnages"));
        const charactersList = element("div", "niyya-profile-activity-list");
        charactersList.append(element("p", "chat-status", "Chargement de tes personnages…"));
        charactersSection.append(charactersList);
        activityGrid.append(postsSection, charactersSection);
        content.append(activityGrid);

        const [postsResult, charactersResult] = await Promise.allSettled([
          fetch("/api/community/profiles/" + encodeURIComponent(user.id) + "/posts?limit=6", {
            credentials: "same-origin", headers: { Accept: "application/json" }
          }).then(async response => {
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || "Publications indisponibles.");
            return Array.isArray(data.posts) ? data.posts : [];
          }),
          window.NiyyaAPI.getMyCharacters().then(data => Array.isArray(data.characters) ? data.characters : [])
        ]);

        postsList.replaceChildren();
        if (postsResult.status === "fulfilled" && postsResult.value.length) {
          postsResult.value.forEach(post => {
            const card = element("article", "niyya-profile-activity-card");
            const meta = element("div", "niyya-profile-activity-meta");
            const date = post.created_at ? new Date(post.created_at) : null;
            meta.append(
              element("span", "", post.visibility === "private" ? "Privée" : "Publique"),
              element("time", "", date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "")
            );
            card.append(meta, element("p", "niyya-profile-post-body", post.body || ""));
            if (post.has_image) card.append(element("span", "niyya-profile-activity-note", "📷 Image jointe"));
            const metrics = element("span", "niyya-profile-activity-note", String(post.like_count || 0) + " J’aime · " + String(post.comment_count || 0) + " commentaires · " + String(post.view_count || 0) + " vues");
            card.append(metrics);
            const actions = element("div", "niyya-profile-activity-actions");
            const remove = element("button", "niyya-profile-delete-post", "Supprimer");
            remove.type = "button";
            remove.addEventListener("click", async () => {
              if (!window.confirm("Supprimer définitivement cette publication ?")) return;
              if (remove.disabled) return;
              remove.disabled = true;
              remove.textContent = "Suppression…";
              try {
                const response = await fetch("/api/community/posts/" + encodeURIComponent(post.id), {
                  method: "DELETE",
                  credentials: "same-origin",
                  headers: { Accept: "application/json" }
                });
                let result = {};
                try { result = await response.json(); } catch {}
                if (!response.ok) throw new Error(result.error || "Impossible de supprimer cette publication.");
                card.remove();
                const count = stats.children[0]?.querySelector("strong");
                if (count) count.textContent = String(Math.max(0, (Number(count.textContent) || 0) - 1));
                if (!postsList.querySelector(".niyya-profile-activity-card")) {
                  postsList.append(element("p", "niyya-profile-activity-empty", "Tu n'as plus de publication récente à afficher."));
                }
                window.dispatchEvent(new CustomEvent("niyya:data-changed", { detail: { resource: "community" } }));
              } catch (error) {
                window.alert(error.message);
                remove.disabled = false;
                remove.textContent = "Supprimer";
              }
            });
            actions.append(remove);
            card.append(actions);
            postsList.append(card);
          });
        } else {
          const message = postsResult.status === "rejected"
            ? "Tes publications ne sont pas disponibles pour le moment."
            : "Tu n'as pas encore publié dans la communauté.";
          postsList.append(element("p", "niyya-profile-activity-empty", message));
        }

        charactersList.replaceChildren();
        if (charactersResult.status === "fulfilled" && charactersResult.value.length) {
          charactersResult.value.slice(0, 6).forEach(character => {
            const card = element("article", "niyya-profile-character-card");
            const copy = element("div", "niyya-profile-character-copy");
            copy.append(
              element("strong", "", character.name || "Personnage sans nom"),
              element("small", "", character.tagline || "Ton personnage"),
              element("small", "niyya-profile-activity-note", Number(character.message_count || 0).toLocaleString() + " messages envoyés à ce personnage")
            );
            const statusLabels = { none: "Brouillon privé", pending: "En vérification", approved: "Approuvé", rejected: "À revoir" };
            const characterStatus = element("span", "niyya-profile-activity-note", character.deletion_status === "pending" ? "Suppression en attente de vérification" : statusLabels[character.publication_status] || "Personnage");
            card.append(copy, characterStatus);
            if (character.deletion_status === "rejected" && character.deletion_decision_reason) card.append(element("small", "niyya-profile-activity-note", "Demande refusée : " + character.deletion_decision_reason));
            if(character.publication_status==="rejected"&&character.moderation_reason)card.append(element("p","niyya-profile-activity-note","Motif du refus : "+character.moderation_reason));
            const actions = element("div", "niyya-profile-character-actions");
            const chat = element("button", "profile-link-button", "Discuter");
            chat.type = "button";
            chat.addEventListener("click", () => openChat(character, null));
            actions.append(chat);
            if (character.deletion_status !== "pending" && ["none", "rejected", "approved"].includes(character.publication_status)) {
              const editCharacter = element("button", "profile-link-button", "Modifier");
              editCharacter.type = "button";
              editCharacter.addEventListener("click", () => openCreator(character));
              actions.append(editCharacter);
            }
            const removeCharacter = element("button", "profile-link-button creator-delete-button", "Supprimer");
            removeCharacter.type = "button";
            removeCharacter.addEventListener("click", async () => {
              if (!window.confirm("Envoyer une demande de suppression ? Le personnage sera masqué pendant que l’équipe CHARIT.AI examine ta demande.")) return;
              removeCharacter.disabled = true;
              try {
                await window.NiyyaAPI.deleteCharacter(character.id);
                character.deletion_status = "pending";
                characterStatus.textContent = "Suppression en attente de vérification";
                removeCharacter.textContent = "En vérification";
                removeCharacter.disabled = true;
                showToast("Ta demande a été envoyée à l’équipe CHARIT.AI pour vérification.");
                await refreshDiscoveryQuietly();
                await loadTrending();
              } catch (error) {
                showToast(error.message || "Impossible de supprimer ce personnage.");
                removeCharacter.disabled = false;
              }
            });
            if (character.deletion_status === "pending") { removeCharacter.disabled = true; removeCharacter.textContent = "En vérification"; }
            actions.append(removeCharacter);
            card.append(actions);
            charactersList.append(card);
          });
          if (charactersResult.value.length > 6) {
            const more = element("button", "profile-link-button", "Voir toutes mes créations");
            more.type = "button";
            more.addEventListener("click", openMyCharacters);
            charactersList.append(more);
          }
        } else {
          const message = charactersResult.status === "rejected"
            ? "Tes personnages ne sont pas disponibles pour le moment."
            : "Tu n'as pas encore créé de personnage.";
          charactersList.append(element("p", "niyya-profile-activity-empty", message));
        }
      }

      const menuTitle = element("h3", "niyya-profile-section-title", "Mon espace");
      content.append(menuTitle);
      addMenu("Offre VIP", "Découvrir les avantages premium", "✦", openVipOffers);
      addMenu("Messages", "Retrouver toutes tes discussions", "messages", openConversationHistory);
      addMenu("Mes personnages", "Gérer les personnages que tu as créés", "✦", openMyCharacters);
      addMenu("Communauté", "Publications et membres CHARIT.AI", "◎", () => {
        document.querySelector('.bottom-nav [href="#community"]')?.click();
      });
      addMenu("Compte et sécurité", "Connexion, mot de passe et déconnexion", "⌑", openAccountSettings);
      addMenu("Centre d’assistance", "Contacter l’équipe CHARIT.AI et suivre tes demandes", "?", () => { window.location.href = "/support.html"; });
      if (user.isGuest) {
        const register = element("button", "chat-send niyya-profile-register", "Créer un compte ou se connecter");
        register.type = "button";
        register.addEventListener("click", () => { dismiss(); openAccountSettings(); });
        content.append(register);
      }
    } catch (error) {
      content.replaceChildren(element("p", "chat-status", error.message || "Impossible de charger ton profil."));
    }
  }

  async function openAccountSettings(options = {}) {
    const required = options.required === true;
    document.querySelector(".niyya-modal")?.remove();
    const modal = element("div", "niyya-modal account-modal");
    const panel = element("section", "modal-panel account-panel");
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-labelledby", "account-title");
    const header = element("div", "account-heading");
    const heading = element("div");
    heading.append(element("span", "eyebrow", required ? "INSCRIPTION" : "PARAMÈTRES"));
    const title = element("h2", "", required ? "Bienvenue sur CHARIT.AI" : "Compte et sécurité");
    title.id = "account-title";
    heading.append(title);
    const close = element("button", "modal-close", "×");
    close.type = "button";
    close.setAttribute("aria-label", "Fermer");
    close.hidden = required;
    header.append(heading, close);
    const content = element("div", "account-content");
    content.append(element("p", "chat-status", "Chargement du compte…"));
    panel.append(header, content);
    modal.append(panel);
    document.body.append(modal);
    const dismiss = () => { if (!required) modal.remove(); };
    close.addEventListener("click", dismiss);
    modal.addEventListener("click", event => {
      if (!required && event.target === modal) dismiss();
    });

    try {
      await ensureGuest();
      const session = await window.NiyyaAPI.getSession();
      const user = session.user || {};
      content.replaceChildren();

      const uiLanguage = window.NiyyaI18n?.getLanguage() || "en";
      const appearancePanel = element("section", "account-appearance-settings");
      const appearanceTitle = uiLanguage === "fr" ? "Apparence" : "Appearance";
      const appearanceDescription = uiLanguage === "fr"
        ? "Choisis le thème de CHARIT.AI. Ton choix sera conservé sur cet appareil."
        : "Choose the CHARIT.AI theme. Your choice will be saved on this device.";
      appearancePanel.append(
        element("h3", "", appearanceTitle),
        element("p", "account-note", appearanceDescription)
      );
      const appearanceChoices = element("div", "appearance-choices");
      appearanceChoices.setAttribute("role", "group");
      appearanceChoices.setAttribute("aria-label", appearanceTitle);
      [
        ["dark", uiLanguage === "fr" ? "Sombre" : "Dark"],
        ["light", uiLanguage === "fr" ? "Clair" : "Light"]
      ].forEach(([theme, label]) => {
        const choice = element("button", "appearance-choice", label);
        choice.type = "button";
        choice.dataset.themeChoice = theme;
        choice.addEventListener("click", () => applyAppearance(theme));
        appearanceChoices.append(choice);
      });
      appearancePanel.append(appearanceChoices);
      content.append(appearancePanel);
      applyAppearance(document.documentElement.dataset.theme || "dark", false);

      if (!user.isGuest && user.email) {
        content.append(
          element("p", "account-success", "Ton compte est enregistré et synchronisable sur tes autres appareils."),
          element("span", "account-label", "Adresse e-mail"),
          element("p", "account-email", user.email)
        );
        const passwordForm = element("form", "account-form");
        const currentPasswordLabel = element("label", "account-field");
        currentPasswordLabel.append(element("span", "", "Mot de passe actuel"));
        const currentPassword = element("input", "account-input");
        currentPassword.type = "password";
        currentPassword.autocomplete = "current-password";
        currentPassword.required = true;
        currentPassword.maxLength = 128;
        currentPasswordLabel.append(currentPassword);
        const newPasswordLabel = element("label", "account-field");
        newPasswordLabel.append(element("span", "", "Nouveau mot de passe"));
        const newPassword = element("input", "account-input");
        newPassword.type = "password";
        newPassword.autocomplete = "new-password";
        newPassword.required = true;
        newPassword.minLength = 10;
        newPassword.maxLength = 128;
        newPasswordLabel.append(newPassword);
        const confirmPasswordLabel = element("label", "account-field");
        confirmPasswordLabel.append(element("span", "", "Confirmer le nouveau mot de passe"));
        const confirmPassword = element("input", "account-input");
        confirmPassword.type = "password";
        confirmPassword.autocomplete = "new-password";
        confirmPassword.required = true;
        confirmPassword.minLength = 10;
        confirmPassword.maxLength = 128;
        confirmPasswordLabel.append(confirmPassword);
        const passwordStatus = element("p", "chat-status", "");
        passwordStatus.setAttribute("role", "status");
        const changePassword = element("button", "account-secondary", "Modifier le mot de passe");
        changePassword.type = "submit";
        passwordForm.append(currentPasswordLabel, newPasswordLabel, confirmPasswordLabel, passwordStatus, changePassword);
        passwordForm.addEventListener("submit", async event => {
          event.preventDefault();
          if (changePassword.disabled) return;
          if (newPassword.value !== confirmPassword.value) {
            passwordStatus.textContent = "Les deux nouveaux mots de passe ne correspondent pas.";
            return;
          }
          changePassword.disabled = true;
          try {
            const result = await window.NiyyaAPI.changePassword({
              currentPassword: currentPassword.value,
              newPassword: newPassword.value
            });
            passwordStatus.textContent = result.message || "Mot de passe modifié.";
            currentPassword.value = "";
            newPassword.value = "";
            confirmPassword.value = "";
          } catch (error) {
            passwordStatus.textContent = error.message || "Impossible de modifier le mot de passe.";
          } finally {
            changePassword.disabled = false;
          }
        });
        content.append(passwordForm);

        const memoryPanel = element("section", "account-memory-settings");
        const uiLanguage = window.NiyyaI18n?.getLanguage() || "en";
        const memoryCopy = uiLanguage === "fr" ? {
          title: "Mémoire et confidentialité",
          description: "Consulte les souvenirs conservés, mets la mémoire en pause ou efface-les.",
          enabled: "Autoriser CHARIT.AI à utiliser la mémoire",
          delete: "Supprimer",
          clear: "Effacer toute ma mémoire",
          confirm: "Effacer tous les souvenirs et résumés enregistrés ? Cette action est définitive.",
          empty: "Aucun souvenir enregistré.",
          saved: "Préférence mémoire mise à jour.",
          cleared: "Mémoire effacée et désactivée.",
          error: "Impossible de charger ou modifier la mémoire."
        } : {
          title: "Memory & privacy",
          description: "Review saved memories, pause memory or delete what has been stored.",
          enabled: "Allow CHARIT.AI to use memory",
          delete: "Delete",
          clear: "Clear all my memory",
          confirm: "Delete all saved memories and summaries? This cannot be undone.",
          empty: "No saved memories.",
          saved: "Memory preference updated.",
          cleared: "Memory cleared and disabled.",
          error: "Unable to load or update memory."
        };
        memoryPanel.append(
          element("h3", "", memoryCopy.title),
          element("p", "account-note", memoryCopy.description)
        );
        const memoryToggleLabel = element("label", "account-field account-memory-toggle-label");
        const memoryToggle = element("input", "account-memory-toggle");
        memoryToggle.type = "checkbox";
        const memoryToggleText = element("span", "", memoryCopy.enabled);
        memoryToggleLabel.append(memoryToggle, memoryToggleText);
        const memoryStatus = element("p", "chat-status", "");
        memoryStatus.setAttribute("role", "status");
        const memoryItems = element("div", "account-memory-list");
        const clearMemoryButton = element("button", "account-secondary account-memory-clear", memoryCopy.clear);
        clearMemoryButton.type = "button";
        memoryPanel.append(memoryToggleLabel, memoryStatus, memoryItems, clearMemoryButton);
        content.append(memoryPanel);

        const requestMemory = async (path = "", requestOptions = {}) => {
          const response = await fetch("/api/settings/memory" + path, {
            credentials: "same-origin",
            ...requestOptions,
            headers: {
              ...(requestOptions.body ? { "Content-Type": "application/json" } : {}),
              ...(requestOptions.headers || {})
            }
          });
          const data = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(data.error || memoryCopy.error);
          return data;
        };

        const loadMemory = async () => {
          const data = await requestMemory();
          memoryToggle.checked = data.memoryEnabled === true;
          memoryItems.replaceChildren();
          const groups = [
            {
              title: uiLanguage === "fr" ? "Souvenirs personnels" : "Personal memories",
              items: (data.personalMemories || []).map(item => ({
                id: item.id,
                text: item.fact_text,
                path: "/" + encodeURIComponent(item.id)
              }))
            },
            {
              title: uiLanguage === "fr" ? "Souvenirs des personnages" : "Character memories",
              items: (data.characterMemories || []).map(item => ({
                id: item.id,
                text: (item.character_name || "Character") + " · " + item.content,
                path: "/" + encodeURIComponent(item.id)
              }))
            },
            {
              title: uiLanguage === "fr" ? "Résumés de conversations" : "Conversation summaries",
              items: (data.conversationSummaries || []).map(item => ({
                id: item.conversation_id,
                text: (item.character_name || "Character") + " · " + item.summary,
                path: "/summaries/" + encodeURIComponent(item.conversation_id)
              }))
            }
          ];
          let count = 0;
          groups.forEach(group => {
            if (!group.items.length) return;
            memoryItems.append(element("h4", "account-memory-group-title", group.title));
            group.items.forEach(item => {
              count += 1;
              const row = element("div", "account-memory-item");
              row.append(element("p", "", item.text || ""));
              const remove = element("button", "profile-link-button", memoryCopy.delete);
              remove.type = "button";
              remove.addEventListener("click", async () => {
                remove.disabled = true;
                try {
                  await requestMemory(item.path, { method: "DELETE" });
                  await loadMemory();
                } catch (error) {
                  memoryStatus.textContent = error.message || memoryCopy.error;
                  remove.disabled = false;
                }
              });
              row.append(remove);
              memoryItems.append(row);
            });
          });
          if (!count) memoryItems.append(element("p", "account-note", memoryCopy.empty));
        };

        memoryToggle.addEventListener("change", async () => {
          memoryToggle.disabled = true;
          try {
            const result = await requestMemory("", {
              method: "PATCH",
              body: JSON.stringify({ memoryEnabled: memoryToggle.checked })
            });
            memoryToggle.checked = result.memoryEnabled === true;
            memoryStatus.textContent = memoryCopy.saved;
          } catch (error) {
            memoryToggle.checked = !memoryToggle.checked;
            memoryStatus.textContent = error.message || memoryCopy.error;
          } finally {
            memoryToggle.disabled = false;
          }
        });

        clearMemoryButton.addEventListener("click", async () => {
          if (!window.confirm(memoryCopy.confirm)) return;
          clearMemoryButton.disabled = true;
          try {
            await requestMemory("", { method: "DELETE" });
            memoryToggle.checked = false;
            memoryStatus.textContent = memoryCopy.cleared;
            await loadMemory();
          } catch (error) {
            memoryStatus.textContent = error.message || memoryCopy.error;
          } finally {
            clearMemoryButton.disabled = false;
          }
        });

        loadMemory().catch(error => {
          memoryStatus.textContent = error.message || memoryCopy.error;
          memoryToggle.disabled = true;
        });

        const logout = element("button", "account-secondary", "Se déconnecter");
        logout.type = "button";
        logout.addEventListener("click", async () => {
          logout.disabled = true;
          try {
            await window.NiyyaAPI.logout();
            guestReady = false;
            window.location.reload();
          } catch (error) {
            logout.disabled = false;
            showToast(error.message || "Impossible de se déconnecter.");
          }
        });
        content.append(logout);
        return;
      }

      content.append(element("p", "account-intro",
        "Crée un compte pour retrouver tes conversations et tes favoris après un changement de téléphone. Si tu as déjà un compte, connecte-toi."));
      const tabs = element("div", "account-tabs");
      const registerTab = element("button", "account-tab active", "Créer un compte");
      const loginTab = element("button", "account-tab", "Se connecter");
      registerTab.type = loginTab.type = "button";
      tabs.append(registerTab, loginTab);
      const form = element("form", "account-form");
      const emailLabel = element("label", "account-field");
      emailLabel.append(element("span", "", "Adresse e-mail"));
      const email = element("input", "account-input");
      email.type = "email";
      email.name = "email";
      email.required = true;
      email.maxLength = 254;
      email.autocomplete = "email";
      email.placeholder = "exemple@email.com";
      emailLabel.append(email);
      const passwordLabel = element("label", "account-field");
      passwordLabel.append(element("span", "", "Mot de passe"));
      const password = element("input", "account-input");
      password.type = "password";
      password.name = "password";
      password.required = true;
      password.minLength = 10;
      password.maxLength = 128;
      password.autocomplete = "new-password";
      password.placeholder = "10 caractères minimum";
      passwordLabel.append(password);
      const confirmLabel = element("label", "account-field");
      confirmLabel.append(element("span", "", "Confirmer le mot de passe"));
      const confirm = element("input", "account-input");
      confirm.type = "password";
      confirm.name = "confirmPassword";
      confirm.required = true;
      confirm.minLength = 10;
      confirm.maxLength = 128;
      confirm.autocomplete = "new-password";
      confirm.placeholder = "Répète ton mot de passe";
      confirmLabel.append(confirm);
      const note = element("p", "account-note",
        "Ton compte invité actuel sera converti : tes conversations et favoris seront conservés. Aucune confirmation par code n’est nécessaire pour entrer dans CHARIT.AI. Utilise une adresse e-mail à laquelle tu as accès.");
      const status = element("p", "chat-status", "");
      status.setAttribute("role", "status");
      const submit = element("button", "chat-send account-submit", "Créer mon compte");
      submit.type = "submit";
      form.append(emailLabel, passwordLabel, confirmLabel, note, status, submit);
      content.append(tabs, form);

      let mode = "register";
      const setMode = next => {
        mode = next;
        const registering = mode === "register";
        registerTab.classList.toggle("active", registering);
        loginTab.classList.toggle("active", !registering);
        confirmLabel.hidden = !registering;
        note.hidden = !registering;
        password.minLength = registering ? 10 : 1;
        password.autocomplete = registering ? "new-password" : "current-password";
        confirm.required = registering;
        submit.textContent = registering ? "Créer mon compte" : "Se connecter";
        status.textContent = "";
      };
      registerTab.addEventListener("click", () => setMode("register"));
      loginTab.addEventListener("click", () => setMode("login"));
      form.addEventListener("submit", async event => {
        event.preventDefault();
        if (submit.disabled) return;
        if (mode === "register" && password.value !== confirm.value) {
          status.textContent = "Les deux mots de passe ne correspondent pas.";
          return;
        }
        submit.disabled = true;
        status.textContent = mode === "register" ? "Création du compte…" : "Connexion…";
        try {
          if (mode === "register") {
            const registration = await window.NiyyaAPI.registerAccount({ email: email.value, password: password.value });

          } else {
            await window.NiyyaAPI.login({ email: email.value, password: password.value });
          }
          window.location.reload();
        } catch (error) {
          status.textContent = error.message || "Une erreur est survenue.";
          submit.disabled = false;
        }
      });
      setMode("register");
    } catch (error) {
      content.replaceChildren(element("p", "chat-status", error.message || "Impossible de charger ton compte."));
    }
  }

  async function openMyCharacters() {
    document.querySelector(".niyya-modal")?.remove();
    const modal = element("div", "niyya-modal creator-fullscreen-modal");
    const panel = element("section", "modal-panel creator-panel");
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-label", "Mes créations");
    const header = element("div", "creator-heading");
    const titleWrap = element("div");
    titleWrap.append(
      element("span", "eyebrow", "CHARIT.AI · ATELIER"),
      element("h2", "", "Mes créations"),
      element("p", "chat-subtitle", "Retrouve tes brouillons et le statut de leurs demandes de vérification.")
    );
    const close = element("button", "modal-close", "×");
    close.type = "button";
    close.setAttribute("aria-label", t("close"));
    header.append(titleWrap, close);
    const content = element("div", "creator-characters-list");
    content.append(element("p", "chat-status", "Chargement de tes créations…"));
    panel.append(header, content);
    modal.append(panel);
    document.body.append(modal);
    // La navigation du bas est le seul moyen de quitter l'atelier.

    try {
      await ensureGuest();
      const [data, submissionStatus] = await Promise.all([
        window.NiyyaAPI.getMyCharacters(),
        window.NiyyaAPI.getCharacterSubmissionStatus().catch(() => null)
      ]);
      const characters = Array.isArray(data.characters) ? data.characters : [];
      content.replaceChildren();
      if(submissionStatus){
        const quotaText=submissionStatus.remaining>0
          ?"Demandes de vérification restantes : "+submissionStatus.remaining+" sur 2 pour les prochaines 24 heures."
          :"Limite atteinte : nouvelle demande possible après le "+new Date(submissionStatus.retryAt).toLocaleString("fr-FR")+".";
        content.append(element("p","creator-note",quotaText));
      }
      if (!characters.length) {
        content.append(element("p", "empty-state", "Tu n'as pas encore créé de personnage."));
        return;
      }
      characters.forEach(character => {
        const row = element("article", "creator-character-row");
        const details = element("div", "creator-character-details");
        details.append(
          element("h3", "", character.name || "Personnage sans nom"),
          element("p", "", character.tagline || "Aucune description courte"),
          element("p", "creator-note", Number(character.message_count || 0).toLocaleString() + " messages envoyés à ce personnage")
        );
        const statusLabels = {
          none: "Brouillon privé",
          pending: "En vérification",
          approved: "Approuvé",
          rejected: "À revoir"
        };
        const status = element("span", "creator-character-status", character.deletion_status === "pending" ? "Suppression en attente de vérification" : statusLabels[character.publication_status] || "Statut inconnu");
        row.append(details, status);
        if (character.deletion_status === "rejected" && character.deletion_decision_reason) row.append(element("p", "creator-note", "Demande refusée : " + character.deletion_decision_reason));
        if(character.publication_status==="rejected"&&character.moderation_reason)row.append(element("p","creator-note","Motif du refus : "+character.moderation_reason));
        const chat = element("button", "chat-send creator-chat-button", "Discuter");
        chat.type = "button";
        chat.addEventListener("click", async () => {
          chat.disabled = true;
          try {
            await openChat(character, null);
          } catch (error) {
            showToast(error.message || "Impossible d'ouvrir ce personnage.");
          } finally {
            chat.disabled = false;
          }
        });
        row.append(chat);
        if (["none", "rejected", "approved"].includes(character.publication_status)) {
          const edit = element("button", "profile-link-button", "Modifier");
          edit.type = "button";
          edit.addEventListener("click", () => openCreator(character));
          row.append(edit);
        }
        const remove = element("button", "profile-link-button creator-delete-button", "Supprimer");
        remove.type = "button";
        remove.addEventListener("click", async () => {
          if (!window.confirm("Envoyer une demande de suppression ? Le personnage sera masqué pendant que l’équipe CHARIT.AI examine ta demande.")) return;
          remove.disabled = true;
          try {
            await window.NiyyaAPI.deleteCharacter(character.id);
            character.deletion_status = "pending";
            status.textContent = "Suppression en attente de vérification";
            remove.textContent = "En vérification";
            remove.disabled = true;
            showToast("Ta demande a été envoyée à l’équipe CHARIT.AI pour vérification.");
            await refreshDiscoveryQuietly();
            await loadTrending();
          } catch (error) {
            showToast(error.message || "Impossible de supprimer ce personnage.");
            remove.disabled = false;
          }
        });
        if (character.deletion_status === "pending") { remove.disabled = true; remove.textContent = "En vérification"; }
        row.append(remove);
        content.append(row);
      });
    } catch (error) {
      content.replaceChildren(element("p", "empty-state", error.message || "Impossible de charger tes créations."));
    }
  }

function openCreateMenu() {
    document.querySelector(".niyya-create-menu-backdrop")?.remove();
    document.body.classList.add("niyya-create-menu-open");
    const backdrop = element("div", "niyya-create-menu-backdrop");
    backdrop.setAttribute("role", "presentation");
    const sheet = element("section", "niyya-create-menu");
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-modal", "true");
    sheet.setAttribute("aria-labelledby", "niyya-create-menu-title");
    const handle = element("span", "niyya-create-menu-handle");
    const heading = element("div", "niyya-create-menu-heading");
    heading.append(element("h2", "", "Créer sur CHARIT.AI"), element("p", "", "Que souhaites-tu partager ou imaginer ?"));
    heading.querySelector("h2").id = "niyya-create-menu-title";
    const makeChoice = (icon, title, detail, action) => {
      const button = element("button", "niyya-create-choice");
      button.type = "button";
      const symbol = element("span", "niyya-create-choice-icon", icon);
      const copy = element("span", "niyya-create-choice-copy");
      copy.append(element("strong", "", title), element("small", "", detail));
      button.append(symbol, copy, element("span", "niyya-create-choice-arrow", "›"));
      button.addEventListener("click", () => { close(); action(); });
      return button;
    };
    const close = () => {
      backdrop.remove();
      document.body.classList.remove("niyya-create-menu-open");
    };
    sheet.append(
      handle, heading,
      makeChoice("✦", "Créer un personnage", "Imaginer et configurer un nouveau personnage", () => openCreator()),
      makeChoice("✎", "Nouvelle publication", "Partager un texte ou une image avec la communauté", () => {
        setActiveNav("#community");
        window.location.hash = "community";
        window.addEventListener("niyya:community-ready", () => {
          const trigger = document.querySelector(".community-composer-trigger");
          if (trigger) trigger.click();
          else window.dispatchEvent(new Event("niyya:request-account"));
        }, { once: true });
        window.dispatchEvent(new Event("niyya:show-community"));
      })
    );
    backdrop.append(sheet);
    backdrop.addEventListener("click", event => { if (event.target === backdrop) { event.preventDefault(); event.stopPropagation(); } });
    document.body.append(backdrop);
    sheet.querySelector(".niyya-create-choice")?.focus();
  }

  async function openCreator(existingCharacter = null) {
    setActiveNav("#create");
    window.location.hash = "create";
    document.querySelector(".niyya-modal")?.remove();
    const modal = element("div", "niyya-modal creator-fullscreen-modal");
    const panel = element("section", "modal-panel creator-panel");
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-label", "Atelier de création de personnage");
    const header = element("div", "creator-heading");
    const titleWrap = element("div");
    titleWrap.append(element("span", "eyebrow", "CHARIT.AI · ATELIER"),
      element("h2", "", existingCharacter ? "Modifier ton personnage" : "Donne vie à ton personnage"),
      element("p", "chat-subtitle", "Crée un personnage fictif. Il restera privé jusqu'à sa validation."));
    const myCharacters = element("button", "profile-link-button", "Mes créations");
    myCharacters.type = "button";
    myCharacters.addEventListener("click", openMyCharacters);
    const close = element("button", "modal-close", "×");
    close.type = "button";
    close.setAttribute("aria-label", t("close"));
    header.append(titleWrap, myCharacters, close);
    const form = element("form", "creator-form");
    const fields = [
      ["name", "Nom du personnage", "Ex. : Mira", 40, true, "input", 2],
      ["description", "Description du personnage", "Décris son caractère, son histoire et sa façon de parler…", 3000, true, "textarea", 10],
      ["greeting", "Premier message", "Que dit le personnage quand une conversation commence ?", 800, true, "textarea", 2]
    ];
    const controls = {};
    fields.forEach(([key, labelText, placeholder, max, required, kind, min]) => {
      const group = element("label", "creator-field");
      group.append(element("span", "creator-label", labelText + (required ? " *" : "")));
      const control = element(kind === "textarea" ? "textarea" : "input", "creator-control");
      control.name = key;
      control.placeholder = placeholder;
      control.maxLength = max;
      control.minLength = min || 0;
      control.required = required;
      const existingValues = {
        description: existingCharacter?.short_bio || existingCharacter?.backstory || existingCharacter?.personality_prompt || ""
      };
      const existingValue = existingValues[key] ?? existingCharacter?.[key];
      if (existingValue !== undefined && existingValue !== null) control.value = existingValue;
      if (kind === "textarea") control.rows = key === "personalityPrompt" || key === "backstory" ? 4 : 3;
      controls[key] = control;
      group.append(control);
      form.append(group);
    });
    const categoryGroup = element("label", "creator-field");
    categoryGroup.append(element("span", "creator-label", "Catégorie"));
    const category = element("select", "creator-control");
    category.name = "category";
    [["original","Original"],["anime","Anime"],["fantasy","Fantasy"],["mystery","Mystère"],["comedy","Humour"],["friendship","Amitié"],["adventure","Aventure"],["science-fiction","Science-fiction"]].forEach(([value,label]) => {
      const option = element("option", "", label);
      option.value = value;
      category.append(option);
    });
    category.value = existingCharacter?.category || "original";
    categoryGroup.append(category);
    form.append(categoryGroup);

    const universeGroup = element("label", "creator-field");
    universeGroup.append(element("span", "creator-label", "Universe"));
    const universe = element("select", "creator-control");
    universe.name = "universeKey";
    [
      ["characters", "Characters"],
      ["football", "Football"],
      ["cinema", "Cinema"],
      ["gaming", "Gaming"],
      ["life", "Life"]
    ].forEach(([value, label]) => {
      const option = element("option", "", label);
      option.value = value;
      universe.append(option);
    });
    universe.value = existingCharacter?.universe_key || "characters";
    if (existingCharacter) {
      universe.disabled = true;
      universeGroup.append(universe, element("span", "account-note", "The universe is fixed when a character is created."));
    } else {
      universeGroup.append(universe, element("span", "account-note", "Choose the world this original character belongs to."));
    }
    form.append(universeGroup);

    const avatarGroup = element("div", "creator-field creator-avatar-field");
    const avatarLabel = element("span", "creator-label", "Photo du personnage (facultatif)");
    const avatarPicker = element("input", "creator-avatar-input");
    avatarPicker.type = "file";
    avatarPicker.accept = "image/*";
    avatarPicker.setAttribute("aria-label", "Choisir une photo du personnage");
    const avatarActions = element("div", "creator-avatar-actions");
    const avatarChoose = element("button", "profile-link-button creator-avatar-choose", "Ajouter une image");
    avatarChoose.type = "button";
    avatarChoose.addEventListener("click", () => avatarPicker.click());
    const avatarRemove = element("button", "profile-link-button creator-avatar-remove", "Retirer");
    avatarRemove.type = "button";
    avatarRemove.hidden = true;
    const avatarHint = element("span", "creator-avatar-hint", "Choisis une photo dans ta galerie ou tes fichiers. Elle sera optimisée avant l'enregistrement.");
    const avatarPreview = element("img", "creator-avatar-preview");
    avatarPreview.alt = "Aperçu de la photo du personnage";
    avatarPreview.hidden = true;
    let avatarData = null;
    let removeAvatar = false;
    let avatarProcessing = false;
    let avatarProcessingError = "";
    const showAvatar = src => {
      if (src) {
        avatarPreview.src = src;
        avatarPreview.hidden = false;
        avatarRemove.hidden = false;
        avatarChoose.textContent = "Changer l'image";
      } else {
        avatarPreview.removeAttribute("src");
        avatarPreview.hidden = true;
        avatarRemove.hidden = true;
        avatarChoose.textContent = "Ajouter une image";
      }
    };
    if (existingCharacter?.avatar_url) showAvatar(existingCharacter.avatar_url);
    avatarRemove.addEventListener("click", () => {
      avatarSelectionToken += 1;
      avatarData = null;
      avatarProcessing = false;
      avatarProcessingError = "";
      avatarPicker.value = "";
      removeAvatar = true;
      showAvatar("");
      avatarHint.textContent = "La photo sera retirée lors de l'enregistrement.";
    });
    let avatarSelectionToken = 0;
    avatarPicker.addEventListener("change", () => {
      const file = avatarPicker.files && avatarPicker.files[0];
      if (!file) return;
      const selectionToken = ++avatarSelectionToken;
      avatarProcessing = true;
      avatarProcessingError = "";
      avatarData = null;
      avatarHint.textContent = "Préparation de la photo…";
      if (!file.type.startsWith("image/") || file.size > 12 * 1024 * 1024) {
        avatarPicker.value = "";
        avatarProcessing = false;
        avatarProcessingError = "Choisis une image valide de moins de 12 Mo.";
        avatarHint.textContent = avatarProcessingError;
        return;
      }
      let imageUrl;
      try { imageUrl = URL.createObjectURL(file); }
      catch {
        avatarProcessing = false;
        avatarProcessingError = "Impossible de préparer cette image sur cet appareil.";
        avatarHint.textContent = avatarProcessingError;
        return;
      }
      const image = new Image();
      image.onerror = () => {
        URL.revokeObjectURL(imageUrl);
        if (selectionToken !== avatarSelectionToken) return;
        avatarProcessing = false;
        avatarProcessingError = "Ce format d'image n'est pas pris en charge par ton navigateur.";
        avatarHint.textContent = avatarProcessingError;
      };
      image.onload = () => {
        URL.revokeObjectURL(imageUrl);
        if (selectionToken !== avatarSelectionToken) return;
        const maxSide = 640;
        const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const context = canvas.getContext("2d");
        if (!context) {
          avatarProcessing = false;
          avatarProcessingError = "Impossible de préparer cette image sur cet appareil.";
          avatarHint.textContent = avatarProcessingError;
          return;
        }
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const compress = quality => canvas.toBlob(blob => {
          if (selectionToken !== avatarSelectionToken) return;
          if (!blob) {
            avatarProcessing = false;
            avatarProcessingError = "Impossible de compresser cette image. Réessaie.";
            avatarHint.textContent = avatarProcessingError;
            return;
          }
          if (blob.size > 200 * 1024 && quality > 0.42) { compress(quality - 0.12); return; }
          if (blob.size > 200 * 1024) {
            avatarProcessing = false;
            avatarProcessingError = "Cette photo reste trop volumineuse après compression. Essaie une autre image.";
            avatarHint.textContent = avatarProcessingError;
            return;
          }
          const encoded = new FileReader();
          encoded.onerror = () => {
            if (selectionToken !== avatarSelectionToken) return;
            avatarProcessing = false;
            avatarProcessingError = "Impossible de préparer la photo. Réessaie.";
            avatarHint.textContent = avatarProcessingError;
          };
          encoded.onload = () => {
            if (selectionToken !== avatarSelectionToken) return;
            avatarData = String(encoded.result || "");
            avatarProcessing = false;
            avatarProcessingError = "";
            removeAvatar = false;
            showAvatar(avatarData);
            avatarHint.textContent = "Photo prête. Elle sera enregistrée avec ton personnage.";
          };
          encoded.readAsDataURL(blob);
        }, "image/jpeg", quality);
        compress(0.82);
      };
      image.src = imageUrl;
    });
    avatarActions.append(avatarChoose, avatarRemove);
    avatarGroup.append(avatarLabel, avatarActions, avatarPicker, avatarPreview, avatarHint);
    form.append(avatarGroup);
    const status = element("p", "chat-status", "");
    const submit = element("button", "chat-send creator-submit", existingCharacter ? "Enregistrer les modifications" : "Créer mon personnage");
    submit.type = "submit";
    form.append(status, submit);
    panel.append(header, form);
    modal.append(panel);
    document.body.append(modal);
    const dismiss = () => modal.remove();
    close.addEventListener("click", dismiss);
    modal.addEventListener("click", event => { if (event.target === modal) dismiss(); });

    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (submit.disabled) return;
      if (avatarProcessing) { event.preventDefault(); status.textContent = "Attends que la photo soit prête avant de créer ton personnage."; return; }
      if (avatarPicker.files?.length && !avatarData && !removeAvatar) { event.preventDefault(); status.textContent = avatarProcessingError || "La photo n’est pas encore prête. Réessaie de la sélectionner."; return; }
      submit.disabled = true;
      status.textContent = "Vérification et enregistrement…";
      const description = controls.description.value.trim();
      const firstSentence = description.split(/[.!?\n]/)[0].trim();
      const tagline = (firstSentence.length >= 3 ? firstSentence : description).slice(0, 100);
      const previousDescription = existingCharacter?.short_bio || existingCharacter?.backstory || existingCharacter?.personality_prompt || "";
      const descriptionChanged = Boolean(existingCharacter && description !== previousDescription);
      const payload = {
        name: controls.name.value.trim(),
        tagline: existingCharacter && !descriptionChanged ? (existingCharacter.tagline || tagline) : tagline,
        shortBio: description.slice(0, 500),
        backstory: existingCharacter && !descriptionChanged ? (existingCharacter.backstory || description) : description,
        personalityPrompt: existingCharacter && !descriptionChanged ? (existingCharacter.personality_prompt || description) : description,
        scenario: existingCharacter?.scenario || "Un univers fictif et bienveillant.",
        greeting: controls.greeting.value.trim(),
        category: category.value,
        universeKey: universe.value,
        traits: Array.isArray(existingCharacter?.personality_traits) ? existingCharacter.personality_traits : [],
        tags: Array.isArray(existingCharacter?.tags) ? existingCharacter.tags : [],
        avatarData: avatarData || undefined,
        removeAvatar
      };
      try {
        await ensureGuest();
        // Le serveur vérifie les conditions du compte et renvoie le motif précis si le profil est incomplet.
        let editCharacterId = existingCharacter?.id;
        const editUuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        if (existingCharacter && !editUuidPattern.test(String(editCharacterId || ""))) {
          const owned = await window.NiyyaAPI.getMyCharacters();
          const matches = (Array.isArray(owned.characters) ? owned.characters : [])
            .filter(item => item.name === existingCharacter.name && item.tagline === existingCharacter.tagline);
          if (matches.length !== 1 || !editUuidPattern.test(String(matches[0].id || ""))) {
            throw new Error("Impossible de retrouver l'identifiant de ce brouillon. Retourne dans « Mes créations » puis réessaie.");
          }
          editCharacterId = matches[0].id;
        }
        const result = existingCharacter
          ? await window.NiyyaAPI.updateCharacter(editCharacterId, payload)
          : await window.NiyyaAPI.createCharacter(payload);
        if (!result.character) throw new Error("Le serveur n'a pas renvoyé le personnage enregistré.");
        // The create/update endpoint already returns the canonical saved database row.
        // Do not make saving depend on a second /mine request or a name-based lookup:
        // a failed refresh must never turn a successful save into a displayed failure.
        const savedCharacter = result.character;
        const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        const showCompletion = (eyebrow, message) => {
          const chat = element("button", "chat-send creator-submit", "Discuter avec mon personnage");
          chat.type = "button";
          chat.addEventListener("click", () => openChat(savedCharacter));
          const finish = element("button", "profile-link-button", "Mes créations");
          finish.type = "button";
          finish.addEventListener("click", openMyCharacters);
          const actions = element("div", "creator-success-actions");
          actions.append(chat, finish);
          form.replaceChildren(element("span", "eyebrow", eyebrow), element("h3", "", savedCharacter.name), element("p", "creator-note", message), actions);
        };

        if (existingCharacter && savedCharacter.publication_status === "pending") {
          showCompletion("MODIFICATIONS EN VÉRIFICATION", "Tes modifications ont été envoyées à l’équipe CHARIT.AI. Le personnage est temporairement retiré de la découverte publique et reviendra après validation.");
          window.dispatchEvent(new CustomEvent("niyya:data-changed", { detail: { resource: "characters" } }));
          return;
        }

        const keepPrivate = element("button", "profile-link-button", "Garder mon personnage privé");
        keepPrivate.type = "button";
        keepPrivate.addEventListener("click", () => showCompletion("BROUILLON PRIVÉ", "Ton personnage est enregistré en privé. Il reste visible uniquement dans Mes créations et n’apparaît pas dans la découverte publique."));

        const publicReview = element("button", "chat-send creator-submit", "Demander la vérification publique");
        publicReview.type = "button";
        const choiceNote = element("p", "creator-note", result.canSubmit ? "L’équipe CHARIT.AI examinera ton personnage. Il restera privé jusqu’à sa décision." : "La demande de vérification n’est pas disponible pour ce compte. Termine ton inscription pour envoyer ton personnage à l’équipe CHARIT.AI.");
        if (!result.canSubmit) {
          publicReview.disabled = true;
          publicReview.setAttribute("aria-disabled", "true");
          choiceNote.textContent += " La vérification est ouverte aux comptes ayant terminé leur inscription.";
        } else {
          publicReview.addEventListener("click", async () => {
            if (publicReview.disabled) return;
            publicReview.disabled = true;
            publicReview.textContent = "Envoi de la demande…";
            try {
              await window.NiyyaAPI.submitCharacter(savedCharacter.id);
              window.dispatchEvent(new CustomEvent("niyya:data-changed", { detail: { resource: "characters" } }));
              showCompletion("DEMANDE ENVOYÉE", "Ta demande a bien été envoyée à l’équipe CHARIT.AI. Ton personnage restera privé jusqu’à la décision de modération.");
            } catch (error) {
              publicReview.disabled = error.code === "character_submission_daily_limit";
              publicReview.textContent = "Réessayer la vérification publique";
              choiceNote.textContent = error.message || "Impossible d’envoyer la demande. Réessaie.";
              if (error.retryAt) choiceNote.textContent += " Nouvelle demande possible après le " + new Date(error.retryAt).toLocaleString("fr-FR") + ".";
            }
          });
        }

        const choices = element("div", "creator-success-actions");
        choices.append(keepPrivate, publicReview);
        form.replaceChildren(
          element("span", "eyebrow", existingCharacter ? "MODIFICATIONS ENREGISTRÉES" : "PERSONNAGE ENREGISTRÉ"),
          element("h3", "", savedCharacter.name),
          element("p", "creator-note", "Ton personnage est sauvegardé. Choisis maintenant s’il doit rester privé ou être proposé à la vérification pour une publication publique."),
          choices,
          choiceNote
        );
      } catch (error) {
        status.textContent = error.message || "Impossible d'enregistrer ce personnage.";
        submit.disabled = false;
      }
    });
  }

  window.addEventListener("niyya:open-my-characters",()=>openMyCharacters());
  let lastFreshnessRefresh=0;
  window.addEventListener("niyya:data-changed",event=>{
    const resource=event.detail?.resource||"all",now=Date.now();
    if(now-lastFreshnessRefresh<1200)return;
    lastFreshnessRefresh=now;
    if(["characters","favorites"].includes(resource))refreshDiscoveryQuietly();
    else if(resource==="all")loadCharacters();
    else if(resource==="chat"){refreshQuota();loadTrending();}
    else if(resource==="analytics")loadTrending();
    if(["profile","community","all"].includes(resource))refreshNotificationBadge();
  });
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden)return;
    if(grid.getAttribute("aria-busy")==="true")loadCharacters();
    else refreshDiscoveryQuietly();
    loadTrending();refreshQuota();refreshNotificationBadge();
  });

  document.getElementById("create-character").addEventListener("click", () => openCreator());
  document.getElementById("home-create-character")?.addEventListener("click", () => openCreator());

  // Nettoyer les vues de travail avant tout changement d'onglet.
  document.querySelector(".bottom-nav")?.addEventListener("click", event => {
    if (!event.target.closest(".nav-item")) return;
    document.querySelectorAll(".niyya-modal.creator-fullscreen-modal, .niyya-modal.chat-fullscreen-modal").forEach(page => page.remove());
  }, true);
  // Navigation centrale : une seule délégation pour les six destinations.
  const bottomNavigation = document.querySelector(".bottom-nav");
  bottomNavigation?.addEventListener("click", event => {
    const item = event.target.closest(".nav-item");
    if (!item || !bottomNavigation.contains(item)) return;
    const href = item.getAttribute("href") || "";
    const target = href.slice(1);
    // Mark every destination as selected, including views delegated to community.js.
    setActiveNav(href);
    if (!["create", "messages", "profile"].includes(target)) {
      document.querySelector(".niyya-account-page")?.remove();
      document.querySelector(".niyya-create-menu-backdrop")?.remove();
      return;
    }
    event.preventDefault();
    activeHistoryCleanup?.();
    document.querySelector(".niyya-account-page")?.remove();
    document.querySelector(".niyya-create-menu-backdrop")?.remove();
    if (target === "create") {
      window.location.hash = "create";
      openCreateMenu();
    } else if (target === "messages") {
      window.location.hash = "messages";
      openConversationHistory();
    } else if (target === "profile") {
      window.location.hash = "profile";
      openAccount();
    }
  });

  document.addEventListener("niyya:language-changed", () => {
    renderCategories();
    renderCharacters();
  });

  document.addEventListener("niyya:request-account", async () => {
    try {
      await ensureGuest();
      const session = await window.NiyyaAPI.getSession();
      if (session.user?.isGuest) {
        await openAccountSettings({ required: true });
        return;
      }
      const quota = await window.NiyyaAPI.getQuota();
      if (!quota.onboarded && window.NiyyaOnboarding?.open) {
        window.NiyyaOnboarding.open({ required: true, onComplete: () => window.location.reload() });
        return;
      }
      await openAccountSettings();
    } catch {
      await openAccountSettings();
    }
  });

  function showRegistrationPending(emailAddress, status = "pending") {
    document.querySelector(".account-pending-modal")?.remove();
    const modal = element("div", "niyya-modal account-modal account-pending-modal");
    const panel = element("section", "modal-panel account-panel");
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-labelledby", "account-pending-title");
    const heading = element("div", "account-heading");
    heading.append(element("span", "eyebrow", "CHARIT.AI · INSCRIPTION"));
    const rejected = status === "rejected";
    const title = element("h2", "", rejected ? "Demande non acceptée" : "Ta demande est en attente");
    title.id = "account-pending-title";
    heading.append(title);
    const copy = element("p", "account-intro", rejected
      ? "L’équipe CHARIT.AI n’a pas accepté cette demande d’accès. Tu ne peux pas utiliser les personnages ni les conversations avec ce compte."
      : "La capacité quotidienne de l’intelligence artificielle est atteinte. Ton compte ne peut pas encore discuter avec les personnages. L’équipe CHARIT.AI examinera ton profil et t’enverra un e-mail lorsque ton accès sera activé.");
    const email = element("p", "account-email", emailAddress || "Adresse e-mail enregistrée");
    const close = element("button", "account-secondary", "Retourner à l’accueil");
    close.type = "button";
    close.addEventListener("click", () => modal.remove());
    panel.append(heading, copy, email, close);
    modal.append(panel);
    document.body.append(modal);
  }

  async function runRewardedAd(button, userId) {
    if (!button || button.disabled || !userId || !window.CharitUnityAds?.isAvailable?.()) return false;
    button.disabled = true;
    const originalLabel = "Regarder une pub · +10";
    button.textContent = "Chargement de la publicité…";
    let granted = false;
    try {
      const before = await window.NiyyaAPI.getQuota();
      const outcome = await window.CharitUnityAds.showRewarded(userId);
      if (!outcome?.completed) {
        showToast("La publicité n’a pas été terminée. Aucun message bonus n’a été ajouté.");
        return false;
      }
      button.textContent = "Vérification de la récompense…";
      for (let attempt = 0; attempt < 6; attempt += 1) {
        await new Promise(resolve => window.setTimeout(resolve, 2000));
        const latest = await window.NiyyaAPI.getQuota();
        if (Number(latest.bonusMessages || 0) > Number(before.bonusMessages || 0)) {
          granted = true;
          break;
        }
      }
      await refreshQuota();
      showToast(granted
        ? "10 messages bonus ont été ajoutés à ton compte."
        : "Publicité terminée. La récompense attend encore la confirmation sécurisée de Unity Ads.");
      return granted;
    } catch (error) {
      showToast(error.message || "Publicité indisponible pour le moment.");
      return false;
    } finally {
      button.disabled = false;
      button.textContent = originalLabel;
    }
  }

  async function appendRewardedAdPrompt(messages, input, send) {
    if (messages.querySelector(".chat-rewarded-ad-prompt") ||
        !window.CharitUnityAds?.isAvailable?.()) return;
    try {
      const [session, quota] = await Promise.all([
        window.NiyyaAPI.getSession(),
        window.NiyyaAPI.getQuota()
      ]);
      const userId = session?.user?.id;
      if (!userId || quota.tier === "vip" || Number(quota.remaining) > 0 ||
          Number(quota.rewardedVideosRemaining || 0) <= 0 ||
          Number(quota.globalResponsesRemaining || 0) < 10) return;
      const prompt = element("div", "chat-rewarded-ad-prompt");
      prompt.append(element("p", "chat-status",
        "Tu as utilisé tes 30 messages gratuits. Regarde une vidéo pour recevoir 10 messages supplémentaires."));
      const button = element("button", "chat-send chat-rewarded-ad-button", "Regarder une pub · +10");
      button.type = "button";
      button.addEventListener("click", async () => {
        const granted = await runRewardedAd(button, userId);
        if (!granted) return;
        const latest = await window.NiyyaAPI.getQuota().catch(() => null);
        if (Number(latest?.remaining) > 0) {
          input.disabled = false;
          send.disabled = false;
          prompt.remove();
          input.focus();
        }
      });
      prompt.append(button);
      messages.append(prompt);
      messages.scrollTop = messages.scrollHeight;
    } catch (error) {
      console.warn("Impossible de préparer l’offre publicitaire :", error.message);
    }
  }

  async function initializeRewardedAds(user, quota) {
    const button = document.getElementById("rewarded-ad-button");
    if (!button || quota?.tier === "vip" || !window.CharitUnityAds?.isAvailable?.()) return;
    try {
      await window.CharitUnityAds.initialize(user);
      button.dataset.initialized = "true";
      button.hidden = Number(quota?.remaining ?? 1) > 0 ||
        Number(quota?.rewardedVideosRemaining ?? 5) <= 0 ||
        Number(quota?.globalResponsesRemaining ?? 10000) < 10;
      if (button.dataset.bound === "true") return;
      button.dataset.bound = "true";
      button.addEventListener("click", () => runRewardedAd(button, user.id));
    } catch (error) {
      button.hidden = true;
      console.warn("Unity Ads indisponible :", error.message);
    }
  }

  // Les nouveaux visiteurs doivent créer un compte avant d'utiliser CHARIT.AI.
  // Les comptes en attente peuvent terminer leur profil, mais pas démarrer de conversation.
  async function initializeAccess() {
    await ensureGuest();
    const session = await window.NiyyaAPI.getSession();
    if (session.user?.isGuest) {
      await openAccountSettings({ required: true });
      return;
    }
    const quota = await window.NiyyaAPI.getQuota();
    if (!quota.onboarded && window.NiyyaOnboarding?.open) {
      window.NiyyaOnboarding.open({ required: true, onComplete: () => window.location.reload() });
      return;
    }
    if (["pending", "rejected"].includes(session.user?.verificationStatus)) {
      showRegistrationPending(session.user.email, session.user.verificationStatus);
      await refreshQuota();
      return;
    }
    await initializeRewardedAds(session.user, quota);
    await refreshQuota();
  }
  const accessReady = initializeAccess().catch(error => {
    console.error("Initialisation du compte CHARIT.AI impossible :", error.message);
    refreshQuota();
  });
  window.NiyyaAccessReady = accessReady;

  async function loadCharacters() {
    const loadingLabel = element("p", "character-loading-status chat-status", t("charactersLoading"));
    loadingLabel.setAttribute("role", "status");
    grid.setAttribute("aria-busy", "true");
    grid.replaceChildren();
    for (let index = 0; index < 4; index += 1) {
      const skeleton = element("div", "character-skeleton");
      skeleton.setAttribute("aria-hidden", "true");
      skeleton.append(element("span"), element("i"), element("i"), element("b"));
      grid.append(skeleton);
    }
    grid.append(loadingLabel);

    const slowMessageTimer = window.setTimeout(() => {
      if (grid.getAttribute("aria-busy") === "true" && loadingLabel.isConnected) {
        loadingLabel.textContent = t("charactersSlow");
      }
    }, 3500);

    try {
      await accessReady;
      const accessSession = await window.NiyyaAPI.getSession().catch(() => null);
      if (["pending", "rejected"].includes(accessSession?.user?.verificationStatus)) {
        grid.setAttribute("aria-busy", "false");
        grid.replaceChildren(element(
          "p",
          "empty-state",
          "Ton accès aux personnages sera disponible après validation de ton compte."
        ));
        return;
      }
      const data = await window.NiyyaAPI.getCharacters();
      characters = Array.isArray(data.characters) ? data.characters : [];
      discoveryOrder = shuffleDiscoveryCharacters(characters);
      try {
        await window.NiyyaAPI.getSession();
        const favorites = await window.NiyyaAPI.getFavorites();
        favoriteIds = new Set((favorites.favorites || []).map(character => character.id));
      } catch {
        // Les visiteurs non connectés découvrent les personnages sans favoris chargés.
      }
      renderCategories();
      renderCharacters();
      const session = await window.NiyyaAPI.getSession().catch(() => null);
      const pseudonym = session?.user?.pseudonym;
      const greeting = document.getElementById("home-greeting");
      if (greeting && pseudonym) greeting.textContent = "Heureux de te retrouver, " + pseudonym + ".";
    } catch {
      grid.setAttribute("aria-busy", "false");
      const errorState = element("div", "discovery-empty character-load-error");
      errorState.append(element("p", "", t("charactersError")));
      const retry = element("button", "discovery-reset", t("retryCharacters"));
      retry.type = "button";
      retry.addEventListener("click", loadCharacters);
      errorState.append(retry);
      grid.replaceChildren(errorState);
    } finally {
      window.clearTimeout(slowMessageTimer);
      // Le compteur doit refléter le quota serveur dès l'ouverture, pas rester à la valeur HTML initiale.
      refreshQuota();
    }
  }

  let quietDiscoveryRefreshInProgress=false;
  async function refreshDiscoveryQuietly(){
    if(document.hidden||quietDiscoveryRefreshInProgress)return;
    quietDiscoveryRefreshInProgress=true;
    try{
      await accessReady;
      const data=await window.NiyyaAPI.getCharacters();
      const nextCharacters=Array.isArray(data.characters)?data.characters:[];
      let nextFavorites=new Set(favoriteIds);
      try{
        await window.NiyyaAPI.getSession();
        const favorites=await window.NiyyaAPI.getFavorites();
        nextFavorites=new Set((favorites.favorites||[]).map(character=>character.id));
      }catch{}
      const changed=JSON.stringify(nextCharacters)!==JSON.stringify(characters)||
        JSON.stringify([...nextFavorites].sort())!==JSON.stringify([...favoriteIds].sort());
      characters=nextCharacters;favoriteIds=nextFavorites;
      if(changed){
        discoveryOrder=shuffleDiscoveryCharacters(characters);
        renderCategories();
        renderCharacters();
      }
      await loadTrending();
    }catch(error){
      console.warn("Actualisation silencieuse de la découverte indisponible :",error.message);
    }finally{quietDiscoveryRefreshInProgress=false;}
  }

  window.addEventListener("niyya:open-character", async event => {
    const characterId = event.detail && event.detail.characterId;
    if (!characterId) return;
    try {
      await accessReady;
      const data = await window.NiyyaAPI.getCharacter(characterId);
      if (!data.character) throw new Error("Personnage introuvable.");
      openProfile(data.character, null);
    } catch (error) {
      showToast(error.message || "Impossible d'ouvrir ce personnage.");
    }
  });

  loadTrending();
  loadCharacters();
  window.setInterval(()=>{
    if(document.hidden)return;
    refreshDiscoveryQuietly();refreshQuota();refreshNotificationBadge();loadTrending();
  },120000);

  // Rotate discovery order occasionally, without interrupting active searches or filters.
  window.setInterval(() => {
    if (document.hidden || searchInput.value.trim() ||
        activeCategory !== "all" || activeView !== "discover" ||
        characters.length < 2) return;
    discoveryOrder = shuffleDiscoveryCharacters();
    renderCharacters();
  }, 10 * 60 * 1000);

  console.log("CHARIT.AI V2 — Interface initialisée.");
});
