
const youtube = new Set(['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com','youtu.be','www.youtube-nocookie.com']);
const spotify = new Set(['open.spotify.com','spotify.link','spotify.app.link']);
const apple = new Set(['music.apple.com','embed.music.apple.com']);
export const musicHosts = new Set([...youtube,...spotify,...apple,'soundcloud.com','www.soundcloud.com','on.soundcloud.com']);
export const musicPurposes = new Set(['song','playlist','collaborate']);
export const videoLinkHelp = 'Usa un enlace de YouTube, Vimeo, Google Drive o un archivo MP4 o WebM por HTTPS.';
export const mediaFrameSources = 'https://www.youtube-nocookie.com https://player.vimeo.com https://drive.google.com https://open.spotify.com https://embed.music.apple.com https://w.soundcloud.com';

function webUrl(value) {
  if (typeof value !== 'string' || value.length > 1000) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && !url.port ? url : null;
  } catch {
    return null;
  }
}

function youtubeMedia(url, kind) {
  const path = url.pathname;
  const id = url.hostname === 'youtu.be' ? path.split('/')[1]
    : path === '/watch' ? url.searchParams.get('v') : /^\/(?:shorts|embed|live)\/([^/]+)\/?$/.exec(path)?.[1];
  const list = url.searchParams.get('list') || '';
  const validVideo = /^[A-Za-z0-9_-]{11}$/.test(id || '');
  const usesList = kind === 'music' && /^[A-Za-z0-9_-]{10,120}$/.test(list);
  if (!validVideo && !usesList) return { provider:'YouTube', original:url.href };
  const query = new URLSearchParams();
  const embedded = 'https://www.youtube-nocookie.com/embed/';
  if (usesList) query.set('list',list);
  const start = url.searchParams.get('start') || url.searchParams.get('t') || '';
  if (validVideo && /^\d{1,6}s?$/.test(start)) query.set('start',start.replace(/s$/,''));
  const suffix = query.size ? '?'+query : '';
  return { provider:'YouTube', original:url.href,
    player:embedded+(validVideo?id:'videoseries')+suffix, layout:'wide', collection:usesList };
}

export function musicSource(value) {
  const url = webUrl(value);
  if (!url || !musicHosts.has(url.hostname)) return null;
  if (youtube.has(url.hostname)) return youtubeMedia(url,'music');
  if (spotify.has(url.hostname)) {
    const item = /^\/(?:intl-[a-z-]+\/)?(?:embed\/)?(track|playlist|album)\/([A-Za-z0-9]{10,32})\/?$/i.exec(url.pathname);
    if (!item || url.hostname !== 'open.spotify.com') return { provider:'Spotify', original:url.href };
    const type = item[1].toLowerCase();
    return { provider:'Spotify', original:url.href, player:'https://open.spotify.com/embed/'+type+'/'+item[2],
      layout:type === 'track'?'compact':'collection', collection:type !== 'track' };
  }
  if (apple.has(url.hostname)) {
    const item = /^\/[a-z]{2}\/(song|playlist|album)\/(?:[^/]+\/)?(?:[a-z0-9.-]+)\/?$/i.exec(url.pathname);
    if (!item) return { provider:'Apple Music', original:url.href };
    const track = url.searchParams.get('i') || '';
    const player = 'https://embed.music.apple.com'+url.pathname+(/^\d{1,20}$/.test(track)?'?i='+track:'');
    const collection = item[1].toLowerCase() !== 'song' && !/^\d{1,20}$/.test(track);
    return { provider:'Apple Music', original:url.href, player, layout:collection?'collection':'compact', collection };
  }
  if (url.hostname === 'on.soundcloud.com') return { provider:'SoundCloud', original:url.href };
  const collection = /^\/[^/]+\/sets\/[^/]+\/?$/.test(url.pathname);
  if (!/^\/[^/]+\/(?:sets\/)?[^/]+\/?$/.test(url.pathname)) return { provider:'SoundCloud', original:url.href };
  const query = new URLSearchParams({url:url.href,auto_play:'false',show_artwork:'true'});
  return { provider:'SoundCloud', original:url.href, player:'https://w.soundcloud.com/player/?'+query,
    layout:collection?'collection':'compact', collection };
}

export function videoSource(value) {
  if (typeof value === 'string' && /^\/archivos-compra\/(?:evento-[a-f0-9]{16}\/)?video$/.test(value)) {
    return { native:value, layout:'wide' };
  }
  const url = webUrl(value);
  if (!url) return null;
  if (/\.(?:mp4|webm)$/i.test(url.pathname)) return { original:url.href, native:url.href, layout:'wide' };
  if (youtube.has(url.hostname)) {
    const media = youtubeMedia(url,'video');
    return media.player ? media : null;
  }
  if (['vimeo.com','www.vimeo.com','player.vimeo.com'].includes(url.hostname)) {
    const match = /^\/(?:video\/)?(\d{4,16})(?:\/([a-f0-9]{6,32}))?\/?$/i.exec(url.pathname);
    if (!match) return null;
    const token = match[2] || url.searchParams.get('h') || '';
    const query = new URLSearchParams();
    if (/^[a-f0-9]{6,32}$/i.test(token)) query.set('h',token);
    query.set('dnt','1');
    return { provider:'Vimeo', original:url.href, player:'https://player.vimeo.com/video/'+match[1]+'?'+query, layout:'wide' };
  }
  if (url.hostname === 'drive.google.com') {
    const id = /^\/file\/d\/([A-Za-z0-9_-]{10,100})(?:\/(?:view|preview))?\/?$/.exec(url.pathname)?.[1]
      || (['/open','/uc'].includes(url.pathname) ? url.searchParams.get('id') : '');
    if (!/^[A-Za-z0-9_-]{10,100}$/.test(id || '')) return null;
    const resourceKey = url.searchParams.get('resourcekey') || '';
    const player = 'https://drive.google.com/file/d/'+id+'/preview'+
      (/^[A-Za-z0-9_-]{5,120}$/.test(resourceKey) ? '?resourcekey='+resourceKey : '');
    return { provider:'Google Drive', original:url.href, player, layout:'wide' };
  }
  return null;
}

const entities = { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' };
const escape = value => String(value ?? '').replace(/[&<>"']/g,char=>entities[char]);

export function sourceLink(source, label = '') {
  if (!source?.original) return '';
  const text = label || (source.provider ? 'Abrir en '+source.provider : 'Abrir video original');
  return '<a class="kr-media-source" href="'+escape(source.original)+'" target="_blank" rel="noopener noreferrer">'+escape(text)+' <span aria-hidden="true">↗</span></a>';
}

export function mediaPlayer(source, label) {
  if (!source) return '';
  const player = source.player
    ? '<iframe src="'+escape(source.player)+'" title="'+escape(label+' · '+source.provider)+'" loading="lazy" allow="encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>'
    : source.native ? '<video src="'+escape(source.native)+'" controls playsinline preload="metadata" aria-label="'+escape(label)+'"></video>' : '';
  return '<figure class="kr-media-player kr-media-'+(source.layout||'link')+'">'+player+
    (source.original?'<figcaption>'+sourceLink(source)+'</figcaption>':'')+'</figure>';
}

export function musicInvitation(source, option = {}) {
  if (!source) return '';
  const purpose = option.purpose || (source.collection ? 'playlist':'song');
  const collab = purpose === 'collaborate' ? musicSource(option.collabUrl) : null;
  const labels = {
    song:['Una canción para este día','Escucha la canción que elegimos para nuestra celebración.'],
    playlist:['La música de la celebración','Escucha la playlist y descubre qué sonará ese día.'],
    collaborate:[collab?'Hagamos la playlist juntos':'La música de la celebración',collab?'Abre el enlace de colaboración para añadir canciones en la plataforma.':'Escucha la lista que preparamos para el evento.']
  };
  const [title,note] = labels[purpose] || labels.song;
  return '<div class="kr-music-selection"><h4>'+title+'</h4><p>'+note+'</p>'+mediaPlayer(source,title)+
    (collab?sourceLink(collab,'Añadir canciones a la playlist'):'')+'</div>';
}

