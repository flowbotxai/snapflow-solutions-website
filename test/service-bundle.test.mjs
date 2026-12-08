import test from 'node:test';
import assert from 'node:assert/strict';
import {quoteBundle} from '../js/service-bundle.mjs';

test('two monthly services receive 5% on initial purchase and recurring total',()=>{
 const q=quoteBundle({services:['ads','social']});
 assert.equal(q.subtotal,64600);
 assert.equal(q.savings,3230);
 assert.equal(q.monthly,61370);
 assert.equal(q.firstPayment,61370);
});
test('registration is charged once at full price, not in monthly discount',()=>{
 const q=quoteBundle({services:['social','text'],registrationNeeded:true});
 assert.equal(q.monthly,27454);
 assert.equal(q.oneTime,5000);
 assert.equal(q.firstPayment,32454);
 const existing=quoteBundle({services:['social','text'],registrationNeeded:false});
 assert.equal(existing.monthly,q.monthly);
 assert.equal(existing.firstPayment,q.monthly);
});
test('included CRM is not sold twice or counted toward two-service eligibility',()=>{
 const q=quoteBundle({services:['ads','crm']});
 assert.deepEqual(q.services,['ads']);
 assert.equal(q.monthly,39700);
 assert.equal(q.savings,0);
});
test('existing Content + Ads package wins without stacking discounts',()=>{
 const q=quoteBundle({services:['ads','seo']});
 assert.equal(q.monthly,84900);
 assert.equal(q.savings,4500);
 assert.equal(q.savingsType,'content-ads-package');
});
test('standalone CRM and voice qualify together with cent rounding',()=>{
 const q=quoteBundle({services:['crm','basic']});
 assert.equal(q.subtotal,13699);
 assert.equal(q.savings,685);
 assert.equal(q.monthly,13014);
});
test('unsupported, duplicate and conflicting plans cannot affect checkout',()=>{
 for(const services of [['hosting','ads'],['ads','ads'],['basic','pro'],[]]){
  assert.throws(()=>quoteBundle({services}));
 }
 assert.throws(()=>quoteBundle({services:['ads'],registrationNeeded:'false'}));
});
