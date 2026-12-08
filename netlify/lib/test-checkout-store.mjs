import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {chmodSync,mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
function canonical(v){if(Array.isArray(v))return '['+v.map(canonical).join(',')+']';if(v&&typeof v==='object')return '{'+Object.keys(v).sort().filter(k=>v[k]!==undefined).map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';return JSON.stringify(v);}
export class TestCheckoutStore{
 constructor(path){mkdirSync(dirname(path),{recursive:true,mode:0o700});this.db=new DatabaseSync(path);chmodSync(path,0o600);this.db.exec('PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS checkout_requests (id TEXT PRIMARY KEY, fingerprint TEXT NOT NULL, state TEXT NOT NULL, envelope TEXT NOT NULL, remote_id TEXT, updated_at TEXT NOT NULL); CREATE TABLE IF NOT EXISTS checkout_issue (id TEXT PRIMARY KEY, state TEXT NOT NULL, invoice_id TEXT)');}
 close(){this.db.close();}
 reserve(envelope){
  if(envelope.payload?.liveMode!==false||envelope.payload?.altId!=='liRwy27BujTGz6AWiWGl')throw Error('Only SnapFlow TEST payloads are accepted.');
  const id=envelope.evidence?.requestId;if(!/^[A-Za-z0-9_-]{16,100}$/.test(id??''))throw Error('Invalid checkout request ID.');
  const fingerprint=createHash('sha256').update(canonical(envelope)).digest('hex');
  this.db.exec('BEGIN IMMEDIATE');
  try{const existing=this.db.prepare('SELECT * FROM checkout_requests WHERE id=?').get(id);if(existing){if(existing.fingerprint!==fingerprint)throw Error('Checkout request changed; do not reuse this request ID.');this.db.exec('COMMIT');return {created:false,...existing};}
   this.db.prepare('INSERT INTO checkout_requests VALUES (?,?,?,?,?,?)').run(id,fingerprint,'reserved',JSON.stringify(envelope),null,new Date().toISOString());this.db.exec('COMMIT');return {created:true,id};
  }catch(e){this.db.exec('ROLLBACK');throw e;}
 }
 set(id,state,remoteId=null){this.db.prepare('UPDATE checkout_requests SET state=?, remote_id=COALESCE(?,remote_id), updated_at=? WHERE id=?').run(state,remoteId,new Date().toISOString(),id);}
 get(id){return this.db.prepare('SELECT id,state,remote_id FROM checkout_requests WHERE id=?').get(id);}
 issue(id){return this.db.prepare('SELECT * FROM checkout_issue WHERE id=?').get(id);}
 reserveIssue(id){return this.db.prepare("INSERT OR IGNORE INTO checkout_issue VALUES (?, 'reserved', NULL)").run(id).changes===1;}
 setIssue(id,state,invoiceId=null){this.db.prepare('UPDATE checkout_issue SET state=?,invoice_id=COALESCE(?,invoice_id) WHERE id=?').run(state,invoiceId,id);}
 envelope(id){const r=this.db.prepare('SELECT envelope FROM checkout_requests WHERE id=?').get(id);return r?JSON.parse(r.envelope):null;}
}
export async function createDraftOnce(store,envelope,{createDraft,readDraft}){
 const reservation=store.reserve(envelope),id=envelope.evidence.requestId;
 if(!reservation.created){if(reservation.state!=='saved')throw Error('Prior attempt may have reached HighLevel. Reconcile it before retrying; no second create was attempted.');const current=await readDraft(reservation.remote_id);verify(current,envelope);return {id:current._id,reused:true,status:current.status,total:current.total};}
 try{const created=await createDraft(envelope.payload);if(created._id)store.set(id,'verifying',created._id);verify(created,envelope);const saved=await readDraft(created._id);verify(saved,envelope);store.set(id,'saved',saved._id);return {id:saved._id,reused:false,status:saved.status,total:saved.total};}
 catch(e){store.set(id,'uncertain');throw e;}
}
function verify(d,e){
 if(!d?._id||d.altId!==e.payload.altId||d.liveMode!==false||d.status!=='draft'||d.contactDetails?.id!==e.payload.contactDetails.id)throw Error('Native response did not match the expected TEST draft/customer. Stop and reconcile.');
 if(Math.round(d.total*100)!==e.quote.monthly)throw Error('Native monthly schedule amount differs from approved quote. Stop and reconcile.');
 if(d.discount?.type!==e.payload.discount.type||d.discount?.value!==e.payload.discount.value)throw Error('Native discount differs from approved quote.');
 const normalize=items=>items.map(i=>[i.productId,i.priceId,Math.round(i.amount*100),i.qty,!!i.isSetupFeeItem].join(':')).sort();
 if(JSON.stringify(normalize(d.items??[]))!==JSON.stringify(normalize(e.payload.items)))throw Error('Native saved items differ from approved selection. Stop and reconcile.');
}

// Explicit reconciliation reads the already-known remote record; never creates.
export async function reconcileTestDraft(store,id,readDraft){const row=store.get(id),envelope=store.envelope(id);if(!row?.remote_id||!envelope)throw Error('No known native ID to reconcile.');const draft=await readDraft(row.remote_id);verify(draft,envelope);store.set(id,'saved',draft._id);return {id:draft._id,status:draft.status,total:draft.total};}
