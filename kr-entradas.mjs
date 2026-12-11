
export const entryCatalog = [
  { id:'envelope', name:'Sobre de seda', description:'Un lazo se desata y la tarjeta sale del sobre.' },
  { id:'curtain', name:'Telón de terciopelo', description:'El escenario se abre con dos cortinas de pliegues.' },
  { id:'photo', name:'Fotografía revelada', description:'La portada se revela dentro de un marco de papel.' },
  { id:'vellum', name:'Papel vegetal', description:'Las hojas translúcidas se separan y dejan ver el monograma.' },
  { id:'origami', name:'Plegado origami', description:'Cuatro esquinas de papel se despliegan hacia fuera.' },
  { id:'arch', name:'Puertas art déco', description:'Dos hojas metálicas se abren bajo un arco ornamental.' },
  { id:'petals', name:'Flor en apertura', description:'Pétalos de papel se abren del centro hacia el borde.' },
  { id:'cinema', name:'Rollo de película', description:'Una tira perforada avanza hasta el fotograma de portada.' },
  { id:'foil', name:'Estampa metalizada', description:'Un destello diagonal recorre una lámina grabada.' },
  { id:'letterpress', name:'Sello en relieve', description:'Un sello marca la tarjeta y los dos papeles se deslizan.' },
  { id:'vinyl', name:'Vinilo de colección', description:'El disco sale de su funda y gira al descubrir la portada.' },
  { id:'none', name:'Sin animación', description:'La invitación aparece de inmediato.' }
];

const recommendations = {
  arch:'envelope', cinema:'arch', sunburst:'petals', ticket:'letterpress', duet:'vellum',
  poster:'origami', postcard:'photo', orbit:'vellum', diploma:'foil', program:'cinema',
  chapel:'envelope', album:'photo', vinyl:'vinyl', journal:'letterpress', gallery:'foil', picnic:'petals'
};
export const recommendedEntry = composition => recommendations[composition] || 'envelope';

const entities = {'&':'&amp;', '"':'&quot;', "'":'&#39;', '<':'&lt;', '>':'&gt;'};
const escape = value => String(value ?? '').replace(/[&"'<>]/g, char => entities[char]);
const validColor = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
const safeImage = value => typeof value === 'string' && (
  /^\/?(?:assets|archivos|archivos-compra)\/[a-z0-9/_\-.]+$/i.test(value) ||
  /^https:\/\/[^\s]+$/i.test(value) ||
  /^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(value)
) ? value : '';

export function parseEntry(value) {
  if (value == null || typeof value !== 'object' || !entryCatalog.some(item => item.id === value.id) ||
      !Array.isArray(value.colors) || value.colors.length !== 2 || !value.colors.every(validColor)) return null;
  const mark=value.mark==null?'':value.mark;
  const portrait=value.portrait==null?'':value.portrait;
  if (typeof mark!=='string'||mark.length>55||typeof portrait!=='string'||portrait.length>105000||
      (portrait&&!/^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(portrait))) return null;
  return { id:value.id, colors:value.colors, ...(mark.trim()?{mark:mark.trim()}:{}), ...(portrait?{portrait}:{}) };
}

const art = {
  envelope:({letter})=>'<div class="km-envelope"><div class="km-letter">'+letter+'</div><i class="km-fold"></i><i class="km-flap"></i><div class="km-ribbon"><i></i><i></i><b></b></div></div>',
  curtain:({letter})=>'<div class="km-theater">'+letter+'</div><i class="km-drape"></i><i class="km-drape"></i><i class="km-valance"></i>',
  photo:({letter,image})=>'<div class="km-print">'+image+'<i class="km-darkroom"></i>'+letter+'</div><i class="km-print-tab"></i>',
  vellum:({letter})=>'<div class="km-vellum-card">'+letter+'</div><i class="km-sheet"></i><i class="km-sheet"></i>',
  origami:({letter})=>'<div class="km-origami">'+letter+'<i></i><i></i><i></i><i></i></div>',
  arch:({letter})=>'<div class="km-arch">'+letter+'<i></i><i></i><b></b></div>',
  petals:({letter})=>'<div class="km-flower">'+Array.from({length:8},(_,i)=>'<i style="--petal:'+i+'"></i>').join('')+letter+'</div>',
  cinema:({letter,image})=>'<div class="km-film"><i></i><div>'+image+letter+'</div><i></i></div>',
  foil:({letter})=>'<div class="km-foil">'+letter+'<i></i></div><b class="km-foil-ray"></b>',
  letterpress:({letter})=>'<i class="km-press-under"></i><div class="km-press">'+letter+'</div><div class="km-stamp"><i></i></div>',
  vinyl:({letter,image})=>'<div class="km-vinyl"><div class="km-sleeve">'+image+letter+'</div><i class="km-record"></i></div>',
  none:({letter})=>'<div class="km-direct">'+letter+'</div>'
};

export function renderEntry(id, { colors = [], mark = 'KR', image = '', portrait = '', thumbnail = false } = {}) {
  if (!Object.hasOwn(art,id) || (id === 'none' && !thumbnail)) return '';
  const [main,trim] = [validColor(colors[0])?colors[0]:'#482d3f',validColor(colors[1])?colors[1]:'#d5ab88'];
  const source = !thumbnail && safeImage(image);
  const content = art[id]({
    letter:'<span class="km-mark'+(portrait?' km-mark-picture':mark.length>4?' km-mark-caption':'')+'">'+
      (!thumbnail&&portrait&&safeImage(portrait)?'<img src="'+escape(portrait)+'" alt="">':escape(mark||'KR'))+'</span>',
    image:source ? '<img class="km-photo" src="'+escape(source)+'" alt="" decoding="async">' : ''
  });
  return '<div class="kr-motion'+(thumbnail?' kr-motion-thumb':' kr-motion-play')+'" data-kr-motion="'+id+
    '" aria-hidden="true" style="--km-main:'+main+';--km-trim:'+trim+'"><div class="km-scene">'+content+'</div></div>';
}

