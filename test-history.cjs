const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
class Element {constructor(tag){this.tag=tag;this.children=[];this.textContent='';}append(...items){this.children.push(...items)}replaceChildren(...items){this.children=[...items]}}
function document(){const head=new Element('head'),body=new Element('body');return {head,body,title:'',createElement:t=>new Element(t)}}
const main=document(), list=new Element('div');main.getElementById=id=>id==='history'?list:null;
const popdoc=document();let opened=-1;
const bills=Array.from({length:5},(_,i)=>({id:'bill-'+i,customer:i===4?'Old Customer':'',date:'2025-01-01T10:00:00Z'}));
const popup={document:popdoc,focus(){}};
const context={document:main,bills,render(){},openBill(i){opened=i},window:{open:()=>popup,focus(){}},alert(){throw Error('Unexpected alert')},Date};
vm.runInNewContext(fs.readFileSync('history.js','utf8'),context);
assert.equal(list.children.length,4);assert.match(list.children[3].textContent,/More/);
list.children[3].onclick();assert.equal(popdoc.body.children.length,6);
assert.match(popdoc.body.children[5].textContent,/Old Customer/);
popdoc.body.children[5].onclick();assert.equal(opened,4);
context.bills.reverse();popdoc.body.children[5].onclick();assert.equal(opened,0);
console.log('PASS: compact history, More list and old bill selection (including changed order)');
