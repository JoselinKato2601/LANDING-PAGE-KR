import {paperFigures,tilt} from './kr-origami.mjs';

export {paperFigures};
const pending=new WeakMap();

export async function drawPaperPreview(canvas,kind,source,label,assembled=true) {
  const request=Symbol();
  pending.set(canvas,request);
  const ticket=new Image();
  ticket.src=source;
  await ticket.decode();
  if(pending.get(canvas)!==request)return;
  canvas.dataset.view=assembled?'assembled':'flat';
  canvas.dataset.figure=kind;
  const ctx=canvas.getContext('2d');
  const model=paperFigures[kind];
  const w=canvas.width,h=canvas.height,scale=Math.min(w/500,h/330);
  const offset=[(w-500*scale)/2,(h-321*scale)/2];
  const at=([x,y])=>[offset[0]+x*scale,offset[1]+y*scale];
  const points=values=>{
    ctx.beginPath();
    values.forEach((value,i)=>ctx[i?'lineTo':'moveTo'](...at(value)));
  };
  ctx.clearRect(0,0,w,h);
  ctx.imageSmoothingEnabled=false;
  if(!model){
    const [x,y]=at([159,24]);
    ctx.fillStyle='#fff';ctx.shadowColor='#6b425440';ctx.shadowBlur=18;
    ctx.fillRect(x,y,182*scale,270*scale);ctx.shadowBlur=0;
    ctx.fillStyle='#553443';ctx.textAlign='center';ctx.font='600 '+(18*scale)+'px Georgia';
    ctx.fillText(label,...at([250,84]));
    ctx.drawImage(ticket,...at([182,107]),136*scale,136*scale);
    return;
  }
  if(assembled){
    ctx.fillStyle='#77566524';
    ctx.beginPath();
    ctx.ellipse(...at([250,294]),128*scale,10*scale,0,0,Math.PI*2);
    ctx.fill();
  }
  for(const layer of model.layers){
    points(assembled?layer.points.map(point=>tilt(point,layer.fold)):layer.points);
    ctx.closePath();
    ctx.fillStyle=layer.fill;ctx.fill();
  }
  if(!assembled){
    ctx.strokeStyle='#482f3d';ctx.lineWidth=1.4*scale;
    points(model.outline);ctx.closePath();ctx.stroke();
    for(const [[ax,ay],[bx,by]] of model.folds){
      ctx.setLineDash([4*scale,3*scale]);points([[ax,ay],[bx,by]]);ctx.stroke();
    }
    ctx.setLineDash([]);
  }
  const {x,y,size}=model.qr;
  ctx.drawImage(ticket,...at([x,y]),size*scale,size*scale);
  ctx.fillStyle=model.label.color;ctx.textAlign='center';ctx.font='600 '+(11*scale)+'px system-ui';
  ctx.fillText(label,...at([model.label.x,model.label.y]),model.label.width*scale);
}
