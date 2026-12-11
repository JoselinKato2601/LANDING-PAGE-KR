const mirror=points=>points.map(([x,y])=>[-x,y]);
const paint=(fill,points,map=p=>p)=>({fill,points,map});
const reflect=(p,a,b)=>{
  const [x,y]=p,[u,v]=a;
  const dx=b[0]-u,dy=b[1]-v,t=((x-u)*dx+(y-v)*dy)/(dx*dx+dy*dy);
  return [2*(u+t*dx)-x,2*(v+t*dy)-y];
};
const flipTop=([x,y])=>[x,2-y];
const diamond=([x,y])=>[(x+y)/2,(y-x)/2];
const bottom=[0,2];
const point=[0,1.25];
const side='Dobla la franja superior hacia atrás por la línea 1. La parte que queda mide lo mismo de ancho y de alto.';
export const foldSetup=side;
export const paperNames={zorro:'Zorro',corazon:'Corazón',pez:'Pez'};
export const oldFigures={mariposa:'corazon',loto:'pez',caballete:'corazon',prisma:'zorro',acordeon:'pez'};

function animal(fish) {
  const a=fish?.67:.60,right=[a,1],left=[-a,1],origin=[1,1];
  const ear=reflect(origin,right,bottom);
  const sideToSheet=(p,hinge)=>flipTop(reflect(p,hinge,bottom));
  const transform=fish?([x,y])=>[2-y,1+x]:p=>p;
  const invert=fish?([x,y])=>[y-1,2-x]:p=>p;
  const tone=fish?'#397e7b':'#c36e4b',light=fish?'#cae2d4':'#f6dbc2',dark=fish?'#21494f':'#55332f';
  const nose=fish?1.9:2;
  const face=fish?[left,right,[.06,nose],[-.06,nose]]:[left,right,bottom];
  const shade=[[.02,1.03],right,fish?[.06,nose]:bottom,[.03,1.63]];
  const flap=[right,ear,bottom];
  const tip=[[right[0]-.05,1.004],[(ear[0]+right[0])/2,ear[1]+.10],[ear[0]+.025,ear[1]+.065]];
  const layers=[
    paint(fish?'#81a8a1':'#d59a7b',flap,p=>sideToSheet(p,right)),
    paint(fish?'#81a8a1':'#d59a7b',mirror(flap),p=>sideToSheet(p,left)),
    paint(light,tip,p=>sideToSheet(p,right)),paint(light,mirror(tip),p=>sideToSheet(p,left)),
    paint(tone,face),paint(fish?'#5ca09a':'#d88960',shade)
  ];
  if(fish){
    layers.push(paint(light,[[-.38,1.08],[-.28,1.07],[-.08,1.69],[-.115,1.81],[-.19,1.57]]),
      paint(dark,[[-.03,1.69],[.017,1.718],[.045,1.68],[.012,1.646]]),
      paint('#e3eee3',[[-.014,1.68],[.005,1.69],[.02,1.67]]));
  }else{
    const cheek=[[.39,1.36],[.185,1.57],[.025,1.77],[0,1.91],[.20,1.68]];
    const eye=[[.235,1.164],[.369,1.147],[.344,1.199],[.259,1.206]];
    layers.push(paint(light,cheek),paint(light,mirror(cheek)),paint(dark,eye),paint(dark,mirror(eye)),
      paint(dark,[[-.069,1.85],[.069,1.85],[0,1.955]]));
  }
  const plotted=layers.map(layer=>({...layer,points:layer.points.map(transform),map:p=>diamond(layer.map(invert(p)))}));
  return {
    name:fish?'Pez':'Zorro',level:fish?'Intermedio':'Fácil',tone,
    description:fish?'Aletas abiertas y una cara plana para escanear desde la mesa.':'Orejas levantadas y el QR integrado en la cara.',
    steps:[
      'Gira el cuadrado como un rombo. Deja el lado impreso hacia ti y la marca de orientación arriba.',
      'Lleva la punta de arriba hacia atrás por la línea 2. Te quedará un triángulo con una punta hacia abajo.',
      'Lleva las esquinas izquierda y derecha hacia atrás por las líneas 3 y 4. Las puntas saldrán por arriba.',
      ...(fish?['Mete la punta de abajo hacia atrás por la línea 5 y gira la pieza hasta que esa punta mire a la izquierda.']:[])
    ],
    folds:[{a:[-1,1],b:[1,1]},{a:left,b:bottom},{a:right,b:bottom},...(fish?[{a:[-.10,1.90],b:[.10,1.90]}]:[])],
    layers:plotted,
    qr:fish?{x:.47,y:.835,size:.33,map:p=>diamond(invert(p))}:{x:-.16,y:1.25,size:.32,map:diamond},
    label:fish?{x:.64,y:1.205,width:.48,color:'#f4fff7',map:p=>diamond(invert(p))}:{x:0,y:1.638,width:.33,color:'#fff4e9',map:diamond},
    bounds:fish?{x:0,y:.29,w:1.35,h:1.41}:{x:-.62,y:.58,w:1.24,h:1.47},
    stepsView:fish?'Gira el pez con la nariz hacia la izquierda.':'Las orejas salen por detrás del borde superior.'
  };
}

const edge=[.625,.625];
const rightMap=p=>reflect(p,point,edge);
const flipSide=([x,y])=>[-x,y];
const leftMap=p=>flipSide(rightMap(flipSide(p)));
const heartToSheet=p=>diamond(flipSide(p));
const leftFace=[point,[-.625,.625],[-.25,.25],[0,.5]];
const rightFace=mirror(leftFace);
const heartLayers=[
  paint('#ae4c66',leftFace,leftMap),paint('#c66079',rightFace,rightMap),
  paint('#d78699',[[.25,.25],[.48,.493],[.38,.53],[.12,.39]],rightMap),
  paint('#d6889b',mirror([[.25,.25],[.48,.493],[.38,.53],[.12,.39]]),leftMap),
  paint('#e6a5b1',[[-.44,.59],[-.27,.52],[-.17,.64],[-.22,.86]],leftMap)
].map(layer=>({...layer,map:p=>heartToSheet(layer.map(p))}));

export const paperFigures={
  zorro:animal(false),
  corazon:{
    name:'Corazón',level:'Elaborado',tone:'#9f435c',description:'Dos lóbulos plegados y un QR dentro del ala derecha.',
    steps:[
      'Gira el cuadrado a rombo con la marca arriba. Voltea de lado a lado, conservando la punta marcada arriba y el dibujo hacia abajo.',
      'Dobla la punta de arriba al centro por la línea 2.',
      'Sube la punta de abajo hasta el borde recto superior por la línea 3.',
      'Dobla las dos esquinas laterales hacia arriba por las líneas 4 y 5. Alinea el borde inferior con la línea vertical del centro.',
      'Abre bien los dos lóbulos. Mantén plano el lado derecho donde aparece el código.'
    ],
    folds:[{a:[-.5,.5],b:[.5,.5]},{a:[-.75,1.25],b:[.75,1.25]},{a:point,b:[-.625,.625]},{a:point,b:edge}],
    layers:heartLayers,
    qr:{x:.08,y:.51,size:.27,map:p=>heartToSheet(rightMap(p))},
    bounds:{x:-.65,y:.22,w:1.30,h:1.06},
    stepsView:'Las dos puntas superiores forman los lóbulos. El QR queda en el lóbulo derecho.'
  },
  pez:animal(true)
};

export const foldToSheet=diamond;
