(() => {
  'use strict';

  const piano = {id:'37i9dQZF1DX4sWSpwq3LiO', name:'Peaceful Piano'};
  const pop = {id:'3f7g1tECTFLmHq11hA4dtS', name:'Feel-Good Pop Jams'};
  const data = [
    {
      id:'boda', label:'Boda', plural:'Bodas', names:'Elena y Mateo',
      hosts:'Elena y Mateo, junto con las familias Robles y Salgado',
      welcome:'Queremos celebrar el comienzo de esta etapa con las personas que han sido parte de nuestra historia.',
      starts:'2027-06-12T18:00:00-06:00', duration:360,
      locations:[
        {name:'Ceremonia · Jardín del Bosque', address:'Bosque de Chapultepec, primera sección, Ciudad de México', access:'Punto de encuentro en el acceso principal. Llega 20 minutos antes para tomar tu lugar.', lat:19.42048, lng:-99.18193},
        {name:'Recepción · Salón del Lago', address:'Segunda sección de Chapultepec, Ciudad de México', access:'Salida hacia la recepción a las 19:15. Habrá un punto de llegada junto al acceso del salón.', lat:19.41363, lng:-99.19785}
      ],
      schedule:[['18:00','Ceremonia','Encuéntranos en el jardín.'],['19:30','Recepción','Coctel de bienvenida en el salón.'],['20:30','Cena','Tendremos mesas asignadas.'],['22:00','Primer baile','Después abrimos la pista.']],
      dress:['Formal de noche','Traje, vestido largo o conjunto formal. Para el jardín, considera calzado cómodo.'],
      gifts:['El mejor regalo es que nos acompañes. Si quieres apoyarnos, habrá una caja de sobres junto al libro de firmas.','Aportación para nuestra luna de miel'],
      playlist:piano,
      designs:[
        {id:'boda-hacienda', name:'Hacienda de olivos', style:'Retrato en arco · Verde olivo', alt:'Arco de hacienda enmarcado con flores blancas y olivos', colors:['#f8f5e9','#30382a','#4c623b','#e7ebd9','#243021']},
        {id:'boda-luna', name:'Luna de plata', style:'Portada panorámica · Azul de noche', alt:'Cena de boda en terraza con velas y luz azul', colors:['#121923','#eceef8','#d1ddff','#222e43','#242f4c']}
      ]
    },
    {
      id:'cumple', label:'Cumpleaños', plural:'Cumpleaños', names:'Carmen cumple 30',
      hosts:'Carmen Mendoza y sus amigos',
      welcome:'Habrá pastel, buena música y tiempo para ponernos al día. Ven a brindar conmigo por mis 30.',
      starts:'2027-05-22T19:00:00-06:00', duration:300,
      locations:[{name:'Terraza Mandarina',address:'Zona Parque México, colonia Hipódromo, Ciudad de México',access:'Entrada por la terraza del lado del parque. El punto de encuentro está marcado en el mapa.',lat:19.41096,lng:-99.16958}],
      schedule:[['19:00','Llegada','Bebida de bienvenida.'],['20:00','Cena informal','Habrá opciones vegetarianas.'],['21:00','Pastel','Nos reuniremos para la foto y las velas.'],['21:30','Música','Comparte tu canción favorita.']],
      dress:['Casual de fiesta','Usa algo con lo que puedas bailar. Un toque naranja es bienvenido.'],
      gifts:['Con verte me basta. Si quieres traer algo, deja una nota con un recuerdo que quieras que conserve.','Tarjeta con un recuerdo'],
      playlist:pop,
      designs:[
        {id:'cumple-mandarina',name:'Fiesta mandarina',style:'Cartel festivo · Papaya',alt:'Pastel de cumpleaños con velas y detalles mandarina',colors:['#fff5e8','#492919','#9d4023','#fce3ca','#5b2e20']},
        {id:'cumple-disco',name:'Disco azul',style:'Boleto de entrada · Índigo',alt:'Mesa de cumpleaños con bola disco y globos azules',colors:['#181338','#f6efff','#e6d7ff','#2b2355','#232344']}
      ]
    },
    {
      id:'xv', label:'XV años', plural:'XV años', names:'Valentina',
      hosts:'Valentina Ruiz y sus papás, Verónica y Adrián',
      welcome:'Me hace mucha ilusión compartir mis quince años con las personas que me han visto crecer.',
      starts:'2027-07-17T18:30:00-06:00', duration:330,
      locations:[{name:'Salón Jacaranda',address:'Zona Alameda Central, Centro Histórico, Ciudad de México',access:'Recepción en la entrada principal. Confirma el nombre de tu mesa con el equipo al llegar.',lat:19.43597,lng:-99.14442}],
      schedule:[['18:30','Recepción','Busca tu mesa y pasa al espacio de fotos.'],['19:30','Entrada y vals','Te esperamos cerca de la pista.'],['20:15','Cena','Servicio a la mesa.'],['21:30','Baile','Abrimos la pista para todos.']],
      dress:['Formal','El lila y el frambuesa se reservan para los detalles de la quinceañera.'],
      gifts:['Si quieres traer un detalle, habrá una mesa de regalos y un buzón para cartas.','Un libro favorito con dedicatoria'],
      playlist:pop,
      designs:[
        {id:'xv-jacaranda',name:'Luz de jacaranda',style:'Retrato escultórico · Lila',alt:'Recepción de quinceaños con lámpara y flores lilas',colors:['#f9f5fc','#392b48','#69447f','#eee1f4','#30203f']},
        {id:'xv-frambuesa',name:'Noche frambuesa',style:'Cartel tipográfico · Frambuesa',alt:'Mesa de quinceaños con ranúnculos, listones y satén carmesí',colors:['#451c2b','#fff1ee','#ffd9dd','#622639','#4a2433']}
      ]
    },
    {
      id:'baby', label:'Baby shower', plural:'Baby showers', names:'Bienvenida, Emilia',
      hosts:'Daniela y Luis, con la familia Morales',
      welcome:'Ya falta poco para conocer a Emilia. Acompáñanos a celebrarla con un desayuno entre familia y amigos.',
      starts:'2027-04-25T11:00:00-06:00', duration:180,
      locations:[{name:'Patio Girasol',address:'Zona Jardín Centenario, Coyoacán, Ciudad de México',access:'Llegada por el lado del jardín. El brunch es en planta baja.',lat:19.34962,lng:-99.16209}],
      schedule:[['11:00','Bienvenida','Café y aguas frescas.'],['11:30','Brunch','Mesa al centro para servirte.'],['12:30','Juegos y deseos','Trae un mensaje para Emilia.'],['13:30','Foto de familia','Nos reunimos en el patio.']],
      dress:['Casual de día','Ropa cómoda en tonos claros. La mayor parte del encuentro será al aire libre.'],
      gifts:['Tu compañía es suficiente. Si te nace traer un detalle, estos artículos nos ayudarían a preparar su llegada.','Pañales talla 2, toallitas sin fragancia o un cuento'],
      playlist:piano,
      designs:[
        {id:'baby-girasol',name:'Brunch de girasoles',style:'Postal impresa · Amarillo mantequilla',alt:'Mesa de baby shower con flores amarillas y detalles de algodón',colors:['#fffae7','#392f1c','#7c581e','#f5e9ba','#493b1e']},
        {id:'baby-nube',name:'Una nube azul',style:'Retrato circular · Azul cielo',alt:'Botitas de bebé junto a flores claras y globos en tonos azules',colors:['#f1f8fc','#22394d','#39617e','#dfeef6','#294557']}
      ]
    },
    {
      id:'graduacion', label:'Graduación', plural:'Graduaciones', names:'Mateo se gradúa',
      hosts:'Mateo Navarro y su familia',
      welcome:'Después de tanto trabajo, por fin llegó el día. Me encantará compartir este logro contigo.',
      starts:'2027-07-03T17:00:00-06:00', duration:330,
      locations:[{name:'Aula Magna · Encuentro de graduación',address:'Zona Biblioteca Central, Ciudad Universitaria, Ciudad de México',access:'Punto de encuentro cerca de la explanada. Llega con anticipación para encontrar tu asiento.',lat:19.33202,lng:-99.18765}],
      schedule:[['17:00','Acceso','Recepción de invitados.'],['17:30','Ceremonia','Entrega de reconocimientos.'],['19:00','Fotos de generación','Encuentro en la explanada.'],['20:00','Brindis','Cerraremos con un brindis en familia.']],
      dress:['Semiformal','Traje o conjunto semiformal y calzado cómodo para caminar por la explanada.'],
      gifts:['Gracias por acompañarme en este logro. Si quieres dejar un detalle, habrá un espacio para mensajes al final de la ceremonia.','Mensaje para la siguiente etapa'],
      playlist:pop,
      designs:[
        {id:'graduacion-aula',name:'Aula dorada',style:'Formato de diploma · Crema y dorado',alt:'Birrete negro y diploma sobre piedra clara',colors:['#fbf6e9','#302a21','#745327','#eee2c8','#382e22']},
        {id:'graduacion-media-noche',name:'Después del aplauso',style:'Programa de gala · Violeta',alt:'Birrete con borla violeta y luces de un banquete nocturno',colors:['#201b35','#f5eeff','#e4d0ff','#322347','#262341']}
      ]
    },
    {
      id:'bautizo', label:'Bautizo', plural:'Bautizos', names:'Bautizo de Sofía',
      hosts:'Laura y Andrés, papás de Sofía, con sus padrinos Ana y Diego',
      welcome:'Nos dará alegría compartir este momento de la vida de Sofía y reunirnos con nuestra familia.',
      starts:'2027-05-16T12:00:00-06:00', duration:240,
      locations:[
        {name:'Ceremonia · Capilla de San Ángel',address:'Zona Jardín del Arte, San Ángel, Ciudad de México',access:'Llegada por la plaza. Nos reuniremos cinco minutos antes de entrar.',lat:19.34591,lng:-99.19171},
        {name:'Comida · Patio de los Azulejos',address:'Zona Plaza del Carmen, San Ángel, Ciudad de México',access:'Después de la ceremonia, acompáñanos al patio para la comida familiar.',lat:19.34658,lng:-99.18998}
      ],
      schedule:[['12:00','Ceremonia','Nos reunimos en la capilla.'],['13:00','Fotos familiares','En el patio de recepción.'],['13:30','Comida','Tendremos un lugar reservado para ti.'],['15:30','Postre','Última foto y despedida.']],
      dress:['Formal de día','Te sugerimos prendas claras y un conjunto cómodo para la ceremonia.'],
      gifts:['Tu presencia es el mejor detalle. Si quieres, puedes escribirle un mensaje a Sofía para que lo lea cuando crezca.','Carta para Sofía'],
      playlist:piano,
      designs:[
        {id:'bautizo-marfil',name:'Luz de marfil',style:'Foto en arco · Marfil',alt:'Vela de bautizo, flores blancas y tela bordada',colors:['#fbf8ee','#3a3428','#6b614a','#ece7d8','#3b352b']},
        {id:'bautizo-azul',name:'Cielo sereno',style:'Álbum de fotos · Azul suave',alt:'Vela clara y flores azul pálido junto a una ventana iluminada',colors:['#f2f7fb','#263746','#46647c','#ddeaf3','#2b4053']}
      ]
    },
    {
      id:'aniversario', label:'Aniversario', plural:'Aniversarios', names:'Lucía y Raúl',
      hosts:'Lucía y Raúl, con sus hijos Paula y Andrés',
      welcome:'Cumplimos 25 años juntos y queremos brindar con quienes han compartido el camino.',
      starts:'2027-09-04T19:00:00-06:00', duration:270,
      locations:[{name:'Casa de las Rosas',address:'Zona Parque Lincoln, Polanco, Ciudad de México',access:'Mesa reservada en el salón principal. Anuncia que vienes al aniversario al llegar.',lat:19.43018,lng:-99.19627}],
      schedule:[['19:00','Bienvenida','Recibimiento en el salón.'],['19:45','Brindis','Compartiremos unas palabras.'],['20:00','Cena','Servicio en cuatro tiempos.'],['22:00','Música y recuerdos','Fotos y canciones que nos acompañaron en estos años.']],
      dress:['Coctel','Vestido, traje o conjunto de coctel. Habrá espacio para bailar.'],
      gifts:['Acompáñanos con una anécdota o una foto. Juntaremos todos los recuerdos en un álbum.','Una foto o un recuerdo por escrito'],
      playlist:piano,
      designs:[
        {id:'aniversario-rosas',name:'Rosas y vino',style:'Retrato en disco · Vino',alt:'Dos lugares en una cena a la luz de las velas con rosas',colors:['#321b22','#ffefec','#ffd6cf','#542732','#402530']},
        {id:'aniversario-patio',name:'Una tarde juntos',style:'Diario ilustrado · Oliva',alt:'Cena de aniversario en un patio con flores al atardecer',colors:['#fbf5e7','#3c3827','#6a6337','#eeead0','#443c28']}
      ]
    },
    {
      id:'otro', label:'Otro evento', plural:'Otros eventos', names:'Estudio Nube',
      hosts:'Camila y el equipo de Estudio Nube',
      welcome:'Abrimos las puertas de nuestro estudio. Ven a conocer el espacio y lo que estamos preparando.',
      starts:'2027-03-20T17:30:00-06:00', duration:240,
      locations:[{name:'Estudio Nube · Sala de proyectos',address:'Zona Plaza Río de Janeiro, colonia Roma Norte, Ciudad de México',access:'Punto de encuentro en la entrada de la galería. Habrá recorridos en grupos pequeños.',lat:19.42117,lng:-99.15983}],
      schedule:[['17:30','Puertas abiertas','Recorrido libre por la sala.'],['18:15','Inauguración','Corte de listón y palabras de bienvenida.'],['18:45','Muestra de proyectos','Conoce el trabajo del estudio.'],['19:30','Coctel','Conversación con el equipo y los invitados.']],
      dress:['Casual arreglado','Te recomendamos calzado cómodo para recorrer la galería.'],
      gifts:['Si quieres dejar un detalle, tendremos un cuaderno para mensajes y sugerencias.','Mensaje de inauguración'],
      playlist:pop,
      designs:[
        {id:'otros-estudio',name:'Puertas abiertas',style:'Cartel de galería · Verde estudio',alt:'Galería clara con listón verde y sombras de plantas',colors:['#f5f5eb','#27362a','#38664d','#e1ebdc','#264233']},
        {id:'otros-familia',name:'Domingo en familia',style:'Invitación de picnic · Mostaza',alt:'Mesa de picnic con gingham verde, limones y margaritas',colors:['#fff8e6','#3f3823','#705821','#f3e6b7','#453d24'],
          eventOverrides:{
            names:'Familia Reyes', hosts:'Las familias Reyes y Aguilar',
            welcome:'Hace tiempo que no coincidimos todos. Trae algo para compartir y pasemos el domingo en el jardín.',
            starts:'2027-03-21T13:00:00-06:00', duration:240,
            locations:[{name:'Jardín del Encuentro',address:'Zona Parque Hundido, colonia Extremadura Insurgentes, Ciudad de México',access:'Punto de encuentro cerca del reloj floral. Lleva una manta si prefieres sentarte en el pasto.',lat:19.37317,lng:-99.17792}],
            schedule:[['13:00','Bienvenida','Espera al grupo junto al punto de encuentro.'],['14:00','Comida compartida','Pon tu platillo en la mesa al centro.'],['15:30','Juegos','Actividades al aire libre.'],['16:30','Foto de familia','Nos vemos junto a la mesa principal.']],
            dress:['Casual al aire libre','Ropa cómoda, suéter ligero y protección para el sol.'],
            gifts:['Puedes traer un platillo para compartir o pasar directamente a disfrutar el día.','Algo para la mesa familiar']
          }}
      ]
    }
  ];

  // Cada evento puede definir albumUrl, giftLinks y replyUrl con los enlaces que comparta el anfitrión.
  const artDirection = {
    'boda-hacienda': ['arch','ribbon','hvem','E & M'],
    'boda-luna': ['cinema','timecode','hvme','E / M'],
    'cumple-mandarina': ['sunburst','orbit','hemv','30'],
    'cumple-disco': ['ticket','stencil','ehmv','30'],
    'xv-jacaranda': ['duet','pearls','hvem','XV'],
    'xv-frambuesa': ['poster','stack','ehvm','15'],
    'baby-girasol': ['postcard','ribbon','hvme','E'],
    'baby-nube': ['orbit','orbit','hmve','E'],
    'graduacion-aula': ['diploma','ribbon','ehvm','2027'],
    'graduacion-media-noche': ['program','timecode','evhm','27'],
    'bautizo-marfil': ['chapel','pearls','hvem','S'],
    'bautizo-azul': ['album','stack','hmve','S'],
    'aniversario-rosas': ['vinyl','orbit','hmev','25'],
    'aniversario-patio': ['journal','ribbon','hvem','XXV'],
    'otros-estudio': ['gallery','stencil','evhm','N'],
    'otros-familia': ['picnic','pearls','vhem','R']
  };
  const templates = data.flatMap(({designs,...base}) => designs.map(design => ({
    ...design,
    event:{...base,...design.eventOverrides},
    art:artDirection[design.id],
    image:`assets/eventos/${design.id}.webp`,
    gallery:designs.map(photo=>({src:`assets/eventos/${photo.id}.webp`,alt:photo.alt})),
    clip:`assets/eventos/${base.id}.mp4`
  })));
  globalThis.KREvents = {categories:data.map(({id,plural})=>({id,plural})),templates};
})();
