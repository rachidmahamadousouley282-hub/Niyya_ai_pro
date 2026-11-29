"use strict";
const express=require("express");
const {rateLimit}=require("express-rate-limit");
const {pool,query}=require("../config/database");
const {requireAuth}=require("../middleware/auth.middleware");
const {requireTeamPermission}=require("../middleware/team-permissions.middleware");
const router=express.Router();
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const limiter=rateLimit({windowMs:60000,limit:15,standardHeaders:"draft-8",legacyHeaders:false});
const statuses=new Set(["open","in_progress","resolved","closed"]);
const admin=requireTeamPermission("support.tickets");
function origin(req,res,next){
 const originHeader=req.get("origin"),host=req.get("host"),fetchSite=req.get("sec-fetch-site");
 if(fetchSite&&fetchSite!=="same-origin"&&fetchSite!=="none")return res.status(403).json({error:"Requête inter-origine refusée."});
 try{
  const parsed=new URL(originHeader);
  if(!host||parsed.host!==host||(process.env.NODE_ENV==="production"&&parsed.protocol!=="https:"))return res.status(403).json({error:"Origine non autorisée."});
 }catch{return res.status(403).json({error:"Origine invalide."});}
 return next();
}
router.get("/tickets",requireAuth,admin,async(req,res)=>{try{const r=await query("SELECT t.id,t.category,t.subject,t.status,t.created_at,t.updated_at,u.pseudonym AS member_name,(SELECT m.body FROM public.support_ticket_messages m WHERE m.ticket_id=t.id ORDER BY m.created_at DESC LIMIT 1) AS last_message FROM public.support_tickets t LEFT JOIN public.users u ON u.id=t.user_id ORDER BY CASE t.status WHEN 'open' THEN 0 WHEN 'in_progress' THEN 1 WHEN 'resolved' THEN 2 ELSE 3 END,t.updated_at DESC LIMIT 100");return res.json({success:true,tickets:r.rows});}catch(e){console.error("Admin support list:",e.message);return res.status(500).json({error:"Impossible de charger les demandes."});}});
router.get("/tickets/:id",requireAuth,admin,async(req,res)=>{if(!UUID.test(req.params.id))return res.status(400).json({error:"Identifiant invalide."});try{const r=await query("SELECT t.*,u.pseudonym AS member_name FROM public.support_tickets t LEFT JOIN public.users u ON u.id=t.user_id WHERE t.id=$1",[req.params.id]);if(!r.rows.length)return res.status(404).json({error:"Demande introuvable."});const t=r.rows[0],m=await query("SELECT m.id,m.sender_role,m.body,m.created_at,u.pseudonym AS sender_name FROM public.support_ticket_messages m JOIN public.users u ON u.id=m.sender_user_id WHERE m.ticket_id=$1 ORDER BY m.created_at,m.id",[t.id]);return res.json({success:true,ticket:t,messages:m.rows.length?m.rows:[{id:"initial",sender_role:"member",body:t.message,created_at:t.created_at,sender_name:t.member_name}]});}catch(e){console.error("Admin support detail:",e.message);return res.status(500).json({error:"Impossible d'ouvrir cette demande."});}});
router.post("/tickets/:id/messages",requireAuth,admin,origin,limiter,async(req,res)=>{
 if(!UUID.test(req.params.id))return res.status(400).json({error:"Identifiant invalide."});
 const body=typeof req.body?.body==="string"?req.body.body.trim():"";
 if(body.length<2||body.length>5000)return res.status(400).json({error:"La réponse doit contenir entre 2 et 5 000 caractères."});
 let client;
 try{
  client=await pool.connect();await client.query("BEGIN");
  const t=await client.query("SELECT status FROM public.support_tickets WHERE id=$1 FOR UPDATE",[req.params.id]);
  if(!t.rows.length){await client.query("ROLLBACK");return res.status(404).json({error:"Demande introuvable."});}
  if(t.rows[0].status==="closed"){await client.query("ROLLBACK");return res.status(409).json({error:"Cette demande est clôturée."});}
  const m=await client.query("INSERT INTO public.support_ticket_messages(ticket_id,sender_user_id,sender_role,body) VALUES($1,$2,'admin',$3) RETURNING id,sender_role,body,created_at",[req.params.id,req.user.id,body]);
  await client.query("UPDATE public.support_tickets SET status='in_progress',updated_at=NOW() WHERE id=$1",[req.params.id]);
  await client.query("COMMIT");
  return res.status(201).json({success:true,message:m.rows[0]});
 }catch(e){
  if(client)await client.query("ROLLBACK").catch(()=>{});
  console.error("Admin support reply:",e.message);
  return res.status(500).json({error:"Impossible d'envoyer la réponse."});
 }finally{if(client)client.release();}
});
router.patch("/tickets/:id",requireAuth,admin,origin,limiter,async(req,res)=>{if(!UUID.test(req.params.id))return res.status(400).json({error:"Identifiant invalide."});if(!statuses.has(req.body?.status))return res.status(400).json({error:"Statut invalide."});try{const r=await query("UPDATE public.support_tickets SET status=$1,updated_at=NOW() WHERE id=$2 RETURNING id,status,updated_at",[req.body.status,req.params.id]);if(!r.rows.length)return res.status(404).json({error:"Demande introuvable."});return res.json({success:true,ticket:r.rows[0]});}catch(e){console.error("Admin support status:",e.message);return res.status(500).json({error:"Impossible de modifier le statut."});}});
module.exports=router;
