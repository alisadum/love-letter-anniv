(() => {
  const h = document.querySelector('.halaman-365');
  if (!h) return;

  const surat = document.querySelector('.surat');
  const paragraf = [...h.querySelectorAll('.teks-365 p')];
  const kurangiGerak = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Setelan ketikan (samakan gaya dengan surat.js)
  // Setelan ketikan (versi cepat — serasi dengan surat.js)
  const PAKAI_TYPO      = true;
  const KECEPATAN_MIN   = 4;
  const KECEPATAN_MAX   = 11;
  const JEDA_SPASI_MIN  = 8;
  const JEDA_SPASI_MAX  = 18;
  const JEDA_KOMA       = 45;
  const JEDA_TITIK      = 90;
  const JEDA_HAPUS      = 22;
  const JEDA_SADAR_TYPO = 110;
  const JEDA_PARAGRAF   = 120;
  const JEDA_AWAL       = 400;   // mulai mengetik cepat sambil polaroid nempel

  const TYPO_LIST = [
    { kata: 'together', salah: 'togethre' },
    { kata: 'memories', salah: 'memoreis' }
  ];

  const acak = (min, max) => Math.random() * (max - min) + min;
  const dataParagraf = new Map();

  paragraf.forEach(p => {
    const asli = p.textContent.replace(/\s+/g, ' ').trim();
    p.textContent = '';
    p.setAttribute('aria-label', asli);

    const bungkus = document.createElement('span');
    bungkus.className = 'teks-365-isi';

    const bayangan = document.createElement('span');
    bayangan.className = 'teks-365-bayangan';
    bayangan.setAttribute('aria-hidden', 'true');
    bayangan.textContent = asli;

    const layerKetik = document.createElement('span');
    layerKetik.className = 'teks-365-ketik';
    layerKetik.setAttribute('aria-hidden', 'true');

    const isiKetik = document.createElement('span');
    const kursor = document.createElement('span');
    kursor.className = 'kursor-365';

    layerKetik.append(isiKetik, kursor);
    bungkus.append(bayangan, layerKetik);
    p.appendChild(bungkus);

    dataParagraf.set(p, { asli, isiKetik });
  });

  let sudahMulai = false;
  let timerKetik = null;
  let indeksAktif = 0;
  const typoTerpakai = new Set();
  const sudahSelesai = new Set();

  function panjangAwalSama(a, b) {
    let k = 0;
    while (k < a.length && k < b.length && a[k] === b[k]) k++;
    return k;
  }

  function cocokTypo(teks, idx) {
    if (!PAKAI_TYPO) return null;
    if (/[a-zA-Z]/.test(teks[idx - 1] || '')) return null;
    for (const item of TYPO_LIST) {
      if (typoTerpakai.has(item.kata)) continue;
      const potong = teks.slice(idx, idx + item.kata.length);
      const sesudah = teks[idx + item.kata.length] || '';
      if (potong === item.kata && !/[a-zA-Z]/.test(sesudah)) return item;
    }
    return null;
  }

  function delayHuruf(ch) {
    if (/[.!?]/.test(ch)) return JEDA_TITIK + acak(0, 180);
    if (/[,;:]/.test(ch)) return JEDA_KOMA + acak(0, 100);
    if (ch === ' ') return acak(JEDA_SPASI_MIN, JEDA_SPASI_MAX);
    let d = acak(KECEPATAN_MIN, KECEPATAN_MAX);
    if (Math.random() < 0.08) d += acak(45, 95);
    return d;
  }

  function selesaiLangsung(p) {
    const data = dataParagraf.get(p);
    if (data) data.isiKetik.textContent = data.asli;
    p.classList.remove('sedang-mengetik', 'kursor-kedip');
    sudahSelesai.add(p);
  }

  function ketikParagraf(idx) {
    if (idx >= paragraf.length) return;
    indeksAktif = idx;
    const p = paragraf[idx];
    const data = dataParagraf.get(p);
    if (!data || sudahSelesai.has(p)) {
      ketikParagraf(idx + 1);
      return;
    }

    const { asli, isiKetik } = data;
    if (kurangiGerak || asli.length === 0) {
      selesaiLangsung(p);
      ketikParagraf(idx + 1);
      return;
    }

    p.classList.add('sedang-mengetik', 'kursor-kedip');
    const setKedip = kedip => p.classList.toggle('kursor-kedip', kedip);

    let i = 0;
    let teksTampil = '';

    function lanjut() {
      if (sudahSelesai.has(p)) return;
      if (i >= asli.length) {
        sudahSelesai.add(p);
        setKedip(true);
        const jedaAkhir = idx < paragraf.length - 1 ? JEDA_PARAGRAF : 1400;
        timerKetik = setTimeout(() => {
          p.classList.remove('sedang-mengetik', 'kursor-kedip');
          if (idx < paragraf.length - 1) ketikParagraf(idx + 1);
        }, jedaAkhir);
        return;
      }

      const itemTypo = cocokTypo(asli, i);
      if (itemTypo) {
        typoTerpakai.add(itemTypo.kata);
        const prefix = panjangAwalSama(itemTypo.kata, itemTypo.salah);
        let t = 0;
        let sisaHapus = itemTypo.salah.length - prefix;

        function salah() {
          if (sudahSelesai.has(p)) return;
          setKedip(false);
          const chSalah = itemTypo.salah[t++];
          teksTampil += chSalah;
          isiKetik.textContent = teksTampil;
          if (t < itemTypo.salah.length) {
            timerKetik = setTimeout(salah, delayHuruf(chSalah));
          } else {
            setKedip(true);
            timerKetik = setTimeout(hapus, JEDA_SADAR_TYPO);
          }
        }

        function hapus() {
          if (sudahSelesai.has(p)) return;
          setKedip(false);
          if (sisaHapus > 0) {
            teksTampil = teksTampil.slice(0, -1);
            isiKetik.textContent = teksTampil;
            sisaHapus--;
            timerKetik = setTimeout(hapus, JEDA_HAPUS + acak(-10, 20));
          } else {
            i += prefix;
            setKedip(true);
            timerKetik = setTimeout(lanjut, 140);
          }
        }

        salah();
        return;
      }

      const ch = asli[i++];
      teksTampil += ch;
      isiKetik.textContent = teksTampil;
      const jeda = delayHuruf(ch);
      setKedip(jeda > 180);
      timerKetik = setTimeout(lanjut, jeda);
    }

    timerKetik = setTimeout(lanjut, idx === 0 ? JEDA_AWAL : 0);
  }

  // Klik/tap paragraf yang sedang diketik untuk langsung memunculkan sisa kalimat
  paragraf.forEach((p, idx) => {
    p.addEventListener('click', () => {
      if (!sudahMulai || idx !== indeksAktif || sudahSelesai.has(p)) return;
      clearTimeout(timerKetik);
      selesaiLangsung(p);
      timerKetik = setTimeout(() => ketikParagraf(idx + 1), 120);
    });
  });

  function aktifkan() {
    if (sudahMulai) return;
    sudahMulai = true;
    h.classList.add('tampil');
    ketikParagraf(0);
  }

  function mulaiAmati() {
    if (!('IntersectionObserver' in window)) { aktifkan(); return; }
    const target = h.querySelector('.kanvas-365') || h;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        aktifkan();
        io.disconnect();
      }
    }, { root: surat || null, threshold: 0.25, rootMargin: '0px 0px -8% 0px' });
    io.observe(target);
  }

  // Pastikan baru mengamati setelah halaman surat benar-benar terbuka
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