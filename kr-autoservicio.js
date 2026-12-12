(() => {
  'use strict';
  const byId=id=>document.getElementById(id);
  const money=new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN',currencyDisplay:'code'});
  const dates=new Intl.DateTimeFormat('es-MX',{dateStyle:'long',timeStyle:'short',timeZone:'America/Mexico_City'});
  const peso=cents=>money.format(cents/100);
  const safeUrl=value=>{
    try { const url=new URL(value); return url.protocol==='https:' && !url.username && !url.password ? url.href : ''; }
    catch { return ''; }
  };
  const sectionNames={welcome:'Bienvenida',location:'Ubicación',details:'Itinerario y vestimenta',gallery:'Galería y música',links:'Regalos y confirmación'};
  const buildSections=['welcome','location','details','gallery','links'];
  const sectionOrder={h:'welcome',v:'location',e:'details',m:'gallery'};
  const palettes = [
    ['Marfil y olivo',['#f9f5e8','#2e3424','#455d36','#e9eedb','#263221']],
    ['Rosa antiguo',['#fff4f3','#412630','#833d55','#f7e0e4','#59323d']],
    ['Medianoche',['#101a2b','#edf3ff','#b8d6ff','#24364f','#172338']]
  ];
  const files=new WeakMap();

  async function imageData(file, maxWidth=740) {
    const image=await createImageBitmap(file);
    try {
      const width=Math.min(image.width,maxWidth);
      const canvas=document.createElement('canvas');
      canvas.width=width;
      canvas.height=Math.max(1,Math.round(image.height*width/image.width));
      const ctx=canvas.getContext('2d');
      ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(image,0,0,canvas.width,canvas.height);
      for (const quality of [.76,.59,.42]) {
        const result=canvas.toDataURL('image/jpeg',quality);
        if (result.length<100000) return result;
      }
      throw new Error('La foto es muy grande. Elige una imagen más pequeña.');
    } finally { image.close(); }
  }

  function filePhoto(file) {
    if (!file) return '';
    if (!files.has(file)) files.set(file,imageData(file));
    return files.get(file);
  }

  function report(error) { return error instanceof TypeError?'No pudimos conectar. Intenta de nuevo.':error.message; }

  function setup({form,templates,publisher,readFields,fileStore,privateMode,entryTools,draftScope,mediaTools,builderTools,template,refreshPreview,canSaveDraft}) {
    const apiRoot=publisher+'/api/compra';
    const draftKey='kr-diseno-cliente-v1';
    const state={prices:null,quote:null,attempt:null,version:0,quoteTimer:null,template:null,photoOrder:['gallery-1','gallery-2','gallery-3','gallery-4'],sections:[],mode:'template'};
    const pay=byId('checkout-pay');
    let ordering=false;
    const checkoutStatus=byId('checkout-status');
    const searchParams=new URLSearchParams(location.search);
    const labels=['Fondo','Texto','Acento','Detalles','Fondo de portada'];
    const colors=byId('editor-colors');
    colors.innerHTML=labels.map((label,i)=>`<label>${label}<input type="color" data-kr-color="${i}"></label>`).join('');
    const colorFields=[...colors.querySelectorAll('input')];
    const paletteChooser=document.createElement('select');
    paletteChooser.setAttribute('aria-label','Paletas coordinadas');
    paletteChooser.innerHTML='<option value="">Paletas coordinadas</option>'+palettes.map(([name],i)=>`<option value="${i}">${name}</option>`).join('');
    colors.before(paletteChooser);
    paletteChooser.setAttribute('data-checkout-palette','');
    const {sectionStyles,galleryStyles,defaultSections}=builderTools;
    const blockOptions=new Map();
    for(const [key,style] of Object.entries(sectionStyles)){
      const label=document.createElement('label');
      label.textContent=style.label;
      const select=document.createElement('select');
      select.id='builder-'+key;
      for(const [value,name] of style.options)select.append(new Option(name,value));
      label.append(select);byId('builder-blocks').append(label);blockOptions.set(key,select);
    }
    const galleryStyle=byId('gallery-style');
    for(const [key,label] of galleryStyles)galleryStyle.append(new Option(label,key));
    const eventType=()=>form.elements.eventType.value||template().event.id;
    const builderTemplate=()=>templates.find(item=>item.event.id===eventType())||template();
    function syncMode() {
      for(const el of form.querySelectorAll('[data-builder-only]'))el.hidden=state.mode!=='diy';
      for(const el of form.querySelectorAll('[data-template-only]'))el.hidden=state.mode==='diy';
      byId('editor-selected-label').textContent=state.mode==='diy'?'Modo de diseño':'Plantilla elegida';
      byId('editor-design').textContent=state.mode==='diy'?'Por secciones':template().name;
    }
    const sections=byId('section-order');
    const giftRows=byId('gift-rows');
    const galleryTools=byId('public-photo-tools');
    const sync=byId('entry-sync');
    const main=byId('entry-main'), trim=byId('entry-trim');
    const videoMode=byId('editor-video-mode');
    let videoObjectUrl;
    let videoObjectFile;
    const videoHashes=new WeakMap();
    const videoUrl=byId('editor-video-url');
    const {videoSource,musicSource,mediaPlayer,videoLinkHelp}=mediaTools;
    function updateVideo() {
      const active=Boolean(videoMode.value);
      const file=active&&fileStore.urls.get('video');
      const url=active?videoUrl.value.trim():'';
      const parsed=videoSource(url);
      const source=file?{native:file,layout:'wide'}:parsed;
      videoUrl.setCustomValidity(!file && url && !parsed ? videoLinkHelp : '');
      const status=byId('video-link-status');
      status.textContent=file&&url?'La vista previa usa el archivo subido. Quítalo para usar el enlace.'
        : source?.player&&videoMode.value==='cover'?'La foto permanece en la portada. Toca el reproductor para ver el video.'
        : url&&!parsed?videoLinkHelp:'';
      const preview=byId('editor-video-preview');
      const key=source?.native||source?.original||'';
      if (preview.dataset.source===key) return;
      preview.dataset.source=key;
      preview.hidden=!source;
      preview.innerHTML=mediaPlayer(source,'Vista previa del video');
    }
    const motionDialog=byId('motion-dialog');
    const stage=byId('motion-stage');
    const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
    const motionPrefsKey=draftScope+'-motion';
    const preferenceKey=privateMode?motionPrefsKey:draftKey;
    const options=byId('entry-options');
    const {entryCatalog,renderEntry,recommendedEntry}=entryTools;
    for(const item of entryCatalog) {
      const label=document.createElement('label');
      label.className='motion-option';
      label.innerHTML='<input type="radio" name="entry-style" value="'+item.id+'">'+renderEntry(item.id,{thumbnail:true})
        +'<span class="motion-option-name">'+item.name+'</span>';
      options.append(label);
    }
    const entryById=id=>entryCatalog.find(item=>item.id===id);
    function selectedEntry() { return options.querySelector(':checked')?.value || 'none'; }
    function selectEntry(id) {
      const field=[...options.querySelectorAll('input')].find(input=>input.value===id);
      if(field)field.checked=true;
    }
    const markKind=byId('entry-mark-kind');
    const markText=byId('entry-mark-text');
    const markFile=byId('entry-mark-photo');
    let entryPortrait='';
    function syncEntryContent() {
      byId('entry-mark-text-row').hidden=markKind.value!=='text';
      byId('entry-mark-photo-row').hidden=markKind.value!=='photo';
      const image=byId('entry-mark-preview');
      image.hidden=!entryPortrait;
      byId('entry-mark-remove').hidden=!entryPortrait;
      if(entryPortrait)image.src=entryPortrait;else image.removeAttribute('src');
    }
    function saveEntryContent() {
      syncEntryContent();
      if(privateMode){
        if(canSaveDraft())try {localStorage.setItem(motionPrefsKey,JSON.stringify({...entryDesign(),sync:sync.checked,markKind:markKind.value}));} catch {}
      } else changed();
    }
    let portraitVersion=0;
    markFile.addEventListener('change',async()=>{
      const file=markFile.files[0];
      if(!file)return;
      const version=++portraitVersion;
      const status=byId('entry-mark-status');status.textContent='Preparando foto…';
      try {
        const image=await imageData(file,480);
        if(version!==portraitVersion)return;
        entryPortrait=image;status.textContent='Foto agregada.';saveEntryContent();
      } catch(error){status.textContent=report(error);}
      finally{markFile.value='';}
    });
    byId('entry-mark-remove').addEventListener('click',()=>{portraitVersion++;entryPortrait='';byId('entry-mark-status').textContent='';saveEntryContent();});
    markKind.addEventListener('change',saveEntryContent);
    markText.addEventListener('input',saveEntryContent);
    function entryDesign() {
      const t=template();
      return {id:selectedEntry(),colors:sync.checked?(privateMode?[t.colors[4],t.colors[2]]:[colorFields[4].value,colorFields[2].value]):[main.value,trim.value],
        mark:markKind.value==='text'?markText.value.trim():'',portrait:markKind.value==='photo'?entryPortrait:''};
    }
    function syncMotion() {
      const {id,colors}=entryDesign();
      byId('entry-selected-description').textContent=entryById(id).description;
      byId('entry-colors').hidden=sync.checked;
      byId('replay-entry').disabled=id==='none';
      for(const thumb of options.querySelectorAll('.kr-motion-thumb')){
        thumb.style.setProperty('--km-main',colors[0]);
        thumb.style.setProperty('--km-trim',colors[1]);
      }
    }
    function playEntry() {
      const {id,colors,mark:caption,portrait:entryPhoto}=entryDesign();
      const t=template();
      const names=form.elements.names.value.trim()||t.event.names;
      const mark=(names.match(/\p{L}+/gu)||[]).filter(word=>word.toLowerCase()!=='y')
        .slice(0,2).map(word=>[...word][0].toUpperCase()).join('');
      const uploaded=fileStore.entries(false).find(([slot])=>slot==='cover')?.[1];
      const displayImage=fileStore.urls.get('cover')||new URL(t.image,location.href).href;
      const portrait=byId('motion-portrait');
      portrait.src=displayImage;
      byId('motion-event-label').textContent=t.event.label;
      byId('motion-event-name').textContent=names;
      byId('motion-reduced').hidden=!reduceMotion.matches;
      stage.style.setProperty('--motion-preview-bg',colors[0]);
      stage.querySelector('.kr-motion-play')?.remove();
      if(reduceMotion.matches)return;
      stage.insertAdjacentHTML('beforeend',renderEntry(id,{colors,mark:caption||mark,portrait:entryPhoto,image:uploaded?'':t.image}));
      const layer=stage.querySelector('.kr-motion-play');
      if(layer&&uploaded&&layer.querySelector('.km-darkroom,.km-film,.km-sleeve')){
        const print=layer.querySelector('.km-print,.km-film > div,.km-sleeve');
        const image=document.createElement('img');image.className='km-photo';image.src=displayImage;image.alt='';
        print?.prepend(image);
      }
      layer?.addEventListener('animationend',event=>{if(event.target===layer)layer.remove();});
    }
    byId('replay-entry').addEventListener('click',()=>{motionDialog.showModal();playEntry();});
    motionDialog.querySelector('[data-motion-replay]').addEventListener('click',playEntry);
    motionDialog.querySelector('[data-motion-close]').addEventListener('click',()=>motionDialog.close());
    motionDialog.addEventListener('close',()=>stage.querySelector('.kr-motion-play')?.remove());
    const dateBefore=byId('months-before'),dateAfter=byId('months-after');

    function tone(value) {
      const c=value.slice(1).match(/../g).map(pair=>{
        const x=parseInt(pair,16)/255;
        return x<=.04045 ? x/12.92 : ((x+.055)/1.055)**2.4;
      });
      return .2126*c[0]+.7152*c[1]+.0722*c[2];
    }
    function contrast(a,b) { const x=tone(a),y=tone(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); }
    function readable(bg,value) {
      if(contrast(bg,value)>=4.5)return value;
      return contrast(bg,'#ffffff')>contrast(bg,'#202023')?'#ffffff':'#202023';
    }
    function theme() {
      const original=colorFields.map(field=>field.value);
      const [bg,ink,accent,detail,cover]=original;
      const text=readable(bg,ink),action=readable(bg,accent);
      const palette=[bg,text,action,contrast(detail,text)>=4.5?detail:bg,cover];
      byId('color-note').textContent=JSON.stringify(palette)===JSON.stringify(original)?'':'La vista usa un tono legible para el texto y los botones.';
      return {colors:palette,entry:selectedEntry(),entryVersion:2,
        entryColors:entryDesign().colors,entryMark:entryDesign().mark,entryPortrait:entryDesign().portrait,coverFit:Number(byId('cover-fit').value),coverFitX:Number(byId('cover-fit-x').value)};
    }

    function rowControls(container,index,count,move,remove) {
      for(const [caption,offset] of [['Subir',-1],['Bajar',1]]) {
        const b=document.createElement('button');b.type='button';b.className='build-link';
        b.textContent=caption;b.disabled=index+offset<0||index+offset>=count;
        b.addEventListener('click',()=>move(offset));container.append(b);
      }
      if(remove){const b=document.createElement('button');b.type='button';b.className='build-link';b.textContent='Quitar';b.addEventListener('click',remove);container.append(b);}
    }

    function move(list,index,offset) { const [item]=list.splice(index,1);list.splice(index+offset,0,item); }
    function drawSections() {
      sections.replaceChildren(...state.sections.map((section,index)=>{
        const row=document.createElement('div');row.className='section-order-row';
        const label=document.createElement('label');const box=document.createElement('input');box.type='checkbox';box.checked=section.visible;
        label.append(box,sectionNames[section.key]);row.append(label);
        box.addEventListener('change',()=>{section.visible=box.checked;changed();});
        rowControls(row,index,state.sections.length,offset=>{
          move(state.sections,index,offset);drawSections();sections.children[index+offset].querySelector('input').focus();changed();
        });
        return row;
      }));
    }

    function drawPhotos() {
      const active=new Map(fileStore.entries(true));
      galleryTools.replaceChildren(...state.photoOrder.filter(slot=>active.has(slot)).map((slot,index,visible)=>{
        const row=document.createElement('div');row.className='section-order-row';
        row.append(active.get(slot).name);
        rowControls(row,index,visible.length,offset=>{
          const from=state.photoOrder.indexOf(slot),to=state.photoOrder.indexOf(visible[index+offset]);
          [state.photoOrder[from],state.photoOrder[to]]=[state.photoOrder[to],state.photoOrder[from]];
          drawPhotos();changed();
        });
        return row;
      }));
    }

    function giftValues() {
      return [...giftRows.querySelectorAll('.gift-edit')].map(row=>({
        url:row.querySelector('[data-gift-url]').value.trim(),
        name:row.querySelector('[data-gift-name]').value.trim(),
        note:row.querySelector('[data-gift-note]').value.trim(),
        image:row.dataset.image||''
      }));
    }

    function drawGifts(items) {
      giftRows.replaceChildren(...items.map((item,index)=>{
        const row=document.createElement('div');
        row.className='gift-edit';
        row.dataset.image=item.image||'';
        row.innerHTML=`<label>Enlace del regalo<input type="url" data-gift-url maxlength="1000" placeholder="https://"></label><label>Nombre del regalo<input data-gift-name maxlength="100"></label><details><summary>Usar un QR para el enlace</summary><label>Foto del código QR<input type="file" data-gift-qr accept="image/jpeg,image/png,image/webp"></label></details><label>Foto del regalo<input data-gift-upload type="file" accept="image/jpeg,image/png,image/webp"></label><label>Nota del regalo <input data-gift-note maxlength="160"></label><p role="status" data-gift-status></p><div class="section-order-row" data-gift-controls></div>`;
        const url=row.querySelector('[data-gift-url]');
        const name=row.querySelector('[data-gift-name]');
        const note=row.querySelector('[data-gift-note]');
        const noteStatus=row.querySelector('[data-gift-status]');
        url.value=item.url;name.value=item.name;note.value=item.note;
        if(item.image) noteStatus.textContent='Foto agregada.';
        url.addEventListener('change',async()=>{
          const source=safeUrl(url.value);
          if(!source)return;
          const current=url.value;
          try {
            const parsed=new URL(source);
            if(!parsed.hostname.includes('.')||/^(?:\d|\[)|\.(?:local|internal)$/.test(parsed.hostname))return;
            const r=await fetch(source,{mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(4200)});
            if(!r.ok||!r.headers.get('content-type')?.includes('text/html'))return;
            const reader=r.body.getReader();
            let snippet='', size=0;
            const decoder=new TextDecoder();
            while(size<131072){
              const {done,value}=await reader.read();if(done)break;
              size+=value.byteLength;
              snippet+=decoder.decode(value.subarray(0,131072-(size-value.byteLength)),{stream:true});
              if(snippet.includes('</head>'))break;
            }
            await reader.cancel();
            if(url.value!==current || !row.isConnected)return;
            const doc=new DOMParser().parseFromString(snippet,'text/html');
            const title=doc.querySelector('meta[property="og:title"]')?.content||doc.title;
            const image=doc.querySelector('meta[property="og:image"]')?.content;
            if(title&&!name.value)name.value=title.trim().slice(0,100);
            if(image&&!row.dataset.image)row.dataset.image=safeUrl(new URL(image,source).href);
            if(row.dataset.image)noteStatus.textContent='Foto agregada.';
            changed();
          } catch { /* A store may restrict its metadata. Manual fields are available. */ }
        });
        row.querySelector('[data-gift-qr]').addEventListener('change',async event=>{
          const file=event.target.files[0];
          if(!file)return;
          try {
            if(file.size>10*1024*1024)throw new Error('Elige una foto del QR de hasta 10 MB.');
            const link=safeUrl(await KREditorMedia.readQR(file));
            if(!link||link.length>1000)throw new Error('El código debe contener un enlace HTTPS.');
            url.value=link;url.dispatchEvent(new Event('change',{bubbles:true}));
            noteStatus.textContent='Código leído. Tu enlace está listo.';changed();
          } catch(error){noteStatus.textContent=report(error);}
          finally {event.target.value='';}
        });
        row.querySelector('[data-gift-upload]').addEventListener('change',async event=>{
          if(!event.target.files[0])return;
          try { row.dataset.image=await imageData(event.target.files[0],520);noteStatus.textContent='Foto agregada.';changed(); }
          catch(e){noteStatus.textContent=report(e);}
        });
        rowControls(row.querySelector('[data-gift-controls]'),index,items.length,offset=>{
          const values=giftValues();move(values,index,offset);drawGifts(values);giftRows.children[index+offset].querySelector('input').focus();changed();
        },()=>{const values=giftValues();values.splice(index,1);drawGifts(values.length?values:[emptyGift()]);changed();});
        return row;
      }));
      byId('add-gift').hidden=items.length>=8;
    }

    const emptyGift=()=>({url:'',name:'',image:'',note:''});
    const getRsvp=()=>form.querySelector('[name="publicRsvp"]:checked').value;
    const guests=byId('rsvp-list-mode');
    const rosterAccess=byId('rsvp-roster-access');
    const maximum=byId('rsvp-max');
    const children=byId('rsvp-children');
    const sharedAlbum=byId('shared-album');
    const effect=byId('rsvp-effect');
    const effectColor=byId('rsvp-color');
    const rosterBox=byId('rsvp-roster-rows');
    function roster(includeBlank=false) {
      return [...rosterBox.children].map(row=>({name:row.querySelector('input').value.trim(),max:row.querySelector('input[type=number]').valueAsNumber||0}))
        .filter(row=>includeBlank||row.name);
    }
    function addPerson(value={name:'',max:0}) {
      const row=document.createElement('div');
      row.className='invite-form-row roster-row';
      row.innerHTML='<label>Nombre completo<input maxlength="90" autocomplete="off"></label><label>Máximo de acompañantes<input type="number" min="0" max="9" step="1"></label><button class="build-link" type="button">Quitar</button>';
      row.querySelector('input').value=value.name;
      row.querySelector('input[type=number]').value=value.max;
      row.querySelector('button').onclick=()=>{row.remove();if(!rosterBox.children.length)addPerson();changed();};
      rosterBox.append(row);
      return row.querySelector('input');
    }
    byId('rsvp-add').onclick=()=>{if(rosterBox.children.length<60){addPerson({name:'',max:Number(maximum.value)||0}).focus();changed();}};
    byId('rsvp-preview-effect').onclick=()=>KRCelebrate.run(document.body,effect.value,effectColor.value);
    function design() {
      return {...theme(),sections:state.sections,galleryStyle:galleryStyle.value,blocks:state.mode==='diy'?Object.fromEntries([...blockOptions].map(([key,field])=>[key,field.value])):undefined,gifts:byId('enable-gift-links').checked?giftValues().filter(x=>x.url):[],
        giftNote:byId('enable-gift-note').checked?byId('gift-note').value:'',rsvp:getRsvp(),
        phone:byId('rsvp-phone').value,guestMode:guests.value,rosterAccess:rosterAccess.value,maxCompanions:Number(maximum.value),childrenAllowed:children.value==='allowed',sharedAlbum:sharedAlbum.checked,confirmEffect:effect.value,confirmColor:effectColor.value,roster:guests.value==='roster'?roster():[]};
    }

    const selectedVideo=()=>new Map(fileStore.entries(true)).get('video');
    function videoHash(file) {
      if(!videoHashes.has(file))videoHashes.set(file,file.arrayBuffer().then(async bytes=>{
        const digest=await crypto.subtle.digest('SHA-256',bytes);
        return [...new Uint8Array(digest)].map(byte=>byte.toString(16).padStart(2,'0')).join('');
      }));
      return videoHashes.get(file);
    }

    async function payload({review = false}={}) {
      const invitation=readFields(review);
      if(state.prices?.direct)delete invitation.email;
      delete invitation.reply;
      delete invitation.publicRsvp;
      if(state.mode==='diy')invitation.template=builderTemplate().id;
      const selected=new Map(fileStore.entries(true));
      const slides=await Promise.all(state.photoOrder.filter(slot=>selected.has(slot)).map(slot=>filePhoto(selected.get(slot))));
      const videoSlot=videoMode.value;
      if(review&&videoSlot==='gallery'&&slides.length>=4)throw new Error('Deja un espacio libre para el video en el carrusel.');
      const videoFile=videoSlot&&selectedVideo();
      return { invitation,mode:state.mode,monthsBefore:Number(dateBefore.value),monthsAfter:Number(dateAfter.value),
        design:design(),media:{cover:await filePhoto(selected.get('cover')),detail:await filePhoto(selected.get('detail')),
        detailArea:byId('detail-area').value,detailWidth:Number(byId('detail-width').value),detailAlt:byId('detail-alt').value.trim(),slides,videoSlot,video:videoFile?'':videoUrl.value.trim(),videoHash:videoFile?await videoHash(videoFile):undefined,
        videoPosition:slides.length+1}};
    }

    async function preview() {
      const data=await payload();
      data.design.gifts=data.design.gifts.filter(item=>safeUrl(item.url));
      data.design.roster=[];
      if(data.design.rsvp==='whatsapp' && !/^[1-9]\d{7,14}$/.test(data.design.phone.replace(/[ ()+-]/g,''))) data.design.rsvp='none';
      if (data.invitation.musicLinks) {
        data.invitation.musicLinks=data.invitation.musicLinks.filter(link=>musicSource(link));
        data.invitation.musicOptions=data.invitation.musicOptions?.filter(item=>musicSource(item.url)).map(item=>({
          ...item,collabUrl:musicSource(item.collabUrl)?item.collabUrl:''
        }));
      }
      if((data.media.videoSlot&&!videoSource(data.media.video)&&!data.media.videoHash)||(data.media.videoSlot==='gallery'&&data.media.slides.length>=4)) data.media.videoSlot='';
      const response=await fetch(apiRoot+'/vista-previa',{method:'POST',credentials:'omit',
        headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
      if(!response.ok) throw new Error('Vista previa no disponible.');
      let html=await response.text();
      const video=selectedVideo();
      if(data.media.videoHash&&video){
        if(videoObjectFile!==video){
          if(videoObjectUrl) URL.revokeObjectURL(videoObjectUrl);
          videoObjectFile=video;videoObjectUrl=URL.createObjectURL(video);
        }
        html=html.replaceAll('="/archivos-compra/video"','="'+videoObjectUrl+'"');
      }
      return html.replace(/\b(href|src|poster|data-source)="\/(?!\/)/g,(_,attr)=>attr+'="'+publisher+'/');

    }

    async function jsonApi(path,{body,method='GET',key,token}={}) {
      const headers={};
      if(body!==undefined&&!(body instanceof FormData))headers['Content-Type']='application/json';
      if(token)headers.Authorization='Bearer '+token;
      if(key)headers['Idempotency-Key']=key;
      const response=await fetch(apiRoot+path,{headers,method,credentials:publisher===location.origin?'same-origin':'omit',body:body===undefined||body instanceof FormData?body:JSON.stringify(body)});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'No se pudo completar la solicitud.');
      return result;
    }

    function templatePrice() {
      const published=state.prices?.catalog?.find(entry=>entry.id===template().id);
      const prices=state.prices?.eventPrices;
      const wedding=eventType()==='boda';
      return { base:prices ? prices[wedding?'wedding':'other']+(state.mode==='diy'?0:published?.bundle||0) : published?.base,
        guestList:state.mode!=='diy'&&published?.guestList,video:state.mode!=='diy'&&published?.video,
        includedBefore:wedding?6:2,includedAfter:wedding?2:1 };
    }
    function setPrice(value) { byId('build-total').textContent=value;byId('build-inline-total').textContent=value; }
    function setLines(lines) {
      byId('build-price-details').replaceChildren(...lines.map(([label,value])=>{
        const li=document.createElement('li'),left=document.createElement('span'),right=document.createElement('span');
        left.textContent=label;right.textContent=value;li.append(left,right);return li;
      }));
    }
    function useQuote(result) {
      const q=result.quote;
      setPrice(peso(q.total));
      setLines([['Precio base',peso(q.base)],...(q.saving?[['Ahorro por crearla tú','−'+peso(q.saving)]]:[]),['Fotos y colores','Incluidos'],
        ...(videoMode.value?[['Video',q.video?peso(q.video):'Incluido']]:[]),...(q.hasGuestList?[['Lista de invitados',q.guestList?peso(q.guestList):'Incluida']]:[]),
        ...(q.sharedAlbum?[['Álbum compartido',peso(q.sharedAlbum)]]:[]),...(q.beforeCharge?[['Meses extra antes',peso(q.beforeCharge)]]:[]),...(q.afterCharge?[['Meses extra después',peso(q.afterCharge)]]:[])]);
      const activation=result.activatesOnPublication?'La invitación se activa al publicarla.':result.activatesOnPayment?'Se activa al confirmarse el pago.':'Activa desde '+dates.format(q.startsAt)+'.';
      byId('purchase-dates').textContent=activation+' Vence el '+dates.format(q.expiresAt)+' (hora de Ciudad de México).';
      checkoutStatus.textContent=state.prices.test?'Modo de prueba. El pago es simulado.':state.prices.pending?'El pedido se guarda pendiente. Todavía no se realiza ningún cobro.':'';
      pay.disabled=false;
    }

    function save() {
      if(!canSaveDraft())return;
      try {
        localStorage.setItem(draftKey,JSON.stringify({ ...design(), builderBlocks:Object.fromEntries([...blockOptions].map(([key,field])=>[key,field.value])),giftData:giftValues(),giftLinks:byId('enable-gift-links').checked,
          giftNoteEnabled:byId('enable-gift-note').checked,markKind:markKind.value,markText:markText.value,entryPortrait,rosterDraft:roster(true),preferredColors:colorFields.map(field=>field.value),entrySync:sync.checked,before:dateBefore.value,after:dateAfter.value,
          template:state.template,detailArea:byId('detail-area').value,detailWidth:byId('detail-width').value,
          detailAlt:byId('detail-alt').value,videoMode:videoMode.value,videoUrl:videoUrl.value,photoOrder:state.photoOrder }));
      } catch { /* The design still works without browser storage. */ }
    }

    function setDefaults(force = false) {
      const t=template();
      if(!force && state.template===t.id)return;
      state.template=t.id;
      t.colors.forEach((color,index)=>{colorFields[index].value=color;});
      main.value=t.colors[4];trim.value=t.colors[2];
      state.sections=[...new Set([...t.art[2]].map(key=>sectionOrder[key]).concat(buildSections))].map(key=>({key,visible:t.art[2].includes(Object.keys(sectionOrder).find(name=>sectionOrder[name]===key))||key==='links'}));
      selectEntry(recommendedEntry(t.art[0]));
      dateBefore.value=eventType()==='boda'?6:2;
      dateAfter.value=eventType()==='boda'?2:1;
      drawSections();
    }

    function syncFields() {
      const direct=state.prices?.direct===true;
      byId('editor-amount').hidden=direct;
      byId('checkout-price-breakdown').hidden=direct;
      byId('checkout-payment-note').hidden=direct;
      byId('checkout-contact').hidden=direct;
      byId('editor-review-title').textContent=direct?'Revisa y publica':'Precio y vigencia';
      syncMode();syncMotion();
      byId('gift-builder').hidden=!byId('enable-gift-links').checked;
      byId('gift-note-area').hidden=!byId('enable-gift-note').checked;
      byId('editor-video-tools').hidden=!videoMode.value;
      updateVideo();
      byId('checkout-pay').hidden=state.prices?.enabled!==true;
      pay.textContent=direct?'Publicar invitación':state.prices?.pending?'Dejar pedido pendiente':'Continuar al pago';
      byId('rsvp-phone-row').hidden=getRsvp()!=='whatsapp';
      byId('rsvp-guest-settings').hidden=getRsvp()!=='guest';
      byId('rsvp-capacity').hidden=getRsvp()==='none';
      const cap=Number(maximum.value)||0;
      byId('rsvp-capacity-summary').textContent=cap?`Hasta ${cap+1} personas por grupo: el titular y ${cap} acompañantes.`:'Pase individual, sin acompañantes.';
      byId('shared-album-price').textContent=!direct&&state.prices?.albumPrice?'· +'+peso(state.prices.albumPrice):'';
      byId('rsvp-roster').hidden=guests.value!=='roster';
      byId('roster-access-help').textContent=rosterAccess.value==='name'?'Usarán su nombre tal como aparece en la lista. Alguien que conozca un nombre podría identificarse con él.':'Podrás copiar un código distinto para cada persona desde tu lista privada.';
      byId('rsvp-color-row').hidden=effect.value!=='color';
      byId('rsvp-preview-effect').disabled=effect.value==='none';
      syncEntryContent();
      const t=templatePrice();
      byId('rsvp-price').textContent=direct?'':t?.guestList?'· Incluida':state.prices?.enabled?'· +$20 MXN, pago único':'';
      byId('video-included').textContent=direct?'':t?.video?'· Incluido':state.prices?.videoPrice?('· +'+peso(state.prices.videoPrice)):'';
      byId('purchase-included').textContent=direct?'Elige cuánto tiempo estará disponible el enlace.':`Incluye hasta ${t?.includedBefore ?? (template().event.id==='boda'?6:2)} meses antes y ${t?.includedAfter ?? (template().event.id==='boda'?2:1)} después.`+(state.prices?.enabled?' Cada mes adicional cuesta $20 MXN.':'');
    }

    function changed({persist=true}={}) {
      if(privateMode)return;
      setDefaults();syncFields();
      if(persist)save();
      state.quote=null;
      const revision=++state.version;
      byId('purchase-dates').textContent='';
      clearTimeout(state.quoteTimer);
      pay.disabled=true;
      refreshPreview();
      if(!state.prices?.enabled) {
        setPrice('—');
        byId('editor-buy-indicator').textContent='Compra en línea aún no disponible';
        checkoutStatus.textContent='La compra en línea aún no está disponible. Puedes personalizar y guardar tu borrador.';
        return;
      }
      byId('editor-buy-indicator').textContent=state.prices.test?'Modo de prueba':state.prices.pending?'Precios de referencia · pago pendiente':'';
      const t=templatePrice();
      if(!t?.base){setPrice('—');return;}
      const saving=state.mode==='diy'?Math.round(t.base*state.prices.discount/100):0;
      const hasVideo=Boolean(videoMode.value&&(selectedVideo()||videoSource(videoUrl.value.trim())));
      const guests=getRsvp()==='guest'&&state.sections.some(section=>section.key==='links'&&section.visible);
      const extraVideo=hasVideo&&!t.video?state.prices.videoPrice||0:0;
      const extraGuest=guests&&!t.guestList?2000:0;
      const extraAlbum=sharedAlbum.checked?state.prices.albumPrice||0:0;
      const extraMonths=(Math.max(0,Number(dateBefore.value)-t.includedBefore)+Math.max(0,Number(dateAfter.value)-t.includedAfter))*2000;
      setPrice(peso(t.base-saving+extraVideo+extraGuest+extraAlbum+extraMonths));
      setLines([['Precio base',peso(t.base)],...(saving?[['Ahorro por crearla tú','−'+peso(saving)]]:[]),
        ['Fotos y colores','Incluidos'],...(hasVideo?[['Video',extraVideo?peso(extraVideo):'Incluido']]:[]),
        ...(guests?[['Lista de invitados',extraGuest?peso(extraGuest):'Incluida']]:[]),
        ...(extraAlbum?[['Álbum compartido',peso(extraAlbum)]]:[]),...(extraMonths?[['Meses adicionales',peso(extraMonths)]]:[])]);
      if(!form.elements.date.value) {
        checkoutStatus.textContent='Elige la fecha para calcular el total y la vigencia.';
        return;
      }
      checkoutStatus.textContent=state.prices.direct?'Comprobando las fechas…':'Actualizando el total y la vigencia…';
      state.quoteTimer=setTimeout(async()=>{
        try {
          const data=await payload({review:true});
          if(!data.invitation.names.trim()){checkoutStatus.textContent='Escribe el nombre del evento para continuar.';return;}
          const result=await jsonApi('/cotizar',{method:'POST',body:data});
          if(revision!==state.version)return;
          state.quote={data,result};useQuote(result);
        } catch(error){if(revision===state.version)checkoutStatus.textContent=report(error);}
      },440);
    }

    function setMode(mode) { state.mode=mode==='diy'?'diy':'template';changed({persist:false}); }
    function loadPreferences() {
      setDefaults(true);
      let draft;
      try { draft=JSON.parse(localStorage.getItem(draftKey)); } catch {}
      for(const [key,field] of blockOptions)field.value=draft?.builderBlocks?.[key]||defaultSections[key];
      galleryStyle.value=draft?.galleryStyle||'slider';
      markKind.value=draft?.markKind||'initials';markText.value=draft?.markText||'';entryPortrait=draft?.entryPortrait||'';
      children.value=draft?.childrenAllowed?'allowed':'adults';sharedAlbum.checked=!!draft?.sharedAlbum;
      guests.value=draft?.guestMode||'open';rosterAccess.value=draft?.rosterAccess||'code';maximum.value=draft?.maxCompanions??(draft?.companions?9:0);
      effect.value=draft?.confirmEffect||'confetti';effectColor.value=draft?.confirmColor||'#a84c69';
      for(const entry of draft?.rosterDraft?.length?draft.rosterDraft:[undefined])addPerson(entry);
      if(draft?.template===template().id) {
        (draft.preferredColors||draft.colors)?.forEach((value,index)=>{colorFields[index].value=value;});
        selectEntry(draft.entry||'none');sync.checked=draft.entrySync!==false;
        if(draft.entryColors){main.value=draft.entryColors[0];trim.value=draft.entryColors[1];}
        byId('cover-fit').value=draft.coverFit??50;
        byId('cover-fit-x').value=draft.coverFitX??50;
        byId('detail-area').value=draft.detailArea||'cover';
        byId('detail-width').value=draft.detailWidth??72;
        byId('detail-alt').value=draft.detailAlt||'';
        state.sections=draft.sections||state.sections;state.photoOrder=draft.photoOrder||state.photoOrder;
        byId('enable-gift-links').checked=!!draft.giftLinks;
        byId('enable-gift-note').checked=!!draft.giftNoteEnabled;
        byId('gift-note').value=draft.giftNote||'';
        const radio=[...form.querySelectorAll('[name="publicRsvp"]')].find(field=>field.value===draft.rsvp);
        if(radio)radio.checked=true;
        byId('rsvp-phone').value=draft.phone||'';
        dateBefore.value=draft.before??dateBefore.value;dateAfter.value=draft.after??dateAfter.value;
        videoMode.value=draft.videoMode||'';videoUrl.value=draft.videoUrl||'';
      }
      drawSections();drawGifts(draft?.template===template().id&&draft.giftData?.length?draft.giftData:[emptyGift()]);
    }

    function download(blob,filename) {
      const href=URL.createObjectURL(blob),a=document.createElement('a');
      a.href=href;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(href),2000);
    }
    async function copy(input,status,message) {
      input.focus();input.select();
      try { await navigator.clipboard.writeText(input.value); status.textContent=message; }
      catch { status.textContent='El enlace está seleccionado. Puedes copiarlo.'; }
    }
    const orderKey=id=>'kr-invitaciones-pedido-'+id;
    const id=searchParams.get('pedido');
    const nativeToken=new URLSearchParams(location.hash.slice(1)).get('clave');
    let orderToken, stored, guestRows=[];
    try { stored=JSON.parse(localStorage.getItem(orderKey(id))); } catch {}
    orderToken=nativeToken||stored?.token;

    let guestMode='',guestMax=0,editId=null,guestPage=0,guestFamily=false,guestAccess='code';
    const guestEdit=byId('guest-edit');
    function editGuest(row=null) {
      editId=row?.id||null;
      byId('guest-edit-name').value=row?.name||'';
      byId('guest-edit-max').value=row?.companions_max??guestMax;
      byId('guest-edit-max').max=String(guestMax);
      guestEdit.hidden=false;
      byId('guest-edit-name').focus();
    }
    async function refreshGuests() {
      const list=await jsonApi('/pedidos/'+id+'/invitados',{token:orderToken});
      guestRows=list.rows;guestMode=list.mode;guestMax=list.max;guestFamily=list.childrenAllowed;guestAccess=list.rosterAccess;
      nameDelivery(list.name);
      const responses=guestRows.filter(row=>row.answered_at!=null).length;
      byId('guest-totals').textContent='Respuestas: '+responses+' · Confirmaciones: '+list.attending+' · Personas: '+list.people+
        (guestFamily?' · Adultos: '+list.adults+' · Niños: '+list.children:'');
      for(const th of document.querySelectorAll('[data-family-count]'))th.hidden=!guestFamily;
      byId('guest-add').hidden=guestMode!=='roster';
      guestFilter();
    }
    async function saveGuestEdit(data) {
      const status=byId('guest-status');
      status.textContent='Guardando…';
      try {
        await jsonApi('/pedidos/'+id+'/editar-invitados',{method:'POST',body:data,token:orderToken});
        guestEdit.hidden=true;
        await refreshGuests();
        status.textContent='Lista actualizada.';
      }catch(error){ status.textContent=report(error); }
    }
    function guestFilter() {
      const normalize=value=>value.toLocaleLowerCase('es-MX').normalize('NFD').replace(/\p{M}/gu,'').trim();
      const term=normalize(byId('guest-search').value);
      const matching=guestRows.filter(row=>normalize(row.name).includes(term));
      const limit=12,pages=Math.max(1,Math.ceil(matching.length/limit));
      guestPage=Math.max(0,Math.min(guestPage,pages-1));
      byId('guest-pagination').hidden=pages<=1;
      byId('guest-prev').disabled=guestPage===0;
      byId('guest-next').disabled=guestPage===pages-1;
      byId('guest-page-label').textContent=(guestPage+1)+' de '+pages;
      if(!matching.length) {
        const row=document.createElement('tr'),cell=document.createElement('td');
        cell.colSpan=guestFamily?7:5;cell.textContent=term?'No encontramos invitados con ese nombre.':'Todavía no hay personas en la lista.';
        row.append(cell);byId('guest-rows').replaceChildren(row);return;
      }
      byId('guest-rows').replaceChildren(...matching.slice(guestPage*limit,(guestPage+1)*limit).map(row=>{
        const tr=document.createElement('tr');
        const response=row.attending==null?'Pendiente':row.attending?'Sí asistirá':'No asistirá';
        const companion=row.companions_max==null?'—':(row.attending?row.party-1:0)+' de '+row.companions_max;
        const total=row.companions_max==null?row.party:row.party+' de '+(row.companions_max+1);
        const children=row.children||0;
        const fields=[['Nombre',row.name],['Respuesta',response],['Total con titular',total],
          ['Acompañantes',companion],...(guestFamily?[['Adultos',row.party-children],['Niños',children]]:[])];
        for(const [label,value] of fields){
          const cell=document.createElement('td');cell.dataset.label=label;cell.textContent=value;tr.append(cell);
        }
        const actions=document.createElement('td');tr.append(actions);
        function action(name,fn){
          const button=document.createElement('button');button.type='button';button.className='build-link';
          button.textContent=name;button.onclick=fn;actions.append(button);
        }
        if(row.id){
          action('Editar',()=>editGuest(row));
          action('Quitar',()=>{
            if(confirm('¿Quitar a '+row.name+'? Su pase dejará de funcionar.'))void saveGuestEdit({action:'remove',id:row.id});
          });
        }
        if(row.claim_code&&guestAccess==='code'){
          action('Copiar código',async()=>{
            try {
              await navigator.clipboard.writeText(row.claim_code);
              byId('guest-status').textContent='Código copiado para '+row.name+'.';
            }catch{
              byId('guest-status').textContent='Código para '+row.name+': '+row.claim_code;
            }
          });
        }
        return tr;
      }));
    }
    byId('guest-add').onclick=()=>editGuest();
    byId('guest-cancel').onclick=()=>{guestEdit.hidden=true;};
    guestEdit.addEventListener('submit',event=>{
      event.preventDefault();
      void saveGuestEdit({action:'save',id:editId,name:byId('guest-edit-name').value,max:byId('guest-edit-max').valueAsNumber});
    });
    function nameDelivery(name) {
      const title=byId('delivery-event-name');
      title.hidden=!name;
      title.textContent=name||'';
      if(name)document.title=name+' · KR Invitaciones';
    }
    async function delivery() {
      if(!id)return;
      const receipt=byId('recibo');
      receipt.hidden=false;
      const status=byId('delivery-status');
      if(!orderToken){status.textContent='Abre el enlace privado de la invitación para recuperar el acceso.';return;}
      status.textContent='Consultando el estado…';
      try {
        const order=await jsonApi('/pedidos/'+encodeURIComponent(id),{token:orderToken});
        nameDelivery(order.name);
        byId('delivery-title').textContent=order.paid||order.direct?'¡Gracias por crear tu invitación con KR!':order.canPublishDirectly?'Tu invitación está lista para publicar':'Estado de tu compra';
        status.textContent={pending:order.canPublishDirectly?'Puedes publicarla desde aquí.':'Pedido guardado. El pago sigue pendiente y tu invitación se publicará cuando se confirme.',scheduled:'Tu invitación está programada.',published:'Tu invitación está activa.',expired:'La vigencia de tu invitación terminó.'}[order.state];
        const activation=order.activatesOnPayment?(order.canPublishDirectly?'Al publicar la invitación':'Al confirmarse el pago'):dates.format(order.activeFrom||order.quote.startsAt);
        byId('delivery-dates').textContent='Activación: '+activation+' · Vencimiento: '+dates.format(order.quote.expiresAt)+' (hora de Ciudad de México).';
        byId('delivery-publish').hidden=!order.canPublishDirectly;
        const resume=byId('delivery-resume');resume.hidden=order.canPublishDirectly||order.state!=='pending'||!stored?.checkoutUrl;
        if(!resume.hidden)resume.href=stored.checkoutUrl;
        byId('delivery-files').hidden=!order.publicUrl;
        if(order.publicUrl) {
          byId('delivery-url').value=order.publicUrl;
          byId('delivery-qr').src=KRQR.encode(order.publicUrl);
          byId('delivery-share-status').textContent=order.state==='scheduled'?'El enlace y el QR funcionarán a partir de la activación indicada.':'';
        }
        const albumUrl=order.publicUrl&&order.quote.sharedAlbum?order.publicUrl+'/album':'';
        byId('delivery-album').hidden=!albumUrl;
        if(albumUrl) {
          byId('delivery-album-url').value=albumUrl;
          byId('delivery-album-open').href=albumUrl;
          byId('delivery-album-qr').src=KRQR.encode(albumUrl);
          byId('delivery-album-status').textContent=order.state==='scheduled'?'El enlace y el QR funcionarán cuando se active la invitación.':'';
        }
        byId('delivery-guest').hidden=!order.publicUrl||!order.quote.hasGuestList;
        if(!byId('delivery-guest').hidden) {
          const panelUrl=new URL(location.href);panelUrl.hash=new URLSearchParams({clave:orderToken}).toString();
          byId('guest-private-link').value=panelUrl.href;byId('guest-limit').textContent='Exporta tu lista antes del '+dates.format(order.quote.expiresAt)+' (hora de Ciudad de México).';
          await refreshGuests();
        }
      } catch(error){ status.textContent=report(error); }
    }
    byId('delivery-publish').onclick=async event=>{
      const button=event.currentTarget;
      const status=byId('delivery-status');
      button.disabled=true;status.textContent='Preparando la invitación…';
      try {
        await jsonApi('/pedidos/'+encodeURIComponent(id)+'/publicar',{method:'POST',token:orderToken});
        await delivery();
      } catch(error){status.textContent=report(error);}
      finally{button.disabled=false;}
    };
    byId('delivery-refresh').addEventListener('click',delivery);
    byId('guest-search').addEventListener('input',()=>{guestPage=0;guestFilter();});
    byId('guest-prev').onclick=()=>{guestPage--;guestFilter();};
    byId('guest-next').onclick=()=>{guestPage++;guestFilter();};
    byId('delivery-copy').addEventListener('click',()=>copy(byId('delivery-url'),byId('delivery-share-status'),'Enlace copiado'));
    byId('guest-copy').addEventListener('click',()=>copy(byId('guest-private-link'),byId('guest-status'),'Enlace privado copiado'));
    byId('delivery-album-copy').onclick=()=>copy(byId('delivery-album-url'),byId('delivery-album-status'),'Enlace del álbum copiado');
    const qrDialog=byId('qr-print-dialog'),qrFormat=byId('qr-print-format');
    const foldToggle=byId('qr-fold-toggle');
    let qrTarget='invitacion',qrFlat=false;
    let paperModule;
    const qrCode=target=>byId(target==='album'?'delivery-album-qr':'delivery-qr');
    async function qrPreview() {
      const format=qrFormat.value,target=qrTarget,flat=qrFlat;
      const preview=paperModule??=import('./kr-origami-view.mjs?v=3');
      const {foldSetup,paperFigures,drawPaperPreview}=await preview;
      if(format!==qrFormat.value||target!==qrTarget||flat!==qrFlat||!qrDialog.open)return;
      const model=paperFigures[format];
      const label=target==='album'?'Álbum privado':'Invitación';
      const canvas=byId('qr-paper-canvas');
      byId('qr-print-description').textContent=model?.description||'Una hoja tamaño carta con el código al centro.';
      byId('qr-print-steps').replaceChildren(...(model?[foldSetup,...model.steps]:[]).map(step=>{
        const item=document.createElement('li');item.textContent=step;return item;
      }));
      foldToggle.hidden=!model;
      foldToggle.textContent=qrFlat?'Ver figura armada':'Ver plano de dobleces';
      foldToggle.setAttribute('aria-pressed',String(qrFlat));
      canvas.setAttribute('aria-label',model?(qrFlat?'Plano de dobleces de ':'Figura armada de ')+model.name.toLocaleLowerCase('es-MX'):'Hoja con QR');
      await drawPaperPreview(canvas,format,qrCode(target).src,label,!flat);
    }
    const updateQrPreview=()=>void qrPreview().catch(()=>{byId('qr-print-status').textContent='La vista previa no se pudo cargar. Puedes descargar el PDF.';});
    for(const button of document.querySelectorAll('[data-qr-open]'))button.onclick=()=>{
      qrTarget=button.dataset.qrOpen;qrFormat.value='hoja';qrFlat=false;
      byId('qr-print-title').textContent=qrTarget==='album'?'Imprimir el QR del álbum':'Imprimir el QR de la invitación';
      byId('qr-print-status').textContent='';
      qrDialog.showModal();updateQrPreview();
    };
    qrFormat.onchange=()=>{qrFlat=false;updateQrPreview();};
    foldToggle.onclick=()=>{qrFlat=!qrFlat;updateQrPreview();};
    byId('qr-print-close').onclick=()=>qrDialog.close();
    byId('qr-print-download').onclick=async event=>{
      const button=event.currentTarget,status=byId('qr-print-status'),format=qrFormat.value,target=qrTarget;
      button.disabled=true;status.textContent='Preparando el PDF…';
      try {
        const response=await fetch(apiRoot+'/pedidos/'+id+'/qr/'+target+'/'+format+'.pdf',{headers:{Authorization:'Bearer '+orderToken},credentials:'omit'});
        if(!response.ok)throw new Error('El PDF ya no está disponible.');
        download(await response.blob(),'qr-'+target+'-'+format+'.pdf');
        status.textContent='PDF listo.';
      }catch(error){status.textContent=report(error);}
      finally{button.disabled=false;}
    };
    byId('delivery-download-qr').addEventListener('click',async()=>{
      try {
        const target=qrTarget,img=qrCode(target);await img.decode();
        const canvas=document.createElement('canvas');canvas.width=canvas.height=640;
        const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.fillStyle='#fff';ctx.fillRect(0,0,640,640);ctx.drawImage(img,0,0,640,640);
        const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
        if(blob)download(blob,'qr-'+target+'.png');
      } catch(error){byId('qr-print-status').textContent=report(error);}
    });
    for(const button of document.querySelectorAll('[data-export]'))button.addEventListener('click',async()=>{
      try {
        const endpoint=button.dataset.export;
        const response=await fetch(apiRoot+'/pedidos/'+id+'/'+endpoint,{headers:{Authorization:'Bearer '+orderToken},credentials:'omit'});
        if(!response.ok)throw new Error('Este archivo ya no está disponible.');
        download(await response.blob(),endpoint);
      } catch(error){byId('delivery-status').textContent=report(error);}
    });

    async function configuration() {
      try {
        state.prices=await jsonApi('/config');
        for(const cost of document.querySelectorAll('[data-template-cost]')) {
          const item=state.prices.catalog?.find(entry=>entry.id===cost.dataset.templateCost);
          const exists=['Fotos y colores',...(item?.video?['video']:[]),...(item?.guestList?['lista de invitados']:[])].join(' · ');
          cost.textContent=(!state.prices.direct&&item?.base?peso(item.base)+' · ':'')+exists+(state.prices.test?' · Prueba':'');
        }
        changed({persist:false});
      } catch { changed({persist:false}); }
    }

    if(privateMode) {
      pay.hidden=true;
      for(const name of ['rsvp-options','public-gallery','cover-position','checkout-review'])byId(name).hidden=true;
      form.querySelectorAll('[data-private-flow]').forEach(section=>{section.hidden=false;});
      form.querySelectorAll('[data-checkout-palette]').forEach(element=>{element.hidden=true;});
      byId('editor-look-title').textContent='Entrada animada';
      byId('editor-look-title').nextElementSibling.textContent='Elige cómo se abrirá la invitación.';
      let motionDraft;
      try { motionDraft=JSON.parse(localStorage.getItem(motionPrefsKey)); } catch {}
      selectEntry(motionDraft?.id||'none');markKind.value=motionDraft?.markKind||'initials';
      markText.value=motionDraft?.mark||'';entryPortrait=motionDraft?.portrait||'';syncEntryContent();
      sync.checked=motionDraft?.sync!==false;
      main.value=motionDraft?.colors?.[0]||template().colors[4];
      trim.value=motionDraft?.colors?.[1]||template().colors[2];
      syncMotion();
      form.addEventListener('input',event=>{
        if(!event.target.matches('#entry-options input,#entry-sync,#entry-main,#entry-trim'))return;
        syncMotion();
        if(canSaveDraft())try {localStorage.setItem(motionPrefsKey,JSON.stringify({...entryDesign(),sync:sync.checked,markKind:markKind.value}));} catch {}
      });
      form.elements.template.addEventListener('change',syncMotion);
    } else {
      for(const id of ['reply','gifts','gallery','program','music','album']){
        const box=byId('feature-'+id);
        if(id==='gallery'||id==='program'||id==='album'||id==='music'){
          box.checked=true;
          box.closest('label').hidden=true;
          box.dispatchEvent(new Event('change',{bubbles:true}));
        }
      }
      const videoControl=form.querySelector('[data-media-slot="video"]');
      if(videoControl) byId('editor-video-tools').prepend(videoControl);
      loadPreferences();setMode(searchParams.get('modo'));
      form.elements.eventType.addEventListener('change',()=>{
        dateBefore.value=eventType()==='boda'?6:2;dateAfter.value=eventType()==='boda'?2:1;
        changed();
      });
      options.addEventListener('change',()=>{
        if(selectedEntry()==='none')return;
        if(!motionDialog.open)motionDialog.showModal();
        playEntry();
      });
      paletteChooser.addEventListener('change',()=>{if(paletteChooser.value!=='')palettes[Number(paletteChooser.value)][1].forEach((color,i)=>{colorFields[i].value=color;});changed();});
      byId('reset-colors').addEventListener('click',()=>{template().colors.forEach((color,i)=>{colorFields[i].value=color;});paletteChooser.value='';changed();});
      byId('add-gift').addEventListener('click',()=>{const items=giftValues();if(items.length<8){drawGifts([...items,emptyGift()]);giftRows.lastElementChild.querySelector('input').focus();changed();}});
      pay.addEventListener('click',async()=>{
        if(ordering||!state.quote||!state.prices?.enabled)return;
        const {data,result}=state.quote;
        if(!state.prices.direct&&!data.invitation.email){checkoutStatus.textContent='Agrega el correo de contacto antes de pagar.';form.elements.email.closest('details').open=true;form.elements.email.focus();return;}
        if(!state.attempt||state.attempt.quoteId!==result.quoteId){
          const token=[...crypto.getRandomValues(new Uint8Array(32))].map(byte=>byte.toString(16).padStart(2,'0')).join('');
          state.attempt={quoteId:result.quoteId,key:crypto.randomUUID(),token};
        }
        ordering=true;
        pay.disabled=true;checkoutStatus.textContent=state.prices.direct?'Preparando la invitación…':state.prices.pending?'Guardando el pedido…':'Preparando el pago…';
        try {
          const attempt=state.attempt;
          let body={...data,quoteId:result.quoteId};
          if(data.media.videoHash){
            const video=selectedVideo();
            if(!video)throw new Error('Vuelve a seleccionar el archivo de video.');
            const multipart=new FormData();multipart.set('invitation',JSON.stringify(body));multipart.set('video',video);body=multipart;
          }
          const order=await jsonApi('/pedidos',{method:'POST',token:attempt.token,key:attempt.key,body});
          try { localStorage.setItem(orderKey(order.id),JSON.stringify({token:attempt.token,checkoutUrl:order.checkoutUrl})); } catch {}
          if(order.checkoutUrl){location.assign(order.checkoutUrl);return;}
          const dest=new URL(location.href);dest.searchParams.set('pedido',order.id);dest.hash='recibo';location.assign(dest.href);
        } catch(error){checkoutStatus.textContent=report(error);pay.disabled=false;}
        finally { ordering=false; }
      });

    }

    if(!privateMode){void configuration();void delivery();}
    return { preferenceKey, isOrdering:()=>ordering, changed, setMode, theme, design, entryDesign, drawPhotos, preview, isPublic:!privateMode };
  }

  window.KRAutoservicio={setup};
})();
