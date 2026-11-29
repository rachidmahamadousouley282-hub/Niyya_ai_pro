"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
test("Reconstructed 0001 baseline uses SQL string literals for migration records",()=>{
 const sql=fs.readFileSync(path.join(__dirname,"../database/migrations/0001_neon_baseline_reconstructed.sql"),"utf8");
 assert.match(sql,/VALUES \('0001','Schéma initial/);
 assert.match(sql,/VALUES \('0004','Onboarding/);
 assert.doesNotMatch(sql,/VALUES \("\\d{4}","/);
});
test("Schema snapshot does not contain quoted identifiers where string values are required",()=>{
 const sql=fs.readFileSync(path.join(__dirname,"../database/schema.sql"),"utf8");
 assert.doesNotMatch(sql,/VALUES \("\\d{4}","/);
});
