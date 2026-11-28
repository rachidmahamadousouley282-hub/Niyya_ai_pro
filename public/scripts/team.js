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
          const remove=make("button","","Retirer");remove.type="button";remove.addEventListener("click",async()=>{if(!confirm("Retirer ce membre de l'équipe NIYYA ? Son compte personnel et ses données resteront intacts."))return;remove.disabled=true;try{await api("/api/team/members/"+encodeURIComponent(member.user_id),{method:"DELETE"});showOk("Accès à l'équipe retiré. Le compte personnel est conservé.");await loadMembers();}catch(e){showError(e.message);remove.disabled=false;}});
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
  async function start(){
    try{
      const data=await api("/api/team/me");currentMember=data.member;
      $("team-current-role").textContent=roleLabels[currentMember.role]||currentMember.role;
      $("team-welcome").textContent="Bienvenue, "+(currentMember.role==="founder"?"fondateur":"membre de l'équipe");
      $("team-workspace").hidden=false;showOk("Session vérifiée · "+(currentMember.email||"Compte personnel"));
      if(data.canManageTeam){document.querySelectorAll("[data-founder-only]").forEach(el=>el.hidden=false);await Promise.all([loadMembers(),loadInvitations()]);}
      if(inviteToken){$("team-invite-accept").hidden=false;$("team-invite-copy").textContent="Connecté avec "+(currentMember.email||"ton compte")+". Confirme l'acceptation de ton invitation."; }
    }catch(error){
      if(inviteToken && error.message.includes("ne fait pas partie")){$("team-invite-accept").hidden=false;$("team-invite-copy").textContent="Connecte-toi avec l'adresse e-mail qui a reçu cette invitation, puis reviens sur ce lien pour l'accepter.";showError("Cette session n'est pas encore membre de l'équipe. Si tu viens de recevoir une invitation, connecte-toi au compte NIYYA correspondant.");return;}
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
  start();
})();
