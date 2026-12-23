const routes = {
  15: { title: 'У поверхности', image: 'shore' },
  30: { title: 'Перламутр', image: 'pearl' },
  60: { title: 'Глубина', image: 'deep' },
};
const dialog = document.querySelector('#dive');
const step = document.querySelector('#dive-step');
const heading = document.querySelector('#dive-title');
const copy = document.querySelector('#dive-copy');
const art = document.querySelector('#dive-art');
const actions = document.querySelector('#dive-actions');

let trigger;

function button(label, callback) {
  const result = document.createElement('button');
  result.type = 'button';
  result.className = 'button primary';
  result.textContent = label;
  result.addEventListener('click', callback);
  actions.append(result);
}

const ticket = document.createElement('canvas');
ticket.width = 1302;
ticket.height = 708;
const preview = dialog.querySelector('#ticket-preview');
let ticketURL;
function clearTicket() {
  if (ticketURL) URL.revokeObjectURL(ticketURL);
  ticketURL = null;
  preview.hidden = true;
  preview.removeAttribute('src');
}
const scenes = {
  15: [
    [5, 'На мелководье', 'Солнечные блики бегут по песку. За полосой света начинается луг морской травы.', 'К морской траве'],
    [15, 'У поверхности', 'Сквозь траву видно берег. Маршрут пройден. Достань ампулу из крышки, чтобы снова дышать воздухом.']
  ],
  30: [
    [5, 'Жемчужная тропа', 'За первой жемчужиной виднеется вторая. Цепочка ведёт к раскрытой раковине.', 'Проследить за жемчужинами'],
    [15, 'Внутри раковины', 'Здесь тихо. На стенках раковины дрожат розовые отблески.', 'Остаться до 30-й минуты'],
    [30, 'Перламутр', 'Полчаса позади. Можно вернуться с ампулой или задержаться в раковине ещё на полчаса.', 'Остаться ещё на 30 минут'],
    [45, 'Тихая бухта', 'Свет сменился с розового на синий. С течением в раковину заплывает стайка светящихся точек.', 'Дождаться конца часа']
  ],
  60: [
    [5, 'Начало спуска', 'Солнечные лучи ещё проникают сквозь воду. Под тобой вырастает стена рифа.', 'Спуститься к рифу'],
    [15, 'Вдоль рифа', 'Течение подхватывает и несёт вдоль кораллов. Впереди последний освещённый выступ.', 'Доплыть до края рифа'],
    [30, 'Край рифа', 'Риф кончается. Впереди темнота и редкие вспышки планктона. Плыть дальше или достать ампулу?', 'Плыть дальше · ещё 30 минут'],
    [45, 'В темноте', 'Глаза привыкли к темноте. За каждым движением руки тянется светящийся след. До конца часа — 15 минут.', 'Плыть до конца часа']
  ]
};

function drawTicket(route, time) {
  const ctx = ticket.getContext('2d');
  ctx.setTransform(3, 0, 0, 3, 0, 0);
  const wine = '#71102b', milk = '#fffaef';
  ctx.fillStyle = '#bfe4fa';
  ctx.fillRect(0, 0, 434, 236);
  ctx.fillStyle = milk;
  ctx.beginPath();
  ctx.roundRect(12, 12, 410, 212, 13);
  ctx.fill();
  function write(value, x, y, font, maxWidth, color = wine) {
    ctx.fillStyle = color;
    ctx.font = font;
    ctx.fillText(value, x, y, maxWidth);
  }
  write('H₂O', 28, 54, '700 32px Unbounded', 110);
  write('ПАСПОРТ МАРШРУТА', 233, 51, '700 17px Oswald', 171);
  for (let x = 28; x < 402; x += 10) ctx.fillRect(x, 70, 6, 1.5);
  write(route.title, 28, 119, '700 32px Unbounded', 365);
  const result = time === 60 ? 'Полный час · без ампулы' : 'Возврат с ампулой · ' + time + ' мин';
  write(result, 28, 153, '500 18px "Golos Text"', 285, '#480e20');
  ctx.fillStyle = wine;
  for (let i = 0; i < 72; i++) ctx.fillRect(28 + i * 4, 172, 1 + (i * i + time + i) % 3, 33);
  ctx.beginPath();
  for (let i = 0; i < 36; i++) {
    const angle = i * Math.PI / 18, radius = i % 2 ? 37 : 43;
    ctx.lineTo(371 + Math.cos(angle) * radius, 170 + Math.sin(angle) * radius);
  }
  ctx.fill();
  ctx.textAlign = 'center';
  write(time + '′', 371, 180, '700 26px Oswald', 66, milk);
  ctx.textAlign = 'left';
  preview.alt = route.title + '. ' + result;
}

function render(minutes, index = 0, surfaced = false) {
  const route = routes[minutes];
  const [time, title, scene, next] = scenes[minutes][index] || [60];
  const full = time === 60;
  actions.replaceChildren();
  dialog.classList.toggle('done', surfaced);
  clearTicket();
  const frame = surfaced ? 'beach' : full ? 'ascent' : route.image + '-' + time;
  art.onerror = () => {
    art.onerror = null;
    art.src = 'assets/' + route.image + '.webp';
  };
  if (dialog.open && art.complete && art.naturalWidth) transitionDive(surfaced || full);
  art.src = 'assets/scenes/' + frame + '.webp';
  if (!surfaced) {
    const nextTime = scenes[minutes][index + 1]?.[0];
    const nextFrame = !next ? 'beach' : nextTime ? route.image + '-' + nextTime : 'ascent';
    new Image().src = 'assets/scenes/' + nextFrame + '.webp';
  }
  const panel = copy.parentElement;
  panel.classList.remove('phase');
  void panel.offsetWidth;
  panel.classList.add('phase');
  step.textContent = surfaced ? 'На поверхности' : route.title + ' · ' + String(time).padStart(2, '0') + ':00 из 60:00';
  if (surfaced) {
    heading.textContent = 'Паспорт готов';
    copy.textContent = 'Ты снова дышишь воздухом.';
    const link = document.createElement('a');
    link.className = 'button';
    link.textContent = 'Скачать билет PNG';
    link.download = 'H2O-' + route.image + '-' + time + 'min.png';
    actions.append(link);
    document.fonts.ready.then(() => {
      if (!link.isConnected || !dialog.open) return;
      drawTicket(route, time);
      ticket.toBlob(blob => {
        if (!link.isConnected || !dialog.open) return;
        ticketURL = blob ? URL.createObjectURL(blob) : ticket.toDataURL('image/png');
        preview.src = link.href = ticketURL;
        preview.hidden = false;
      }, 'image/png');
    });
    button('Выбрать другой маршрут', () => dialog.close());
  } else {
    heading.textContent = full ? 'Час прошёл' : title;
    copy.textContent = full ? 'Вода светлеет. Действие формулы закончилось, ампула больше не нужна.' : scene;
    if (next) button(next, () => render(minutes, index + 1));
    button(full ? 'На поверхность ↑' : 'На поверхность с ампулой ↑', () => render(minutes, index, true));
  }
  dialog.scrollTop = 0;
  if (dialog.open) heading.focus({preventScroll:true});
}

dialog.querySelector('.close').onclick = () => dialog.close();

document.querySelectorAll('[data-route]').forEach((node) => node.addEventListener('click', () => {
  trigger = node;
  render(Number(node.dataset.route), 0);
  dialog.showModal();
  heading.focus();
}));
dialog.addEventListener('close', () => {
  clearTicket();
  trigger?.focus();
});
const menu = document.querySelector('.menu');
const nav = document.querySelector('nav');
function toggleMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.textContent = open ? 'Закрыть' : 'Меню';
}
menu.onclick = () => toggleMenu(!nav.classList.contains('open'));
nav.onclick = () => toggleMenu(false);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});

for (const tape of document.querySelectorAll('.tape')) {
  tape.setAttribute('aria-hidden', 'true');
  const track = document.createElement('span');
  track.textContent = (tape.textContent + '　 ✦　 ').repeat(5);
  tape.replaceChildren(track, track.cloneNode(true));
}
for (const title of document.querySelectorAll('.arc')) {
  const label = title.textContent;
  title.setAttribute('aria-label', label);
  title.replaceChildren();
  [...label].forEach((letter, index) => {
    const position = index / (label.length - 1) * 2 - 1;
    const glyph = document.createElement('span');
    glyph.style.setProperty("--letter", index);
    glyph.textContent = letter === ' ' ? ' ' : letter;
    glyph.style.transform = 'translateY(' + position ** 2 * .7 + 'em) rotate(' + position * 17 + 'deg)';
    title.append(glyph);
  });
}

const motion = matchMedia('(prefers-reduced-motion: reduce)');
if ('IntersectionObserver' in window) {
  const reveals = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const item = entry.target;
      reveals.unobserve(item);
      item.classList.add('arrived');
      if (motion.matches) continue;
      const group = item.matches('.cards > *, .notes article, li');
      const delay = group ? [...item.parentElement.children].indexOf(item) * 90 : 0;
      item.animate([
        { opacity: 0, transform: 'translateY(24px) scale(.98)' },
        { opacity: 1, transform: 'none' }
      ], {duration: 690, easing: 'cubic-bezier(.16,.76,.22,1)', delay, fill: 'backwards'});
    }
  }, {threshold: .08});
  document.querySelectorAll('h1,h2:not(dialog h2),.cards > *,.notes article,.ticket,li,.split > div,.back img,figure').forEach(el => reveals.observe(el));
}

// A small trail of bubbles along the outer edges of each flask.
const hero = document.querySelector('.hero');
for (const section of [hero, document.querySelector('.final')]) {
  const bubbles = document.createDocumentFragment();
  for (let i = 0; i < 10; i++) {
    const bead = document.createElement('i');
    bead.className = 'air-bead';
    bead.setAttribute('aria-hidden', 'true');
    const side = i % 2 ? 1 : -1;
    bead.style.cssText = `left:${50 + side * (17 + i % 5 * 1.8)}%;bottom:18%;
      width:clamp(5px,${.45 + i % 4 * .31}vw,24px);
      --drift:${side * (2 + i % 3)}vw;--cycle:${5 + i % 4}s;--lag:-${i * 1.37}s`;
    bubbles.append(bead);
  }
  section.append(bubbles);
}
hero.addEventListener('pointermove', event => {
  if (motion.matches || event.pointerType !== 'mouse') return;
  const rect = hero.getBoundingClientRect();
  hero.style.setProperty('--dx', ((event.clientX - rect.left) / rect.width - .5) * 18 + 'px');
  hero.style.setProperty('--dy', ((event.clientY - rect.top) / rect.height - .5) * 12 + 'px');
});
hero.addEventListener('pointerleave', () => {
  hero.style.removeProperty('--dx');
  hero.style.removeProperty('--dy');
});
art.addEventListener('load', () => {
  if (motion.matches || !dialog.open) return;
  for (const effect of art.getAnimations()) {
    if (effect.animationName === 'driftIn') effect.currentTime = 0;
  }
});

// Light follows the circular glass. Coordinates use a 600-unit square.
for (const glass of document.querySelectorAll('.product')) {
  const canvas = glass.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx || !window.IntersectionObserver) continue;
  const section = glass.parentElement;
  let visible = false, frame = 0, last = -Infinity, impulse = -10;
  let x = 304, y = 310;
  const tau = 2 * Math.PI;
  const points = Array.from({length: 24}, (_,i) => ({
    x: 134 + (i*97)%336, radius: 2 + i%5, speed: 28 + i%6*7, offset: (i*89)%315
  }));
  function paint(now) {
    frame = requestAnimationFrame(paint);
    if (now-last < 32) return;
    last = now;
    const t = now/1000, age = t-impulse;
    ctx.clearRect(0,0,600,600);
    ctx.save();
    ctx.beginPath();
    ctx.arc(306,306,203,0,tau);
    ctx.clip();
    // Specular reflection sweeping over the curved shoulder.
    const center = 300 + 350*Math.sin(t*.85);
    const light = ctx.createLinearGradient(center-72,210,center+64,277);
    for (const [stop,alpha] of [[0,0],[.44,.17],[.48,.46],[.55,.12],[.8,.24],[1,0]]) {
      light.addColorStop(stop,'rgba(255,255,255,'+alpha+')');
    }
    ctx.fillStyle = light;
    ctx.fillRect(0,0,600,600);
    ctx.save();
    ctx.translate(306,306);
    ctx.rotate(.045);
    // A moving waterline with a damped wave after a tap.
    ctx.beginPath();
    for(let i=-210;i<=210;i+=3) {
      const h = Math.sin(i*.022+t*2.7)*4 + Math.sin(i*.038-t*2)*2
        + Math.sin(i*.03-age*11)*Math.exp(-age*2.4)*20;
      ctx.lineTo(i,-74+h);
    }
    ctx.strokeStyle='#ffffffbd';ctx.lineWidth=3;ctx.stroke();
    ctx.lineTo(220,230);ctx.lineTo(-220,230);ctx.closePath();ctx.clip();
    ctx.translate(-306,-306);
    for(const point of points) {
      const by = 540 - (point.offset+t*point.speed)%315;
      const bx = point.x + Math.sin(t*1.6+by*.03)*7;
      if (bx>187 && bx<430 && by>263 && by<368) continue;
      ctx.globalAlpha=Math.min(.76,(by-225)/50);
      ctx.beginPath();ctx.arc(bx,by,point.radius,0,tau);
      ctx.lineWidth=1.5;ctx.strokeStyle='#ecffff';ctx.stroke();
      ctx.beginPath();ctx.arc(bx-1,by-1,point.radius*.35,0,tau);
      ctx.fillStyle='white';ctx.fill();
    }
    ctx.restore();
    for(let i=0;i<3;i++){
      const u=age-i*.12;
      if(u<0 || u>1.1) continue;
      ctx.beginPath();ctx.arc(x,y,330*u,0,tau);
      ctx.strokeStyle='rgba(255,255,255,'+(.82*(1-u/1.1))+')';
      ctx.lineWidth=5-3*u;ctx.stroke();
    }
    ctx.restore();
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (visible && !motion.matches && !document.hidden && !dialog.open) frame=requestAnimationFrame(paint);
  }
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(glass);
  document.addEventListener('visibilitychange',sync);
  motion.addEventListener('change',sync);
  new MutationObserver(sync).observe(dialog,{attributes:true,attributeFilter:['open']});
  section.addEventListener('pointerdown',e=>{
    if (motion.matches) return;
    const rect=canvas.getBoundingClientRect();
    const px=600*(e.clientX-rect.left)/rect.width, py=600*(e.clientY-rect.top)/rect.height;
    if(Math.hypot(px-306,py-306)>210) return;
    x=px;y=py;impulse=performance.now()/1000;
  });
}

// Reveal the new scene behind a travelling wave, keeping the controls live.
function transitionDive(ascending) {
  const view = art.parentElement;
  view.querySelectorAll('.outgoing,.foam').forEach(el => el.remove());
  if (motion.matches) return;
  const previous = new Image();
  previous.alt = '';
  previous.className = 'outgoing';
  previous.src = art.currentSrc || art.src;
  view.append(previous);
  const frames = Array.from({length: 21}, (_,i) => {
    const u = i/20, edge = ascending ? 100 : 0;
    const points = ['0% '+edge+'%'];
    for(let n=0;n<=32;n++) {
      const y = 110 - 120*u + Math.sin(n*.27+u*5)*7 + Math.sin(n*.49-u*4)*2;
      points.push(n*3.125+'% '+(ascending ? 100-y : y)+'%');
    }
    points.push('100% '+edge+'%');
    return {clipPath:'polygon('+points.join(',')+')'};
  });
  const wipe=previous.animate(frames,{duration:850,easing:'cubic-bezier(.36,.1,.19,1)',fill:'forwards'});
  wipe.onfinish=()=>previous.remove();
}
function foamBurst() {
  if (!dialog.open || motion.matches) return;
  for(let i=0;i<19;i++) {
    const bead=document.createElement('i');
    bead.className='foam';
    bead.setAttribute('aria-hidden','true');
    bead.style.cssText='bottom:-24px;left:'+((i*37)%99)+'%;width:'+(4+i*7%16)+'px';
    art.parentElement.append(bead);
    const drift=16*Math.sin(i*3.4);
    bead.animate([
      {transform:'translate(0,0) scale(.5)',opacity:0},
      {transform:'translate('+drift+'px,-80px) scale(.85)',opacity:.9,offset:.34},
      {transform:'translate('+(-drift)+'px,-290px) scale(1.3)',opacity:0}
    ],{duration:900+i%7*85,delay:i*19,fill:'both'}).onfinish=()=>bead.remove();
  }
}
art.addEventListener('load',foamBurst);
dialog.addEventListener('close',()=>art.parentElement.querySelectorAll('.outgoing,.foam').forEach(el=>el.remove()));

// Scrub decorative layers against their section, not the moving object.
// Scroll and idle motion share a transform without requiring additive Web Animations.
function scrollCurrent() {
  if (!('IntersectionObserver' in window)) return;
  const layers = new Map(), active = new Set();
  const compact = matchMedia('(max-width: 700px)');
  let raf = 0;
  function layer(selector, x, y, angle, zoom = 0, arc = 0) {
    document.querySelectorAll(selector).forEach(el => {
      const section = el.closest('section');
      if (!layers.has(section)) layers.set(section, []);
      el.classList.add('drifting');
      layers.get(section).push({el,x,y,angle,zoom,arc});
    });
  }
  function update() {
    raf = 0;
    const height = window.innerHeight;
    const positions = [];
    for (const section of active) {
      const rect = section.getBoundingClientRect();
      let p = (height - rect.top - rect.bottom) / (height + rect.height);
      if (section === hero) p = -rect.top / Math.min(rect.height, height) * 1.65;
      else p *= 1.42;
      p = Math.sin(Math.max(-1, Math.min(1, p)) * Math.PI / 2);
      positions.push([section,p]);
    }
    for (const [section,target] of positions) {
      const group = layers.get(section);
      const delta = target - (group.position ?? target);
      const p = Math.abs(delta) < .001 ? target : target - delta * .8;
      group.position = p;
      if (p !== target) requestUpdate();
      const bend = Math.sin(Math.PI*p);
      for (const {el,x,y,angle,zoom,arc} of group) {
        el.style.setProperty('--current',
          `translate3d(${x*p}px,${y*p-arc*bend}px,0) rotate(${angle*p}deg) scale(${1-zoom*p*p})`);
      }
    }
  }
  function requestUpdate() {
    if (!raf && active.size) raf = requestAnimationFrame(update);
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (motion.matches || !layers.has(entry.target)) continue;
      if (entry.isIntersecting) active.add(entry.target);
      else active.delete(entry.target);
    }
    requestUpdate();
  }, {rootMargin:'100px'});
  function setup() {
    observer.disconnect();
    active.clear();
    for (const group of layers.values()) for (const {el} of group) {
      el.style.removeProperty('--current');
      el.classList.remove('drifting');
    }
    layers.clear();
    if (motion.matches) return;
    const small = compact.matches;
    layer('.hero .conch', small ? -47 : -120, small ? -72 : -140, -64, .1, 16);
    layer('.hero .coil', small ? 40 : 98, small ? -36 : -94, 92, .08, 20);
    layer('.final .conch', small ? -18 : -64, -35, -48, .2, 12);
    layer('.final .coil', small ? 18 : 65, -26, 74, .19, 16);
    layer('.strand', small ? 38 : 115, small ? -24 : -65, -38, .08, small ? 26 : 58);
    layer('.glints', 0, small ? -36 : -76, 245, .5);
    layer('.hero .product', 0, small ? -46 : -72, -19, .12);
    layer('.final .product', 0, -9, 15, .16);
    layer('.volume', -12, -32, 22);
    layer('.badge', 0, -12, -22);
    layer('.first img', small ? 0 : -38, small ? -16 : -60, 42, .24, 10);
    layer('.kit-photo img', 0, -12, -25, .17);
    layer('.back img', 0, small ? -12 : -34, 41, .21);
    layer('#conditions figure img', 0, -15, -90, .28);
    layer('.passport .ticket', small ? 0 : 32, -15, 11, .13);
    layer('.cap figure img', 0, -6, 9, .18);
    layer('.tape span', small ? -120 : -260, 0, 0);
    for (const section of layers.keys()) observer.observe(section);
  }
  setup();
  motion.addEventListener('change', setup);
  compact.addEventListener('change', setup);
  window.addEventListener('scroll', requestUpdate, {passive:true});
  window.addEventListener('resize', requestUpdate);
  window.addEventListener('pageshow', requestUpdate);
}
scrollCurrent();

// Release bubbles from the sides of the flask in response to a swipe.
let priorScroll = scrollY;
let lastPulse = -Infinity;
window.addEventListener('scroll', () => {
  const speed = Math.abs(scrollY - priorScroll);
  priorScroll = scrollY;
  const now = performance.now();
  if (speed < 5 || motion.matches || dialog.open || now-lastPulse < 155) return;
  lastPulse = now;
  for (const flask of document.querySelectorAll('.product')) {
    const rect = flask.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > innerHeight) continue;
    const count = Math.min(7, 2 + Math.floor(speed / 10));
    for (let i=0;i<count;i++) {
      const bubble = document.createElement('i');
      bubble.className = 'current-bubble';
      bubble.setAttribute('aria-hidden','true');
      const sign = Math.random() < .5 ? 1 : -1;
      const size = 5 + Math.random()*17;
      bubble.style.cssText = `width:${size}px;left:${50+sign*(25+Math.random()*12)}%;top:${40+Math.random()*40}%`;
      flask.append(bubble);
      const distance = rect.height*(.4 + Math.random()*.55);
      const drift = sign*(20 + Math.random()*48);
      bubble.animate([
        {transform:'scale(.25)',opacity:0},
        {transform:`translate(${drift*.7}px,${-distance*.3}px) scale(1)`,opacity:1,offset:.32},
        {transform:`translate(${drift}px,${-distance}px) scale(1.3)`,opacity:0}
      ],{duration:760+Math.random()*540,easing:'ease-out'}).onfinish=()=>bubble.remove();
    }
  }
},{passive:true});
