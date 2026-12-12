(() => {
  'use strict';

  const {templates} = KREvents;
  const query = new URLSearchParams(location.search);
  const requested = query.get('plantilla');
  if (query.get('vista') === 'telefono') document.body.classList.add('event-phone-sample');
  const template = requested ? templates.find(item=>item.id===requested) : templates[0];
  const main = document.getElementById('contenido');
  if (!template) {
    main.innerHTML = '<section class="event-container event-section"><h1>No encontramos esa invitación.</h1><p>Abre otra plantilla desde la galería de KR.</p><a class="event-button" href="invitaciones.html#plantillas">Ver plantillas</a></section>';
    return;
  }

  const {event,image,gallery,clip,art} = template;
  const [composition,clock,sequence,monogram] = art;
  const companion = templates.find(item=>item.event.id===event.id && item.id!==template.id);
  const compareUrl = `invitacion.html?plantilla=${companion.id}`;
  const chapters = {h:['anfitriones','Anfitriones'],e:['itinerario','Itinerario'],v:['ubicacion','Ubicación'],m:['recuerdos','Fotos y música']};
  const start = new Date(event.starts);
  const end = new Date(start.getTime() + event.duration * 60000);
  const zone = 'America/Mexico_City';
  const fullDate = new Intl.DateTimeFormat('es-MX',{dateStyle:'full',timeZone:zone}).format(start);
  const day = fullDate[0].toUpperCase() + fullDate.slice(1);
  const hour = new Intl.DateTimeFormat('es-MX',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:zone}).format(start);
  const dateParts = new Intl.DateTimeFormat('es-MX',{day:'numeric',month:'short',timeZone:zone}).formatToParts(start);
  const calendarDay = dateParts.find(part=>part.type==='day').value;
  const calendarMonth = dateParts.find(part=>part.type==='month').value;
  const quoteUrl = `invitaciones.html?plantilla=${template.id}#editor`;
  const catalogUrl = `invitaciones.html?evento=${event.id}#plantillas`;
  const newTab = 'target="_blank" rel="noopener noreferrer"';
  const [paper,ink,accent,soft,cover] = template.colors;
  const variables = {'--event-paper':paper,'--event-ink':ink,'--event-accent':accent,'--event-soft':soft,'--event-cover':cover};
  for (const [name,value] of Object.entries(variables)) document.body.style.setProperty(name,value);
  document.body.dataset.design = template.id;
  document.body.dataset.family = ({arch:'floral',cinema:'deco',sunburst:'retro',ticket:'retro',duet:'floral',poster:'collage',postcard:'retro',orbit:'minimal',diploma:'editorial',program:'deco',chapel:'editorial',album:'collage',vinyl:'retro',journal:'editorial',gallery:'minimal',picnic:'floral'})[composition];
  document.body.classList.add(`composition-${composition}`,`clock-${clock}`);
  document.title = `${event.names} · ${template.name} | KR Invitaciones`;
  document.getElementById('template-quote').href = quoteUrl;
  document.getElementById('template-compare').href = compareUrl;
  document.querySelector('.event-back').href = catalogUrl;
  const price=document.getElementById('demo-price');
  const publisher=location.pathname.startsWith('/pruebas/')?location.origin:'https://kr-invitaciones.kr-publicador-invitaciones.workers.dev';
  if(query.get('vista')!=='telefono') {
    void fetch(publisher+'/api/compra/config').then(response=>response.json()).then(config=>{
      const item=config.catalog?.find(entry=>entry.id===template.id);
      if(config.direct||!item?.base)return;
      const money=new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN',maximumFractionDigits:0});
      price.textContent='Desde '+money.format(item.base/100)+' MXN'+(config.test?' · Prueba':config.pending?' · Referencia':'');
      price.hidden=false;
    }).catch(()=>{});
  }

  const emblems = {
    arch:'M4 20c7-2 11-7 15-15M11 16c-1-3-1-6 2-8 2 3 1 5-2 8ZM14 13c2-4 5-4 8-3-1 3-4 4-8 3ZM5 20c-2-3-1-6 2-8 2 3 1 5-2 8Z',
    cinema:'M3 8h18v12H3zM3 8l-1-4 17-3 1 4-17 3M7 3l3 4m3-5 3 4M10 11l5 3-5 3z',
    sunburst:'M12 2l2.6 6.2 6.9-2-3 6.4 3.3 6-6.8-.9L12 23l-3-5.3-6.8.9 3.3-6-3-6.4 6.9 2Z',
    ticket:'M3 5h18v4a3 3 0 0 0 0 6v4H3v-4a3 3 0 0 0 0-6V5ZM15 5v2m0 3v4m0 3v2',
    duet:'M12 2c0 5 2 8 7 10-5 2-7 5-7 10 0-5-2-8-7-10 5-2 7-5 7-10Z',
    poster:'M4 3l7 18m0-18L4 21M15 3l3 18 3-18',
    postcard:'M3 6h18v12H3zM3 6l9 7 9-7',
    orbit:'M8 18H6a4 4 0 1 1 1-7.9A5 5 0 0 1 17 9a4.5 4.5 0 0 1 1 9H8Z',
    diploma:'m2 9 10-5 10 5-10 5L2 9Zm4 2v5c4 3 8 3 12 0v-5m4-2v5',
    program:'M3 4h18v16H3zM7 8h10m-10 4h10m-10 4h5',
    chapel:'M5 21V10a7 7 0 0 1 14 0v11H5ZM12 9v8m-3-5h6',
    album:'M5 3h16v16H5zM3 7v15h15M6 16l4-5 3 3 2-2 5 5',
    vinyl:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm0-7a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-6-3a6 6 0 0 1 6-6m6 6a6 6 0 0 1-6 6',
    journal:'m4 15 12-12 5 5L9 20l-6 1 1-6Zm9-9 5 5M4 15l5 5',
    gallery:'M3 5h18v14H3zM7 8h10v8H7z',
    picnic:'M4 10h16l-2 10H6L4 10Zm4 0 3-6m5 6-3-6m-4 10v3m6-3v3'
  };
  const icon = path => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
  const pin = icon('M20 10c0 5-8 11-8 11s-8-6-8-11a8 8 0 0 1 16 0Zm-8 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z');
  const arrow = icon('M5 12h14m-6-6 6 6-6 6');
  const play = icon('M9 5l11 7-11 7z');
  const stop = icon('M7 7h10v10H7z');
  const ornament = `<span class="event-action-mark">${icon(emblems[composition])}</span>`;
  document.getElementById('template-compare').insertAdjacentHTML('beforeend', icon('M4 8h15m-4-4 4 4-4 4m5 4H5m4-4-4 4 4 4'));
  document.getElementById('template-quote').insertAdjacentHTML('beforeend', arrow);

  function httpsUrl(value) {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' ? url.href : '';
    } catch {
      return '';
    }
  }

  const albumUrl = httpsUrl(event.albumUrl);
  const replyUrl = httpsUrl(event.replyUrl);
  const gifts = (event.giftLinks || []).map(item=>({...item,url:httpsUrl(item.url)})).filter(item=>item.url);
  const giftActions = gifts.map(item=>`<a class="event-button event-secondary" href="${item.url}" ${newTab}>${item.label}</a>`).join('');
  const spotify = event.playlist;
  const spotifyUrl = `https://open.spotify.com/playlist/${spotify.id}`;
  const moreSedes = event.locations.length > 1;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const schedulePhotos = [{src:image},...gallery.filter(item=>item.src!==image)];
  const down = icon('M12 4v16m-6-6 6 6 6-6');
  const venueName = event.locations[0].name.split(' · ').at(-1);

  main.innerHTML = `
    <section class="event-hero event-container" aria-labelledby="event-title">
      <div class="event-visual">
        <img src="${image}" alt="${template.alt}" width="640" height="640" fetchpriority="high">
        <video id="hero-video" muted playsinline loop preload="none" aria-hidden="true" hidden></video>
      </div>
      <span class="event-emblem" aria-hidden="true">${monogram}</span>
      <div class="event-hero-copy">
        <p class="event-kicker">${event.label}</p>
        <div class="event-title-frame"><h1 id="event-title">${event.names}</h1></div>
        <p class="event-date"><time datetime="${event.starts}">${day} · ${hour} h</time></p>
        <p class="event-hero-venue">${venueName}</p>
        <p class="event-date-stamp" aria-hidden="true"><b>${calendarDay}</b> <span>${calendarMonth}<br>${hour} h</span></p>
        <div class="event-actions">
          <a class="event-button event-accept" href="#asistencia">${ornament}<span>Confirmar asistencia</span></a>
          <a class="event-button event-secondary event-go" href="#ubicacion">${pin}<span>Ver ubicación</span></a>
        </div>
        <button type="button" class="event-motion" id="toggle-cover" aria-pressed="false">${play}<span>Ver portada con video</span></button><p class="visually-hidden" id="cover-status" role="status"></p>
      </div>
      <a class="event-next-section" href="#${chapters[sequence[0]][0]}">Ver detalles ${down}</a>
    </section>

    <nav class="event-container event-navigation" aria-label="Secciones de la invitación">
      ${[...sequence].map(key=>`<a href="#${chapters[key][0]}">${chapters[key][1]}</a>`).join('')}<a href="#regalos">Regalos</a>
    </nav>

    <section class="event-container event-section event-intro" id="anfitriones" data-chapter="h" aria-labelledby="host-heading">
      <div>
        <p class="event-kicker">Anfitriones</p>
        <h2 id="host-heading">Nos dará gusto verte</h2>
        <p class="event-hosts">${event.hosts}</p>
        <p>${event.welcome}</p>
      </div>
      <aside class="event-panel event-countdown" aria-label="Cuenta regresiva para el evento">
        <h3 id="countdown-title">Falta para la celebración</h3>
        <dl id="countdown">
          ${['Días','Horas','Min','Seg'].map((label,index)=>`<div><dt>${label}</dt><dd data-count="${index}">–</dd></div>`).join('')}
        </dl>
        <button class="event-button event-secondary" id="save-calendar" type="button">Guardar en mi calendario</button>
      </aside>
    </section>

    <div class="event-band" data-chapter="e">
      <section class="event-container event-section event-agenda" id="itinerario" aria-labelledby="agenda-heading">
        <header class="event-agenda-heading">
          <h2 id="agenda-heading">Así será el día</h2>
          <p class="event-section-subtitle"><time datetime="${event.starts}">${day}</time></p>
        </header>
        <figure class="event-agenda-scene" aria-hidden="true">
          <div class="event-scene-photos">
            ${schedulePhotos.map(({src},i)=>`<img src="${src}" width="640" height="640" alt="" loading="lazy"${i===0?' class="is-current"':''}>`).join('')}
          </div>
          <figcaption><span id="scene-hour">${event.schedule[0][0]} h</span><span id="scene-title">${event.schedule[0][1]}</span></figcaption>
        </figure>
        <ol class="event-timeline" aria-label="Actividades del evento">
          ${event.schedule.map(([time,title,detail],i)=>`<li>
            <button type="button" class="event-program-stop" data-stop="${i}" aria-pressed="${i===0}">
              <time datetime="${time}">${time} h</time><span class="event-stop-name">${title}</span>${arrow}
            </button>
            <p>${detail}</p>
          </li>`).join('')}
        </ol>
        <div class="event-panel event-dress"><h3>Vestimenta</h3><p><strong>${event.dress[0]}</strong></p><p>${event.dress[1]}</p></div>
      </section>
    </div>

    <section class="event-container event-section" id="ubicacion" data-chapter="v" aria-labelledby="location-heading">
      <h2 id="location-heading">Dónde nos vemos</h2>
      ${moreSedes ? `<div class="event-actions event-venue-switch" role="group" aria-label="Ubicaciones del evento">${event.locations.map((place,i)=>`<button class="event-button event-secondary" type="button" data-venue="${i}" aria-pressed="false">${place.name.split(' · ')[0]}</button>`).join('')}</div>` : ''}
      <div class="event-map-layout">
        <div class="event-panel event-venue">
          <div aria-live="polite">
            <h3 id="venue-name"></h3><p id="venue-address"></p><p id="venue-access"></p>
          </div>
          <p class="event-meta">Coordenadas <span id="venue-coordinates"></span></p>
          <a class="event-button" id="directions" ${newTab}>${pin} Cómo llegar en Google Maps</a>
          <p class="event-meta">La ubicación del mapa es una referencia de muestra.</p>
        </div>
        <iframe class="event-map" id="venue-map" title="Mapa de la ubicación" loading="lazy" referrerpolicy="no-referrer"></iframe>
      </div>
    </section>

    <div class="event-band" data-chapter="m">
      <section class="event-container event-section" id="recuerdos" aria-labelledby="media-heading">
        <h2 id="media-heading">Fotos, video y música</h2>
        <div class="event-gallery">
          ${gallery.map((item,i)=>`<button class="event-gallery-image" data-photo="${i}" type="button" aria-label="Ampliar foto. ${item.alt}"><img src="${item.src}" width="640" height="640" alt="${item.alt}" loading="lazy"></button>`).join('')}
          <figure class="event-video-card"><video src="${clip}" poster="${image}" controls playsinline preload="none" aria-label="Video ambiental de muestra"></video><figcaption>Video ambiental de muestra</figcaption></figure>
        </div>
        <div class="event-extras">
          <article class="event-panel">
            <h3>Playlist de la celebración</h3><p>${spotify.name} · Playlist pública de muestra.</p>
            <details id="playlist-preview"><summary class="event-button event-secondary">Ver playlist aquí</summary>
              <iframe id="spotify-frame" title="Playlist de muestra en Spotify" loading="lazy" allow="encrypted-media; fullscreen; picture-in-picture" referrerpolicy="no-referrer"></iframe>
            </details>
            <a class="event-inline-link" href="${spotifyUrl}" ${newTab}>Abrir en Spotify</a>
          </article>
          <article class="event-panel" id="album">
            <h3>Álbum compartido</h3><p>Comparte tus fotos y videos con quienes organizaron el evento.</p>
            ${albumUrl ? `<a class="event-button" href="${albumUrl}" ${newTab}>Abrir carpeta compartida</a>` : `
              <details><summary class="event-button event-secondary">Probar cómo compartir fotos</summary>
                <p class="event-meta">En esta prueba, los archivos se quedan en tu dispositivo. En una invitación real puedes abrir la carpeta de Drive que comparta el anfitrión.</p>
                <label for="album-files">Elegir fotos o videos</label>
                <input id="album-files" type="file" accept="image/*,video/*" multiple>
                <p id="album-status" class="event-meta" role="status"></p>
              </details>`}
          </article>
        </div>
      </section>
    </div>

    <section class="event-container event-section event-end" aria-label="Regalos y asistencia">
      <article class="event-panel event-gifts" id="regalos">
        <h2>Mesa de regalos</h2><p>${event.gifts[0]}</p>
        <details><summary>Ver sugerencia de regalo</summary><p>${event.gifts[1]}</p>${giftActions}</details>
      </article>
      <article class="event-panel event-reply" id="asistencia" tabindex="-1">
        <h2>¿Nos acompañas?</h2>
        ${replyUrl ? `<a class="event-button" href="${replyUrl}" ${newTab}>Responder al anfitrión</a>` : `
          <p>Prueba cómo confirmarías tu asistencia.</p>
          <form id="event-reply-form" class="event-form">
            <label for="guest-name">Tu nombre</label><input id="guest-name" name="guest" placeholder="Nombre de muestra" maxlength="70" required>
            <label for="guest-answer">¿Podrás asistir?</label><select id="guest-answer" name="answer"><option value="yes">Sí, ahí estaré</option><option value="no">No podré asistir</option></select>
            <label for="guest-party" id="guest-party-label">¿Cuántas personas van, incluyéndote?</label>
            <select id="guest-party" name="party"><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option></select>
            <button class="event-button" type="submit">${ornament}<span>Preparar respuesta</span></button>
            <p class="event-feedback" id="reply-status" role="status" hidden></p>
          </form>`}
      </article>
    </section>
    <footer class="event-foot">
      <div class="event-container"><p>${template.name} · Diseño de muestra de KR</p><a class="event-button" href="${quoteUrl}">Usar esta plantilla</a><a class="event-inline-link" href="${compareUrl}">Comparar con ${companion.name}</a></div>
    </footer>`;
  const endSection = main.querySelector('.event-end');
  endSection.before(...[...sequence].map(key=>main.querySelector(`[data-chapter="${key}"]`)));

  const program = main.querySelector('.event-timeline');
  const stops = [...program.querySelectorAll('[data-stop]')];
  const sceneImages = [...main.querySelectorAll('.event-scene-photos img')];
  const sceneHour = document.getElementById('scene-hour');
  const sceneTitle = document.getElementById('scene-title');
  const programScene = main.querySelector('.event-agenda-scene');
  let selectedStop = 0;
  function selectStop(index) {
    if (selectedStop===index) return;
    selectedStop = index;
    programScene.dataset.moment = String(index);
    const [time,title] = event.schedule[index];
    stops.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
    sceneImages.forEach((photo,i)=>photo.classList.toggle('is-current',i===index%sceneImages.length));
    sceneHour.textContent = `${time} h`;
    sceneTitle.textContent = title;
    if (!reducedMotion.matches && sceneTitle.animate) {
      sceneTitle.getAnimations().forEach(animation=>animation.cancel());
      sceneTitle.animate([{opacity:.45,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:290,easing:'ease-out'});
    }
  }
  program.addEventListener('click',event=>{
    const button = event.target.closest('[data-stop]');
    if (button) selectStop(Number(button.dataset.stop));
  });

  if ('IntersectionObserver' in window && !reducedMotion.matches) {
    const entrance = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('event-enter');
        entrance.unobserve(entry.target);
      }
    }, {rootMargin:'0px 0px -12% 0px'});
    for (const element of main.querySelectorAll('.event-section h2, .event-timeline li, .event-agenda-scene, .event-countdown, .event-gallery > *')) {
      entrance.observe(element);
    }
  }

  function showVenue(index) {
    const venue = event.locations[index];
    const {lat,lng} = venue;
    const coords = `${lat},${lng}`;
    for (const button of main.querySelectorAll('[data-venue]')) button.setAttribute('aria-pressed',String(Number(button.dataset.venue)===index));
    document.getElementById('venue-name').textContent = venue.name;
    document.getElementById('venue-address').textContent = venue.address;
    document.getElementById('venue-access').textContent = venue.access;
    document.getElementById('venue-coordinates').textContent = coords.replace(',',', ');
    const directions = new URL('https://www.google.com/maps/dir/');
    directions.search = new URLSearchParams({api:'1',destination:coords});
    document.getElementById('directions').href = directions.href;
    const map = new URL('https://www.openstreetmap.org/export/embed.html');
    const bounds = [lng-.004,lat-.0027,lng+.004,lat+.0027].map(n=>n.toFixed(5)).join(',');
    map.search = new URLSearchParams({bbox:bounds,layer:'mapnik',marker:coords});
    const frame = document.getElementById('venue-map');
    frame.title = `Mapa de ${venue.name}`;
    frame.src = map.href;
  }

  for (const button of main.querySelectorAll('[data-venue]')) button.addEventListener('click',()=>showVenue(Number(button.dataset.venue)));
  showVenue(0);

  const countdownTitle = document.getElementById('countdown-title');
  const countdown = document.getElementById('countdown');
  const counters = countdown.querySelectorAll('[data-count]');
  function tick() {
    const remaining = Math.ceil((start-Date.now())/1000);
    if (remaining <= 0) {
      countdown.hidden = true;
      countdownTitle.textContent = Date.now() >= end ? 'La celebración ya pasó' : '¡Ya comenzó la celebración!';
      return false;
    }
    const values = [Math.floor(remaining/86400),Math.floor(remaining%86400/3600),Math.floor(remaining%3600/60),remaining%60];
    counters.forEach((element,index)=>{element.textContent = String(values[index]).padStart(2,'0');});
    return true;
  }
  if (tick()) {
    const clock = setInterval(()=>{if (!tick()) clearInterval(clock);},1000);
  }

  document.getElementById('save-calendar').addEventListener('click',() => {
    const stamp = date=>date.toISOString().replace(/[-:]|\.\d{3}/g,'');
    const clean = text=>text.replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/[,;]/g,'\\$&');
    const where = event.locations[0];
    const lines = [
      'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//KR//Invitaciones//ES','BEGIN:VEVENT',
      `UID:${template.id}@invitaciones.kr`,`DTSTAMP:${stamp(new Date())}`,
      `DTSTART:${stamp(start)}`,`DTEND:${stamp(end)}`,
      `SUMMARY:${clean(event.names)} (invitación de muestra)`,
      `LOCATION:${clean(where.name + ', ' + where.address)}`,
      `GEO:${where.lat};${where.lng}`,'END:VEVENT','END:VCALENDAR',''
    ];
    const url = URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/calendar;charset=utf-8'}));
    const download = document.createElement('a');
    download.href = url;
    download.download = `${template.id}.ics`;
    document.body.append(download);
    download.click();
    download.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
  });

  const dialog = document.getElementById('event-gallery-dialog');
  let photoIndex = 0;
  let galleryTrigger;
  let photoGesture;
  const galleryPreview = document.getElementById('gallery-preview');
  galleryPreview.addEventListener('load',()=>{
    if (reducedMotion.matches || !dialog.open || !galleryPreview.animate) return;
    galleryPreview.animate([{opacity:.55,scale:.985},{opacity:1,scale:1}],{duration:420,easing:'ease-out'});
  });
  function showPhoto(next) {
    photoIndex = (next+gallery.length)%gallery.length;
    const item = gallery[photoIndex];
    galleryPreview.alt = item.alt;
    galleryPreview.src = item.src;
    document.getElementById('gallery-caption').textContent = item.alt;
    document.getElementById('gallery-position').textContent = `${photoIndex+1} de ${gallery.length}`;
  }
  for (const button of main.querySelectorAll('[data-photo]')) button.addEventListener('click',() => {
    galleryTrigger = button;
    showPhoto(Number(button.dataset.photo));
    dialog.showModal();
  });
  document.getElementById('close-gallery').addEventListener('click',()=>dialog.close());
  document.getElementById('gallery-prev').addEventListener('click',()=>showPhoto(photoIndex-1));
  document.getElementById('gallery-next').addEventListener('click',()=>showPhoto(photoIndex+1));
  dialog.addEventListener('close',()=>galleryTrigger?.focus({preventScroll:true}));
  dialog.addEventListener('keydown',event=>{
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') showPhoto(photoIndex + (event.key==='ArrowLeft' ? -1 : 1));
  });

  galleryPreview.addEventListener('pointerdown',event=>{
    if (event.pointerType !== 'touch' || !event.isPrimary) return;
    photoGesture = {id:event.pointerId,x:event.clientX,y:event.clientY};
    galleryPreview.setPointerCapture(event.pointerId);
  });
  galleryPreview.addEventListener('pointerup',event=>{
    if (event.pointerId !== photoGesture?.id) return;
    const dx = event.clientX - photoGesture.x;
    const dy = event.clientY - photoGesture.y;
    photoGesture = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)*1.3) showPhoto(photoIndex + (dx < 0 ? 1 : -1));
  });
  galleryPreview.addEventListener('lostpointercapture',()=>{photoGesture = null;});

  const playlist = document.getElementById('playlist-preview');
  playlist.addEventListener('toggle',() => {
    const frame = document.getElementById('spotify-frame');
    if (playlist.open && !frame.hasAttribute('src')) frame.src = `https://open.spotify.com/embed/playlist/${spotify.id}`;
  });

  const heroVideo = document.getElementById('hero-video');
  const motion = document.getElementById('toggle-cover');
  motion?.addEventListener('click', async () => {
    if (motion.getAttribute('aria-pressed')==='true') {
      heroVideo.pause();
      heroVideo.classList.remove('is-playing');
      heroVideo.hidden = true;
      motion.setAttribute('aria-pressed','false');
      motion.innerHTML = `${play}<span>Ver portada con video</span>`;
      return;
    }
    motion.disabled = true;
    try {
      if (!heroVideo.hasAttribute('src')) heroVideo.src = clip;
      heroVideo.muted = true;
      heroVideo.hidden = false;
      await heroVideo.play();
      heroVideo.classList.add('is-playing');
      motion.setAttribute('aria-pressed','true');
      motion.innerHTML = `${stop}<span>Volver a la foto</span>`;
    } catch {
      heroVideo.hidden = true;
      document.getElementById('cover-status').textContent = 'No se pudo reproducir el video de portada.';
    } finally {
      motion.disabled = false;
    }
  });

  const files = document.getElementById('album-files');
  files?.addEventListener('change',() => {
    const count = files.files.length;
    document.getElementById('album-status').textContent = count ? `Seleccionaste ${count} ${count===1?'archivo':'archivos'} en esta prueba.` : '';
  });

  const reply = document.getElementById('event-reply-form');
  if (reply) {
    const feedback = document.getElementById('reply-status');
    reply.addEventListener('input',()=>{feedback.hidden=true;});
    reply.elements.answer.addEventListener('change',() => {
      const unable = reply.elements.answer.value==='no';
      document.getElementById('guest-party-label').hidden = unable;
      reply.elements.party.hidden = reply.elements.party.disabled = unable;
    });
    reply.addEventListener('submit',event => {
      event.preventDefault();
      const name = reply.elements.guest.value.trim();
      if (!name) {
        feedback.textContent = 'Escribe un nombre para preparar la respuesta de muestra.';
        feedback.hidden = false;
        reply.elements.guest.focus();
        return;
      }
      const guests = Number(reply.elements.party.value);
      feedback.textContent = reply.elements.answer.value==='yes'
        ? `${name}, tu respuesta de prueba indica ${guests} ${guests===1?'persona confirmada':'personas confirmadas'}.`
        : `${name}, tu respuesta de prueba indica que no podrás asistir.`;
      feedback.hidden = false;
      feedback.classList.remove('event-enter');
      requestAnimationFrame(()=>feedback.classList.add('event-enter'));
    });
  }
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    void import('./kr-entradas.mjs?v=1').then(({recommendedEntry,renderEntry})=>{
      const names=event.names.match(/\p{L}+/gu)||[];
      const mark=names.filter(word=>word.toLowerCase()!=='y').slice(0,2).map(word=>[...word][0]).join('').toUpperCase();
      document.body.insertAdjacentHTML('afterbegin',renderEntry(recommendedEntry(composition),{
        mark,colors:[cover,accent],image
      }));
      const layer=document.querySelector('.kr-motion-play');
      layer?.addEventListener('animationend',event=>{if(event.target===layer)layer.remove();});
    }).catch(()=>{});
  }
})();
