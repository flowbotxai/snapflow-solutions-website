import{createDraftOnce}from'./test-checkout-store.mjs';
export async function openNativeTestCheckout(store,envelope,api){
 // Revalidate payload fingerprint even after issuance, without requiring the
 // already-issued native schedule to still be a draft.
 const prior=store.issue(envelope.evidence.requestId);
 let scheduleId;
 if(prior){const row=store.reserve(envelope);scheduleId=row.remote_id;if(!scheduleId)throw Error('Missing native schedule. Reconcile before retry.');}
 else scheduleId=(await createDraftOnce(store,envelope,api)).id;
 const id=envelope.evidence.requestId;
 let issue=store.issue(id);
 if(!issue){if(!store.reserveIssue(id))throw Error('Checkout is being prepared. Retry this same request.');await api.schedule(scheduleId);issue=store.issue(id);}
 // After a timeout, inspect the known schedule rather than scheduling again.
 let schedule=await api.readDraft(scheduleId);
 if(schedule.liveMode!==false||schedule.altId!==envelope.payload.altId||schedule.contactDetails?.id!==envelope.payload.contactDetails.id)throw Error('Native TEST schedule identity mismatch.');
 // Renewal invoices can appear later (and native ordering is not stable).
 // Once bound, this checkout always refers to its original first invoice.
 const rows=schedule.invoices??[];
 if(issue.invoice_id&&!rows.some(row=>row._id===issue.invoice_id))throw Error('Original invoice is missing; stop and reconcile.');
 if(!issue.invoice_id&&rows.length!==1)throw Error('First invoice is not ready. Retry the same request; no second schedule will be created.');
 const invoiceId=issue.invoice_id??rows[0]._id;
 let invoice=await api.readInvoice(invoiceId);validate(invoice,envelope);
 if(invoice.status==='draft'){
  if(issue.state==='sending')throw Error('Issuance outcome is uncertain; reconcile the known invoice before retry.');
  store.setIssue(id,'sending',invoiceId);await api.issueInvoice(invoiceId);invoice=await api.readInvoice(invoiceId);validate(invoice,envelope);
 }
 if(!['sent','paid','partially_paid'].includes(invoice.status))throw Error('Native invoice is not payable.');
 store.setIssue(id,'ready',invoiceId);
 return{mode:'test',scheduleId,invoiceId,url:`https://links.snapflowsolutions.com/invoice/${invoiceId}`,firstPayment:envelope.quote.firstPayment/100,monthly:envelope.quote.monthly/100};
}
function validate(d,e){if(d.liveMode!==false||d.altId!==e.payload.altId||d.contactDetails?.id!==e.payload.contactDetails.id||Math.round(d.total*100)!==e.quote.firstPayment)throw Error('Native invoice mode, customer or amount mismatch. No payment redirect allowed.');}
