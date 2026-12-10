(() => {
  'use strict';

  const {categories,templates} = KREvents;
  const filters = document.getElementById('template-filters');
  const grid = document.getElementById('template-grid');
  const count = document.getElementById('template-count');
  const query = new URLSearchParams(location.search);
  const eventFilter = query.get('evento');
  const initial = categories.some(category => category.id === eventFilter) ? eventFilter : 'all';

  filters.innerHTML = [{id:'all',plural:'Todas'},...categories].map(category =>
    `<button type="button" data-category="${category.id}" aria-pressed="false">${category.plural}</button>`
  ).join('');
  grid.innerHTML = templates.map((template,index) => `<article class="template-card" data-event="${template.event.id}">
    <button type="button" class="template-card-art" data-art="${template.art[0]}" style="--sample-paper:${template.colors[0]};--sample-ink:${template.colors[1]};--sample-soft:${template.colors[3]}" data-preview-template="${template.id}" aria-label="Ver ${template.name} en teléfono">
      <img src="${template.image}" alt="${template.alt}" width="640" height="640" ${index < 4 ? '' : 'loading="lazy"'}>
      <span>${template.event.label}</span>
      <strong aria-hidden="true">${template.event.names}</strong>
    </button>
    <div class="template-card-copy"><h3>${template.name}</h3><p>${template.style}</p>
      <button type="button" class="template-open" data-preview-template="${template.id}">Ver en teléfono</button>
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
