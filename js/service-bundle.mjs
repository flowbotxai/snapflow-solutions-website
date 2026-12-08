// Shared browser/server pricing rules. Amounts are integer US cents.
export const bundleServices = Object.freeze({
 ads:{name:'Google Ads',cents:39700,crm:true},
 seo:{name:'SEO Content Growth',cents:49700,crm:true},
 social:{name:'Social Posting',cents:24900,crm:true},
 meta:{name:'Meta Ads management',cents:19500,crm:true},
 basic:{name:'Basic Voice AI Receptionist',cents:3999},
 pro:{name:'Pro Voice AI Receptionist',cents:9999},
 text:{name:'Missed-call conversational texting',cents:3999},
 crm:{name:'Standalone SnapFlow CRM',cents:9700}
});
export function quoteBundle(request){
 if(!request || !Array.isArray(request.services) || request.services.length<1 || request.services.length>8) throw new Error('Choose at least one supported monthly service.');
 if(request.services.some(id=>typeof id!=='string'||!Object.hasOwn(bundleServices,id)))throw new Error('Unsupported service selection.');
 if(new Set(request.services).size!==request.services.length)throw new Error('A service can only be purchased once.');
 if(request.services.includes('basic')&&request.services.includes('pro'))throw new Error('Choose one Voice AI Receptionist plan.');
 if(request.registrationNeeded!==undefined && typeof request.registrationNeeded!=='boolean')throw new Error('Choose a valid registration option.');
 const services=request.services.filter(id=>id!=='crm'||!request.services.some(other=>bundleServices[other].crm)).sort();
 const subtotal=services.reduce((sum,id)=>sum+bundleServices[id].cents,0);
 let savings=services.length>=2?Math.round(subtotal*0.05):0;
 let savingsType=savings?'five-percent':'none';
 // Use the published Content + Ads price when it beats the 5% offer, without stacking discounts.
 if(services.includes('ads')&&services.includes('seo')&&4500>savings){savings=4500;savingsType='content-ads-package';}
 const oneTime=services.includes('text')&&request.registrationNeeded!==false?5000:0;
 return {services,names:services.map(id=>bundleServices[id].name),subtotal,savings,savingsType,monthly:subtotal-savings,oneTime,firstPayment:subtotal-savings+oneTime,currency:'usd'};
}
