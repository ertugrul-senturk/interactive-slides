/* ---------------- start ---------------- */
const fromHash = () => { const h = parseInt(location.hash.slice(1), 10); return isNaN(h) ? 0 : h - 1; };
addEventListener('hashchange', () => { if (fromHash() !== cur) show(fromHash()); });
show(fromHash());
})();
