/* =========================================================
   SURAT — surat.js
   Efek ketikan realistis (irama manusia + typo & backspace)
   ========================================================= */
(() => {
  const surat = document.querySelector('.surat');
  if (!surat) return;

  // Setelan ketikan (ubah sesuai selera)
  const PAKAI_TYPO      = true;  // ubah ke false kalau tidak mau typo + backspace
  const KECEPATAN_MIN   = 4;     // kecepatan per huruf (ms)
  const KECEPATAN_MAX   = 11;
  const JEDA_SPASI_MIN  = 8;     // jeda antar kata
  const JEDA_SPASI_MAX  = 18;
  const JEDA_KOMA       = 45;    // jeda singkat di , ; :
  const JEDA_TITIK      = 90;    // jeda singkat di . ! ?
  const JEDA_HAPUS      = 22;    // backspace cepat
  const JEDA_SADAR_TYPO = 110;
  const JEDA_PARAGRAF   = 120;   // jeda antar paragraf
  const JEDA_AWAL       = 250;   // langsung mulai tak lama setelah judul muncul
  
  // Typo kecil yang langsung dikoreksi (masing-masing muncul 1x)
  const TYPO_LIST = [
    { kata: 'words', salah: 'wrod' },
    { kata: 'beautiful', salah: 'beautiuf' }
  ];

  const acak = (min, max) => Math.random() * (max - min) + min;
  const kurangiGerak = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bagian   = [...surat.querySelectorAll('.reveal')];
  const paragraf = [...surat.querySelectorAll('.teks')];

  // Siapkan lapisan bayangan (kunci tinggi) + lapisan ketikan aktif
  const dataParagraf = new Map();
  paragraf.forEach(p => {
    const asli = p.textContent.replace(/\s+/g, ' ').trim();
    p.textContent = '';
    p.setAttribute('aria-label', asli);

    const bungkus = document.createElement('span');
    bungkus.className = 'teks-isi';

    const bayangan = document.createElement('span');
    bayangan.className = 'teks-bayangan';
    bayangan.setAttribute('aria-hidden', 'true');
    bayangan.textContent = asli;

    const layerKetik = document.createElement('span');
    layerKetik.className = 'teks-ketik';
    layerKetik.setAttribute('aria-hidden', 'true');

    const isiKetik = document.createElement('span');
    isiKetik.className = 'isi-ketik';

    const kursor = document.createElement('span');
    kursor.className = 'kursor-ketik';

    layerKetik.append(isiKetik, kursor);
    bungkus.append(bayangan, layerKetik);
    p.appendChild(bungkus);

    dataParagraf.set(p, { asli, isiKetik });
  });

  let terbuka = false;
  let timerMulai = null;
  let timerReset = null;
  let timerKetik = null;
  let sedangMengetik = false;
  let paragrafAktif = null;
  let sudahJedaAwal = false;
  const sudahSelesai = new Set();
  const typoTerpakai = new Set();
  const antrian = [];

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
      if (potong === item.kata && !/[a-zA-Z]/.test(sesudah)) {
        return item;
      }
    }
    return null;
  }

  function delayHuruf(ch) {
    if (/[.!?]/.test(ch)) return JEDA_TITIK + acak(0, 220);
    if (/[,;:]/.test(ch)) return JEDA_KOMA + acak(0, 120);
    if (ch === ' ') return acak(JEDA_SPASI_MIN, JEDA_SPASI_MAX);
    let d = acak(KECEPATAN_MIN, KECEPATAN_MAX);
    if (Math.random() < 0.08) d += acak(55, 110); // sesekali agak ragu sebentar
    return d;
  }

  function selesaiLangsung(p) {
    const data = dataParagraf.get(p);
    if (data) data.isiKetik.textContent = data.asli;
    p.classList.remove('sedang-mengetik', 'kursor-kedip');
    p.classList.add('muncul');
    sudahSelesai.add(p);
  }

  function prosesAntrian() {
    if (!terbuka || sedangMengetik || antrian.length === 0) return;
    clearTimeout(timerKetik);

    antrian.sort((a, b) => paragraf.indexOf(a) - paragraf.indexOf(b));
    const p = antrian.shift();
    if (sudahSelesai.has(p)) {
      prosesAntrian();
      return;
    }

    const data = dataParagraf.get(p);
    if (!data) {
      prosesAntrian();
      return;
    }

    const { asli, isiKetik } = data;
    sedangMengetik = true;
    paragrafAktif = p;
    p.classList.add('muncul', 'sedang-mengetik', 'kursor-kedip'); // sekaligus memunculkan polaroid

    if (kurangiGerak || asli.length === 0) {
      selesaiLangsung(p);
      sedangMengetik = false;
      paragrafAktif = null;
      prosesAntrian();
      return;
    }

    let i = 0;
    let teksTampil = '';

    const setKursorKedip = kedip => p.classList.toggle('kursor-kedip', kedip);

    function ketikBerikut() {
      if (!terbuka || sudahSelesai.has(p)) return;

      if (i >= asli.length) {
        sudahSelesai.add(p);
        sedangMengetik = false;
        paragrafAktif = null;
        setKursorKedip(true);

        if (antrian.length > 0) {
          timerKetik = setTimeout(() => {
            p.classList.remove('sedang-mengetik', 'kursor-kedip');
            prosesAntrian();
          }, JEDA_PARAGRAF);
        } else {
          timerKetik = setTimeout(() => {
            p.classList.remove('sedang-mengetik', 'kursor-kedip');
          }, 1500);
        }
        return;
      }

      // Cek apakah di posisi ini ada typo kecil untuk dimainkan
      const itemTypo = cocokTypo(asli, i);
      if (itemTypo) {
        typoTerpakai.add(itemTypo.kata);
        const prefix = panjangAwalSama(itemTypo.kata, itemTypo.salah);
        let t = 0;
        let sisaHapus = itemTypo.salah.length - prefix;

        function ketikSalah() {
          if (!terbuka || sudahSelesai.has(p)) return;
          setKursorKedip(false);
          const chSalah = itemTypo.salah[t++];
          teksTampil += chSalah;
          isiKetik.textContent = teksTampil;

          if (t < itemTypo.salah.length) {
            timerKetik = setTimeout(ketikSalah, delayHuruf(chSalah));
          } else {
            setKursorKedip(true);
            timerKetik = setTimeout(stepHapus, JEDA_SADAR_TYPO);
          }
        }

        function stepHapus() {
          if (!terbuka || sudahSelesai.has(p)) return;
          setKursorKedip(false);
          if (sisaHapus > 0) {
            teksTampil = teksTampil.slice(0, -1);
            isiKetik.textContent = teksTampil;
            sisaHapus--;
            timerKetik = setTimeout(stepHapus, JEDA_HAPUS + acak(-10, 22));
          } else {
            i += prefix;
            setKursorKedip(true);
            timerKetik = setTimeout(ketikBerikut, 150);
          }
        }

        ketikSalah();
        return;
      }

      const ch = asli[i++];
      teksTampil += ch;
      isiKetik.textContent = teksTampil;

      const jeda = delayHuruf(ch);
      setKursorKedip(jeda > 200);
      timerKetik = setTimeout(ketikBerikut, jeda);
    }

    const delayMulai = sudahJedaAwal ? 0 : JEDA_AWAL;
    sudahJedaAwal = true;
    timerKetik = setTimeout(ketikBerikut, delayMulai);
  }

  // Klik/tap paragraf yang sedang diketik untuk langsung menyelesaikan kalimat
  paragraf.forEach(p => {
    p.addEventListener('click', () => {
      if (!terbuka || p !== paragrafAktif || sudahSelesai.has(p)) return;
      clearTimeout(timerKetik);
      selesaiLangsung(p);
      sedangMengetik = false;
      paragrafAktif = null;
      timerKetik = setTimeout(prosesAntrian, 120);
    });
  });

  const pengamat = new IntersectionObserver(daftar => {
    daftar.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target;
      pengamat.unobserve(el);

      if (el.classList.contains('teks')) {
        if (!sudahSelesai.has(el) && !antrian.includes(el)) {
          antrian.push(el);
          prosesAntrian();
        }
      } else {
        el.classList.add('muncul');
      }
    });
  }, { root: surat, threshold: 0.12 });

  function reset() {
    clearTimeout(timerMulai);
    clearTimeout(timerKetik);
    sedangMengetik = false;
    paragrafAktif = null;
    sudahJedaAwal = false;
    antrian.length = 0;
    sudahSelesai.clear();
    typoTerpakai.clear();
    bagian.forEach(b => {
      pengamat.unobserve(b);
      b.classList.remove('muncul');
    });
    paragraf.forEach(p => {
      p.classList.remove('sedang-mengetik', 'kursor-kedip');
      const data = dataParagraf.get(p);
      if (data) data.isiKetik.textContent = '';
    });
  }

  function mulai() {
    clearTimeout(timerReset);
    reset();
    surat.scrollTop = 0;
    surat.classList.remove('sudah-gulir');
    timerMulai = setTimeout(() => bagian.forEach(b => pengamat.observe(b)), 500);
  }

  new MutationObserver(() => {
    const sekarang = surat.classList.contains('tampil');
    if (sekarang === terbuka) return;
    terbuka = sekarang;
    if (terbuka) {
      mulai();
    } else {
      clearTimeout(timerMulai);
      clearTimeout(timerKetik);
      sedangMengetik = false;
      paragrafAktif = null;
      timerReset = setTimeout(reset, 900);
    }
  }).observe(surat, { attributes: true, attributeFilter: ['class'] });

  surat.addEventListener('scroll', () => {
    surat.classList.toggle('sudah-gulir', surat.scrollTop > 40);
  }, { passive: true });
})();