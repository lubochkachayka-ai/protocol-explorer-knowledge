const byId = (id) => document.getElementById(id);
const groupList = atlas.catalog;
const lessons = groupList.flatMap((group) =>
  group.lessons.map((lesson) => ({...lesson, group: group.id, category: group.title})));
const bySlug = new Map(lessons.map((lesson) => [lesson.id, lesson]));
const input = byId('search');
const dialog = byId('lesson');
let selected = '';
let trigger = null;

function element(tag, content) {
  const item = document.createElement(tag);
  if (content) item.textContent = content;
  return item;
}

function filterLabel(id, title, total) {
  const button = element('button');
  button.type = 'button';
  button.append(element('span', title), element('span', String(total)));
  button.setAttribute('aria-pressed', String(id === selected));
  button.addEventListener('click', () => {
    selected = id;
    Array.from(byId('filters').children).forEach((item) =>
      item.setAttribute('aria-pressed', String(item === button)));
    renderCards();
  });
  return button;
}

function renderCards() {
  const query = input.value.trim().toLocaleLowerCase('ru');
  const visible = lessons.filter((lesson) =>
    (!selected || lesson.group === selected) &&
    [lesson.title, lesson.summary, lesson.trace, lesson.category].some((part) =>
      part.toLocaleLowerCase('ru').includes(query)));
  byId('count').textContent = visible.length ? `Найдено: ${visible.length} из ${lessons.length}` : 'Ничего не найдено. Измените запрос или раздел.';
  byId('lessons').replaceChildren(...visible.map((lesson) => {
    const card = element('button');
    card.type = 'button';
    card.className = 'card';
    card.append(element('small', lesson.category), element('strong', lesson.title), element('span', lesson.summary));
    card.addEventListener('click', () => {
      trigger = card;
      location.hash = `lesson/${lesson.id}`;
    });
    return card;
  }));
}

function lessonLink(id, label) {
  const link = element('a', label ?? bySlug.get(id).title);
  link.href = `#lesson/${id}`;
  return link;
}

function showFromHash() {
  const lesson = bySlug.get(location.hash.slice('#lesson/'.length));
  if (!location.hash.startsWith('#lesson/') || !lesson) {
    if (dialog.open) dialog.close();
    return;
  }
  byId('lesson-title').textContent = lesson.title;
  byId('lesson-group').textContent = lesson.category;
  byId('lesson-summary').textContent = lesson.summary;
  byId('lesson-trace').textContent = lesson.trace;
  byId('related').replaceChildren(...lesson.related.map((id) => lessonLink(id)));
  if (!dialog.open) dialog.showModal();
  byId('close').focus();
}

function addLinkedText(container, text) {
  const pattern = /\[([^\]]+)\]\([^#]*#([^)]+)\)/g;
  let offset = 0;
  for (const match of text.matchAll(pattern)) {
    container.append(text.slice(offset, match.index), lessonLink(match[2], match[1]));
    offset = match.index + match[0].length;
  }
  container.append(text.slice(offset));
}

function routeCard(route) {
  const card = element('article');
  card.className = 'route';
  const list = element('ol');
  route.steps.forEach((step) => {
    const item = element('li');
    addLinkedText(item, step);
    list.append(item);
  });
  const check = element('details');
  check.append(element('summary', route.question), element('p', route.answer));
  card.append(element('h3', route.title), list, check);
  return card;
}

byId('filters').append(filterLabel('', 'Все уроки', lessons.length),
  ...groupList.map((group) => filterLabel(group.id, group.title, group.lessons.length)));
byId('routes').append(...atlas.scenarios.map(routeCard));
input.addEventListener('input', renderCards);
byId('close').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => {
  if (location.hash.startsWith('#lesson/')) history.replaceState(null, '', location.pathname + location.search);
  if (trigger?.isConnected) trigger.focus();
  trigger = null;
});
window.addEventListener('hashchange', showFromHash);
renderCards();
showFromHash();
