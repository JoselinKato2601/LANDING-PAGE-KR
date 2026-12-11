const mirror=points=>points.map(([x,y])=>[500-x,y]);
const shape=(fill,points,fold)=>({fill,points,fold});
const wing=[[188,102],[135,57],[72,40],[35,54],[31,92],[58,136],[84,156],[59,187],[61,220],[114,260],[188,245]];
const wingDetails=[
  ['#ede4fb',[[188,102],[135,57],[72,40],[97,102],[139,128]]],
  ['#a182c3',[[72,40],[35,54],[31,92],[58,136],[97,102]]],
  ['#79539f',[[58,136],[84,156],[140,172],[139,128],[97,102]]],
  ['#e7b0c4',[[84,156],[59,187],[61,220],[114,260],[119,205],[140,172]]],
  ['#bd83ac',[[119,205],[114,260],[188,245],[168,197],[140,172]]],
  ['#9c77bc',[[188,102],[139,128],[140,172],[168,197],[188,245]]],
  ['#f5d8ec',[[72,63],[84,71],[89,88],[75,82]]],
  ['#efd7ea',[[69,119],[88,106],[106,115],[86,127]]],
  ['#f8deea',[[82,188],[103,185],[103,202],[92,211]]]
];

const foxHead=[[134,100],[194,91],[250,96],[306,91],[366,100],[341,158],[304,180],[314,207],[363,209],[394,182],[423,191],[390,252],[319,264],[287,285],[213,285],[181,264],[181,221],[196,180],[159,158]];
const foxEar=[[134,100],[121,31],[194,91]];
const petalOutline=[];
const petalLayers=[];
const petalFolds=[];
const rose=['#d07495','#e5a1b5','#dfa0b5','#bd5d84','#a94770','#ba5a81','#d47b9b','#e7a7ba'];
const roseLight=['#edbccb','#f0c5d3','#f4d4de','#e7a9bc','#d983a3','#e99eb5','#f0bdce','#f7dce5'];
const polar=(rad,angle)=>[250+Math.sin(angle)*rad,160-Math.cos(angle)*rad];
for(let i=0;i<8;i++){
  const angle=i*Math.PI/4;
  const left=polar(78,angle-Math.PI/8),right=polar(78,angle+Math.PI/8);
  const depth=[117,134,148,133,116,133,148,134][i];
  const a=polar(depth*.86,angle-.18),tip=polar(depth,angle),b=polar(depth*.86,angle+.18);
  const crease=[left,right];
  petalOutline.push(left,a,tip,b);
  petalLayers.push(shape(rose[i],[left,a,tip,b,right],crease),shape(roseLight[i],[left,a,tip,polar(94,angle),right],crease));
  petalFolds.push(crease);
}

const artwork={
  mariposa:{
    name:'Mariposa',level:'Fácil',tone:'#77518e',
    description:'Alas lila y rosa con volumen, pensadas para bodas, XV años y mesas de jardín.',
    steps:['Recorta el borde de la mariposa y la base por separado.','Dobla ambas alas un poco hacia atrás por las líneas 1 y 2. Deja recto el cuerpo que lleva el QR.','Acomoda las dos alas con inclinaciones parecidas.'],
    outline:[...wing,[204,272],[296,272],...mirror([...wing].reverse()),[279,126],[269,113],[257,119],[250,111],[243,119],[231,113],[221,126]],
    folds:[[wing[0],wing.at(-1)],[mirror(wing)[0],mirror(wing).at(-1)]],
    layers:[shape('#6e487e',[[188,102],[221,126],[231,113],[243,119],[250,111],[257,119],[269,113],[279,126],[312,102],[312,245],[296,272],[204,272],[188,245]]),
      shape('#b694ce',wing,[wing[0],wing.at(-1)]),
      ...wingDetails.map(([color,p])=>shape(color,p,[wing[0],wing.at(-1)])),
      shape('#b694ce',mirror(wing),[mirror(wing)[0],mirror(wing).at(-1)]),
      ...wingDetails.map(([color,p])=>shape(color,mirror(p),[mirror(wing)[0],mirror(wing).at(-1)]))],
    qr:{x:204,y:146,size:92},label:{x:250,y:254,color:'#fff4fb',width:102}
  },
  zorro:{
    name:'Zorro',level:'Intermedio',tone:'#9a452f',
    description:'Un zorro de papel en terracota con orejas levantadas y un QR en el pecho.',
    steps:['Recorta el zorro y su base. Señala los dobleces 1 y 2 en la raíz de las orejas.','Inclina las dos orejas hacia atrás. Levanta la cola un poco por el doblez 3.','Deja el pecho plano con el QR de frente.'],
    outline:[[134,100],[121,31],[194,91],...foxHead.slice(2,4),[379,31],[366,100],...foxHead.slice(5)],
    folds:[[[134,100],[194,91]],[[366,100],[306,91]],[[314,207],[319,264]]],
    layers:[shape('#b95b39',foxHead),
      shape('#d1754c',foxEar,[[134,100],[194,91]]),shape('#f2ab8f',[[140,92],[131,45],[181,89]],[[134,100],[194,91]]),
      shape('#d1754c',mirror(foxEar),[[366,100],[306,91]]),shape('#f2ab8f',mirror([[140,92],[131,45],[181,89]]),[[366,100],[306,91]]),
      shape('#d98359',[[134,100],[194,91],[250,96],[306,91],[366,100],[341,158],[304,180],[196,180],[159,158]]),
      shape('#f8e4ce',[[159,134],[212,147],[250,168],[196,181],[159,158]]),
      shape('#f8e4ce',mirror([[159,134],[212,147],[250,168],[196,181],[159,158]])),
      shape('#54302a',[[183,125],[202,121],[210,126],[194,131]]),shape('#54302a',mirror([[183,125],[202,121],[210,126],[194,131]])),
      shape('#54302a',[[238,155],[262,155],[250,169]]),
      shape('#f7e6d2',[[195,184],[250,170],[306,184],[314,207],[319,264],[287,285],[213,285],[181,264],[181,221]]),
      shape('#d47b53',[[314,207],[363,209],[394,182],[423,191],[390,252],[319,264]],[[314,207],[319,264]]),
      shape('#f5ddc2',[[363,209],[394,182],[423,191],[390,252],[380,226]],[[314,207],[319,264]])],
    qr:{x:208,y:177,size:84},label:{x:250,y:274,color:'#71372c',width:108}
  },
  loto:{
    name:'Flor de loto',level:'Elaborado',tone:'#a94873',
    description:'Ocho pétalos en capas de rosa. El centro queda plano para escanear el QR.',
    steps:['Recorta el contorno de la flor y la base.','Dobla suavemente hacia delante cada pétalo por su línea punteada. Trabaja en pares opuestos.','Deja abierto el centro de la flor con el QR a la vista.'],
    outline:petalOutline,folds:petalFolds,
    layers:[shape('#f3d0dd',petalFolds.map(pair=>pair[0])),...petalLayers,
      shape('#f9e4e9',[[224,91],[276,91],[319,133],[319,187],[276,228],[224,228],[181,187],[181,133]])],
    qr:{x:205,y:110,size:90},label:{x:250,y:215,color:'#813954',width:105}
  }
};
export const paperFigures=artwork;
export const baseSteps=[
  'Dobla la base por sus tres líneas y cierra el triángulo con cinta en la pestaña.',
  'Deja la cara «Mesa» apoyada y pega la cara «Figura» detrás de la pieza.'
];
export function tilt(point,crease,amount=.79) {
  if(!crease)return point;
  const [[ax,ay],[bx,by]]=crease, [x,y]=point;
  const dx=bx-ax,dy=by-ay,dist=dx*dx+dy*dy;
  const along=((x-ax)*dx+(y-ay)*dy)/dist;
  const hx=ax+along*dx,hy=ay+along*dy;
  return [hx+(x-hx)*amount,hy+(y-hy)*amount];
}
