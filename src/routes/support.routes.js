"use strict";
const express=require("express");
const {rateLimit}=require("express-rate-limit");
const {pool,query}=require("../config/database");
const {requireAuth}=require("../middleware/auth.middleware");
const safety=require("../engines/safety.engine");
const router=express.Router();
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const limiter=rateLimit({windowMs:60000,limit:8,standardHeaders:"draft-8",legacyHeaders:false});
const categories=new Set(["bug","compte","paiement","suggestion","autre"]);
function sameOrigin(req,res,next){const origin=req.get("origin"),host=req.get("host"),site=req.get("sec-fetch-site");if(site&&site!=="same-origin"&&site!=="none")return res.status(403).json({error:"Requête inter-origine refusée."});try{if(!origin||!host||new URL(origin).host!==host||(process.env.NODE_ENV==="production"&&!origin.startsWith("https://")))return res.status(403).json({error:"Origine non autorisée."});}catch{return res.status(403).json({error:"Origine invalide."});}next();}
function clean(value,max,min){if(typeof value!=="string")throw new Error("Le texte est invalide.");const v=safety.sanitizeText(value,max).trim();if(v.length<min||v.length>max)throw new Error("Le texte doit contenir entre "+min+" et "+max+" caractères.");return v;}
router.get("/tickets",requireAuth,async(req,res)=>{try{const r=await query("SELECT t.id,t.category,t.subject,t.status,t.created_at,t.updated_at,(SELECT COUNT(*)::int FROM public.support_ticket_messages m WHERE m.ticket_id=t.id) AS message_count,(SELECT m.body FROM public.support_ticket_messages m WHERE m.ticket_id=t.id ORDER BY m.created_at DESC LIMIT 1) AS last_reply FROM public.support_tickets t WHERE t.user_id=$1 ORDER BY t.updated_at DESC LIMIT 50",[req.user.id]);return res.json({success:true,tickets:r.rows});}catch(e){console.error("Support list:",e.message);return res.status(500).json({error:"Impossible de charger tes demandes."});}});
router.post("/tickets",requireAuth,sameOrigin,limiter,async(req,res)=>{
 const b=req.body||{};
 if(!categories.has(b.category))return res.status(400).json({error:"Catégorie invalide."});
 let subject,message;
 try{subject=clean(b.subject,120,4);message=clean(b.message,5000,10);}
 catch(e){return res.status(400).json({error:e.message});}
 let client;
 try{
  client=await pool.connect();await client.query("BEGIN");
  const r=await client.query("INSERT INTO public.support_tickets(user_id,category,subject,message,contact_email,client_info,status) VALUES($1,$2,$3,$4,$5,$6,'open') RETURNING id,category,subject,status,created_at,updated_at",[req.user.id,b.category,subject,message,req.user.email?String(req.user.email).toLowerCase().trim():null,String(req.get("user-agent")||"").slice(0,250)||null]);
  const ticket=r.rows[0];
  await client.query("INSERT INTO public.support_ticket_messages(ticket_id,sender_user_id,sender_role,body) VALUES($1,$2,'member',$3)",[ticket.id,req.user.id,message]);
  await client.query("COMMIT");
  return res.status(201).json({success:true,ticket});
 }catch(e){
  if(client)await client.query("ROLLBACK").catch(()=>{});
  console.error("Support create:",e.message);
  return res.status(500).json({error:"Impossible d'envoyer ta demande."});
 }finally{if(client)client.release();}
});
router.get("/tickets/:ticketId",requireAuth,async(req,res)=>{if(!UUID.test(req.params.ticketId))return res.status(400).json({error:"Identifiant invalide."});try{const r=await query("SELECT id,user_id,category,subject,message,status,created_at,updated_at FROM public.support_tickets WHERE id=$1 AND user_id=$2",[req.params.ticketId,req.user.id]);if(!r.rows.length)return res.status(404).json({error:"Demande introuvable."});const ticket=r.rows[0];const m=await query("SELECT m.id,m.sender_role,m.body,m.created_at,u.pseudonym AS sender_name FROM public.support_ticket_messages m JOIN public.users u ON u.id=m.sender_user_id WHERE m.ticket_id=$1 ORDER BY m.created_at,m.id",[ticket.id]);return res.json({success:true,ticket,messages:m.rows.length?m.rows:[{id:"initial",sender_role:"member",body:ticket.message,created_at:ticket.created_at}]});}catch(e){console.error("Support detail:",e.message);return res.status(500).json({error:"Impossible de charger cette demande."});}});
router.post("/tickets/:ticketId/messages",requireAuth,sameOrigin,limiter,async(req,res)=>{
 if(!UUID.test(req.params.ticketId))return res.status(400).json({error:"Identifiant invalide."});
 let body;try{body=clean(req.body?.body,5000,2);}catch(e){return res.status(400).json({error:e.message});}
 let client;
 try{
  client=await pool.connect();await client.query("BEGIN");
  const t=await client.query("SELECT status FROM public.support_tickets WHERE id=$1 AND user_id=$2 FOR UPDATE",[req.params.ticketId,req.user.id]);
  if(!t.rows.length){await client.query("ROLLBACK");return res.status(404).json({error:"Demande introuvable."});}
  if(t.rows[0].status==="closed"){await client.query("ROLLBACK");return res.status(409).json({error:"Cette demande est clôturée."});}
  const m=await client.query("INSERT INTO public.support_ticket_messages(ticket_id,sender_user_id,sender_role,body) VALUES($1,$2,'member',$3) RETURNING id,sender_role,body,created_at",[req.params.ticketId,req.user.id,body]);
  await client.query("UPDATE public.support_tickets SET status=CASE WHEN status='resolved' THEN 'open' ELSE status END,updated_at=NOW() WHERE id=$1",[req.params.ticketId]);
  await client.query("COMMIT");
  return res.status(201).json({success:true,message:m.rows[0]});
 }catch(e){
  if(client)await client.query("ROLLBACK").catch(()=>{});
  console.error("Support reply:",e.message);
  return res.status(500).json({error:"Impossible d'envoyer ta réponse."});
 }finally{if(client)client.release();}
});
module.exports=router;
