import {test} from 'node:test';
import assert from 'node:assert/strict';
import {firestoreStorage} from './firestore-adapter.js';
import {createCoordinator} from './coordinator.js';

test('Firestore adapter queues writes until after all reads',async()=>{
 const data=new Map(),writes=[];let wrote=false;
 const api={doc:(_db,...parts)=>parts.join('/'),runTransaction:async(_db,fn)=>fn({get:async ref=>{assert.equal(wrote,false);return {exists:()=>data.has(ref),data:()=>data.get(ref)};},set:(ref,value)=>{wrote=true;writes.push(ref);data.set(ref,value);}})};
 const coordinator=createCoordinator(firestoreStorage({},'owner',api));
 const bill={id:'bill1',day:'2026-12-25',customer:'A',lines:[{name:'Item',qty:1,pricePaise:1000}],totalPaise:1000,payment:{cashPaise:1000,onlinePaise:0,creditPaise:0}};
 await coordinator.addSale(bill);
 assert.deepEqual(writes,['shops/owner/days/2026-12-25/bills/bill1','shops/owner/days/2026-12-25']);
 assert.equal(data.get(writes[1]).billCount,1);
});
