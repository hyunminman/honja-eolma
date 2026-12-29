const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
let doc=fs.readFileSync('dist/index.html','utf8'), code=doc.split('<script>')[1].split('</script>')[0];
const n=()=>({innerHTML:'',value:'',textContent:'',style:{},dataset:{},setAttribute(){},scrollIntoView(){},showModal(){this.open=true},close(){this.open=false}});
const nodes=new Map([...doc.split('<script>')[0].matchAll(/ id="(\w+)"/g)].map(r=>[r[1],n()]));
const get=id=>{assert(nodes.has(id),id);return nodes.get(id)};
let press,saved;const ctx=vm.createContext({document:{getElementById:get,querySelectorAll:()=>[],querySelector:n,addEventListener:(name,fn)=>press=fn},localStorage:{getItem:()=>null,setItem:(_,v)=>saved=v}});
const run=s=>vm.runInContext(s,ctx);run(code);
const hit=dataset=>press({target:{closest:()=>({dataset})}});
if(run("D.origin")==='public'){
assert.match(get('discovery').textContent,/7곳.*2곳/);assert.equal(get('total').textContent,'30,000원');assert.equal(get('balance').textContent,'예산 대비 10,000원 초과');assert(get('alt').innerHTML.includes('올래국수'));
hit({n:'2'});assert(get('balance').textContent.includes('15,000원'));hit({n:'1'});
hit({area:'1'});assert.equal(get('total').textContent,'74,000원');assert(get('alt').innerHTML.includes('우래옥'));
hit({area:'0'});hit({pick:'8'});assert.equal(get('total').textContent,'확인 필요');hit({n:'2'});assert.equal(get('total').textContent,'56,000원');
get('pin').onclick();assert.equal(saved,'[8]');get('ask').onclick();assert(get('panel').innerHTML.includes('tel:'));get('modal').close();
}
if(run("D.origin")==='api'){
 const d=run('D');
 assert.equal(d.groups.flat().length,Object.keys(d.counts).length);
 for(const i of d.groups.flat()){
   assert(Number.isInteger(d.counts[i])&&d.counts[i]>0&&d.counts[i]<=6);
   hit({pick:i});assert.equal(get('mentions').textContent,'AI '+d.counts[i]+'개 모델이 언급 · '+d.date+' 주');
   assert(get('list').innerHTML.includes('AI '+d.counts[i]+'개 모델이 언급'));
 }
 if(d.groups[0].includes(9)&&d.groups[0].includes(7)){
   hit({pick:9});assert.equal(get('total').textContent,'30,000원');assert(get('alt').innerHTML.includes('올래국수'));assert(!get('quick').hidden&&get('quick').textContent.includes('11,000원'));
   hit({pick:7});assert.equal(get('total').textContent,'11,000원');assert(get('quick').hidden);
 }
}
let tests=0;
for(const group of run('D.groups'))for(const i of group)for(const p of [1,2])for(const value of [1,8499,8500,11000,15000,20000,28000,30000,37000,74000,999999]){
 hit({pick:i});hit({n:p});hit({b:value});
 const m=run('pattern().m'), subtotal=m.rule==='ask'||(m.rule==='guest'&&p===1)?null:m.price*(m.rule==='pair'?2:p);
 assert.equal(run('pattern().c'),subtotal);
 for(let f of run('pattern().cheap')){assert(group.includes(f.id));assert(p===2||f.rule==='solo');assert(f.rule!=='ask');assert(f.price<=value)}
 assert(!get('list').innerHTML.includes('undefined')); tests++;
}
console.log('PASS',tests,'menu / guest / budget cases in mock DOM')
