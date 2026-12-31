const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
class Element {constructor(tag){this.tag=tag;this.children=[];this.textContent='';}append(...items){this.children.push(...items)}replaceChildren(...items){this.children=[...items]}}
function document(){const head=new Element('head'),body=new Element('body');return {head,body,title:'',createElement:t=>new Element(t)}}
const main=document(), list=new Element('div');main.getElementById=id=>id==='history'?list:null;
const popdoc=document();let opened=-1,edited='',deleted='',printed='',shared='',closed=false;
const bills=Array.from({length:5},(_,i)=>({id:'bill-'+i,customer:i===4?'Old Customer':'',date:'2025-01-01T10:00:00Z'}));
const popup={document:popdoc,focus(){},close(){closed=true}};
const context={document:main,bills,render(){},openBill(i){opened=i},editBill(id){edited=id;return true},deleteBill(id){deleted=id},reprintBill(id){printed=id},shareBill(id){shared=id},money:String,window:{open:()=>popup,focus(){},addEventListener(){}},alert(){throw Error('Unexpected alert')},Date};
vm.runInNewContext(fs.readFileSync('history.js','utf8'),context);
assert.equal(list.children.length,4);assert.match(list.children[3].textContent,/More/);
list.children[3].onclick();assert.equal(popdoc.body.children.length,6);
const [openOld,printOld,shareOld,modifyOld,deleteOld]=popdoc.body.children[5].children;
assert.match(openOld.textContent,/Old Customer/);
openOld.onclick();assert.equal(opened,4);
printOld.onclick();assert.equal(printed,'bill-4');shareOld.onclick();assert.equal(shared,'bill-4');
modifyOld.onclick();assert.equal(edited,'bill-4');assert.ok(closed);
deleteOld.onclick();assert.equal(deleted,'bill-4');
context.bills.reverse();openOld.onclick();assert.equal(opened,0);
console.log('PASS: compact history, More list and old bill selection (including changed order)');
