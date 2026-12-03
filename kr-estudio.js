(() => {
  'use strict';
  const menuButton=document.getElementById('menu-button'),navigation=document.getElementById('navigation');
  function closeMenu(){menuButton.setAttribute('aria-expanded','false');menuButton.setAttribute('aria-label','Abrir menú');navigation.classList.remove('is-open');}
  menuButton.addEventListener('click',()=>{const open=menuButton.getAttribute('aria-expanded')!=='true';menuButton.setAttribute('aria-expanded',String(open));menuButton.setAttribute('aria-label',open?'Cerrar menú':'Abrir menú');navigation.classList.toggle('is-open',open);});
  navigation.addEventListener('click',event=>{if(event.target.closest('a'))closeMenu();});
  document.addEventListener('click',event=>{if(!event.target.closest('.header-inner'))closeMenu();});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&navigation.classList.contains('is-open')){closeMenu();menuButton.focus();}});
  matchMedia('(min-width:901px)').addEventListener('change',event=>{if(event.matches)closeMenu();});

  document.querySelectorAll('.service').forEach(detail=>detail.addEventListener('toggle',()=>{if(detail.open)document.querySelectorAll('.service').forEach(other=>{if(other!==detail)other.open=false;});}));

  const filters=[...document.querySelectorAll('[data-filter]')],examples=[...document.querySelectorAll('.example')];
  function showExamples(category) {
    for (const filter of filters) {
      const active = filter.dataset.filter === category;
      filter.classList.toggle('active',active);
      filter.setAttribute('aria-pressed',String(active));
    }
    for (const example of examples) {
      example.hidden = category !== 'all' && !example.dataset.category.split(' ').includes(category);
    }
    const count = examples.filter(example => !example.hidden).length;
    document.getElementById('filter-status').textContent = count === 1 ? '1 ejemplo' : `${count} ejemplos`;
  }
  filters.forEach(button => button.addEventListener('click',() => showExamples(button.dataset.filter)));
  document.querySelectorAll('[data-show-examples]').forEach(link =>
    link.addEventListener('click',() => showExamples(link.dataset.showExamples))
  );
  showExamples('all');

  const form = document.getElementById('contact-form');
  const preview = document.getElementById('quote-preview');
  const quoteLink = document.getElementById('quote-whatsapp');
  const feedback = document.getElementById('contact-feedback');
  const featureInputs = [...form.querySelectorAll('input[name="feature"]')];
  const featureCount = document.getElementById('quote-feature-count');
  const suggestedFeatures = new Set();
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

  function updateFeatureCount() {
    const count = featureInputs.filter(input => input.checked).length;
    featureCount.textContent = count === 0 ? 'Opcional' : count === 1 ? '1 elegida' : `${count} elegidas`;
  }

  function selectSuggestedFeatures(keys) {
    for (const input of suggestedFeatures) input.checked = false;
    suggestedFeatures.clear();
    const related = featureInputs.filter(input => keys.includes(input.dataset.feature));
    for (const input of related) {
      if (input.checked) continue;
      input.checked = true;
      suggestedFeatures.add(input);
    }
    updateFeatureCount();
    return related.length;
  }

  function applyQuoteShortcut(event) {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const {plan,interest,features = ''} = event.currentTarget.dataset;
    const field = plan ? form.elements.plan : form.elements.service;
    const option = [...field.options].find(candidate => candidate.value === (plan || interest));
    if (!option) return;
    event.preventDefault();
    field.value = option.value;
    const count = plan ? 0 : selectSuggestedFeatures(features.split(' ').filter(Boolean));
    const note = document.getElementById(`${field.id}-selection`);
    const related = count === 1 ? ' También quedó marcada una función.' : count ? ` También quedaron marcadas ${count} funciones.` : '';
    note.hidden = false;
    note.textContent = `Seleccionamos «${option.textContent}».${related} Puedes cambiarlo.`;
    field.setAttribute('aria-describedby',note.id);
    resetPreview();
    const anchor = event.currentTarget.hash;
    if (location.hash !== anchor) history.pushState(null,'',anchor);
    field.focus({preventScroll:true});
    field.closest('.quote-field').scrollIntoView({block:'center',behavior:reduceMotion.matches ? 'instant' : 'smooth'});
  }

  document.querySelectorAll('a[data-interest],a[data-plan]').forEach(link => link.addEventListener('click',applyQuoteShortcut));
  updateFeatureCount();
  window.addEventListener('pageshow',updateFeatureCount);

  function resetPreview() {
    if (!preview.hidden) {
      preview.hidden = true;
      quoteLink.removeAttribute('href');
      feedback.textContent = 'Prepara otro mensaje para incluir tus cambios.';
    }
  }
  form.addEventListener('input',resetPreview);
  form.addEventListener('change',event => {
    const field = event.target;
    if (featureInputs.includes(field)) {
      suggestedFeatures.delete(field);
      updateFeatureCount();
    } else if (field === form.elements.service || field === form.elements.plan) {
      document.getElementById(`${field.id}-selection`).hidden = true;
      field.removeAttribute('aria-describedby');
    }
    resetPreview();
  });
  form.addEventListener('submit',event => {
    event.preventDefault();
    const data = new FormData(form);
    const name = data.get('name').trim();
    const message = data.get('message').trim();
    if (!name || !message) {
      feedback.textContent = 'Escribe tu nombre y un poco sobre tu idea para preparar el mensaje.';
      (name ? form.elements.message : form.elements.name).focus();
      return;
    }
    const features = data.getAll('feature');
    const text = [
      `Hola, equipo de KR. Soy ${name} y me gustaría solicitar una cotización.`,
      `Me interesa: ${data.get('service')}.`,
      `Dónde lo usaré: ${data.get('use')}.`,
      data.get('plan') ? `Prefiero el ${form.elements.plan.selectedOptions[0].textContent.toLowerCase()}.` : '',
      features.length ? `Funciones: ${features.join(', ')}.` : '',
      '', message
    ].filter((line,index,lines) => line || index === lines.length - 2).join('\n');
    document.getElementById('quote-text').textContent = text;
    quoteLink.href = 'https://wa.me/529618578982?text=' + encodeURIComponent(text);
    preview.hidden = false;
    feedback.textContent = 'Tu mensaje está listo para revisar.';
    quoteLink.focus();
  });
  if ('IntersectionObserver' in window && !reduceMotion.matches) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('scroll-enter');
        observer.unobserve(entry.target);
      }
    },{threshold:.12});
    document.querySelectorAll('main .section-heading,.example,.services-intro,.service-list,.process-list>li,.plan,.team-layout,.faq-list,.contact-form').forEach(element => observer.observe(element));
  }
  document.getElementById('year').textContent=String(new Date().getFullYear());
})();
