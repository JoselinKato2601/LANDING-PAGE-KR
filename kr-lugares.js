(() => {
  'use strict';

  function fields(form) {
    return [form.elements.latitude, form.elements.longitude];
  }

  function includeCoordinates(form, values) {
    const [latitude, longitude] = fields(form);
    if (latitude.value || longitude.value) {
      values.coordinates = { lat: latitude.valueAsNumber, lng: longitude.valueAsNumber };
    }
    delete values.latitude;
    delete values.longitude;
  }

  function connect(form, search) {
    const widget = form.querySelector('[data-place-search]');
    const query = widget.querySelector('[data-place-query]');
    const trigger = widget.querySelector('[data-place-button]');
    const list = widget.querySelector('[data-place-results]');
    const status = widget.querySelector('[data-place-status]');
    const [lat, lng] = fields(form);
    let searchNumber = 0;

    function clear() {
      searchNumber++;
      query.value = '';
      list.replaceChildren();
      status.textContent = '';
      trigger.disabled = false;
    }

    form.addEventListener('input', event => {
      if (event.target !== form.elements.venue && event.target !== form.elements.address) return;
      lat.value = '';
      lng.value = '';
    });
    query.addEventListener('keydown', event => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      if (!trigger.disabled) trigger.click();
    });

    trigger.addEventListener('click', async () => {
      const term = query.value.trim() || [form.elements.venue.value.trim(), form.elements.address.value.trim()].filter(Boolean).join(', ');
      if (term.length < 3) {
        status.textContent = 'Escribe el lugar o la dirección y vuelve a buscar.';
        query.focus();
        return;
      }
      const version = ++searchNumber;
      trigger.disabled = true;
      list.replaceChildren();
      status.textContent = 'Buscando lugares…';
      try {
        const places = await search(term);
        if (version !== searchNumber) return;
        for (const place of places) {
          const item = document.createElement('li');
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'place-option';
          const name = document.createElement('strong');
          name.textContent = place.name;
          const address = document.createElement('span');
          address.textContent = place.address;
          button.append(name, address);
          button.addEventListener('click', () => {
            form.elements.venue.value ||= place.name;
            if (place.address) form.elements.address.value = place.address;
            lat.value = place.lat;
            lng.value = place.lng;
            query.value = place.name;
            list.replaceChildren();
            status.textContent = `Ubicación seleccionada: ${place.name}.`;
            trigger.focus();
            form.dispatchEvent(new Event('input', { bubbles: true }));
          });
          item.append(button);
          list.append(item);
        }
        status.textContent = places.length ? 'Selecciona el lugar correcto.' : 'No se encontraron lugares. Agrega la ciudad o pega las coordenadas.';
      } catch (error) {
        if (version === searchNumber) status.textContent = error.message;
      } finally {
        if (version === searchNumber) trigger.disabled = false;
      }
    });
    return { clear };
  }

  window.KRPlaces = { connect, includeCoordinates };
})();
