(() => {
  'use strict';

  const {templates} = KREvents;
  const requested = new URLSearchParams(location.search).get('plantilla');
  const template = requested ? templates.find(item=>item.id===requested) : templates[0];
  const main = document.getElementById('contenido');
  if (!template) {
    main.innerHTML = '<section class="event-container event-section"><h1>No encontramos esa invitación.</h1><p>Abre otra plantilla desde la galería de KR.</p><a class="event-button" href="invitaciones.html#plantillas">Ver plantillas</a></section>';
    return;
  }

  const {event,image,gallery,clip,layout} = template;
  const start = new Date(event.starts);
  const end = new Date(start.getTime() + event.duration * 60000);
  const zone = 'America/Mexico_City';
  const fullDate = new Intl.DateTimeFormat('es-MX',{dateStyle:'full',timeZone:zone}).format(start);
  const day = fullDate[0].toUpperCase() + fullDate.slice(1);
  const hour = new Intl.DateTimeFormat('es-MX',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:zone}).format(start);
  const quoteUrl = `invitaciones.html?plantilla=${template.id}#cotizar-invitacion`;
  const catalogUrl = `invitaciones.html?evento=${event.id}#plantillas`;
  const newTab = 'target="_blank" rel="noopener noreferrer"';
  const [paper,ink,accent,soft,cover] = template.colors;
  const variables = {'--event-paper':paper,'--event-ink':ink,'--event-accent':accent,'--event-soft':soft,'--event-cover':cover};
  for (const [name,value] of Object.entries(variables)) document.body.style.setProperty(name,value);
  document.body.classList.add(`event-${layout}`);
  document.title = `${event.names} · ${template.name} | KR Invitaciones`;
  document.getElementById('template-quote').href = quoteUrl;
  document.querySelector('.event-back').href = catalogUrl;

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

  main.innerHTML = `
    <section class="event-hero event-container" aria-labelledby="event-title">
      <div class="event-visual">
        <img src="${image}" alt="${template.alt}" width="640" height="640" fetchpriority="high">
        ${layout==='cover' ? '<video id="hero-video" muted playsinline loop preload="none" aria-hidden="true" hidden></video>' : ''}
      </div>
      <div class="event-hero-copy">
        <p class="event-kicker">${event.label}</p>
        <h1 id="event-title">${event.names}</h1>
        <p class="event-date"><time datetime="${event.starts}">${day} · ${hour} h</time></p>
        <div class="event-actions">
          <a class="event-button" href="#asistencia">Confirmar asistencia</a>
          <a class="event-button event-secondary" href="#ubicacion">Ver ubicación</a>
        </div>
        ${layout==='cover' ? '<button type="button" class="event-motion" id="toggle-cover" aria-pressed="false">Ver portada con video</button><p class="visually-hidden" id="cover-status" role="status"></p>' : ''}
      </div>
    </section>

    <nav class="event-container event-navigation" aria-label="Secciones de la invitación">
      <a href="#anfitriones">Anfitriones</a><a href="#itinerario">Itinerario</a><a href="#ubicacion">Ubicación</a><a href="#recuerdos">Fotos y música</a><a href="#regalos">Regalos</a>
    </nav>

    <section class="event-container event-section event-intro" id="anfitriones" aria-labelledby="host-heading">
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

    <div class="event-band">
      <section class="event-container event-section event-agenda" id="itinerario" aria-labelledby="agenda-heading">
        <div>
          <h2 id="agenda-heading">Así será el día</h2>
          <p class="event-section-subtitle"><time datetime="${event.starts}">${day}</time></p>
          <div class="event-panel event-dress"><h3>Vestimenta</h3><p><strong>${event.dress[0]}</strong></p><p>${event.dress[1]}</p></div>
        </div>
        <ol class="event-timeline">
          ${event.schedule.map(([time,title,detail])=>`<li><time datetime="${time}">${time}</time><div><h3>${title}</h3><p>${detail}</p></div></li>`).join('')}
        </ol>
      </section>
    </div>

    <section class="event-container event-section" id="ubicacion" aria-labelledby="location-heading">
      <h2 id="location-heading">Dónde nos vemos</h2>
      ${moreSedes ? `<div class="event-actions event-venue-switch" role="group" aria-label="Ubicaciones del evento">${event.locations.map((place,i)=>`<button class="event-button event-secondary" type="button" data-venue="${i}" aria-pressed="false">${place.name.split(' · ')[0]}</button>`).join('')}</div>` : ''}
      <div class="event-map-layout">
        <div class="event-panel event-venue">
          <div aria-live="polite">
            <h3 id="venue-name"></h3><p id="venue-address"></p><p id="venue-access"></p>
          </div>
          <p class="event-meta">Coordenadas <span id="venue-coordinates"></span></p>
          <a class="event-button" id="directions" ${newTab}>Cómo llegar en Google Maps</a>
          <p class="event-meta">La ubicación del mapa es una referencia de muestra.</p>
        </div>
        <iframe class="event-map" id="venue-map" title="Mapa de la ubicación" loading="lazy" referrerpolicy="no-referrer"></iframe>
      </div>
    </section>

    <div class="event-band">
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
      <article class="event-panel event-reply" id="asistencia">
        <h2>¿Nos acompañas?</h2>
        ${replyUrl ? `<a class="event-button" href="${replyUrl}" ${newTab}>Responder al anfitrión</a>` : `
          <p>Prueba cómo confirmarías tu asistencia.</p>
          <form id="event-reply-form" class="event-form">
            <label for="guest-name">Tu nombre</label><input id="guest-name" name="guest" placeholder="Nombre de muestra" maxlength="70" required>
            <label for="guest-answer">¿Podrás asistir?</label><select id="guest-answer" name="answer"><option value="yes">Sí, ahí estaré</option><option value="no">No podré asistir</option></select>
            <label for="guest-party" id="guest-party-label">¿Cuántas personas van, incluyéndote?</label>
            <select id="guest-party" name="party"><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option></select>
            <button class="event-button" type="submit">Preparar respuesta</button>
            <p class="event-feedback" id="reply-status" role="status" hidden></p>
          </form>`}
      </article>
    </section>
    <footer class="event-foot">
      <div class="event-container"><p>${template.name} · Diseño de muestra de KR</p><a class="event-button" href="${quoteUrl}">Cotizar una invitación con este diseño</a><a class="event-inline-link" href="${catalogUrl}">Ver otras plantillas</a></div>
    </footer>`;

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
  function showPhoto(next) {
    photoIndex = (next+gallery.length)%gallery.length;
    const item = gallery[photoIndex];
    const display = document.getElementById('gallery-preview');
    display.alt = item.alt;
    display.src = item.src;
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
      heroVideo.hidden = true;
      motion.setAttribute('aria-pressed','false');
      motion.textContent = 'Ver portada con video';
      return;
    }
    motion.disabled = true;
    try {
      if (!heroVideo.hasAttribute('src')) heroVideo.src = clip;
      heroVideo.muted = true;
      heroVideo.hidden = false;
      await heroVideo.play();
      motion.setAttribute('aria-pressed','true');
      motion.textContent = 'Volver a la foto';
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
    });
  }
})();
