(() => {
  const h = document.querySelector('.halaman-akhir');
  if (!h) return;

  const surat = document.querySelector('.surat');
  let sudah = false;

  function tampilkan() {
    if (sudah) return;
    sudah = true;
    h.classList.add('tampil');
    window.removeEventListener('scroll', cek, true);
    window.removeEventListener('resize', cek);
  }

  // Cadangan: cek manual posisi halaman terhadap layar
  function cek() {
    if (sudah) return;
    const r = h.getBoundingClientRect();
    const tinggiLayar = window.innerHeight || document.documentElement.clientHeight;
    const terlihat = Math.min(r.bottom, tinggiLayar) - Math.max(r.top, 0);
    if (r.width > 0 && terlihat > tinggiLayar * 0.15) tampilkan();
  }

  function mulaiAmati() {
    // Cadangan lewat scroll (capture = true supaya scroll di container mana pun tertangkap)
    window.addEventListener('scroll', cek, true);
    window.addEventListener('resize', cek);
    cek();

    if (!('IntersectionObserver' in window)) {
      tampilkan();
      return;
    }

    // root: null = viewport. Tetap benar walau .surat adalah scroll container.
    const io = new IntersectionObserver((entries) => {
      if (entries.some(e => e.isIntersecting)) {
        tampilkan();
        io.disconnect();
      }
    }, { root: null, threshold: 0.15 });
    io.observe(h);
  }

  // Baru mulai mengamati setelah halaman surat terbuka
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