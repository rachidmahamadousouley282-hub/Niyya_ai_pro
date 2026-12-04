(() => {
  "use strict";
  const status = document.getElementById("admin-status");
  const dashboard = document.getElementById("admin-dashboard");
  const number = value => new Intl.NumberFormat("fr-FR").format(Number(value || 0));
  let currentData = null;
  let currentDays = 7;

  const announcementForm = document.getElementById("official-announcement-form");
  const announcementBody = document.getElementById("official-announcement-body");
  const announcementCount = document.getElementById("official-announcement-count");
  const announcementFeedback = document.getElementById("official-announcement-feedback");
  const announcementImage = document.getElementById("official-announcement-image");
  const announcementPreview = document.getElementById("official-announcement-image-preview");
  let announcementImageData = null;

  async function publishOfficialAnnouncement(event) {
    event.preventDefault();
    event.stopPropagation();
    const submit = announcementForm.querySelector('button[type="submit"]');
    const body = announcementBody.value.trim();
    if ((body.length < 2 && !announcementImageData) || body.length > 600) {
      announcementFeedback.textContent = "Ajoute un texte d’au moins 2 caractères ou une image. Le texte est limité à 600 caractères.";
      return;
    }
    submit.disabled = true;
    announcementFeedback.textContent = "Publication en cours…";
    try {
      const response = await fetch("/api/admin/official/announcements", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ body, image: announcementImageData })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Impossible de publier l’annonce.");
      announcementBody.value = "";
      announcementCount.textContent = "0 / 600";
      clearAnnouncementImage();
      announcementFeedback.textContent = "Publication envoyée sur CHARIT.AI Officiel.";
      loadOfficialAnnouncements();
    } catch (error) {
      announcementFeedback.textContent = error.message || "Erreur de publication.";
    } finally { submit.disabled = false; }
  }

  // Bind publication before analytics and secondary dashboard setup.
  announcementForm?.addEventListener("submit", publishOfficialAnnouncement);



  async function searchBadgeMembers(term) {
    const box=document.getElementById("member-badge-results"), history=document.getElementById("member-badge-history");
    box.replaceChildren();history.replaceChildren();
    const wait=document.createElement("p");wait.className="admin-report-empty";wait.textContent="Recherche…";box.append(wait);
    try {
      const response=await fetch("/api/admin/member-badges?search="+encodeURIComponent(term),{credentials:"same-origin",headers:{Accept:"application/json"},cache:"no-store"});
      const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||"Recherche impossible.");
      box.replaceChildren();
      if(!data.members.length){const empty=document.createElement("p");empty.className="admin-report-empty";empty.textContent="Aucun membre trouvé.";box.append(empty);return;}
      data.members.forEach(member=>{
        const card=document.createElement("article");card.className="admin-badge-member";
        const identity=document.createElement("div");identity.className="admin-badge-member-identity";
        const name=document.createElement("strong");name.textContent="@"+member.pseudonym;
        const state=document.createElement("span");state.className=member.has_badge?"admin-badge-active":"admin-badge-inactive";state.textContent=member.has_badge?"Badge actif":"Sans badge";
        identity.append(name,state);card.append(identity);
        const actions=document.createElement("div");actions.className="admin-badge-actions";
        if(member.has_badge){
          const expiry=document.createElement("small");expiry.className="admin-report-meta";expiry.textContent=member.expires_at?"Expire le "+new Date(member.expires_at).toLocaleDateString("fr-FR"):"Badge à vie";actions.append(expiry);
          const revoke=document.createElement("button");revoke.type="button";revoke.className="admin-export";revoke.textContent="Retirer le badge";
          revoke.addEventListener("click",async()=>{if(!confirm("Retirer le badge spécial de @"+member.pseudonym+" ?"))return;revoke.disabled=true;try{const r=await fetch("/api/admin/member-badges/"+encodeURIComponent(member.id),{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({action:"revoke"})});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||"Retrait impossible.");await searchBadgeMembers(term);}catch(e){alert(e.message);revoke.disabled=false;}});
          actions.append(revoke);
        }else{
          const duration=document.createElement("select");duration.className="admin-badge-duration";duration.setAttribute("aria-label","Durée du badge");
          [["30d","30 jours"],["365d","365 jours"],["lifetime","À vie"],["custom","Date personnalisée"]].forEach(([value,label])=>{const option=document.createElement("option");option.value=value;option.textContent=label;duration.append(option);});
          const date=document.createElement("input");date.type="date";date.className="admin-badge-date";date.hidden=true;date.setAttribute("aria-label","Date d'expiration du badge");
          duration.addEventListener("change",()=>{date.hidden=duration.value!=="custom";date.required=duration.value==="custom";});
          const grant=document.createElement("button");grant.type="button";grant.className="admin-export";grant.textContent="Attribuer le badge";
          grant.addEventListener("click",async()=>{if(duration.value==="custom"&&!date.value){date.focus();return;}grant.disabled=true;try{const r=await fetch("/api/admin/member-badges/"+encodeURIComponent(member.id),{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({action:"grant",duration:duration.value,expiresOn:date.value||null})});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||"Attribution impossible.");await searchBadgeMembers(term);}catch(e){alert(e.message);grant.disabled=false;}});
          actions.append(duration,date,grant);
        }
        const historyButton=document.createElement("button");historyButton.type="button";historyButton.className="admin-export";historyButton.textContent="Voir l’historique";
        historyButton.addEventListener("click",()=>loadBadgeHistory(member.id,member.pseudonym));
        actions.append(historyButton);card.append(actions);box.append(card);
      });
    }catch(error){box.replaceChildren();const p=document.createElement("p");p.className="admin-report-empty";p.textContent=error.message;box.append(p);}
  }
  async function loadBadgeHistory(userId,pseudonym) {
    const box=document.getElementById("member-badge-history");box.replaceChildren();
    const title=document.createElement("h3");title.textContent="Historique · @"+pseudonym;box.append(title);
    try{
      const r=await fetch("/api/admin/member-badges/"+encodeURIComponent(userId)+"/history",{credentials:"same-origin",headers:{Accept:"application/json"},cache:"no-store"});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||"Historique indisponible.");
      if(!d.history.length){const p=document.createElement("p");p.className="admin-report-empty";p.textContent="Aucune attribution ni aucun retrait enregistré.";box.append(p);return;}
      const list=document.createElement("div");list.className="admin-badge-history-list";
      d.history.forEach(item=>{const row=document.createElement("p");row.textContent=(item.action==="granted"?"Badge attribué":"Badge retiré")+" · "+new Date(item.created_at).toLocaleString("fr-FR")+(item.duration_label?" · "+item.duration_label:"")+(item.expires_at?" · fin "+new Date(item.expires_at).toLocaleDateString("fr-FR"):"")+(item.actor_name?" · par "+item.actor_name:"");list.append(row);});box.append(list);
    }catch(e){const p=document.createElement("p");p.className="admin-report-empty";p.textContent=e.message;box.append(p);}
  }
  document.getElementById("member-badge-search-form")?.addEventListener("submit",event=>{event.preventDefault();const term=document.getElementById("member-badge-search").value.trim();if(term.length>=2)searchBadgeMembers(term);});

  async function loadSupportTickets() {
    const box=document.getElementById("admin-support-list"); if(!box)return;
    box.replaceChildren(); const loading=document.createElement("p");loading.className="admin-report-empty";loading.textContent="Chargement…";box.append(loading);
    try {
      const r=await fetch("/api/admin/support/tickets",{credentials:"same-origin",headers:{Accept:"application/json"},cache:"no-store"});
      const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||"Impossible de charger les demandes.");
      box.replaceChildren();if(!d.tickets.length){const empty=document.createElement("p");empty.className="admin-report-empty";empty.textContent="Aucune demande pour le moment.";box.append(empty);return;}
      d.tickets.forEach(t=>{const b=document.createElement("button");b.type="button";b.className="admin-support-ticket";const title=document.createElement("strong");title.textContent=t.subject;const meta=document.createElement("small");meta.textContent=(t.member_name||"Membre")+" · "+({bug:"Problème technique",compte:"Compte",paiement:"VIP et paiement",suggestion:"Avis et suggestions",autre:"Autre"}[t.category]||t.category)+" · "+({open:"En attente",in_progress:"En cours",resolved:"Résolue",closed:"Clôturée"}[t.status]||t.status);const excerpt=document.createElement("span");excerpt.textContent=String(t.last_message||"").slice(0,100);b.append(title,meta,excerpt);b.addEventListener("click",()=>openSupportTicket(t.id));box.append(b);});
    }catch(e){box.replaceChildren();const p=document.createElement("p");p.className="admin-report-empty";p.textContent=e.message;box.append(p);}
  }
  async function openSupportTicket(id) {
    const box=document.getElementById("admin-support-detail");box.replaceChildren();const wait=document.createElement("p");wait.className="admin-report-empty";wait.textContent="Chargement de l’échange privé…";box.append(wait);
    try{
      const r=await fetch("/api/admin/support/tickets/"+encodeURIComponent(id),{credentials:"same-origin",headers:{Accept:"application/json"},cache:"no-store"});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||"Impossible d’ouvrir la demande.");
      box.replaceChildren();const title=document.createElement("h3");title.textContent=d.ticket.subject;const meta=document.createElement("p");meta.className="admin-report-meta";meta.textContent=(d.ticket.member_name||"Membre")+" · "+new Date(d.ticket.created_at).toLocaleString("fr-FR");const messages=document.createElement("div");messages.className="admin-support-messages";
      d.messages.forEach(m=>{const card=document.createElement("article");card.className="admin-support-message "+m.sender_role;const who=document.createElement("strong");who.textContent=m.sender_role==="admin"?"Équipe CHARIT.AI":(m.sender_name||"Membre");const body=document.createElement("p");body.textContent=m.body;const date=document.createElement("small");date.textContent=new Date(m.created_at).toLocaleString("fr-FR");card.append(who,body,date);messages.append(card);});
      const controls=document.createElement("div");controls.className="admin-support-controls";const select=document.createElement("select");select.setAttribute("aria-label","Statut de la demande");[["open","En attente"],["in_progress","En cours"],["resolved","Résolue"],["closed","Clôturée"]].forEach(([v,label])=>{const o=document.createElement("option");o.value=v;o.textContent=label;o.selected=v===d.ticket.status;select.append(o);});
      const save=document.createElement("button");save.type="button";save.className="admin-export";save.textContent="Enregistrer le statut";save.addEventListener("click",async()=>{save.disabled=true;try{const q=await fetch("/api/admin/support/tickets/"+encodeURIComponent(id),{method:"PATCH",credentials:"same-origin",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({status:select.value})});const x=await q.json().catch(()=>({}));if(!q.ok)throw new Error(x.error||"Échec de mise à jour.");await loadSupportTickets();await openSupportTicket(id);}catch(e){feedback.textContent=e.message;}finally{save.disabled=false;}});controls.append(select,save);
      const form=document.createElement("form");form.className="admin-support-reply";const area=document.createElement("textarea");area.rows=4;area.maxLength=5000;area.minLength=2;area.required=true;area.placeholder="Répondre au membre…";area.disabled=d.ticket.status==="closed";const send=document.createElement("button");send.type="submit";send.className="admin-export";send.textContent="Envoyer la réponse";send.disabled=d.ticket.status==="closed";const feedback=document.createElement("p");feedback.className="admin-report-feedback";feedback.setAttribute("role","status");form.append(area,send,feedback);form.addEventListener("submit",async e=>{e.preventDefault();send.disabled=true;try{const q=await fetch("/api/admin/support/tickets/"+encodeURIComponent(id)+"/messages",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({body:area.value})});const x=await q.json().catch(()=>({}));if(!q.ok)throw new Error(x.error||"Échec de l’envoi.");await loadSupportTickets();await openSupportTicket(id);}catch(e){feedback.textContent=e.message;}finally{send.disabled=false;}});
      box.append(title,meta,messages,controls,form);
    }catch(e){box.replaceChildren();const p=document.createElement("p");p.className="admin-report-empty";p.textContent=e.message;box.append(p);}
  }

  const reportReasons = {
    spam: "Spam",
    harassment: "Harcèlement",
    unsafe: "Contenu dangereux",
    personal_info: "Informations personnelles",
    other: "Autre motif"
  };

  async function loadCommunityReports() {
    const container = document.getElementById("community-reports");
    container.replaceChildren();
    const loading = document.createElement("p");
    loading.className = "admin-report-empty";
    loading.textContent = "Chargement des signalements…";
    container.append(loading);
    try {
      const response = await fetch("/api/community/moderation/reports", {
        credentials: "same-origin",
        headers: { Accept: "application/json" },
        cache: "no-store"
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Impossible de charger les signalements.");
      renderCommunityReports(data.reports || []);
    } catch (error) {
      container.replaceChildren();
      const message = document.createElement("p");
      message.className = "admin-report-empty";
      message.textContent = error.message || "Erreur de chargement des signalements.";
      container.append(message);
    }
  }

  function renderCommunityReports(reports) {
    const container = document.getElementById("community-reports");
    container.replaceChildren();
    if (!reports.length) {
      const empty = document.createElement("p");
      empty.className = "admin-report-empty";
      empty.textContent = "Aucun signalement en attente. La communauté est à jour.";
      container.append(empty);
      return;
    }
    reports.forEach(report => {
      const card = document.createElement("article");
      card.className = "admin-report-card";
      const heading = document.createElement("div");
      heading.className = "admin-report-heading";
      const title = document.createElement("strong");
      title.textContent = report.target_type === "comment" ? "Commentaire signalé" : "Publication signalée";
      const reason = document.createElement("span");
      reason.className = "admin-report-reason";
      reason.textContent = reportReasons[report.reason] || "Autre motif";
      heading.append(title, reason);
      const excerpt = document.createElement("p");
      excerpt.className = "admin-report-body";
      excerpt.textContent = report.target_body || "Contenu signalé sans texte (image ou contenu indisponible).";
      const meta = document.createElement("p");
      meta.className = "admin-report-meta";
      const date = report.created_at ? new Date(report.created_at).toLocaleString("fr-FR") : "Date inconnue";
      meta.textContent = "Signalé par " + (report.reporter_name || "un membre") + " · " + date;
      const actions = document.createElement("div");
      actions.className = "admin-report-actions";
      const keep = document.createElement("button");
      keep.type = "button";
      keep.className = "admin-report-keep";
      keep.textContent = "Conserver";
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "admin-report-remove";
      remove.textContent = "Retirer le contenu";
      const feedback = document.createElement("span");
      feedback.className = "admin-report-feedback";
      async function decide(decision, button) {
        if (keep.disabled || remove.disabled) return;
        keep.disabled = true;
        remove.disabled = true;
        feedback.textContent = "Enregistrement…";
        try {
          const response = await fetch("/api/community/moderation/reports/" + encodeURIComponent(report.id), {
            method: "PATCH",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ decision })
          });
          const data = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(data.error || "Impossible d'enregistrer cette décision.");
          card.remove();
          if (!container.querySelector(".admin-report-card")) {
            const empty = document.createElement("p");
            empty.className = "admin-report-empty";
            empty.textContent = "Aucun signalement en attente. La communauté est à jour.";
            container.append(empty);
          }
        } catch (error) {
          feedback.textContent = error.message || "Erreur.";
          keep.disabled = false;
          remove.disabled = false;
        }
      }
      keep.addEventListener("click", () => decide("keep", keep));
      remove.addEventListener("click", () => decide("remove", remove));
      actions.append(keep, remove, feedback);
      card.append(heading, excerpt, meta, actions);
      container.append(card);
    });
  }


  async function requestJson(url, timeoutMs = 20000) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        credentials: "same-origin",
        headers: { Accept: "application/json" },
        cache: "no-store",
        signal: controller.signal
      });
      const data = await response.json().catch(() => ({}));
      return { response, data };
    } catch (error) {
      if (error.name === "AbortError") throw new Error("Le serveur met trop de temps à répondre. Tu peux réessayer.");
      throw new Error("Connexion impossible. Vérifie Internet puis réessaie.");
    } finally {
      clearTimeout(timeout);
    }
  }

  let adminProfileAvatarData = null;
  let adminProfileAvatarCurrent = null;

  async function compressAdminProfileAvatar(file) {
    if (!file || !["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 8 * 1024 * 1024) {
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

  function paintAdminProfileAvatar(source) {
    const preview = document.getElementById("admin-profile-avatar");
    if (!preview) return;
    preview.replaceChildren();
    if (source) {
      const image = document.createElement("img");
      image.src = source; image.alt = "Photo du compte CHARIT.AI"; image.loading = "lazy";
      preview.append(image);
    } else preview.textContent = (adminProfileName?.textContent || "N").slice(0, 1).toUpperCase();
  }

  const adminProfileName = document.getElementById("admin-profile-name");
  const adminProfileInput = document.getElementById("admin-profile-avatar-input");
  const adminProfileChoose = document.getElementById("admin-profile-avatar-choose");
  const adminProfileSave = document.getElementById("admin-profile-avatar-save");
  const adminProfileRemove = document.getElementById("admin-profile-avatar-remove");
  const adminProfileStatus = document.getElementById("admin-profile-avatar-status");

  async function loadAdminProfile() {
    if (!adminProfileInput || !adminProfileStatus) return;
    try {
      const { response, data } = await requestJson("/api/community/official");
      if (!response.ok) throw new Error(data.error || "Impossible de charger le profil direction.");
      adminProfileAvatarCurrent = data.account?.profile_avatar_url || null;
      adminProfileName.textContent = data.account?.pseudonym || "Compte CHARIT.AI";
      paintAdminProfileAvatar(adminProfileAvatarCurrent);
      adminProfileRemove.hidden = !adminProfileAvatarCurrent;
      adminProfileStatus.textContent = "Photo du compte officiel synchronisée.";
    } catch (error) {
      adminProfileStatus.textContent = error.message || "Compte officiel indisponible.";
    }
  }

  adminProfileChoose?.addEventListener("click", () => adminProfileInput?.click());
  adminProfileInput?.addEventListener("change", async () => {
    const file = adminProfileInput.files?.[0];
    if (!file) return;
    adminProfileChoose.disabled = true;
    adminProfileStatus.textContent = "Préparation de la photo…";
    try {
      adminProfileAvatarData = await compressAdminProfileAvatar(file);
      paintAdminProfileAvatar(adminProfileAvatarData);
      adminProfileSave.disabled = false;
      adminProfileStatus.textContent = "Aperçu prêt. Appuie sur Enregistrer pour appliquer la photo.";
    } catch (error) {
      adminProfileStatus.textContent = error.message;
      adminProfileInput.value = "";
    } finally { adminProfileChoose.disabled = false; }
  });
  adminProfileSave?.addEventListener("click", async () => {
    if (!adminProfileAvatarData || adminProfileSave.disabled) return;
    adminProfileSave.disabled = true;
    adminProfileStatus.textContent = "Enregistrement…";
    try {
      const response = await fetch("/api/admin/official-profile-avatar", {
        method: "PATCH", credentials: "same-origin",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ profileAvatarData: adminProfileAvatarData })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Impossible d’enregistrer la photo.");
      adminProfileAvatarCurrent = data.account?.profile_avatar_url || adminProfileAvatarData;
      adminProfileAvatarData = null;
      paintAdminProfileAvatar(adminProfileAvatarCurrent);
      adminProfileRemove.hidden = false;
      adminProfileInput.value = "";
      adminProfileStatus.textContent = "Photo du compte officiel CHARIT.AI mise à jour.";
    } catch (error) {
      adminProfileSave.disabled = false;
      adminProfileStatus.textContent = error.message;
    }
  });
  adminProfileRemove?.addEventListener("click", async () => {
    adminProfileRemove.disabled = true;
    adminProfileStatus.textContent = "Suppression…";
    try {
      const response = await fetch("/api/admin/official-profile-avatar", {
        method: "PATCH", credentials: "same-origin",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ removeProfileAvatar: true })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Impossible de supprimer la photo.");
      adminProfileAvatarCurrent = null;
      paintAdminProfileAvatar(null);
      adminProfileRemove.hidden = true;
      adminProfileStatus.textContent = "Photo du compte supprimée.";
    } catch (error) {
      adminProfileStatus.textContent = error.message;
    } finally { adminProfileRemove.disabled = false; }
  });

  function showDashboardMessage(message, retry = false, isError = false) {
    status.hidden = false;
    status.replaceChildren(document.createTextNode(message));
    status.dataset.state = isError ? "error" : "loading";
    if (retry) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "admin-retry";
      button.textContent = "Réessayer";
      button.addEventListener("click", () => load(currentDays));
      status.append(document.createTextNode(" "), button);
    }
  }

  function showPanelError(id, message) {
    const node = document.getElementById(id);
    if (!node) return;
    node.textContent = message;
    node.dataset.state = "error";
  }

  async function loadSystemStatus() {
    const container = document.getElementById("ai-provider-status");
    if (!container) return;
    container.textContent = "Vérification de la configuration IA…";
    try {
      const { response, data } = await requestJson("/api/admin/system-status");
      if (!response.ok) throw new Error(data.error || "Configuration IA indisponible.");
      const ai = data.ai || {};
      if (ai.provider === "mock") {
        container.textContent = "Mode simulation actif : les réponses sont des réponses de démonstration, pas celles d'un fournisseur IA externe.";
        container.dataset.state = "warning";
      } else if (ai.provider === "cloudflare" && ai.configured) {
        container.textContent = "Cloudflare Workers AI est configuré. Le quota et la facturation dépendent de ton offre Cloudflare ; vérifie les limites et l’utilisation dans ton tableau de bord.";
        container.dataset.state = "ready";
      } else {
        container.textContent = "Le fournisseur IA sélectionné n'est pas configuré ou n'est pas disponible en mode gratuit. Aucun fournisseur payant n'est activé automatiquement.";
        container.dataset.state = "warning";
      }
    } catch (error) {
      container.textContent = error.message || "Impossible de vérifier le moteur IA.";
      container.dataset.state = "error";
    }
  }

  function renderPlatformAnalytics(data) {
    const totals = data.totals || {};
    const setMetric = (id, value) => {
      const node = document.getElementById(id);
      if (node) node.textContent = number(value);
    };
    setMetric("global-members", totals.members_total);
    setMetric("global-active-members", totals.active_members);
    setMetric("global-returning-members", totals.returning_members_period);
    setMetric("global-period-comments", totals.comments_period);
    setMetric("global-period-likes", totals.likes_period);
    setMetric("global-period-follows", totals.follows_period);
    setMetric("global-new-members", totals.new_members_period);
    setMetric("global-conversations", totals.conversations_total);
    setMetric("global-messages", totals.messages_total);
    setMetric("global-period-messages", totals.messages_period);
    setMetric("global-period-posts", totals.posts_period);
    setMetric("global-posts", totals.posts_total);
    setMetric("global-comments", totals.comments_total);
    setMetric("global-likes", totals.likes_total);
    setMetric("global-follows", totals.follows_total);
    setMetric("global-views", totals.character_views_total);
    const note = document.getElementById("global-conversations-note");
    if (note) note.textContent = number(totals.conversations_period) + " sur la période · total historique";
    const message = document.getElementById("global-analytics-status");
    if (message) message.textContent = "Statistiques actualisées.";
  }

  async function loadPendingCharacters() {
  const container=document.getElementById("pending-characters");if(!container)return;
  container.replaceChildren();const loading=document.createElement("p");loading.className="admin-report-empty";loading.textContent="Chargement des personnages à vérifier…";container.append(loading);
  try{
    const response=await fetch("/api/characters/moderation/pending",{credentials:"same-origin",headers:{Accept:"application/json"},cache:"no-store"});
    const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||"Impossible de charger les demandes.");
    renderPendingCharacters(data.characters||[]);
  }catch(error){container.replaceChildren();const message=document.createElement("p");message.className="admin-report-empty";message.textContent=error.message||"Erreur de chargement.";container.append(message);}
  }
  function renderPendingCharacters(items) {
    const container = document.getElementById("pending-characters");
    container.replaceChildren();
    if (!items.length) {
      const empty = document.createElement("p");
      empty.className = "admin-report-empty";
      empty.textContent = "Aucun personnage en attente. La file de vérification est à jour.";
      container.append(empty);
      return;
    }

    items.forEach(character => {
      const card = document.createElement("article");
      card.className = "admin-character-review-card";
      const heading = document.createElement("div");
      heading.className = "admin-character-review-heading";
      const title = document.createElement("strong");
      title.textContent = character.name || "Personnage sans nom";
      const category = document.createElement("span");
      category.className = "admin-report-reason";
      category.textContent = character.category || "original";
      heading.append(title, category);

      const meta = document.createElement("p");
      meta.className = "admin-report-meta";
      meta.textContent = "Créé par " + (character.creator_pseudonym || "Membre") + " · " +
        (character.created_at ? new Date(character.created_at).toLocaleString("fr-FR") : "Date inconnue");
      const teaser = document.createElement("p");
      teaser.className = "admin-report-body";
      teaser.textContent = character.tagline || character.short_bio || "Aucune description courte.";

      const avatarReview = document.createElement("section");
      avatarReview.className = "admin-character-avatar-review";
      if (character.avatar_status === "pending" && character.avatar_url) {
        const avatarTitle = document.createElement("strong");
        avatarTitle.textContent = "Photo du personnage · à vérifier";
        const image = document.createElement("img");
        image.className = "admin-character-avatar-preview";
        image.src = character.avatar_url;
        image.alt = "Photo du personnage soumise à validation";
        image.loading = "lazy";
        const avatarActions = document.createElement("div");
        avatarActions.className = "admin-character-review-actions";
        const approveAvatar = document.createElement("button");
        approveAvatar.type = "button";
        approveAvatar.className = "admin-character-approve";
        approveAvatar.textContent = "Approuver la photo";
        const rejectAvatar = document.createElement("button");
        rejectAvatar.type = "button";
        rejectAvatar.className = "admin-character-reject";
        rejectAvatar.textContent = "Refuser la photo";
        const avatarFeedback = document.createElement("p");
        avatarFeedback.className = "admin-report-feedback";
        avatarFeedback.setAttribute("role", "status");
        const decideAvatar = async decision => {
          if (approveAvatar.disabled || rejectAvatar.disabled) return;
          approveAvatar.disabled = true;
          rejectAvatar.disabled = true;
          avatarFeedback.textContent = "Vérification de la photo…";
          try {
            const response = await fetch("/api/characters/" + encodeURIComponent(character.id) + "/avatar-moderation", {
              method: "PATCH",
              credentials: "same-origin",
              headers: { "Content-Type": "application/json", Accept: "application/json" },
              body: JSON.stringify({ decision })
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(data.error || "Impossible d'enregistrer la décision sur la photo.");
            character.avatar_status = data.avatar_status;
            if (decision === "reject") character.avatar_url = null;
            renderPendingCharacters(items);
          } catch (error) {
            avatarFeedback.textContent = error.message || "Erreur de vérification de la photo.";
            approveAvatar.disabled = false;
            rejectAvatar.disabled = false;
          }
        };
        approveAvatar.addEventListener("click", () => decideAvatar("approve"));
        rejectAvatar.addEventListener("click", () => decideAvatar("reject"));
        avatarActions.append(approveAvatar, rejectAvatar);
        avatarReview.append(avatarTitle, image, avatarActions, avatarFeedback);
      } else if (character.avatar_status === "rejected") {
        const avatarNote = document.createElement("p");
        avatarNote.className = "admin-report-meta";
        avatarNote.textContent = "La photo précédente a été refusée. Le personnage peut être examiné sans image.";
        avatarReview.append(avatarNote);
      }

      const details = document.createElement("details");
      details.className = "admin-character-review-details";
      const summary = document.createElement("summary");
      summary.textContent = "Lire le dossier complet";
      details.append(summary);
      [["Présentation", character.short_bio], ["Histoire", character.backstory],
        ["Personnalité", character.personality_prompt], ["Scénario", character.scenario],
        ["Message d’accueil", character.greeting], ["Traits", (character.personality_traits || []).join(", ")],
        ["Mots-clés", (character.tags || []).join(", ")]].forEach(([label, value]) => {
        const field = document.createElement("div");
        field.className = "admin-character-review-field";
        const strong = document.createElement("strong");
        strong.textContent = label;
        const text = document.createElement("p");
        text.textContent = value || "Non renseigné.";
        field.append(strong, text);
        details.append(field);
      });

      const reason = document.createElement("textarea");
      reason.rows = 2;
      reason.maxLength = 500;
      reason.minLength = 5;
      reason.placeholder = "Motif du refus (obligatoire, 5 à 500 caractères)…";
      reason.setAttribute("aria-label", "Motif du refus");
      const actions = document.createElement("div");
      actions.className = "admin-character-review-actions";
      const approve = document.createElement("button");
      approve.type = "button";
      approve.className = "admin-character-approve";
      approve.textContent = "Approuver et rendre public";
      const reject = document.createElement("button");
      reject.type = "button";
      reject.className = "admin-character-reject";
      reject.textContent = "Refuser";
      const feedback = document.createElement("p");
      feedback.className = "admin-report-feedback";
      feedback.setAttribute("role", "status");
      if (character.avatar_status === "pending") {
        approve.disabled = true;
        feedback.textContent = "La photo doit être approuvée ou refusée séparément avant la publication.";
      }

      const decide = async decision => {
        if (approve.disabled && decision === "approve" || reject.disabled) return;
        if (decision === "reject" && reason.value.trim().length < 5) {
          feedback.textContent = "Ajoute un motif précis pour aider le créateur.";
          reason.focus();
          return;
        }
        approve.disabled = true;
        reject.disabled = true;
        feedback.textContent = "Enregistrement de la décision…";
        try {
          const response = await fetch("/api/characters/" + encodeURIComponent(character.id) + "/moderation", {
            method: "PATCH",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ decision, reason: reason.value.trim() })
          });
          const data = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(data.error || "Impossible d’enregistrer la décision.");
          card.remove();
          if (!container.querySelector(".admin-character-review-card")) renderPendingCharacters([]);
        } catch (error) {
          feedback.textContent = error.message || "Erreur.";
          approve.disabled = character.avatar_status === "pending";
          reject.disabled = false;
        }
      };
      approve.addEventListener("click", () => decide("approve"));
      reject.addEventListener("click", () => decide("reject"));
      actions.append(approve, reject);
      card.append(heading, meta, teaser);
      if (avatarReview.childNodes.length) card.append(avatarReview);
      card.append(details, reason, actions, feedback);
      container.append(card);
    });
  }

  async function loadPendingCharacterDeletions() {
    const container = document.getElementById("pending-character-deletions");
    if (!container) return;
    container.replaceChildren();
    const loading = document.createElement("p"); loading.className = "admin-report-empty"; loading.textContent = "Chargement des demandes de suppression…"; container.append(loading);
    try {
      const response = await fetch("/api/characters/moderation/deletions", { credentials: "same-origin", headers: { Accept: "application/json" }, cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Impossible de charger les demandes de suppression.");
      renderPendingCharacterDeletions(Array.isArray(data.characters) ? data.characters : []);
    } catch (error) {
      container.replaceChildren(); const message = document.createElement("p"); message.className = "admin-report-empty"; message.textContent = error.message || "Erreur de chargement."; container.append(message);
    }
  }

  function renderPendingCharacterDeletions(items) {
    const container = document.getElementById("pending-character-deletions");
    if (!container) return;
    container.replaceChildren();
    if (!items.length) { const empty = document.createElement("p"); empty.className = "admin-report-empty"; empty.textContent = "Aucune demande de suppression en attente."; container.append(empty); return; }
    items.forEach(character => {
      const card = document.createElement("article"); card.className = "admin-character-review-card";
      const title = document.createElement("strong"); title.textContent = character.name || "Personnage sans nom";
      const meta = document.createElement("p"); meta.className = "admin-report-meta";
      meta.textContent = "Créé par " + (character.creator_pseudonym || "Membre") + " · demande du " + (character.deletion_requested_at ? new Date(character.deletion_requested_at).toLocaleString("fr-FR") : "date inconnue");
      const detail = document.createElement("p"); detail.className = "admin-report-body";
      detail.textContent = (character.tagline || character.short_bio || "Sans description") + " · " + Number(character.message_count || 0).toLocaleString() + " messages envoyés";
      const reason = document.createElement("textarea"); reason.rows = 2; reason.maxLength = 500; reason.placeholder = "Motif obligatoire si tu refuses la suppression…"; reason.setAttribute("aria-label", "Motif du refus de suppression");
      const actions = document.createElement("div"); actions.className = "admin-character-review-actions";
      const approve = document.createElement("button"); approve.type = "button"; approve.className = "admin-character-approve"; approve.textContent = "Approuver la suppression";
      const reject = document.createElement("button"); reject.type = "button"; reject.className = "admin-character-reject"; reject.textContent = "Refuser";
      const feedback = document.createElement("p"); feedback.className = "admin-report-feedback"; feedback.setAttribute("role", "status");
      const decide = async decision => {
        if (approve.disabled || reject.disabled) return;
        if (decision === "reject" && reason.value.trim().length < 5) { feedback.textContent = "Indique un motif précis de 5 caractères minimum."; reason.focus(); return; }
        approve.disabled = true; reject.disabled = true; feedback.textContent = "Enregistrement de la décision…";
        try {
          const response = await fetch("/api/characters/" + encodeURIComponent(character.id) + "/deletion-moderation", { method: "PATCH", credentials: "same-origin", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ decision, reason: reason.value.trim() }) });
          const result = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(result.error || "Impossible d’enregistrer cette décision.");
          card.remove(); if (!container.querySelector(".admin-character-review-card")) renderPendingCharacterDeletions([]);
        } catch (error) { feedback.textContent = error.message || "Erreur."; approve.disabled = false; reject.disabled = false; }
      };
      approve.addEventListener("click", () => decide("approve")); reject.addEventListener("click", () => decide("reject"));
      actions.append(approve, reject); card.append(title, meta, detail, reason, actions, feedback); container.append(card);
    });
  }

  async function loadImagePostQueue() {
    const box = document.getElementById("image-post-queue");
    if (!box) return;
    box.replaceChildren();
    const loading = document.createElement("p");
    loading.className = "admin-report-empty";
    loading.textContent = "Chargement des images à valider…";
    box.append(loading);
    try {
      const response = await fetch("/api/community/moderation/image-posts", {
        credentials: "same-origin", headers: { Accept: "application/json" }, cache: "no-store"
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Impossible de charger les images.");
      box.replaceChildren();
      const posts = Array.isArray(data.posts) ? data.posts : [];
      if (!posts.length) {
        const empty = document.createElement("p");
        empty.className = "admin-report-empty";
        empty.textContent = "Aucune image en attente de validation.";
        box.append(empty);
        return;
      }
      posts.forEach(post => {
        const card = document.createElement("article");
        card.className = "admin-image-review-card";
        const title = document.createElement("strong");
        title.textContent = "Publication de " + (post.author_name || "un membre");
        const body = document.createElement("p");
        body.className = "admin-report-body";
        body.textContent = post.body || "Publication avec image sans texte.";
        const date = document.createElement("p");
        date.className = "admin-report-meta";
        date.textContent = post.created_at ? new Date(post.created_at).toLocaleString("fr-FR") : "Date inconnue";
        const image = document.createElement("img");
        image.className = "admin-image-review-preview";
        image.alt = "Image soumise à validation";
        image.loading = "lazy";
        image.src = "/api/community/posts/" + encodeURIComponent(post.id) + "/media";
        const actions = document.createElement("div");
        actions.className = "admin-registration-actions";
        const feedback = document.createElement("p");
        feedback.className = "admin-report-feedback";
        feedback.setAttribute("role", "status");
        const decide = async decision => {
          const buttons = actions.querySelectorAll("button");
          buttons.forEach(button => { button.disabled = true; });
          feedback.textContent = "Enregistrement de la décision…";
          try {
            const result = await fetch("/api/community/moderation/image-posts/" + encodeURIComponent(post.id), {
              method: "PATCH", credentials: "same-origin",
              headers: { "Content-Type": "application/json", Accept: "application/json" },
              body: JSON.stringify({ decision })
            });
            const payload = await result.json().catch(() => ({}));
            if (!result.ok) throw new Error(payload.error || "Impossible d’enregistrer la décision.");
            card.remove();
            if (!box.querySelector(".admin-image-review-card")) {
              const empty = document.createElement("p");
              empty.className = "admin-report-empty";
              empty.textContent = "Aucune image en attente de validation.";
              box.append(empty);
            }
          } catch (error) {
            feedback.textContent = error.message || "Erreur de modération.";
            buttons.forEach(button => { button.disabled = false; });
          }
        };
        const approve = document.createElement("button");
        approve.type = "button"; approve.className = "admin-registration-approve"; approve.textContent = "Approuver";
        approve.addEventListener("click", () => decide("approve"));
        const reject = document.createElement("button");
        reject.type = "button"; reject.className = "admin-registration-reject"; reject.textContent = "Refuser";
        reject.addEventListener("click", () => decide("reject"));
        actions.append(approve, reject);
        card.append(title, body, date, image, actions, feedback);
        box.append(card);
      });
    } catch (error) {
      box.replaceChildren();
      const message = document.createElement("p");
      message.className = "admin-report-empty";
      message.textContent = error.message || "Erreur de chargement des images.";
      box.append(message);
    }
  }

  async function loadRegistrationQueue() {
    const box = document.getElementById("registration-queue");
    if (!box) return;
    box.replaceChildren();
    const loading = document.createElement("p");
    loading.className = "admin-report-empty";
    loading.textContent = "Chargement des profils…";
    box.append(loading);
    try {
      const response = await fetch("/api/admin/registrations", {
        credentials: "same-origin",
        headers: { Accept: "application/json" },
        cache: "no-store"
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Impossible de charger les profils.");
      box.replaceChildren();
      const registrations = Array.isArray(data.registrations) ? data.registrations : [];
      if (!registrations.length) {
        const empty = document.createElement("p");
        empty.className = "admin-report-empty";
        empty.textContent = "Aucun profil en attente d’examen.";
        box.append(empty);
        return;
      }
      registrations.forEach(user => {
        const card = document.createElement("article");
        card.className = "admin-registration-card";
        const heading = document.createElement("div");
        heading.className = "admin-registration-heading";
        const name = document.createElement("strong");
        name.textContent = user.pseudonym || "Pseudo non renseigné";
        const badge = document.createElement("span");
        badge.className = "admin-registration-status";
        badge.textContent = !user.onboarded_at ? "Profil incomplet" : (user.verification_status === "pending" ? "En attente" : "À examiner");
        heading.append(name, badge);
        const details = document.createElement("p");
        details.className = "admin-registration-details";
        const age = ({ "13_15": "13–15 ans", "16_17": "16–17 ans", "18_plus": "18 ans ou plus" })[user.age_band] || "Tranche non renseignée";
        const emailState = user.email_verified_at ? "E-mail confirmé" : "E-mail non confirmé";
        const created = user.created_at ? new Date(user.created_at).toLocaleDateString("fr-FR") : "Date inconnue";
        details.textContent = [user.email || "Sans e-mail", age, user.country_code || "Pays inconnu", user.language_code || "Langue inconnue", emailState, "Inscription : " + created].join(" · ");
        const actions = document.createElement("div");
        actions.className = "admin-registration-actions";
        const feedback = document.createElement("p");
        feedback.className = "admin-report-feedback";
        feedback.setAttribute("role", "status");
        if (!user.onboarded_at) feedback.textContent = "Le membre doit terminer son profil avant examen.";
        const decide = async (decision, button) => {
          if (button.disabled) return;
          const buttons = actions.querySelectorAll("button");
          buttons.forEach(item => { item.disabled = true; });
          feedback.textContent = decision === "approved" ? "Validation en cours…" : "Refus en cours…";
          try {
            const result = await fetch("/api/admin/registrations/" + encodeURIComponent(user.id), {
              method: "PATCH",
              credentials: "same-origin",
              headers: { "Content-Type": "application/json", Accept: "application/json" },
              body: JSON.stringify({ decision })
            });
            const payload = await result.json().catch(() => ({}));
            if (!result.ok) throw new Error(payload.error || "Impossible d’enregistrer cette décision.");
            feedback.textContent = decision === "approved"
              ? (payload.emailSent ? "Profil validé. E-mail de confirmation envoyé." : "Profil validé, mais l’e-mail n’a pas été envoyé. Vérifie la configuration du service e-mail.")
              : "Profil refusé.";
            await loadRegistrationQueue();
          } catch (error) {
            feedback.textContent = error.message || "Erreur de validation.";
            buttons.forEach(item => { item.disabled = false; });
          }
        };
        const approve = document.createElement("button");
        approve.type = "button";
        approve.className = "admin-registration-approve";
        approve.textContent = "Approuver";
        approve.disabled = !user.onboarded_at;
        approve.addEventListener("click", () => decide("approved", approve));
        const reject = document.createElement("button");
        reject.type = "button";
        reject.className = "admin-registration-reject";
        reject.textContent = "Refuser";
        reject.disabled = !user.onboarded_at;
        reject.addEventListener("click", () => decide("rejected", reject));
        actions.append(approve, reject);
        card.append(heading, details, actions, feedback);
        box.append(card);
      });
    } catch (error) {
      box.replaceChildren();
      const message = document.createElement("p");
      message.className = "admin-report-empty";
      message.textContent = error.message || "Erreur de chargement.";
      box.append(message);
    }
  }


  async function load(days = currentDays) {
    const refreshOnly = arguments[1] === true;
    currentDays = days;
    dashboard.hidden = false;
    if (!refreshOnly) showDashboardMessage("Ouverture du tableau de bord…");


  document.querySelectorAll("[data-days]").forEach(button =>
      button.classList.toggle("active", Number(button.dataset.days) === days));

    const characterRequest = requestJson("/api/admin/character-analytics?days=" + days);
    const platformRequest = requestJson("/api/admin/platform-analytics?days=" + days);
    const trafficRequest = requestJson("/api/admin/site-traffic?days=" + days);

    let characterData = null;
    try {
      const { response, data } = await characterRequest;
      if (response.status === 401) {
        dashboard.hidden = true;
        showDashboardMessage("Connecte-toi à ton compte CHARIT.AI, puis ouvre à nouveau ce tableau.", true, true);
        return;
      }
      if (response.status === 403) {
        dashboard.hidden = true;
        showDashboardMessage("Accès réservé aux comptes autorisés de la direction CHARIT.AI.", false, true);
        return;
      }
      if (!response.ok) throw new Error(data.error || "Impossible de vérifier les accès au dashboard.");

      currentData = data;
      characterData = data;
      const summary = data.summary || {};
      document.getElementById("metric-views").textContent = number(summary.views);
      document.getElementById("metric-likes").textContent = number(summary.likes);
      document.getElementById("metric-chats").textContent = number(summary.conversations_started);
      document.getElementById("metric-characters").textContent = number(summary.public_characters);
      renderRanking(data.topCharacters || []);
      status.hidden = true;
      if (!refreshOnly) loadAdminProfile();
    } catch (error) {
      showDashboardMessage(error.message || "Impossible de charger le dashboard.", true, true);
      return;
    }

    platformRequest.then(({ response, data }) => {
      if (!response.ok) throw new Error(data.error || "Statistiques globales indisponibles.");
      renderPlatformAnalytics(data);
      return data;
    }).catch(error => showPanelError("global-analytics-status", error.message || "Erreur de chargement des statistiques globales."));

    trafficRequest.then(({ response, data }) => {
      if (!response.ok) throw new Error(data.error || "Visites du site indisponibles.");
      renderTraffic(data);
      const trafficStatus = document.getElementById("traffic-analytics-status");
      if (trafficStatus) trafficStatus.textContent = "Fréquentation actualisée.";
      return data;
    }).catch(error => showPanelError("traffic-analytics-status", error.message || "Erreur de chargement des visites."));

    if (!refreshOnly) {
      loadCommunityReports();
      loadPendingCharacters();
      loadPendingCharacterDeletions();
      loadSystemStatus();
      loadSupportTickets();
    }

    Promise.allSettled([platformRequest, trafficRequest]).then(results => {
      const platform = results[0].status === "fulfilled" && results[0].value.response.ok
        ? results[0].value.data : null;
      const traffic = results[1].status === "fulfilled" && results[1].value.response.ok
        ? results[1].value.data : null;
      const extra = [];
      if (traffic) {
        extra.push(["Pages vues du site", (traffic.daily || []).map(row => ({ day: row.day, count: row.page_views }))]);
        extra.push(["Navigateurs uniques par jour", (traffic.daily || []).map(row => ({ day: row.day, count: row.unique_visitors }))]);
      }
      if (platform) {
        extra.push(["Nouveaux membres", platform.daily?.registrations || []]);
        extra.push(["Messages", platform.daily?.messages || []]);
        extra.push(["Publications", platform.daily?.posts || []]);
        extra.push(["Membres actifs par jour", platform.daily?.activeMembers || []]);
        extra.push(["Conversations globales", platform.daily?.conversations || []]);
        extra.push(["Commentaires", platform.daily?.comments || []]);
        extra.push(["J’aime sur les publications", platform.daily?.likes || []]);
        extra.push(["Nouveaux abonnements", platform.daily?.follows || []]);
      }
      renderDaily(characterData?.daily || {}, extra);
    });
  }

  function renderTraffic(data) {
    const current = data.current || {};
    const previous = data.previous || {};
    const growth = data.growth || {};
    const views = document.getElementById("traffic-page-views");
    const visitors = document.getElementById("traffic-unique-visitors");
    if (views) views.textContent = number(current.page_views);
    if (visitors) visitors.textContent = number(current.unique_visitors);
    const formatGrowth = value => value === null || value === undefined
      ? "Pas de référence sur la période précédente"
      : (value > 0 ? "+" : "") + String(value).replace(".", ",") + " % vs période précédente";
    const viewGrowth = document.getElementById("traffic-page-views-growth");
    const visitorGrowth = document.getElementById("traffic-unique-growth");
    if (viewGrowth) viewGrowth.textContent = formatGrowth(growth.pageViewsPercent);
    if (visitorGrowth) visitorGrowth.textContent = formatGrowth(growth.uniqueVisitorsPercent);
    const note = document.getElementById("traffic-period-note");
    if (note) note.textContent = "Période actuelle : " + number(current.page_views) + " pages vues et " +
      number(current.unique_visitors) + " visiteurs uniques · période précédente : " +
      number(previous.page_views) + " pages vues et " + number(previous.unique_visitors) + " visiteurs uniques.";
    const body = document.getElementById("traffic-top-pages");
    if (!body) return;
    body.replaceChildren();
    const pages = data.pages || [];
    if (!pages.length) {
      const row = document.createElement("tr"), cell = document.createElement("td");
      cell.colSpan = 3;
      cell.textContent = "Aucune visite enregistrée depuis l’activation de la mesure.";
      row.append(cell); body.append(row); return;
    }
    pages.forEach(page => {
      const row = document.createElement("tr");
      [page.page_path, number(page.page_views), number(page.unique_visitors)].forEach(value => {
        const cell = document.createElement("td"); cell.textContent = value; row.append(cell);
      });
      body.append(row);
    });
  }

  function renderRanking(items) {
    const body = document.getElementById("character-ranking");
    body.replaceChildren();
    if (!items.length) {
      const row = document.createElement("tr");
      const cell = document.createElement("td");
      cell.colSpan = 4;
      cell.textContent = "Aucune donnée pour le moment.";
      row.append(cell);
      body.append(row);
      return;
    }
    items.forEach(item => {
      const row = document.createElement("tr");
      [item.name, number(item.views), number(item.likes), number(item.conversations_started)].forEach(value => {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.append(cell);
      });
      body.append(row);
    });
  }

  function renderDaily(daily, extraGroups = []) {
    const container = document.getElementById("daily-activity");
    container.replaceChildren();
    const groups = [
      ["Consultations de personnages", daily.views || []],
      ["J'aime sur personnages", daily.likes || []],
      ["Conversations lancées", daily.conversations || []],
      ...extraGroups
    ];
    groups.forEach(([label, rows]) => {
      const section = document.createElement("article");
      section.className = "daily-group";
      const heading = document.createElement("h3");
      heading.textContent = label;
      const data = rows.slice(-currentDays);
      const values = data.map(row => Math.max(0, Number(row.count || 0)));
      const total = values.reduce((sum, value) => sum + value, 0);
      const summary = document.createElement("strong");
      summary.className = "daily-chart-total";
      summary.textContent = number(total);
      const headingRow = document.createElement("div");
      headingRow.className = "daily-chart-heading";
      headingRow.append(heading, summary);
      section.append(headingRow);

      if (data.length) {
        const ns = "http://www.w3.org/2000/svg";
        const chart = document.createElementNS(ns, "svg");
        chart.setAttribute("viewBox", "0 0 360 190");
        chart.setAttribute("role", "img");
        chart.setAttribute("aria-label", label + " sur " + currentDays + " jours : " + values.map(number).join(", "));
        chart.classList.add("admin-line-chart");

        const left = 42, right = 350, top = 16, bottom = 138;
        const maxValue = Math.max(1, ...values);
        const niceMax = Math.pow(10, Math.floor(Math.log10(maxValue))) *
          (maxValue / Math.pow(10, Math.floor(Math.log10(maxValue))) <= 2 ? 2 :
           maxValue / Math.pow(10, Math.floor(Math.log10(maxValue))) <= 5 ? 5 : 10);
        const ticks = [0, niceMax / 2, niceMax];
        ticks.forEach(value => {
          const y = bottom - (value / niceMax) * (bottom - top);
          const grid = document.createElementNS(ns, "line");
          grid.setAttribute("x1", String(left)); grid.setAttribute("x2", String(right));
          grid.setAttribute("y1", String(y)); grid.setAttribute("y2", String(y));
          grid.setAttribute("class", "admin-chart-grid");
          chart.append(grid);
          const labelNode = document.createElementNS(ns, "text");
          labelNode.setAttribute("x", "34"); labelNode.setAttribute("y", String(y + 4));
          labelNode.setAttribute("text-anchor", "end"); labelNode.setAttribute("class", "admin-chart-axis");
          labelNode.textContent = number(value);
          chart.append(labelNode);
        });

        const points = values.map((value, index) => {
          const x = values.length === 1 ? (left + right) / 2 : left + index * ((right - left) / (values.length - 1));
          const y = bottom - (value / niceMax) * (bottom - top);
          return [x, y];
        });
        const area = document.createElementNS(ns, "path");
        const linePoints = points.map(point => point.join(",")).join(" ");
        area.setAttribute("d", "M " + points[0][0] + " " + bottom + " L " +
          points.map(point => point.join(" ")).join(" L ") + " L " + points[points.length - 1][0] + " " + bottom + " Z");
        area.setAttribute("class", "admin-chart-area");
        chart.append(area);

        const line = document.createElementNS(ns, "polyline");
        line.setAttribute("points", linePoints);
        line.setAttribute("class", "admin-chart-line");
        chart.append(line);

        [0, Math.floor((data.length - 1) / 2), data.length - 1].filter((value, index, all) => all.indexOf(value) === index).forEach(index => {
          const dateLabel = document.createElementNS(ns, "text");
          const x = points[index][0];
          dateLabel.setAttribute("x", String(x));
          dateLabel.setAttribute("y", "165");
          dateLabel.setAttribute("text-anchor", index === 0 ? "start" : index === data.length - 1 ? "end" : "middle");
          dateLabel.setAttribute("class", "admin-chart-date");
          dateLabel.textContent = new Date(data[index].day).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" });
          chart.append(dateLabel);
        });

        const selection = document.createElement("p");
        selection.className = "admin-chart-selection";
        const formatPoint = index => {
          const date = new Date(data[index].day).toLocaleDateString("fr-FR", { weekday:"long", day:"numeric", month:"long" });
          selection.textContent = date + " · " + number(values[index]);
        };
        points.forEach((point, index) => {
          const dot = document.createElementNS(ns, "circle");
          dot.setAttribute("cx", String(point[0])); dot.setAttribute("cy", String(point[1]));
          dot.setAttribute("r", index === points.length - 1 ? "5.5" : "4");
          dot.setAttribute("class", "admin-chart-point" + (index === points.length - 1 ? " is-selected" : ""));
          dot.setAttribute("tabindex", "0"); dot.setAttribute("role", "button");
          dot.setAttribute("aria-label", new Date(data[index].day).toLocaleDateString("fr-FR") + " : " + number(values[index]));
          const selectPoint = () => {
            chart.querySelectorAll(".admin-chart-point").forEach(node => node.classList.remove("is-selected"));
            dot.classList.add("is-selected"); formatPoint(index);
          };
          dot.addEventListener("click", selectPoint);
          dot.addEventListener("keydown", event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); selectPoint(); } });
          chart.append(dot);
        });
        formatPoint(points.length - 1);
        section.append(chart, selection);
      } else {
        const empty = document.createElement("p");
        empty.className = "admin-chart-empty";
        empty.textContent = "Pas encore de données pour cette période.";
        section.append(empty);
      }
      container.append(section);
    });
  }

  document.querySelectorAll("[data-days]").forEach(button =>
    button.addEventListener("click", () => load(Number(button.dataset.days))));
  document.getElementById("reload-registration-queue")?.addEventListener("click", loadRegistrationQueue);
  document.getElementById("reload-community-reports")?.addEventListener("click", loadCommunityReports);
  document.getElementById("reload-pending-characters")?.addEventListener("click", loadPendingCharacters);
  document.getElementById("reload-character-deletions")?.addEventListener("click", loadPendingCharacterDeletions);
  document.getElementById("reload-support-tickets")?.addEventListener("click", loadSupportTickets);
  document.getElementById("export-csv").addEventListener("click", () => {
    if (!currentData) return;
    const rows = [["Personnage", "Consultations", "J'aime", "Conversations"]];
    (currentData.topCharacters || []).forEach(item =>
      rows.push([item.name, item.views, item.likes, item.conversations_started]));
    const csv = rows.map(row => row.map(value =>
      '"' + String(value ?? "").replace(/"/g, '""') + '"').join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "niyya-personnages-" + currentDays + "j.csv";
    link.click();
    URL.revokeObjectURL(url);
  });
  async function loadOfficialAnnouncements() {
    const list = document.getElementById("official-announcement-list");
    if (!list) return;
    list.replaceChildren();
    const loading = document.createElement("p");
    loading.className = "admin-report-empty";
    loading.textContent = "Chargement des annonces…";
    list.append(loading);
    try {
      const response = await fetch("/api/admin/official/announcements", {
        credentials: "same-origin",
        headers: { Accept: "application/json" },
        cache: "no-store"
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Impossible de charger les annonces.");
      list.replaceChildren();
      if (!data.announcements.length) {
        const empty = document.createElement("p");
        empty.className = "admin-report-empty";
        empty.textContent = "Aucune annonce publiée pour le moment.";
        list.append(empty);
        return;
      }
      data.announcements.forEach(item => {
        const card = document.createElement("article");
        card.className = "admin-announcement-item";
        if (item.has_image) {
          const image = document.createElement("img");
          image.className = "admin-announcement-image";
          image.src = "/api/community/posts/" + encodeURIComponent(item.id) + "/media";
          image.alt = "Image de l'annonce officielle";
          image.loading = "lazy";
          card.append(image);
        }
        if (item.body) {
          const body = document.createElement("p");
          body.textContent = item.body;
          card.append(body);
        }
        const date = document.createElement("small");
        date.textContent = new Date(item.created_at).toLocaleString("fr-FR");
        card.append(date);
        list.append(card);
      });
    } catch (error) {
      list.replaceChildren();
      const message = document.createElement("p");
      message.className = "admin-report-empty";
      message.textContent = error.message || "Erreur de chargement.";
      list.append(message);
    }
  }

  announcementBody?.addEventListener("input", () => {
    announcementCount.textContent = announcementBody.value.length + " / 600";
  });
  function clearAnnouncementImage() {
    announcementImageData = null;
    if (announcementImage) announcementImage.value = "";
    if (announcementPreview) announcementPreview.replaceChildren();
    if (announcementPreview) announcementPreview.hidden = true;
  }
  function compressAnnouncementImage(file) {
    return new Promise((resolve, reject) => {
      if (!file || !String(file.type || "").startsWith("image/")) {
        reject(new Error("Choisis un fichier image lisible par ton navigateur."));
        return;
      }
      const objectUrl = URL.createObjectURL(file);
      const image = new Image();
      image.onload = async () => {
        URL.revokeObjectURL(objectUrl);
        try {
          const scale = Math.min(1, 1280 / Math.max(image.naturalWidth, image.naturalHeight));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
          const context = canvas.getContext("2d");
          if (!context) throw new Error("Impossible de préparer cette image.");
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          let blob = null;
          for (const quality of [0.84, 0.76, 0.66, 0.56, 0.46, 0.38]) {
            blob = await new Promise(done => canvas.toBlob(done, "image/jpeg", quality));
            if (blob && blob.size <= 1500000) break;
          }
          if (!blob || blob.size > 1500000) throw new Error("Cette image est trop volumineuse. Choisis une image plus légère.");
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error("Impossible de lire cette image."));
          reader.readAsDataURL(blob);
        } catch (error) { reject(error); }
      };
      image.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error("Cette image ne peut pas être ouverte. Essaie une image JPG ou PNG."));
      };
      image.src = objectUrl;
    });
  }
  announcementImage?.addEventListener("change", async () => {
    const file = announcementImage.files && announcementImage.files[0];
    if (!file) return;
    announcementFeedback.textContent = "Préparation de l’image…";
    try {
      announcementImageData = await compressAnnouncementImage(file);
      announcementPreview.replaceChildren();
      const previewImage = document.createElement("img");
      previewImage.src = announcementImageData;
      previewImage.alt = "Aperçu de l'image officielle";
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "admin-image-remove";
      remove.textContent = "Retirer l’image";
      remove.addEventListener("click", clearAnnouncementImage);
      announcementPreview.append(previewImage, remove);
      announcementPreview.hidden = false;
      announcementFeedback.textContent = "Image prête à être publiée.";
    } catch (error) {
      clearAnnouncementImage();
      announcementFeedback.textContent = error.message || "Impossible de préparer l’image.";
    }
  });
  document.getElementById("reload-official-announcements")?.addEventListener("click", loadOfficialAnnouncements);
  loadOfficialAnnouncements();

  document.getElementById("reload-image-posts")?.addEventListener("click", loadImagePostQueue);
  loadImagePostQueue();
  loadRegistrationQueue();


  const systemCategoryLabels = [["original","Original"],["anime","Anime / Manga"],["fantasy","Fantasy"],["mystery","Mystery"],["comedy","Comedy"],["friendship","Amitié"],["adventure","Aventure"],["science-fiction","Science-fiction"]];
  function compressSystemAvatar(file) {
    return new Promise((resolve,reject)=>{
      if(!file || !String(file.type||"").startsWith("image/")) return reject(new Error("Choisis une image."));
      const url=URL.createObjectURL(file), image=new Image();
      image.onload=async()=>{
        URL.revokeObjectURL(url);
        try{
          const scale=Math.min(1,600/Math.max(image.naturalWidth,image.naturalHeight));
          const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
          const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Préparation de l’image impossible.");
          ctx.drawImage(image,0,0,canvas.width,canvas.height);
          for(const quality of [.82,.72,.62,.52,.42,.32,.24]){
            const blob=await new Promise(done=>canvas.toBlob(done,"image/jpeg",quality));
            if(blob&&blob.size<=200000){const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error("Lecture de l’image impossible."));reader.readAsDataURL(blob);return;}
          }
          throw new Error("Image trop lourde, choisis une image plus simple.");
        }catch(error){reject(error);}
      };
      image.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("Image illisible."));};image.src=url;
    });
  }
  async function loadSystemCharacters(){
    const box=document.getElementById("system-character-library-list");if(!box)return;
    box.replaceChildren();const loading=document.createElement("p");loading.className="admin-report-empty";loading.textContent="Chargement des créations CHARIT.AI…";box.append(loading);
    try{
      const response=await fetch("/api/admin/system-characters",{credentials:"same-origin",headers:{Accept:"application/json"},cache:"no-store"});
      const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||"Catalogue indisponible.");
      box.replaceChildren();
      if(!data.characters?.length){const empty=document.createElement("p");empty.className="admin-report-empty";empty.textContent="Aucun personnage système actif.";box.append(empty);return;}
      data.characters.forEach(character=>{
        const card=document.createElement("article");card.className="admin-system-character";
        let avatarData=null,removeAvatar=false;
        let preview=character.avatar_url?document.createElement("img"):document.createElement("div");
        if(character.avatar_url){preview.src=character.avatar_url;preview.alt="";}else{preview.className="admin-system-character-placeholder";preview.textContent=(character.name||"N").slice(0,1).toUpperCase();}
        const fields=document.createElement("div");fields.className="admin-system-character-fields";
        const name=document.createElement("strong");name.textContent=character.name;
        const category=document.createElement("select");category.setAttribute("aria-label","Catégorie de "+character.name);
        systemCategoryLabels.forEach(([value,label])=>{const option=document.createElement("option");option.value=value;option.textContent=label;option.selected=value===character.category;category.append(option);});
        const picker=document.createElement("input");picker.type="file";picker.accept="image/jpeg,image/png,image/webp";picker.setAttribute("aria-label","Nouvelle photo de "+character.name);
        const actions=document.createElement("div");actions.className="admin-system-character-actions";
        const save=document.createElement("button");save.type="button";save.textContent="Enregistrer";
        const clear=document.createElement("button");clear.type="button";clear.textContent="Retirer la photo";
        const feedback=document.createElement("p");feedback.className="admin-system-character-feedback";
        picker.addEventListener("change",async()=>{const file=picker.files?.[0];if(!file)return;feedback.textContent="Préparation de la photo…";try{avatarData=await compressSystemAvatar(file);removeAvatar=false;preview.replaceChildren?.();if(preview.tagName==="IMG")preview.src=avatarData;else{const img=document.createElement("img");img.src=avatarData;img.alt="";preview.replaceWith(img);preview=img;}}catch(error){feedback.textContent=error.message||"Erreur image.";picker.value="";}});
        clear.addEventListener("click",()=>{avatarData=null;removeAvatar=true;picker.value="";if(preview.tagName==="IMG"){const placeholder=document.createElement("div");placeholder.className="admin-system-character-placeholder";placeholder.textContent=(character.name||"N").slice(0,1).toUpperCase();preview.replaceWith(placeholder);preview=placeholder;}feedback.textContent="La photo sera retirée à l’enregistrement.";});
        save.addEventListener("click",async()=>{
          save.disabled=true;feedback.textContent="Enregistrement…";
          try{const response=await fetch("/api/admin/system-characters/"+encodeURIComponent(character.id),{method:"PATCH",credentials:"same-origin",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({category:category.value,avatarData,removeAvatar})});const result=await response.json().catch(()=>({}));if(!response.ok)throw new Error(result.error||"Enregistrement impossible.");feedback.textContent="Modifications enregistrées.";avatarData=null;removeAvatar=false;picker.value="";}catch(error){feedback.textContent=error.message||"Erreur."; }finally{save.disabled=false;}
        });
        actions.append(save,clear);fields.append(name,category,picker,actions);card.append(preview,fields,feedback);box.append(card);
      });
    }catch(error){box.replaceChildren();const p=document.createElement("p");p.className="admin-report-empty";p.textContent=error.message||"Erreur de chargement.";box.append(p);}
  }
  document.getElementById("reload-system-characters")?.addEventListener("click",loadSystemCharacters);
  loadSystemCharacters();


  // Refresh analytics every minute while the dashboard is visible.
  let analyticsRefreshBusy = false;
  async function refreshAnalytics() {
    if (analyticsRefreshBusy || document.visibilityState !== "visible") return;
    analyticsRefreshBusy = true;
    try { await load(currentDays, true); }
    finally { analyticsRefreshBusy = false; }
  }
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") refreshAnalytics();
  });
  window.setInterval(refreshAnalytics, 60000);
  load();
})();
