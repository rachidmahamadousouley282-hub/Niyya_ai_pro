(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const status = $("team-status");
  const roleLabels = { founder: "Fondateur", moderator: "Modération", support: "Assistance", content: "Contenu" };
  const roleOptions = [["moderator","Modération"],["support","Assistance"],["content","Contenu"]];
  const escapeText = value => String(value ?? "");
  const api = async (url, options = {}) => {
    const response = await fetch(url, {
      credentials: "same-origin", cache: "no-store",
      ...options,
      headers: { Accept: "application/json", ...(options.body ? {"Content-Type":"application/json"} : {}), ...(options.headers || {}) }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Une erreur est survenue.");
    return data;
  };
  const showError = message => { status.textContent = message; status.classList.add("error"); };
  const showOk = message => { status.textContent = message; status.classList.remove("error"); };
  const date = value => new Date(value).toLocaleDateString("fr-FR",{day:"2-digit",month:"short",year:"numeric"});
  const make = (tag, cls, value) => { const el=document.createElement(tag);if(cls)el.className=cls;if(value!==undefined)el.textContent=value;return el; };

  async function loadMembers() {
    const box=$("team-members");box.replaceChildren(make("tr","",""));
    try {
      const data=await api("/api/team/members");box.replaceChildren();
      data.members.forEach(member=>{
        const row=make("tr");const who=make("td");who.append(make("strong","",member.pseudonym||"Membre"),make("small","",member.email||"Adresse non renseignée"));
        const role=make("td");role.textContent=roleLabels[member.team_role]||member.team_role;
        const joined=make("td", "",date(member.joined_at));const actions=make("td");
        if(member.team_role!=="founder"){
          const wrap=make("div","member-actions");const select=document.createElement("select");select.setAttribute("aria-label","Modifier le rôle de "+(member.pseudonym||"ce membre"));
          roleOptions.forEach(([v,label])=>{const o=document.createElement("option");o.value=v;o.textContent=label;o.selected=v===member.team_role;select.append(o);});
          select.addEventListener("change",async()=>{select.disabled=true;try{await api("/api/team/members/"+encodeURIComponent(member.user_id),{method:"PATCH",body:JSON.stringify({role:select.value})});showOk("Rôle mis à jour.");await loadMembers();}catch(e){showError(e.message);select.value=member.team_role;}finally{select.disabled=false;}});
          const remove=make("button","","Retirer");remove.type="button";remove.addEventListener("click",async()=>{if(!confirm("Retirer ce membre de l'équipe CHARIT.AI ? Son compte personnel et ses données resteront intacts."))return;remove.disabled=true;try{await api("/api/team/members/"+encodeURIComponent(member.user_id),{method:"DELETE"});showOk("Accès à l'équipe retiré. Le compte personnel est conservé.");await loadMembers();}catch(e){showError(e.message);remove.disabled=false;}});
          wrap.append(select,remove);actions.append(wrap);
        }else actions.textContent="Accès fondateur protégé";
        row.append(who,role,joined,actions);box.append(row);
      });
      if(!data.members.length)box.append(make("tr","","Aucun membre."));
    }catch(e){box.replaceChildren();const row=make("tr");const cell=make("td","",e.message);cell.colSpan=4;row.append(cell);box.append(row);}
  }
  async function loadInvitations(){
    const box=$("team-invitations");box.replaceChildren(make("p","muted","Chargement…"));
    try{const data=await api("/api/team/invitations");box.replaceChildren();
      if(!data.invitations.length){box.append(make("p","muted","Aucune invitation en attente."));return;}
      data.invitations.forEach(invite=>{const row=make("div","invitation-row"),info=make("div"),name=make("strong","",invite.invited_email),meta=make("small","",(roleLabels[invite.team_role]||invite.team_role)+" · expire le "+date(invite.expires_at)),cancel=make("button","","Annuler");info.append(name,meta);cancel.type="button";cancel.addEventListener("click",async()=>{cancel.disabled=true;try{await api("/api/team/invitations/"+encodeURIComponent(invite.id),{method:"DELETE"});showOk("Invitation annulée.");await loadInvitations();}catch(e){showError(e.message);cancel.disabled=false;}});row.append(info,cancel);box.append(row);});
    }catch(e){box.replaceChildren(make("p","muted",e.message));}
  }
  const params=new URLSearchParams(location.search);let inviteToken=params.get("invite");
  let currentMember=null;

  const queueItem=(title,meta,body)=>{const card=make("article","team-queue-card");card.append(make("strong","",title),make("small","",meta));if(body)card.append(make("p","",body));return card;};
  const action=(label,handler,kind="")=>{const b=make("button","team-action "+kind,label);b.type="button";b.addEventListener("click",()=>handler(b));return b;};
  const empty=(box,message)=>box.replaceChildren(make("p","muted",message));
  async function sendDecision(button,url,payload,refresh,success){
    button.disabled=true;
    try{await api(url,{method:"PATCH",body:JSON.stringify(payload)});showOk(success);await refresh();}
    catch(e){showError(e.message);}finally{button.disabled=false;}
  }
  async function loadCharacterQueue(){
    const box=$("team-character-queue");empty(box,"Chargement…");
    try{const d=await api("/api/characters/moderation/pending");box.replaceChildren();
      if(!d.characters.length){empty(box,"Aucun personnage en attente.");return;}
      d.characters.forEach(item=>{
        const card=queueItem(item.name,"Créé par "+(item.creator_pseudonym||"Membre"),item.tagline+" · "+(item.short_bio||""));
        if(item.avatar_url){const img=make("img","team-preview");img.src=item.avatar_url;img.alt="Photo proposée pour "+item.name;card.append(img);}
        const actions=make("div","team-actions");
        if(item.avatar_status==="pending"){
          actions.append(action("Valider la photo",e=>sendDecision(e,"/api/characters/"+encodeURIComponent(item.id)+"/avatar-moderation",{decision:"approve"},loadCharacterQueue,"Photo validée."),"approve"));
          actions.append(action("Refuser la photo",e=>sendDecision(e,"/api/characters/"+encodeURIComponent(item.id)+"/avatar-moderation",{decision:"reject"},loadCharacterQueue,"Photo refusée."),"reject"));
        }else{
          actions.append(action("Publier",e=>sendDecision(e,"/api/characters/"+encodeURIComponent(item.id)+"/moderation",{decision:"approve"},loadCharacterQueue,"Personnage publié."),"approve"));
          actions.append(action("Refuser",e=>{const reason=prompt("Explique le refus (5 à 500 caractères) :");if(reason&&reason.trim().length>=5)sendDecision(e,"/api/characters/"+encodeURIComponent(item.id)+"/moderation",{decision:"reject",reason:reason.trim()},loadCharacterQueue,"Demande refusée.");},"reject"));
        }
        card.append(actions);box.append(card);
      });
    }catch(e){empty(box,e.message);}
  }
  async function loadDeletionQueue(){
    const box=$("team-deletion-queue");empty(box,"Chargement…");
    try{const d=await api("/api/characters/moderation/deletions");box.replaceChildren();
      if(!d.characters.length){empty(box,"Aucune demande de suppression.");return;}
      d.characters.forEach(item=>{const card=queueItem(item.name,"Demandé par "+(item.creator_pseudonym||"Membre"),"Messages reçus : "+Number(item.message_count||0));
        const actions=make("div","team-actions");
        actions.append(action("Confirmer la suppression",e=>{if(confirm("Confirmer la suppression définitive de ce personnage ?"))sendDecision(e,"/api/characters/"+encodeURIComponent(item.id)+"/deletion-moderation",{decision:"approve"},loadDeletionQueue,"Suppression confirmée.");},"reject"));
        actions.append(action("Refuser",e=>{const reason=prompt("Explique le refus (5 à 500 caractères) :");if(reason&&reason.trim().length>=5)sendDecision(e,"/api/characters/"+encodeURIComponent(item.id)+"/deletion-moderation",{decision:"reject",reason:reason.trim()},loadDeletionQueue,"Demande de suppression refusée.");}));
        card.append(actions);box.append(card);
      });
    }catch(e){empty(box,e.message);}
  }
  async function loadReportQueue(){
    const box=$("team-report-queue");empty(box,"Chargement…");
    try{const d=await api("/api/community/moderation/reports");box.replaceChildren();
      if(!d.reports.length){empty(box,"Aucun signalement en attente.");return;}
      d.reports.forEach(item=>{const card=queueItem(item.target_type==="post"?"Publication signalée":"Commentaire signalé",(item.reporter_name||"Membre")+" · "+item.reason,item.target_body||"Contenu indisponible");
        const actions=make("div","team-actions");
        actions.append(action("Conserver",e=>sendDecision(e,"/api/community/moderation/reports/"+encodeURIComponent(item.id),{decision:"keep"},loadReportQueue,"Signalement classé."),"approve"));
        actions.append(action("Retirer",e=>sendDecision(e,"/api/community/moderation/reports/"+encodeURIComponent(item.id),{decision:"remove"},loadReportQueue,"Contenu retiré."),"reject"));
        card.append(actions);box.append(card);
      });
    }catch(e){empty(box,e.message);}
  }
  async function loadImageQueue(){
    const box=$("team-image-queue");empty(box,"Chargement…");
    try{const d=await api("/api/community/moderation/image-posts");box.replaceChildren();
      if(!d.posts.length){empty(box,"Aucune image en attente.");return;}
      d.posts.forEach(item=>{const card=queueItem("Image de "+(item.author_name||"Membre"),new Date(item.created_at).toLocaleString("fr-FR"),item.body||"Publication sans texte");
        const img=make("img","team-preview");img.src="/api/community/posts/"+encodeURIComponent(item.id)+"/media";img.alt="Image en attente de validation";img.loading="lazy";card.append(img);
        const actions=make("div","team-actions");
        actions.append(action("Valider",e=>sendDecision(e,"/api/community/moderation/image-posts/"+encodeURIComponent(item.id),{decision:"approve"},loadImageQueue,"Image publiée."),"approve"));
        actions.append(action("Refuser",e=>sendDecision(e,"/api/community/moderation/image-posts/"+encodeURIComponent(item.id),{decision:"reject"},loadImageQueue,"Image refusée."),"reject"));
        card.append(actions);box.append(card);
      });
    }catch(e){empty(box,e.message);}
  }
  async function loadSupportQueue(){
    const box=$("team-support-queue");empty(box,"Chargement…");
    try{const d=await api("/api/admin/support/tickets");box.replaceChildren();
      if(!d.tickets.length){empty(box,"Aucune demande d'assistance.");return;}
      d.tickets.forEach(item=>{const b=action(item.subject+" · "+(item.member_name||"Membre")+" · "+item.status,()=>openTeamTicket(item.id));b.classList.add("team-ticket-link");box.append(b);});
    }catch(e){empty(box,e.message);}
  }
  async function openTeamTicket(id){
    const box=$("team-support-detail");empty(box,"Chargement de l'échange…");
    try{const d=await api("/api/admin/support/tickets/"+encodeURIComponent(id));box.replaceChildren();
      box.append(make("h3","",d.ticket.subject),make("p","muted",(d.ticket.member_name||"Membre")+" · "+new Date(d.ticket.created_at).toLocaleString("fr-FR")));
      const messages=make("div","team-ticket-messages");
      d.messages.forEach(m=>{const card=make("article","team-ticket-message");card.append(make("strong","",m.sender_role==="admin"?"Équipe NIYYA":(m.sender_name||"Membre")),make("p","",m.body),make("small","",new Date(m.created_at).toLocaleString("fr-FR")));messages.append(card);});
      box.append(messages);
      const statusSelect=document.createElement("select");["open","in_progress","resolved","closed"].forEach(v=>{const o=document.createElement("option");o.value=v;o.textContent=({open:"En attente",in_progress:"En cours",resolved:"Résolue",closed:"Clôturée"})[v];o.selected=v===d.ticket.status;statusSelect.append(o);});
      const update=action("Mettre à jour le statut",async b=>{await sendDecision(b,"/api/admin/support/tickets/"+encodeURIComponent(id),{status:statusSelect.value},()=>openTeamTicket(id),"Statut mis à jour.");});
      const form=document.createElement("form");form.className="team-reply-form";const textarea=document.createElement("textarea");textarea.rows=4;textarea.maxLength=5000;textarea.required=true;textarea.placeholder="Écrire une réponse privée…";const submit=make("button","team-action approve","Envoyer la réponse");submit.type="submit";form.append(textarea,submit);form.addEventListener("submit",async ev=>{ev.preventDefault();submit.disabled=true;try{await api("/api/admin/support/tickets/"+encodeURIComponent(id)+"/messages",{method:"POST",body:JSON.stringify({body:textarea.value.trim()})});showOk("Réponse envoyée.");await openTeamTicket(id);await loadSupportQueue();}catch(e){showError(e.message);}finally{submit.disabled=false;}});
      box.append(make("label","","Statut"),statusSelect,update,form);
    }catch(e){empty(box,e.message);}
  }
  function activateRoleWorkspace(role){
    const founder=role==="founder",moderation=founder||role==="moderator"||role==="content";
    $("team-character-moderation").hidden=!moderation;
    $("team-report-moderation").hidden=!(founder||role==="moderator");
    $("team-image-moderation").hidden=!(founder||role==="content");
    $("team-support-workspace").hidden=!(founder||role==="support");
    const nav={"moderation":moderation,"reports":founder||role==="moderator","images":founder||role==="content","support":founder||role==="support"};
    document.querySelectorAll("[data-team-role]").forEach(link=>{link.hidden=!nav[link.dataset.teamRole];});
    const tasks=[];
    if(moderation)tasks.push(loadCharacterQueue(),loadDeletionQueue());
    if(founder||role==="moderator")tasks.push(loadReportQueue());
    if(founder||role==="content")tasks.push(loadImageQueue());
    if(founder||role==="support")tasks.push(loadSupportQueue());
    return Promise.all(tasks);
  }

  async function start(){
    try{
      const data=await api("/api/team/me");currentMember=data.member;
      $("team-current-role").textContent=roleLabels[currentMember.role]||currentMember.role;
      $("team-welcome").textContent="Bienvenue, "+(currentMember.role==="founder"?"fondateur":"membre de l'équipe");
      $("team-workspace").hidden=false;showOk("Session vérifiée · "+(currentMember.email||"Compte personnel"));
      if(data.canManageTeam){document.querySelectorAll("[data-founder-only]").forEach(el=>el.hidden=false);await Promise.all([loadMembers(),loadInvitations()]);}
      await activateRoleWorkspace(currentMember.role);
      if(inviteToken){$("team-invite-accept").hidden=false;$("team-invite-copy").textContent="Connecté avec "+(currentMember.email||"ton compte")+". Confirme l'acceptation de ton invitation."; }
    }catch(error){
      if(inviteToken && error.message.includes("ne fait pas partie")){$("team-invite-accept").hidden=false;$("team-invite-copy").textContent="Connecte-toi avec l'adresse e-mail qui a reçu cette invitation, puis reviens sur ce lien pour l'accepter.";showError("Cette session n'est pas encore membre de l'équipe. Si tu viens de recevoir une invitation, connecte-toi au compte CHARIT.AI correspondant.");return;}
      showError(error.message+" Ouvre d'abord NIYYA et connecte-toi avec ton compte autorisé, puis reviens ici.");
    }
  }
  $("team-accept-invite").addEventListener("click",async()=>{
    const button=$("team-accept-invite");button.disabled=true;$("team-invite-feedback").textContent="Vérification de l'invitation…";
    try{const result=await api("/api/team/invitations/accept",{method:"POST",body:JSON.stringify({token:inviteToken})});$("team-invite-feedback").textContent=result.message;history.replaceState(null,"","/team.html");inviteToken=null;$("team-invite-accept").hidden=true;await start();}
    catch(e){$("team-invite-feedback").textContent=e.message;}finally{button.disabled=false;}
  });
  $("team-invite-form")?.addEventListener("submit",async event=>{
    event.preventDefault();const button=event.submitter;button.disabled=true;$("team-invite-form-feedback").textContent="Création du lien personnel…";$("team-invite-result").hidden=true;
    try{const result=await api("/api/team/invitations",{method:"POST",body:JSON.stringify({email:$("team-invite-email").value,role:$("team-invite-role").value})});
      const box=$("team-invite-result");box.replaceChildren(make("strong","","Invitation créée · lien valable 7 jours"));box.append(document.createElement("br"));const link=make("a","",result.inviteUrl);link.href=result.inviteUrl;link.target="_blank";link.rel="noopener";link.textContent=result.inviteUrl;box.append(link);const copy=make("button","","Copier le lien");copy.type="button";copy.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(result.inviteUrl);copy.textContent="Lien copié";}catch{copy.textContent="Sélectionne et copie le lien";}});box.append(document.createElement("br"),copy);box.hidden=false;$("team-invite-email").value="";$("team-invite-form-feedback").textContent="Transmets ce lien uniquement à la personne invitée.";await loadInvitations();
    }catch(e){$("team-invite-form-feedback").textContent=e.message;}finally{button.disabled=false;}
  });
  $("reload-team")?.addEventListener("click",loadMembers);$("reload-invitations")?.addEventListener("click",loadInvitations);
  $("reload-character-queue")?.addEventListener("click",loadCharacterQueue);$("reload-deletion-queue")?.addEventListener("click",loadDeletionQueue);
  $("reload-report-queue")?.addEventListener("click",loadReportQueue);$("reload-image-queue")?.addEventListener("click",loadImageQueue);$("reload-support-queue")?.addEventListener("click",loadSupportQueue);
  start();
})();
