'use strict';

const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const hero = document.querySelector('.hero');
const particles = document.querySelector('.particles');
const reveal = document.querySelectorAll('.reveal');

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('shown');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12 });
  root.dataset.motion = '';
  reveal.forEach((section) => observer.observe(section));
}

for (let i = 0; i < 17; i++) {
  const particle = document.createElement('i');
  particle.style.cssText = `--x:${(i * 37 + 9) % 97}%;--y:${(i * 19 + 14) % 93}%;--s:${2 + i % 4}px;--t:${5 + i % 6}s;--delay:-${i % 8}s`;
  particles.append(particle);
}

let pending = false;
function updateScroll() {
  const travel = Math.max(1, root.scrollHeight - innerHeight);
  root.style.setProperty('--progress', Math.min(1, scrollY / travel));
  root.style.setProperty('--scroll', reduced.matches ? '0px' : `${Math.min(scrollY, 650) * .12}px`);
  pending = false;
}
addEventListener('scroll', () => {
  if (pending) return;
  pending = true;
  requestAnimationFrame(updateScroll);
}, { passive: true });
addEventListener('resize', updateScroll);
reduced.addEventListener('change', updateScroll);
updateScroll();

hero.addEventListener('pointermove', (event) => {
  if (reduced.matches || event.pointerType !== 'mouse') return;
  const box = hero.getBoundingClientRect();
  root.style.setProperty('--mx', `${(event.clientX / box.width - .5) * -22}px`);
  root.style.setProperty('--my', `${((event.clientY - box.top) / box.height - .5) * -16}px`);
});
hero.addEventListener('pointerleave', () => {
  root.style.removeProperty('--mx');
  root.style.removeProperty('--my');
});

const routes = {
  15: { title: 'У поверхности', image: 'lagoon', scene: 'Свет ещё рядом. Волны меняют рисунок над головой, и вода становится средой дыхания.' },
  30: { title: 'За границей света', image: 'wave', scene: 'Поверхность осталась позади. Вода преломляет свет, и привычные очертания меняются.' },
  60: { title: 'Глубина', image: 'ocean', scene: 'Последние лучи доходят до рифа. Тишина и темнота меняют ощущение времени.' },
};
const dialog = document.querySelector('#dive');
const step = document.querySelector('#dive-step');
const heading = document.querySelector('#dive-title');
const copy = document.querySelector('#dive-copy');
const art = document.querySelector('#dive-art');
const actions = document.querySelector('#dive-actions');
const surfaceStatus = document.querySelector('#surface-status');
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
  art.src = `assets/${phase === 1 && minutes < 60 ? 'ampoule' : route.image}.webp`;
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
  surfaceStatus.textContent = '';
  render(Number(node.dataset.route), 0);
  dialog.showModal();
  heading.focus();
}));
dialog.addEventListener('close', () => {
  surfaceStatus.textContent = 'Ты на поверхности. Можно продолжить знакомство с формулой.';
  trigger?.focus();
});
document.querySelector('#stay').addEventListener('click', () => {
  surfaceStatus.textContent = 'Ты остаёшься на поверхности. Симуляция не запущена.';
});
