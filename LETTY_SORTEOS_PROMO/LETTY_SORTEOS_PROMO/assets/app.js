(function(){
  const el = document.querySelector('[data-draw-date]');
  if (!el) return;
  const target = new Date(el.getAttribute('data-draw-date') + 'T23:59:59');
  const out = document.querySelector('#countdown');
  function tick(){
    const now = new Date();
    const diff = Math.max(0, target - now);
    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    out.textContent = `${days} días · ${hours} h · ${mins} min`;
  }
  tick();
  setInterval(tick, 60000);
})();
