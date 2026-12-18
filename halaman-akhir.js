(() => {
  const h = document.querySelector('.halaman-akhir');
  if (!h) return;

  const surat = document.querySelector('.surat');

  function mulaiAmati() {
    if (!('IntersectionObserver' in window)) {
      h.classList.add('tampil');
      return;
    }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        h.classList.add('tampil');
        io.disconnect();
      }
    }, { root: surat || null, threshold: 0.25 });
    io.observe(h);
  }

  // Baru mulai mengamati scroll setelah halaman surat terbuka
  if (!surat || surat.classList.contains('tampil')) {
    mulaiAmati();
  } else {
    const mo = new MutationObserver(() => {
      if (surat.classList.contains('tampil')) {
        mo.disconnect();
        mulaiAmati();
      }
    });
    mo.observe(surat, { attributes: true, attributeFilter: ['class'] });
  }
})();