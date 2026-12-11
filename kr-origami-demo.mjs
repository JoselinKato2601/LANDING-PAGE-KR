import {drawPaperPreview,paperFigures} from './kr-origami-view.mjs';
import {baseSteps} from './kr-origami.mjs';

const base='https://kr-invitaciones-pruebas.kr-publicador-invitaciones.workers.dev/i/evento-1b432f156485406e';
const worker='https://kr-invitaciones.kr-publicador-invitaciones.workers.dev';
const byId=id=>document.getElementById(id);
const figures=[...document.querySelectorAll('[data-figure]')];
const modes=[...document.querySelectorAll('[data-mode]')];
const target=byId('paper-target');
const canvas=byId('paper-canvas');
let choice='mariposa',assembled=true;

async function render(){
  const figure=paperFigures[choice], album=target.value==='album', view=assembled?'Figura armada':'Plano de corte y dobleces';
  const link=base+(album?'/album':'');
  const label=album?'Álbum privado':'Invitación';
  for(const button of figures)button.setAttribute('aria-pressed',String(button.dataset.figure===choice));
  for(const button of modes)button.setAttribute('aria-pressed',String((button.dataset.mode==='assembled')===assembled));
  byId('paper-name').textContent=figure.name;
  byId('paper-description').textContent=figure.description;
  byId('paper-destination').href=link;
  byId('paper-download').href=worker+'/api/compra/qr-demo/'+target.value+'/'+choice+'.pdf';
  byId('paper-steps').replaceChildren(...[...figure.steps,...baseSteps].map(value=>{
    const item=document.createElement('li');item.textContent=value;return item;
  }));
  canvas.setAttribute('aria-label',view+' de '+figure.name.toLocaleLowerCase('es-MX')+' con un código QR para '+label.toLocaleLowerCase('es-MX'));
  await drawPaperPreview(canvas,choice,KRQR.encode(link),label,assembled);
}
for(const button of figures)button.onclick=()=>{choice=button.dataset.figure;void render();};
for(const button of modes)button.onclick=()=>{assembled=button.dataset.mode==='assembled';void render();};
target.onchange=()=>void render();
void render();
