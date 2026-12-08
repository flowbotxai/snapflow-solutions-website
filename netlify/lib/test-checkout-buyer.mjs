const location='liRwy27BujTGz6AWiWGl';
function text(value,name,max,required=false){if(value===undefined&&!required)return '';if(typeof value!=='string'||value.length>max||/[\u0000-\u001f\u007f]/.test(value))throw Error(`Invalid ${name}.`);const clean=value.trim();if(required&&!clean)throw Error(`${name} is required.`);return clean;}
export function normalizeTestBuyer(input){
 if(!input||typeof input!=='object')throw Error('Test buyer is required.');
 const firstName=text(input.firstName,'First name',100,true),lastName=text(input.lastName,'Last name',100),email=text(input.email,'Email',254,true).toLowerCase(),companyName=text(input.companyName,'Company',160);
 // Deliberately not a public signup endpoint. No real recipient enters QA.
 if(!/^[^\s@]+@[^\s@]+\.invalid$/.test(email))throw Error('This local TEST preview accepts reserved .invalid addresses only.');
 if(input.phone)throw Error('Phone numbers are disabled for isolated QA.');
 return {firstName,lastName,email,companyName};
}
export async function resolveTestBuyer(input,api){
 const buyer=normalizeTestBuyer(input);
 const result=await api.search({locationId:location,pageLimit:10,page:1,filters:[{field:'email',operator:'eq',value:buyer.email}]});
 const exact=(result.contacts??[]).filter(c=>c.locationId===location&&c.email?.toLowerCase()===buyer.email);
 if(exact.length>1)throw Error('Multiple contacts match this QA email. Reconcile before checkout; no contact changed.');
 let c=exact[0];
 if(c){c=await api.read(c.id);if(c.id!==exact[0].id||c.locationId!==location||c.email?.toLowerCase()!==buyer.email||c.dnd!==true||c.phone)throw Error('Existing QA contact is not isolated. No contact changed.');}
 else{
  // Create once, then independently read. An ambiguous write failure is not
  // retried here: caller must retain/reconcile its reserved checkout intent.
  c=await api.create({...buyer,locationId:location,dnd:true,source:'SnapFlow internal checkout verification'});
  c=await api.read(c.id);if(c.locationId!==location||c.email?.toLowerCase()!==buyer.email||c.dnd!==true||c.phone)throw Error('New QA contact readback failed. Stop and reconcile.');
 }
 // Only submitted fields appear on the new invoice. Never return stored
 // addresses, notes, other emails, tags, or past orders to an anonymous buyer.
 return{contactDetails:{id:c.id,name:[buyer.firstName,buyer.lastName].filter(Boolean).join(' '),email:buyer.email,phoneNo:'',companyName:buyer.companyName},evidence:{identity:'qa-only',emailOwnershipVerified:false,existingContactReused:exact.length===1}};
}
