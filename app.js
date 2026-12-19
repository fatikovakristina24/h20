const routes = {
  15: { title: 'У поверхности', image: 'shore', scene: 'Свет ещё рядом. Волны меняют рисунок над головой, и вода становится средой дыхания.' },
  30: { title: 'Перламутр', image: 'pearl', scene: 'Поверхность осталась позади. Вода преломляет свет, и привычные очертания меняются.' },
  60: { title: 'Глубина', image: 'deep', scene: 'Последние лучи доходят до рифа. Тишина и темнота меняют ощущение времени.' },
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

function render(minutes, phase) {
  const route = routes[minutes];
  step.textContent = `Симуляция · ${minutes} мин · ${phase + 1}/3`;
  actions.replaceChildren();
  art.src = `assets/${phase === 1 && minutes < 60 ? 'return' : route.image}.webp`;
  const panel = copy.parentElement;
  panel.classList.remove('phase');
  requestAnimationFrame(() => panel.classList.add('phase'));
  if (phase === 0) {
    heading.textContent = route.title;
    copy.textContent = `${route.scene} Это художественная симуляция. Можно выйти в любой момент.`;
    button('Продолжить', () => render(minutes, 1));
  } else if (phase === 1) {
    heading.textContent = 'Возвращение к воздуху';
    copy.textContent = minutes < 60
      ? 'В этом вымышленном сценарии ампула завершает действие формулы раньше часа.'
      : 'В этом вымышленном сценарии час закончился. Действие формулы завершено.';
    button(minutes < 60 ? 'Применить ампулу в сценарии' : 'Завершить маршрут', () => render(minutes, 2));
  } else {
    heading.textContent = 'Паспорт маршрута готов';
    copy.textContent = `${route.title} · ${minutes} минут по сюжету. Ты вернулась к воздушному дыханию в мире H2O.`;
    button('Скачать паспорт', () => downloadPassport(minutes, route));
  }
  if (dialog.open) heading.focus();
}

function downloadPassport(minutes, route) {
  const passport = [
    'H2O / ПАСПОРТ МАРШРУТА', route.title, `Длительность по сюжету: ${minutes} минут.`,
    minutes < 60 ? 'Возврат: ампула завершила действие раньше часа.' : 'Возврат: истёк час действия формулы.',
    'Статус: дизайн-фикция. Документ относится к художественной симуляции.', 'Автор: Фатикова Кристина.'
  ].join('\n\n');
  const url = URL.createObjectURL(new Blob([passport], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `H2O-passport-${minutes}.txt`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

document.querySelectorAll('[data-route]').forEach((node) => node.addEventListener('click', () => {
  trigger = node;
  render(Number(node.dataset.route), 0);
  dialog.showModal();
  heading.focus();
}));
dialog.addEventListener('close', () => {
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
