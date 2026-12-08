import {quoteBundle,bundleServices} from './service-bundle.mjs';

// Native GHL product/price IDs verified against the SnapFlow catalog.
export const servicePrices=Object.freeze({
 ads:['6b15a6c4351baf061ddef977','6b15a6c5351baf061ddef97f'],
 seo:['6b15a6926848d7f67d8b810c','6b15a6926848d7f67d8b8114'],
 social:['6b15acc8f1bb972072ec26a5','6b15acc8f1bb972072ec26af'],
 meta:['6b15b2e46848d7f67d8f773e','6b15b2e46848d7f67d8f774b'],
 basic:['6b15b0da6848d7f67d8ed799','6b15b0db6848d7f67d8ed7a2'],
 pro:['6b15b11a6848d7f67d8ef474','6b15b11a6848d7f67d8ef481'],
 text:['6b15b150f1bb972072eda1e2','6b15b1c66848d7f67d8f253b'],
 crm:['6b15ae85351baf061de1766d','6b15ae85351baf061de1767e']
});
const location='liRwy27BujTGz6AWiWGl';
const registration=['6b15b2846848d7f67d8f5a04','6b15b2846848d7f67d8f5a0d'];

// Construction only: callers must verify customer identity and persist the
// idempotency/evidence envelope before making any native API request.
export function prepareNativeTestBundle({selection,contactDetails,businessDetails,startDate,requestId,referral={}}){
 const quote=quoteBundle(selection);
 if(quote.services.length<2)throw Error('Choose at least two distinct eligible services.');
 if(!contactDetails?.id||!contactDetails?.email)throw Error('Verified native customer identity is required.');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(startDate??'')||!Number.isFinite(Date.parse(startDate+'T12:00:00Z'))||new Date(startDate+'T12:00:00Z').toISOString().slice(0,10)!==startDate)throw Error('Valid billing start date required.');
 if(!/^[A-Za-z0-9_-]{16,100}$/.test(requestId??''))throw Error('Stable checkout request ID required.');
 const evidence={};
 for(const key of ['am_id','legacy_partner_code','source_channel']){
  if(referral[key]!==undefined){if(typeof referral[key]!=='string'||referral[key].length>200||/[\u0000-\u001f\u007f]/.test(referral[key]))throw Error('Invalid referral evidence.');evidence[key]=referral[key];}
 }
 // Native schedule-level discounts apply to setup fees too despite the
 // documented product filter. Allocate savings only to recurring line amounts.
 const weighted=quote.services.filter(k=>quote.savingsType!=='content-ads-package'||['ads','seo'].includes(k));
 const weightTotal=weighted.reduce((sum,k)=>sum+bundleServices[k].cents,0);
 const allocations=weighted.map(key=>{const raw=quote.savings*bundleServices[key].cents/weightTotal;return {key,cents:Math.floor(raw),fraction:raw-Math.floor(raw)};});
 let remainder=quote.savings-allocations.reduce((sum,a)=>sum+a.cents,0);
 allocations.sort((a,b)=>b.fraction-a.fraction||a.key.localeCompare(b.key));
 for(const a of allocations){if(remainder>0){a.cents++;remainder--;}}
 const saved=Object.fromEntries(allocations.map(a=>[a.key,a.cents]));
 const linePricing=quote.services.map(key=>({key,standardCents:bundleServices[key].cents,savingsCents:saved[key]??0,monthlyCents:bundleServices[key].cents-(saved[key]??0)}));
 const usd=cents=>'$'+(cents/100).toFixed(2);
 const items=linePricing.map(row=>({name:bundleServices[row.key].name,description:`Standard ${usd(row.standardCents)}/month; monthly bundle savings ${usd(row.savingsCents)}; billed ${usd(row.monthlyCents)}/month.`,productId:servicePrices[row.key][0],priceId:servicePrices[row.key][1],amount:row.monthlyCents/100,qty:1,currency:'USD',taxes:[],type:'recurring',isSetupFeeItem:false}));
 if(quote.oneTime)items.push({name:'Standard business texting registration — once',productId:registration[0],priceId:registration[1],amount:50,qty:1,currency:'USD',taxes:[],type:'one_time',isSetupFeeItem:true});
 const discount={type:'percentage',value:0};
 return {
  quote,linePricing,
  // Keep competing incoming claims; neither URL value establishes credit.
  evidence:{requestId,incoming:evidence,attributionStatus:'unreviewed',eligibleForRealCommission:false},
  payload:{altId:location,altType:'location',name:`TEST ONLY — Bundle ${requestId}`,liveMode:false,contactDetails,businessDetails,currency:'USD',items,discount,schedule:{rrule:{intervalType:'monthly',interval:1,startDate,dayOfMonth:Number(startDate.slice(-2)),daysBefore:0,useStartAsPrimaryUserAccepted:true}},title:'TEST ONLY — SnapFlow Monthly Services',termsNotes:'Monthly service fees renew at the quoted discounted total. One-time registration is charged only on the first invoice. Advertising spend and usage are separate. https://snapflowsolutions.com/terms/'}
 };
}
