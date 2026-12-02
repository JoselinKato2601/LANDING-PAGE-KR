(() => {
  'use strict';

  const form = document.getElementById('invitation-form');
  const status = document.getElementById('invitation-status');
  const preview = document.getElementById('invitation-preview');
  const message = document.getElementById('invitation-message');
  const whatsapp = document.getElementById('invitation-whatsapp');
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
