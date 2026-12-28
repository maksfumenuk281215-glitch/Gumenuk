const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

const state = {
  fps: [],
  history: JSON.parse(localStorage.getItem('boostHistory') || '[]'),
  coins: Number(localStorage.getItem('boostCoins') || 120),
  purchases: JSON.parse(localStorage.getItem('boostPurchases') || '[]'),
  boosting: false,
  view: 'dashboard'
};
const shopItems = [
  {id:'fps-demo', icon:'ϟ', name:'FPS Boost · демо', description:'Демо-значок для профілю. Не підвищує FPS в інших іграх.', price:60},
  {id:'vpn-demo', icon:'◉', name:'VPN-профіль · демо', description:'Лише картка-приклад. VPN-з’єднання не створюється.', price:90},
  {id:'neon-theme', icon:'✦', name:'Неонова тема', description:'Віртуальне оформлення для профілю Boost.', price:30}
];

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
  $$('.nav-item').forEach(n=>n.classList.remove('active'));b.classList.add('active');
  $$('.view').forEach(v=>v.classList.remove('active'));
  const view=b.dataset.view;
  $('#'+view+'View').classList.add('active');
  const names={dashboard:'Performance Center',games:'Game Library',profiles:'Performance Profiles',stats:'Performance Statistics'};
  names.shop='Магазин';
  $('#pageTitle').textContent=names[view];
  if(view==='stats')setTimeout(()=>drawChart($('#historyChart'),state.history.length?state.history:state.fps,true),50);
  if(view==='shop')renderShop();
});

function renderShop(){
  $('#coinBalance').textContent=state.coins;
  $('#shopItems').innerHTML=shopItems.map(item=>{
    const owned=state.purchases.includes(item.id);
    return `<article class="shop-item">
      <div class="shop-item-icon">${item.icon}</div>
      <h2>${item.name}</h2>
      <p>${item.description}</p>
      <button class="apply shop-buy" data-item="${item.id}" ${owned?'disabled':''}>${owned?'КУПЛЕНО':`${item.price} МОНЕТ`}</button>
    </article>`;
  }).join('');
  $$('.shop-buy:not(:disabled)').forEach(button=>button.onclick=()=>{
    const item=shopItems.find(entry=>entry.id===button.dataset.item);
    if(!item)return;
    if(state.coins<item.price){showToast('Не вистачає демо-монет');return}
    state.coins-=item.price;
    state.purchases.push(item.id);
    localStorage.setItem('boostCoins',String(state.coins));
    localStorage.setItem('boostPurchases',JSON.stringify(state.purchases));
    renderShop();
    showToast(`Демо-покупку «${item.name}» розблоковано`);
  });
}

$('#addCoins').onclick=()=>{
  state.coins+=60;
  localStorage.setItem('boostCoins',String(state.coins));
  renderShop();
  showToast('Демо: зараховано 60 монет; гроші не списано');
};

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

if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
