(() => {
  'use strict';

  const {categories,templates} = KREvents;
  const filters = document.getElementById('template-filters');
  const grid = document.getElementById('template-grid');
  const count = document.getElementById('template-count');
  const query = new URLSearchParams(location.search);
  if (location.hash==='#cotizar-invitacion' && templates.some(template=>template.id===query.get('plantilla'))) {
    location.replace('invitacion.html?plantilla='+encodeURIComponent(query.get('plantilla')));
    return;
  }
  const eventFilter = query.get('evento');
  const initial = categories.some(category => category.id === eventFilter) ? eventFilter : 'all';

  filters.innerHTML = [{id:'all',plural:'Todas'},...categories].map(category =>
    `<button type="button" data-category="${category.id}" aria-pressed="false">${category.plural}</button>`
  ).join('');
  grid.innerHTML = templates.map((template,index) => `<article class="template-card" data-event="${template.event.id}">
    <a class="template-card-art" data-art="${template.art[0]}" style="--sample-paper:${template.colors[0]};--sample-ink:${template.colors[1]};--sample-soft:${template.colors[3]}" href="invitacion.html?plantilla=${template.id}" aria-label="Ver demo de ${template.name}">
      <img src="${template.image}" alt="${template.alt}" width="640" height="640" ${index < 4 ? '' : 'loading="lazy"'}>
      <span>${template.event.label}</span>
      <strong aria-hidden="true">${template.event.names}</strong>
    </a>
    <div class="template-card-copy"><h3>${template.name}</h3><p>${template.style}</p>
      <p class="template-cost" data-template-cost="${template.id}">Precio al habilitar la compra</p>
      <a class="template-open" href="invitacion.html?plantilla=${template.id}">Ver demo</a>
    </div>
  </article>`).join('');

  function showTemplates(next) {
    for (const button of filters.children) button.setAttribute('aria-pressed',String(button.dataset.category === next));
    let visible = 0;
    for (const card of grid.children) {
      card.hidden = next !== 'all' && card.dataset.event !== next;
      if (!card.hidden) visible++;
    }
    count.textContent = `${visible} plantillas`;
  }

  filters.addEventListener('click',event => {
    const button = event.target.closest('[data-category]');
    if (button) showTemplates(button.dataset.category);
  });
  showTemplates(initial);

})();
