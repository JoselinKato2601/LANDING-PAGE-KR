
export const sectionStyles = {
  cover:{label:'Portada · cómo se verá al abrir', options:[
    ['arch','Arco de hacienda'],['poster','Póster de fiesta'],['postcard','Postal'],['gallery','Marco de galería'],['cinema','Fotograma'],['journal','Página editorial']
  ]},
  date:{label:'Fecha y hora · cómo quieres destacarlas', options:[
    ['simple','En una sola línea'],['stamp','Sello con el día grande'],['split','Día, mes y hora separados']
  ]},
  welcome:{label:'Bienvenida · tu mensaje para los invitados', options:[
    ['letter','Carta centrada'],['columns','Mensaje a un lado y cuenta regresiva al otro']
  ]},
  location:{label:'Ubicación · dónde se verá el mapa', options:[
    ['stack','Dirección arriba, mapa abajo'],['split','Dirección y mapa uno al lado del otro']
  ]},
  details:{label:'Itinerario · cómo presentar el programa', options:[
    ['timeline','Línea de tiempo'],['program','Programa por renglones']
  ]},
  links:{label:'Regalos y asistencia · cómo acomodar los botones', options:[
    ['stack','Secciones una debajo de otra'],['split','Dos columnas en computadora']
  ]}
};
export const galleryStyles = [['slider','Carrusel a pantalla ancha'],['grid','Mosaico de fotos'],['album','Álbum de una foto por fila']];
export const defaultSections = Object.fromEntries(Object.entries(sectionStyles).map(([key,value])=>[key,value.options[0][0]]));

export function customSections(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const choices={};
  for (const [key,group] of Object.entries(sectionStyles)) {
    const option=value[key]??defaultSections[key];
    if (!group.options.some(([id])=>id===option)) return null;
    choices[key]=option;
  }
  return choices;
}

