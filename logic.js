const $=id=>document.getElementById(id), won=v=>v.toLocaleString('ko-KR')+'원', text=(id,v)=>$(id).textContent=v;
const labels={pair:'2인분부터',guest:'2인부터',unit:'단품 가격',solo:'혼밥 기록',ask:'최소량 미확인'};
const mentions=i=>D.origin==='api'&&Number.isInteger(D.counts?.[i])?'AI '+D.counts[i]+'개 모델이 언급':'';
const source=g=>'https://www.genrank.com/ko-kr/q/'+D.slugs[g], url=(u,t)=>'<a href="'+u+'" target="_blank" rel="noopener">'+t+'</a>';
const cite=g=>url(source(g),'출처: GenRank.com')+' · '+D.date+' 주';
let group=0, people=1, budget=20000, item=D.groups[0].includes(9)?9:D.groups[0][0], filter=false;
const key='solo-meal-32', saved=new Set();
try{for(const i of JSON.parse(localStorage.getItem(key)||'[]'))if(D.groups.flat().includes(i))saved.add(i)}catch{}
function cost(m,p){
 if(m.rule==='ask'||(p===1&&m.rule==='guest'))return null;
 return m.price*(m.rule==='pair'?2:p);
}
function candidates(arr,p,b){
 return arr.filter(m=>cost(m,p)!==null&&cost(m,p)<=b*p&&(p===2||m.rule==='solo'));
}
const compare=(m,p,b)=>{let v=cost(m,p);return v===null?'매장 확인 필요':v>b*p?won(v-b*p)+' 초과':v===b*p?'예산과 같아요':won(b*p-v)+' 남아요'};
const msg=s=>text('msg',s);
function go(id){
 group=D.groups.findIndex(a=>a.includes(id));item=id;filter=false;render();document.querySelector('.counter').scrollIntoView({block:'start'})
}
function pattern(){
 const m=D.menus[item],list=D.groups[group].map(i=>D.menus[i]), c=cost(m,people), cheap=candidates(list,people,budget);
 const hint=m.rule==='pair'&&people===1;
 return {m,list,c,cheap,hint}
}
function render(){
 const {m,list,c,cheap,hint}=pattern();msg('');
 document.querySelectorAll('[data-area],[data-b],[data-n]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.area!==undefined?+el.dataset.area===group:el.dataset.b?+el.dataset.b===budget:+el.dataset.n===people));
 $('item').innerHTML=list.map(x=>'<option value="'+x.id+'">'+x.name+'</option>').join('');$('item').value=String(item);
 text('location',m.area);text('name',m.name);text('food',m.menu);text('mentions',mentions(m.id)?mentions(m.id)+' · '+D.date+' 주':'');
 text('math',m.rule==='ask'?'표시 가격 '+won(m.price)+' · 첫 주문량 확인 필요':c===null?'2명 방문 기준 '+won(m.price)+' × 2 = '+won(m.price*2):won(m.price)+' × '+(c/m.price)+(m.rule==='pair'?'인분':m.rule==='guest'?'명':'개'));
 
 text('total',c===null?'확인 필요':won(c));$('total').className=c===null?'small':'';
 $('balance').className=c===null||c>budget*people?'bad':'good';
 text('balance',c===null?'혼자 결제할 금액을 추정하지 않아요.'.replace('혼자',people===1?'혼자':'둘이'):(people===2?'각 '+won(c/2)+' · 총예산 대비 ':'예산 대비 ')+compare(m,people,budget));
 text('reason',hint?'두 인분부터 주문해요. 혼자 입장할 수 있는지는 전화로 확인하세요.'+(m.id===9?' 공기밥 별도.':''):m.note);
 text('stamp',m.rule==='solo'?'혼밥 기록 있음':labels[m.rule]);
 text('totalLabel',hint?'최소 2인분':c===null?'주문 조건':people===2?'둘이 먹으면':'혼자 먹으면');
 $('proof').href=m.url;text('proof',m.source+' 보기');text('pin',saved.has(item)?'찜 해제':'찜하기');text('saved','찜한 메뉴 '+saved.size);
 const choices=cheap.filter(x=>x.id!==item), alt=choices.find(x=>x.area===m.area)||choices[0];
 const showAlt=alt&&(c===null||c>budget*people||(people===1&&m.rule!=='solo'));
 $('quick').hidden=!showAlt;
 text('quick',showAlt?(alt.area===m.area?'같은 동네 ':'')+alt.menu+' '+won(cost(alt,people))+' 보기  ↓':'');
 const mark=alt&&m.area===alt.area?'같은 동네에서':group===0?'제주에서':'서울에서';

 $('alt').innerHTML='<p class="eyebrow">'+mark+' 예산에 맞는 다른 메뉴</p>'+(alt?
 '<h2>'+alt.name+'</h2><p>'+alt.area+' · '+alt.menu+'</p><div class="row deal"><strong>'+won(cost(alt,people))+'</strong><b>'+compare(alt,people,budget)+'</b></div><p class="meta">'+(people===1?'혼밥 표시 또는 후기가 있어요.':'두 명 합계예요.')+' '+(alt.area===m.area?'같은 동네에 있는 식당이에요.':'거리순은 아니에요.')+'</p><button data-pick="'+alt.id+'">이 메뉴로 바꿔 보기</button>':
 '<h2>다른 후보가 없어요</h2><p>지금 목록에선 예산 안에 드는 다른 메뉴를 찾지 못했어요.</p><button id="browse">전체 메뉴 보기</button>');
 const stats=[['solo','혼밥 기록'],['pair','2인분부터'],['guest','2인부터'],['etc','추가 확인']].map(([id,label])=>({id,label,count:list.filter(x=>id==='etc'?['unit','ask'].includes(x.rule):x.rule===id).length})).filter(x=>x.count);
 const nominal=list.filter(x=>x.price<=budget).length;
 text('discovery',people===1?list.length+'곳 중 표시 가격이 예산 안인 곳은 '+nominal+'곳, 그중 한 그릇 가격과 혼밥 기록을 함께 확인한 곳은 '+cheap.length+'곳이에요.':list.length+'개 중 두 명의 예상 주문액이 예산에 맞는 메뉴는 '+cheap.length+'개예요.');
 $('bar').innerHTML=stats.map(x=>'<i class="'+x.id+'" style="flex:'+x.count+'"></i>').join('');
 $('legend').innerHTML=stats.map(x=>'<span><i class="'+x.id+'"></i>'+x.label+' '+x.count+'</span>').join('');
 text('basis',(people===1?'기록이 없어도 혼밥이 가능할 수 있어요. ':'')+(D.origin==='public'?(group===0?'제주 맛집 추천 상위 10개에서 가게당 한 메뉴를 비교했어요.':'웨이팅 맛집 추천 중 1·2위의 서울 매장에서 한 메뉴씩 비교했어요.'):'등록한 '+(group===0?10:2)+'곳 중 '+D.date+' 주 AI 답변과 이름이 일치한 '+list.length+'곳을 비교했어요.'));
 $('citation').innerHTML=cite(group);
 text('dirTitle',group?'서울 메뉴 비교':'제주 메뉴 비교');text('only',filter?'전체 보기':people===1?'예산 안 혼밥 후보만':'예산 안 후보만');$('only').setAttribute('aria-pressed',filter);
 text('dirNote','메뉴를 누르면 계산서가 바뀌어요. '+(D.origin==='public'?'해당 질문의 순위순이에요.':'AI 모델이 많이 언급한 순서예요. 가격과 주문 조건은 별도로 대조했어요.'));
 $('list').innerHTML=(filter?cheap:list).map(x=>{
  const v=cost(x,people);
  return '<button data-pick="'+x.id+'" class="entry" aria-pressed="'+(item===x.id)+'"><span><b>'+x.name+'</b><small>'+x.menu+' · '+labels[x.rule]+(mentions(x.id)?'</small><small>'+mentions(x.id):'')+'</small></span><span><b>'+(v===null?'확인 필요':won(v))+'</b><small>'+(v===null?'표시가 '+won(x.price):people===1&&x.rule==='pair'?'2인분 가격':compare(x,people,budget))+'</small></span></button>'
 }).join('')||'<p>해당 조건에 맞는 메뉴가 없어요.</p>';
}
function pop(title,contents){text('dialogTitle',title);$('panel').innerHTML=contents;$('modal').showModal()}
function setBudget(n){budget=n;$('money').value=budget.toLocaleString('ko-KR');text('error','');render()}
$('quick').onclick=()=>$('alt').scrollIntoView({block:'center'});
$('money').onfocus=e=>e.target.select();
$('money').oninput=e=>{const v=e.target.value.replaceAll(',','').trim();if(!/^\d{1,6}$/.test(v)||+v<1){text('error','1~999,999원을 입력해 주세요. 지금은 '+won(budget)+' 기준이에요.');return}budget=+v;text('error','');render()};
$('money').onblur=()=>{$('money').value=budget.toLocaleString('ko-KR');text('error','')};
$('item').onchange=e=>{item=+e.target.value;filter=false;render()};
$('home').onclick=e=>{e.preventDefault();group=0;people=1;filter=false;item=D.groups[0].includes(9)?9:D.groups[0][0];setBudget(20000);window.scrollTo(0,0)};
$('only').onclick=()=>{filter=!filter;render()};
$('pin').onclick=()=>{if(saved.has(item))saved.delete(item);else saved.add(item);render();try{localStorage.setItem(key,JSON.stringify([...saved]));msg(saved.has(item)?'이 기기에 저장했어요.':'찜한 메뉴에서 지웠어요.')}catch{msg('현재 창에서만 저장돼요.')}};
$('saved').onclick=()=>pop('찜한 메뉴',[...saved].map(i=>'<button data-pick="'+i+'" class="entry">'+D.menus[i].name+' · '+D.menus[i].menu+'</button>').join('')||'<p>주문서에서 찜하기를 누르면 이곳에 모여요.</p>');
$('ask').onclick=()=>{const m=D.menus[item];pop('방문 전에 확인해 보세요','<p>'+m.name+'</p><blockquote>안녕하세요. 오늘 '+(people===1?'혼자 방문해도':'두 명이 방문해도')+' 될까요? '+m.menu+' 메뉴는 최소 몇 인분부터 주문할 수 있나요? 그럼 총 얼마인가요?</blockquote><a class="call" href="tel:'+m.phone+'">'+m.phone+' 전화하기</a><p class="meta">전화 연결은 직접 눌러야 시작돼요.</p>')};
$('share').onclick=async()=>{const {m,c,hint}=pattern();const result=[m.name+' · '+m.menu,people+'명 방문 예정',c===null?'최소 주문 조건 확인 필요':(hint?'두 인분 가격 ':'메뉴 예상액 ')+won(c),m.note,'메뉴 근거 '+m.url,'출처: GenRank.com '+D.date+' 주 '+source(group)].join('\n');
 try{await navigator.clipboard.writeText(result);msg('주문서를 복사했어요. 대화창에 붙여 넣으세요.')}catch{pop('직접 복사하기','<textarea readonly id="copytext"></textarea>');$('copytext').value=result;$('copytext').select()}};
document.addEventListener('click',e=>{
 const t=e.target.closest('button');if(!t)return;const a=t.dataset;
 if(a.pick!==undefined){if($('modal').open)$('modal').close();go(+a.pick)}
 if(a.area!==undefined){group=+a.area;filter=false;item=group===0&&D.groups[0].includes(9)?9:D.groups[group][0];render()}
 if(a.n){people=+a.n;render()}if(a.b)setBudget(+a.b);
 if(t.id==='browse'){filter=false;render();$('directory').scrollIntoView()}
});
text('method',D.origin==='public'?'GenRank.com의 2026년 12월 27일 주 공개 질문 두 개에서 직접 대조한 자료예요. 실시간 API 연동 전 시안이에요.':'GenRank API에서 가져온 주간 집계예요. 한 모델이 같은 식당을 여러 번 언급해도 한 번으로 셌어요. 언급 수는 혼밥 가능 여부를 뜻하지 않아요. 같은 동네를 우선하고, 그다음은 언급 모델 수가 많은 순이에요.');
$('sources').innerHTML=url(source(0),'제주 맛집 추천')+' · '+url(source(1),'웨이팅 맛집 추천')+' · '+D.date+' 주';
text('warning',D.notice||(Date.now()>Date.parse(D.date+'T00:00:00+09:00')+7*86400000?'저장된 '+D.date+' 주 자료예요. 방문 전 가격을 확인해 주세요.':''));
render();
