import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCoordinator} from './coordinator.js';

function memory(){const days=new Map(), bills=new Map();let queue=Promise.resolve();return {transaction(day,fn){const operation=queue.then(()=>fn({getDay:async()=>days.get(day),getBill:async id=>bills.get(day+id),putBill:async b=>bills.set(day+b.id,b),putDay:async d=>days.set(day,d)}));queue=operation.catch(()=>{});return operation;}};}
const sale=(id,day='2026-12-25')=>({id,day,customer:'Customer',lines:[{name:'Item',qty:1,pricePaise:10000}],totalPaise:10000,payment:{cashPaise:2000,onlinePaise:3000,creditPaise:5000}});
test('mixed payment and final lock are consistent',async()=>{const c=createCoordinator(memory());await c.addSale(sale('a'));const result=await c.finalize('2026-12-25');assert.deepEqual(result,{status:'closed',billCount:1,cashPaise:2000,onlinePaise:3000,creditPaise:5000});await assert.rejects(c.addSale(sale('b')),/finalized/);assert.equal((await c.addSale(sale('next','2026-12-26'))).sequence,1);});
test('rejects bad credit, duplicate IDs and incorrect amounts',async()=>{const c=createCoordinator(memory());await assert.rejects(c.addSale({...sale('a'),customer:''}),/Customer name/);await assert.rejects(c.addSale({...sale('a'),totalPaise:1}),/Payment/);await c.addSale(sale('a'));await assert.rejects(c.addSale(sale('a')),/already exists/);});
test('a sale racing finalization is counted or rejected',async()=>{const c=createCoordinator(memory());const [closed,added]=await Promise.allSettled([c.finalize('2026-12-25'),c.addSale(sale('race'))]);assert.equal(closed.status,'fulfilled');assert.equal(added.status,'rejected');assert.equal(closed.value.billCount,0);});
