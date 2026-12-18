(() => {
  const memori = document.querySelector('.slide-memori');
  if (!memori) return;

  const surat = document.querySelector('.surat');

  function mulaiAmati() {
    if (!('IntersectionObserver' in window)) {
      memori.classList.add('tampil');
      return;
    }

    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        memori.classList.add('tampil');
        io.disconnect();
      }
    }, { root: surat || null, threshold: 0.25 });

    io.observe(memori);
  }

  // Tunggu halaman surat benar-benar terbuka sebelum mulai mengamati scroll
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