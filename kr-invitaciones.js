(() => {
  'use strict';

  const form = document.getElementById('invitation-form');
  const status = document.getElementById('invitation-status');
  const preview = document.getElementById('invitation-preview');
  const message = document.getElementById('invitation-message');
  const whatsapp = document.getElementById('invitation-whatsapp');
  const {categories,templates} = KREvents;
  const filters = document.getElementById('template-filters');
  const grid = document.getElementById('template-grid');
  const count = document.getElementById('template-count');
  const templateNote = document.getElementById('chosen-template');
  const query = new URLSearchParams(location.search);
  const selected = templates.find(template => template.id === query.get('plantilla'));
  const eventFilter = query.get('evento');
  const initial = categories.some(category => category.id === eventFilter) ? eventFilter : 'all';

  filters.innerHTML = [{id:'all',plural:'Todas'},...categories].map(category =>
    `<button type="button" data-category="${category.id}" aria-pressed="false">${category.plural}</button>`
  ).join('');
  grid.innerHTML = templates.map((template,index) => `<article class="template-card" data-event="${template.event.id}">
    <a class="template-card-art" data-art="${template.art[0]}" style="--sample-paper:${template.colors[0]};--sample-ink:${template.colors[1]};--sample-soft:${template.colors[3]}" href="invitacion.html?plantilla=${template.id}" aria-label="Ver invitación ${template.name}">
      <img src="${template.image}" alt="${template.alt}" width="640" height="640" ${index < 4 ? '' : 'loading="lazy"'}>
      <span>${template.event.label}</span>
      <strong aria-hidden="true">${template.event.names}</strong>
    </a>
    <div class="template-card-copy"><h3>${template.name}</h3><p>${template.style}</p>
      <a class="template-open" href="invitacion.html?plantilla=${template.id}" aria-label="Abrir plantilla ${template.name}">Ver invitación</a>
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

  if (selected) {
    form.elements.event.value = selected.event.label;
    templateNote.textContent = `Plantilla elegida: ${selected.name}.`;
    templateNote.hidden = false;
  }
  form.elements.event.addEventListener('change',() => {
    templateNote.hidden = !selected || form.elements.event.value !== selected.event.label;
  });
  const formatDate = new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'long',
    timeZone: 'UTC'
  });

  function resetPreview() {
    if (preview.hidden) return;
    preview.hidden = true;
    whatsapp.removeAttribute('href');
    status.textContent = 'Prepara otro mensaje para incluir tus cambios.';
  }

  form.addEventListener('input', resetPreview);
  form.addEventListener('change', resetPreview);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(form);
    const name = data.get('name').trim();
    if (!name) {
      status.textContent = 'Escribe tu nombre para preparar el mensaje.';
      form.elements.name.focus();
      return;
    }

    const date = form.elements.date.valueAsDate;
    const features = data.getAll('feature');
    const notes = data.get('notes').trim();
    const lines = [
      'Hola, equipo de KR. Soy ' + name + ' y me interesa cotizar una invitación digital.',
      'Tipo de evento: ' + data.get('event') + '.',
      selected && data.get('event') === selected.event.label ? 'Diseño que me interesa: ' + selected.name + '.' : '',
      date ? 'Fecha: ' + formatDate.format(date) + '.' : '',
      features.length ? 'Me gustaría incluir: ' + features.join(', ') + '.' : '',
      notes ? 'Detalles: ' + notes : ''
    ];
    const text = lines.filter(Boolean).join('\n');
    message.textContent = text;
    whatsapp.href = 'https://wa.me/529618578982?text=' + encodeURIComponent(text);
    preview.hidden = false;
    status.textContent = 'Revisa el mensaje antes de abrir WhatsApp.';
    whatsapp.focus();
  });
})();
