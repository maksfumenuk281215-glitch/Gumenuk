const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

const state = {
  fps: [],
  history: JSON.parse(localStorage.getItem('boostHistory') || '[]'),
  coins: Number(localStorage.getItem('boostCoins') || 120),
  subscriptionUntil: Number(localStorage.getItem('boostSubscriptionUntil') || 0),
  boosting: false,
  view: 'dashboard'
};
const coinPacks = [
  {id:'coins-60', coins:60, price:'10 ₴', popular:false},
  {id:'coins-100', coins:100, price:'200 ₴', popular:true},
  {id:'coins-200', coins:200, price:'500 ₴', popular:false}
];
const DEMO_SUBSCRIPTION_COST = 60;
const DEMO_SUBSCRIPTION_DAYS = 7;

function drawChart(canvas, values, history = false) {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width) return;
  canvas.width = Math.floor(rect.width * devicePixelRatio);
  canvas.height = Math.floor(rect.height * devicePixelRatio);
  const ctx = canvas.getContext('2d');
  ctx.scale(devicePixelRatio, devicePixelRatio);
  const w = rect.width, h = rect.height;
  ctx.clearRect(0,0,w,h);
  ctx.strokeStyle = '#25282d';
  ctx.lineWidth = 1;
  for(let i=1;i<5;i++){const y=h*i/5;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke()}
  if(!values.length) values=[55,58,57,61,60,59,62,60];
  const max = history ? Math.max(60,...values) : 75;
  const min = history ? 0 : 30;
  ctx.beginPath();
  values.forEach((v,i)=>{
    const x=i/(Math.max(values.length-1,1))*w;
    const y=h-(v-min)/(max-min)*h*.82-h*.08;
    i ? ctx.lineTo(x,y) : ctx.moveTo(x,y);
  });
  ctx.strokeStyle='#b7ff3c';ctx.lineWidth=2;ctx.stroke();
  ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.closePath();
  const gradient=ctx.createLinearGradient(0,0,0,h);
  gradient.addColorStop(0,'rgba(183,255,60,.18)');gradient.addColorStop(1,'rgba(183,255,60,0)');
  ctx.fillStyle=gradient;ctx.fill();
}

let previous = performance.now(), frames = 0, fpsStart = previous;
function measureFps(now) {
  frames++;
  if(now-fpsStart >= 500){
    const fps=Math.round(frames*1000/(now-fpsStart));
    frames=0;fpsStart=now;
    if(!document.hidden){
      state.fps.push(fps);if(state.fps.length>50)state.fps.shift();
      $('#fpsValue').textContent=Math.min(999,fps);
      drawChart($('#fpsChart'),state.fps);
      if('setAppBadge' in navigator){
        navigator.setAppBadge(Math.min(99,Math.max(0,Math.round(fps)))).catch(()=>{});
      }
    }
  }
  previous=now;
  requestAnimationFrame(measureFps);
}

function updateDevice(){
  const cores=navigator.hardwareConcurrency||'—';
  $('#cpuValue').textContent=`${cores} logical cores`;
  const memory=navigator.deviceMemory?`${navigator.deviceMemory} GB approx.`:'Browser hidden';
  $('#memoryValue').textContent=memory;
  $('#screenValue').textContent=`${screen.width} × ${screen.height}`;
  if(navigator.getBattery){
    navigator.getBattery().then(b=>{
      $('#batteryValue').textContent=`${Math.round(b.level*100)}%${b.charging?' · charging':''}`;
    });
  }else{$('#batteryValue').textContent='Not available'}
}

function recommendations(){
  const list=[];
  const save=$('#powerSave').checked;
  if(save)list.push({icon:'◐',title:'Енергозбереження активне',text:'Зменшіть роздільність або вимкніть його для ігор'});
  else list.push({icon:'⌁',title:'Стабільна частота кадрів',text:'Оновлення системи оптимізують плавність'});
  list.push({icon:'◎',title:'Браузер у фоновому режимі',text:$('#backgroundPause').checked?'Фонові вкладки автоматично зглушуються':'Увімкніть паузу для економії ресурсів'});
  $('#recommendations').innerHTML=list.map(r=>`
    <div class="recommendation"><div class="rec-icon">${r.icon}</div><div><h3>${r.title}</h3><p>${r.text}</p></div><button class="apply">ПЕРЕГЛЯНУТИ</button></div>`).join('');
  $('#issueCount').textContent=list.length;
  $$('.apply').forEach(b=>b.onclick=()=>showToast('Рекомендація переглянута'));
}

function showToast(text){
  const toast=$('#toast');toast.textContent=text;toast.classList.add('show');
  clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>toast.classList.remove('show'),2200);
}

$$('.nav-item[data-view]').forEach(b=>b.onclick=()=>{
  const view=b.dataset.view;
  openView(view);
  history.replaceState(null,'',view==='dashboard'?'./':`#${view}`);
});

function openView(view){
  $$('.nav-item').forEach(n=>n.classList.remove('active'));
  const nav=$(`.nav-item[data-view="${view}"]`);
  if(nav)nav.classList.add('active');
  $$('.view').forEach(v=>v.classList.remove('active'));
  const section=$('#'+view+'View');
  if(section)section.classList.add('active');
  const names={dashboard:'Performance Center',games:'Game Library',profiles:'Performance Profiles',stats:'Performance Statistics',shop:'Магазин'};
  $('#pageTitle').textContent=names[view]||names.dashboard;
  if(view==='stats')setTimeout(()=>drawChart($('#historyChart'),state.history.length?state.history:state.fps,true),50);
  if(view==='shop')renderShop();
}

window.addEventListener('hashchange',()=>{
  openView(location.hash.slice(1)||'dashboard');
});

function renderShop(){
  $('#coinBalance').textContent=state.coins;
  $('#coinPacks').innerHTML=coinPacks.map(pack=>`
    <article class="shop-item coin-pack ${pack.popular?'popular':''}">
      ${pack.popular?'<span class="pack-tag">ПОПУЛЯРНИЙ</span>':''}
      <div class="shop-item-icon">◈</div>
      <h2>${pack.coins} монет</h2>
      <p>Демо-пакет віртуальних монет. Платіж не виконується.</p>
      <button class="apply pack-buy" data-pack="${pack.id}">${pack.price} · ДЕМО</button>
    </article>`).join('');
  $$('.pack-buy').forEach(button=>button.onclick=()=>{
    const pack=coinPacks.find(entry=>entry.id===button.dataset.pack);
    if(!pack)return;
    state.coins+=pack.coins;
    localStorage.setItem('boostCoins',String(state.coins));
    renderShop();
    showToast(`Демо: додано ${pack.coins} монет; гроші не списано`);
  });
  const active=state.subscriptionUntil>Date.now();
  const expiration=active?new Date(state.subscriptionUntil).toLocaleDateString('uk-UA'):'';
  $('#subscriptionShop').innerHTML=`<article class="shop-item subscription-item">
    <div class="shop-item-icon">ϟ</div>
    <h2>FPS-підписка · ${DEMO_SUBSCRIPTION_DAYS} днів</h2>
    <p>${active?`Демо-підписка активна до ${expiration}.`:'Демо-статус для профілю Boost. Не впливає на FPS сторонніх ігор.'}</p>
    <button class="apply shop-buy" id="buySubscription" ${state.coins<DEMO_SUBSCRIPTION_COST?'disabled':''}>${active?'ПРОДОВЖИТИ':`ОФОРМИТИ · ${DEMO_SUBSCRIPTION_COST} МОНЕТ`}</button>
  </article>`;
  $('#buySubscription').onclick=()=>{
    if(state.coins<DEMO_SUBSCRIPTION_COST){showToast('Не вистачає демо-монет');return}
    state.coins-=DEMO_SUBSCRIPTION_COST;
    const startAt=Math.max(Date.now(),state.subscriptionUntil);
    state.subscriptionUntil=startAt+DEMO_SUBSCRIPTION_DAYS*24*60*60*1000;
    localStorage.setItem('boostCoins',String(state.coins));
    localStorage.setItem('boostSubscriptionUntil',String(state.subscriptionUntil));
    renderShop();
    showToast('Демо-підписку активовано; FPS гри не змінюється');
  };
}

$('#themeButton').onclick=()=>{
  document.body.classList.toggle('light');
  showToast(document.body.classList.contains('light')?'Світла тема':'Темна тема');
};

$('#boostButton').onclick=()=>{
  if(state.boosting)return;
  state.boosting=true;
  const dialog=$('#boostDialog');dialog.showModal();
  const steps=['Аналізуємо браузерні процеси…','Оптимізуємо частоту кадрів…','Перевіряємо батарею…','Готово'];
  let i=0;
  const timer=setInterval(()=>{
    $('#boostText').textContent=steps[i];
    if(i===3){
      clearInterval(timer);
      const load=Math.max(18,Math.round(65-state.fps.reduce((a,b)=>a+b,0)/Math.max(state.fps.length,1)/2));
      $('#loadValue').textContent=load;$('#loadRadial').style.setProperty('--value',load);
      state.history.push(Math.round(state.fps.reduce((a,b)=>a+b,0)/Math.max(state.fps.length,1)||60));
      state.history=state.history.slice(-60);localStorage.setItem('boostHistory',JSON.stringify(state.history));
    }
    i++;
  },450);
};
$('#closeBoost').onclick=()=>{state.boosting=false;$('#boostDialog').close();showToast('Продуктивність перевірена')};

$('#editProfile').onclick=()=>{ $$('.nav-item')[2].click(); };
$$('.profile-option').forEach(card=>card.onclick=()=>{
  $$('.profile-option').forEach(c=>c.classList.remove('active'));card.classList.add('active');
  const title=card.dataset.profile;$('#profileNote').textContent=title==='Balanced'?'Плавність та помірне енергоспоживання':title==='Battery Saver'?'Максимальна тривалість роботи батареї':'Максимальна плавність та низька затримка';
  $('#profileNote').closest('.profile-content').querySelector('h2').textContent=title;
  showToast(`Профіль «${title}» обрано`);
});
$$('.toggles input').forEach(input=>input.onchange=recommendations);
$('#notifyButton').onclick=()=>showToast('Сповіщень немає');
$('#deviceDetails').onclick=()=>showToast(`${navigator.platform || 'Web platform'} · ${navigator.language}`);
$('#addGame').onclick=()=>showToast('Додано демо-гру');
$('#clearHistory').onclick=()=>{state.history=[];localStorage.removeItem('boostHistory');drawChart($('#historyChart'),[],true);showToast('Історію очищено')};

updateDevice();recommendations();renderShop();requestAnimationFrame(measureFps);
drawChart($('#fpsChart'),[]);
window.addEventListener('resize',()=>{drawChart($('#fpsChart'),state.fps);if($('#statsView').classList.contains('active'))drawChart($('#historyChart'),state.history,true)});
openView(location.hash.slice(1)||'dashboard');

if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
