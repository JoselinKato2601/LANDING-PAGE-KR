(() => {
  'use strict';

  const name = 'kr-borradores';
  function database() {
    return new Promise((resolve,reject) => {
      const open = indexedDB.open(name,1);
      open.onupgradeneeded = () => open.result.createObjectStore('archivos');
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
  }

  async function operate(mode, action) {
    const db = await database();
    try {
      return await new Promise((resolve,reject) => {
        const tx = db.transaction('archivos',mode);
        const operation = action(tx.objectStore('archivos'));
        tx.oncomplete = () => resolve(operation.result);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
    } finally {
      db.close();
    }
  }

  window.KRDraft = {
    read: key => operate('readonly',store => store.get(key)),
    save: (key, media) => operate('readwrite',store => store.put(media,key))
  };
})();
