
(() => {
  const palettes={
    confetti:['#e45768','#f1ba55','#684087','#26a28b','#497bb8'],
    flowers:['#ee7d9a','#f3bdad','#884f83','#e7b952'],
    sequins:['#d4a95a','#fff0c5','#b47738','#d7bbcf']
  };
  function run(target,kind,color) {
    if(kind==='none'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    target.querySelector('.kr-celebration')?.remove();
    const layer=document.createElement('div');
    layer.className='kr-celebration';layer.dataset.effect=kind;layer.setAttribute('aria-hidden','true');
    const colors=kind==='color'?[color||'#9c4669']:(palettes[kind]||palettes.confetti);
    for(let i=0;i<30;i++){
      const piece=document.createElement('i');
      piece.style.setProperty('--x',((i*37)%100)+'%');
      piece.style.setProperty('--drift',(((i*83)%150)-75)+'px');
      piece.style.setProperty('--delay',((i*71)%560)+'ms');
      piece.style.setProperty('--turn',(((i*81)%720)-360)+'deg');
      piece.style.setProperty('--ink',colors[i%colors.length]);
      if(kind==='flowers')piece.textContent='✿';
      layer.append(piece);
    }
    target.append(layer);
    setTimeout(()=>layer.remove(),2200);
  }
  window.KRCelebrate={run};
})();

