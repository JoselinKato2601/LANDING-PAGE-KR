(() => {
  'use strict';

  const photoLimit = 900 * 1024;
  const videoLimit = 5 * 1024 * 1024;
  const imageTypes = ['image/jpeg','image/png','image/webp'];
  const videoTypes = ['video/mp4','video/webm'];
  const inputs = {
    cover:['Foto de portada', imageTypes],
    detail:['Foto independiente',imageTypes],
    'gallery-1':['Foto 1',imageTypes],
    'gallery-2':['Foto 2',imageTypes],
    'gallery-3':['Foto 3',imageTypes],
    'gallery-4':['Foto 4',imageTypes],
    video:['Video opcional (hasta 5 MB)',videoTypes]
  };

  async function prepareImage(file) {
    if (!imageTypes.includes(file.type)) throw new Error('Elige una foto JPG, PNG o WebP.');
    if (file.size <= photoLimit) return file;
    const image = await createImageBitmap(file);
    try {
      const scale = Math.min(1,1200 / Math.max(image.width,image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1,Math.round(image.width * scale));
      canvas.height = Math.max(1,Math.round(image.height * scale));
      canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
      const result = await new Promise(resolve => canvas.toBlob(resolve,'image/webp',.78));
      if (!result || result.size > photoLimit) throw new Error('No pudimos reducir esta foto a 900 KB. Elige una imagen más pequeña.');
      return new File([result],file.name.replace(/\.[^.]+$/,'.webp'),{type:result.type,lastModified:file.lastModified});
    } finally {
      image.close();
    }
  }

  function connect(form, scope, onChange, previousScope) {
    const draft = new Map();
    const urls = new Map();
    const slotVersion = new Map();
    let active = 0;
    let persisted = Promise.resolve();
    const ready = KRDraft.read(scope).then(async data => {
      const inherited = data == null && previousScope ? await KRDraft.read(previousScope) : null;
      for (const [slot,file] of data || inherited || []) if (Object.hasOwn(inputs,slot) && !slotVersion.has(slot) && !(slot==='detail'&&previousScope)) setFile(slot,file);
      if (inherited?.length) await save();
    }).catch(() => {});
    function save(snapshot = [...draft]) {
      persisted = persisted.catch(() => {}).then(() => KRDraft.save(scope,snapshot));
      return persisted;
    }
    async function clear() {
      await ready;
      for (const slot of Object.keys(inputs)) slotVersion.set(slot,(slotVersion.get(slot) || 0) + 1);
      await save([]);
    }
    function setFile(slot,file) {
      if (urls.has(slot)) URL.revokeObjectURL(urls.get(slot));
      urls.delete(slot);
      if (file) {
        draft.set(slot,file);
        urls.set(slot,URL.createObjectURL(file));
      } else draft.delete(slot);
      const found = form.querySelector(`[data-media-slot="${slot}"]`);
      if (!found) return;
      found.querySelector('[data-media-remove]').hidden = !file;
      found.querySelector('[data-media-status]').textContent = file?.name || '';
      onChange();
    }
    for (const [slot,[label,types]] of Object.entries(inputs)) {
      const target = form.querySelector(`[data-media-slot="${slot}"]`);
      if (!target) continue;
      target.innerHTML = `<label>${label}<input type="file" accept="${types.join(',')}"></label><span class="media-filename" data-media-status role="status"></span><button class="build-link" type="button" data-media-remove hidden>Quitar archivo</button>`;
      const field = target.querySelector('input');
      const status = target.querySelector('[data-media-status]');
      field.addEventListener('change',async () => {
        const [file] = field.files;
        if (!file) return;
        const version = (slotVersion.get(slot) || 0) + 1;
        slotVersion.set(slot,version);
        active++;
        status.textContent = 'Preparando archivo…';
        try {
          if (slot === 'video' && (!videoTypes.includes(file.type) || file.size > videoLimit)) throw new Error('Elige un video MP4 o WebM de hasta 5 MB.');
          const prepared = slot === 'video' ? file : await prepareImage(file);
          if (slotVersion.get(slot) !== version) return;
          setFile(slot,prepared);
          await save();
        } catch (error) {
          if (slotVersion.get(slot) === version) status.textContent = error.message || 'No se pudo guardar el archivo.';
        } finally {
          active--;
          field.value = '';
        }
      });
      target.querySelector('[data-media-remove]').addEventListener('click',() => {
        slotVersion.set(slot,(slotVersion.get(slot) || 0) + 1);
        setFile(slot,null);
        save().catch(() => { status.textContent = 'El navegador no pudo actualizar los archivos guardados.'; });
      });
    }
    return {
      ready,
      clear,
      isBusy: () => active > 0,
      entries: gallery => [...draft].filter(([slot]) => slot === 'cover' || gallery).sort(([a],[b]) => a.localeCompare(b)),
      urls,
      save
    };
  }

  async function readQR(file) {
    const image = await createImageBitmap(file);
    try {
      const scale = Math.min(1,1600 / Math.max(image.width,image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1,Math.round(image.width * scale));
      canvas.height = Math.max(1,Math.round(image.height * scale));
      const context = canvas.getContext('2d',{willReadFrequently:true});
      context.drawImage(image,0,0,canvas.width,canvas.height);
      return KRQR.decode(context.getImageData(0,0,canvas.width,canvas.height));
    } finally {
      image.close();
    }
  }

  window.KREditorMedia = { connect,readQR };
})();
