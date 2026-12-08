// Read-only QA reconciliation. Incoming codes never establish accepted credit.
export function reconcileTestReferralPayment({envelope,remoteId,schedule,invoices}){
 if(envelope?.evidence?.eligibleForRealCommission!==false||envelope.evidence.attributionStatus!=='unreviewed')throw Error('Unreviewed TEST evidence required.');
 const expected=envelope.payload;
 if(expected.liveMode!==false||schedule.liveMode!==false||schedule._id!==remoteId||schedule.altId!==expected.altId||schedule.contactDetails?.id!==expected.contactDetails.id)throw Error('Schedule identity or TEST mode mismatch.');
 const listed=new Set((schedule.invoices??[]).map(i=>i._id));
 if(invoices.length!==listed.size||new Set(invoices.map(i=>i._id)).size!==invoices.length)throw Error('Incomplete or duplicate invoice evidence.');
 const ordered=[...invoices].sort((a,b)=>a.createdAt.localeCompare(b.createdAt));
 for(const [index,i]of ordered.entries()){
  if(!listed.has(i._id)||i.scheduleId!==remoteId||i.liveMode!==false||i.altId!==expected.altId||i.contactDetails?.id!==expected.contactDetails.id)throw Error('Invoice identity or TEST mode mismatch.');
  if(Math.round(i.total*100)!==(index===0?envelope.quote.firstPayment:envelope.quote.monthly))throw Error('Invoice amount mismatch.');
 }
 return {requestId:envelope.evidence.requestId,scheduleId:remoteId,customerId:expected.contactDetails.id,incoming:{...envelope.evidence.incoming},attributionStatus:'unreviewed',eligibleForRealCommission:false,financialEntriesCreated:false,invoices:ordered.map(i=>({id:i._id,status:i.status,total:i.total,amountPaid:i.amountPaid,createdAt:i.createdAt})),scope:'Local durable request-to-native-invoice association only; no accepted referrer, native affiliate attribution or ledger posting.'};
}
