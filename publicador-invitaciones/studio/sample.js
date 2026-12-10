const quote = document.getElementById('template-quote');
const template = new URLSearchParams(location.search).get('plantilla') || KREvents.templates[0].id;
if (quote && KREvents.templates.some(item => item.id === template)) {
  quote.href = `/crear?plantilla=${encodeURIComponent(template)}`;
}
