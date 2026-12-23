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
