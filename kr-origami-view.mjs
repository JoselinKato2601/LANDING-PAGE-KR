import {foldSetup,foldToSheet,paperFigures} from './kr-origami.mjs?v=2';

export {foldSetup,paperFigures};
const pending=new WeakMap();

export async function drawPaperPreview(canvas,kind,source,label,assembled=true) {
  const request=Symbol();
  pending.set(canvas,request);
  const ticket=new Image();
  ticket.src=source;
  await ticket.decode();
  if(pending.get(canvas)!==request)return;
  const ctx=canvas.getContext('2d');
  const model=paperFigures[kind], w=canvas.width,h=canvas.height;
  ctx.clearRect(0,0,w,h);
  ctx.imageSmoothingEnabled=false;
  if(!model){
    const size=h*.75,x=(w-size*.76)/2,y=(h-size)/2;
    ctx.fillStyle='#fff';ctx.fillRect(x,y,size*.76,size);
    ctx.fillStyle='#553443';ctx.textAlign='center';ctx.font='600 '+(size*.065)+'px Georgia';
    ctx.fillText(label,w/2,y+size*.2);
    ctx.drawImage(ticket,w/2-size*.24,y+size*.32,size*.48,size*.48);
    canvas.dataset.view='assembled';canvas.dataset.figure=kind;
    return;
  }

  const bounds=assembled?model.bounds:{x:0,y:0,w:1,h:792/612};
  const scale=Math.min(w/(bounds.w+.18),h/(bounds.h+.18));
  const at=([x,y])=>[w/2+(x-bounds.x-bounds.w/2)*scale,h/2+(y-bounds.y-bounds.h/2)*scale];
  const flat=([x,y])=>[x,y+180/612];
  const points=values=>{
    ctx.beginPath();
    values.forEach((value,i)=>ctx[i?'lineTo':'moveTo'](...at(value)));
  };
  if(!assembled){
    const [x,y]=at([0,0]);
    ctx.fillStyle='#fff';ctx.fillRect(x,y,scale,scale*792/612);
    ctx.fillStyle='#f1dce5';ctx.fillRect(x,y,scale,scale*180/612);
  }
  for(const layer of model.layers){
    points(assembled?layer.points:layer.points.map(p=>flat(layer.map(p))));
    ctx.closePath();ctx.fillStyle=layer.fill;ctx.fill();
  }
  if(!assembled){
    const marker=(a,b,i)=>{
      ctx.strokeStyle='#3b3036';ctx.lineWidth=scale*.006;
      ctx.setLineDash([scale*.025,scale*.012]);points([a,b]);ctx.stroke();ctx.setLineDash([]);
      const [x,y]=at([(a[0]+b[0])/2,(a[1]+b[1])/2]);
      ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,y,scale*.024,0,2*Math.PI);ctx.fill();
      ctx.fillStyle='#392a30';ctx.textAlign='center';ctx.font='bold '+scale*.032+'px system-ui';ctx.fillText(i,x,y+scale*.012);
    };
    marker(flat([0,0]),flat([1,0]),1);
    model.folds.forEach(({a,b},i)=>marker(flat(foldToSheet(a)),flat(foldToSheet(b)),i+2));
  }

  const {x,y,size,map}=model.qr;
  const project=p=>at(assembled?p:flat(map(p)));
  const [u,v]=project([x,y]),[r,s]=project([x+size,y]),[m,n]=project([x,y+size]);
  ctx.save();
  ctx.setTransform(r-u,s-v,m-u,n-v,u,v);
  ctx.drawImage(ticket,0,0,1,1);
  ctx.restore();
  if(assembled&&model.label){
    const caption=model.label;
    ctx.fillStyle=caption.color;ctx.textAlign='center';ctx.font='650 '+(scale*.045)+'px system-ui';
    ctx.fillText(label,...at([caption.x,caption.y]),caption.width*scale);
  }
  canvas.dataset.view=assembled?'assembled':'flat';
  canvas.dataset.figure=kind;
}
