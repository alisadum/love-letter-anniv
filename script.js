/* =========================================================
   LOVE LETTER — script.js (versi gulir vertikal)
   Struktur: Navigasi → Slide 2 (Lagu) → Slide 4 (Amplop)
   ========================================================= */

const $ = id => document.getElementById(id);


/* =========================================================
   NAVIGASI (gulir vertikal — mulus & anti-skip di HP)
   - tombol Continue, scroll manual, dan panah keyboard
   - memicu animasi .tampil tiap slide saat masuk layar
   ========================================================= */
const track        = $('track');
const slides       = [...track.querySelectorAll('.slide')];
const titik        = [...document.querySelectorAll('.titik span')];
const terakhir     = slides.length - 1;
const kurangiGerak = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let index = 0;
let terkunci = false;          // true saat amplop sedang dibuka
let manualScrollSampai = 0;    // cegah titik kedip saat scroll halus dari tombol

function perbaruiTitik(i) {
  titik.forEach((t, n) => t.classList.toggle('aktif', n === i));
}

function ke(i) {
  const tujuan = Math.max(0, Math.min(terakhir, i));
  index = tujuan;
  manualScrollSampai = Date.now() + 750;
  perbaruiTitik(index);
  slides[index].classList.add('tampil');

  const top = Math.max(0, Math.round(slides[index].getBoundingClientRect().top + window.scrollY));
  window.scrollTo({
    top,
    behavior: kurangiGerak ? 'auto' : 'smooth'
  });
}

// Tombol Continue langsung gulir halus ke slide berikutnya
document.querySelectorAll('[data-lanjut]').forEach(b => {
  const slideAsal = slides.indexOf(b.closest('.slide'));
  b.addEventListener('click', () => {
    if (terkunci) return;
    ke(slideAsal + 1);
  });
});

// Slide 1 langsung aktif sejak awal
if (slides[0]) slides[0].classList.add('tampil');
perbaruiTitik(0);

// Deteksi slide yang sedang terlihat + nyalakan animasi .tampil
let antriScroll = false;
function cekPosisiSlide() {
  if (antriScroll || terkunci) return;
  antriScroll = true;

  requestAnimationFrame(() => {
    const tinggi = window.innerHeight;
    const tengah = tinggi * 0.45;
    let aktif = index;

    slides.forEach((s, n) => {
      const r = s.getBoundingClientRect();
      if (r.top < tinggi * 0.85 && r.bottom > 0) {
        s.classList.add('tampil');
      }
      if (r.top <= tengah && r.bottom >= tengah) {
        aktif = n;
      }
    });

    if (Date.now() > manualScrollSampai && aktif !== index) {
      index = aktif;
      perbaruiTitik(index);
    }

    antriScroll = false;
  });
}

if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('tampil');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.15 });
  slides.forEach(s => io.observe(s));
}

window.addEventListener('scroll', cekPosisiSlide, { passive: true });
window.addEventListener('resize', cekPosisiSlide);
setTimeout(cekPosisiSlide, 150);

// Panah keyboard tetap jalan di laptop
window.addEventListener('keydown', e => {
  if (terkunci || e.target.closest('input[type="range"]')) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
    e.preventDefault();
    ke(index + 1);
  }
  if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
    e.preventDefault();
    ke(index - 1);
  }
});


/* =========================================================
   Slide 2 — Pemutar lagu
   <audio> ada di luar .track, jadi terus mengalun di slide lain
   ========================================================= */
const lagu         = $('lagu');
const player       = $('player');
const tombolPutar  = $('putar');
const bar          = $('bar');
const waktuNow     = $('waktuNow');
const waktuTotal   = $('waktuTotal');
const pengingat    = $('pengingat');
const catatan      = $('catatanLagu');
const tombolUlangi = $('ulangi');
const tombolAwal   = $('awal');
const tombolMaju   = $('maju');
const tombolBisu   = $('bisu');

let sedangGeserBar = false;

const format = d => {
  if (!isFinite(d)) return '0:00';
  const m = Math.floor(d / 60), s = Math.floor(d % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
};

function perbaruiBar() {
  const rasio = lagu.duration ? lagu.currentTime / lagu.duration : 0;
  if (!sedangGeserBar) bar.value = Math.round(rasio * 1000);
  bar.style.setProperty('--p', `${bar.value / 10}%`);
  waktuNow.textContent = format(sedangGeserBar ? (bar.value / 1000) * lagu.duration : lagu.currentTime);
}

lagu.addEventListener('loadedmetadata', () => {
  bar.disabled = false;
  waktuTotal.textContent = format(lagu.duration);
  catatan.hidden = true;
});
lagu.addEventListener('timeupdate', perbaruiBar);
lagu.addEventListener('error', () => { catatan.hidden = false; });

lagu.addEventListener('play', () => {
  player.classList.add('main');
  tombolPutar.setAttribute('aria-label', 'Jeda lagu');
  pengingat.classList.add('hilang');          // pengingat cukup muncul sebelum play pertama
});
lagu.addEventListener('pause', () => {
  player.classList.remove('main');
  tombolPutar.setAttribute('aria-label', 'Putar lagu');
});

tombolPutar.addEventListener('click', () => {
  if (lagu.paused) {
    lagu.play().catch(() => { catatan.hidden = false; });
  } else {
    lagu.pause();
  }
});

bar.addEventListener('input', () => {
  sedangGeserBar = true;
  perbaruiBar();
});
bar.addEventListener('change', () => {
  if (lagu.duration) lagu.currentTime = (bar.value / 1000) * lagu.duration;
  sedangGeserBar = false;
  perbaruiBar();
});

tombolAwal.addEventListener('click', () => { lagu.currentTime = 0; });
tombolMaju.addEventListener('click', () => {
  if (lagu.duration) lagu.currentTime = Math.min(lagu.duration, lagu.currentTime + 10);
});
tombolUlangi.addEventListener('click', () => {
  lagu.loop = !lagu.loop;
  tombolUlangi.setAttribute('aria-pressed', String(lagu.loop));
});
tombolBisu.addEventListener('click', () => {
  lagu.muted = !lagu.muted;
  tombolBisu.setAttribute('aria-pressed', String(lagu.muted));
  tombolBisu.setAttribute('aria-label', lagu.muted ? 'Nyalakan suara' : 'Matikan suara');
});


/* =========================================================
   Slide 4 — Amplop
   ========================================================= */
const amplop   = $('amplop');
const wadah    = $('hujan-love');
const pesan    = document.querySelector('.surat');
const petunjuk = document.querySelector('.petunjuk');

const gambarLove = [1, 2, 3, 4, 5].map(n => `img/love${n}.png`);
gambarLove.forEach(src => { new Image().src = src; }); // muat dulu biar mulus

const acak = (min, max) => Math.random() * (max - min) + min;
let timer = [];
let animasiFade = null;

const isi = document.querySelector('.isi');

// love naik satu per satu dari bukaan amplop
function loveKeluar() {
  const lebar = amplop.offsetWidth;
  for (let i = 0; i < 24; i++) {
    const img = document.createElement('img');
    img.src = gambarLove[i % gambarLove.length];
    img.alt = '';
    isi.appendChild(img);

    const x = acak(-0.4, 0.4) * lebar;
    const y = -acak(0.45, 0.9) * lebar;
    img.animate(
      [
        { transform: 'translate(-50%, -50%) scale(.3)', opacity: 1 },
        { transform: `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${acak(.7, 1.2)}) rotate(${acak(-30, 30)}deg)`, opacity: 1 }
      ],
      { duration: 1100, delay: i * 45, easing: 'ease-out', fill: 'forwards' }
    );
  }
}

function semburanLove() {
  const kotak = amplop.getBoundingClientRect();
  const awalX = kotak.left + kotak.width / 2;
  const awalY = kotak.top;
  const lebar = innerWidth, tinggi = innerHeight;
  const jarak = Math.max(55, Math.min(lebar, tinggi) / 9);

  // titik tujuan disusun kotak-kotak supaya seluruh layar tertutup
  const titikTujuan = [];
  for (let y = 0; y <= tinggi + jarak; y += jarak) {
    for (let x = 0; x <= lebar + jarak; x += jarak) {
      titikTujuan.push([x + acak(-20, 20), y + acak(-20, 20)]);
    }
  }
  const jauh = ([x, y]) => Math.hypot(x - awalX, y - awalY);
  titikTujuan.sort((a, b) => jauh(a) - jauh(b));

  titikTujuan.forEach(([x, y], i) => {
    const ukuran = jarak * acak(1.9, 2.7);
    const img = document.createElement('img');
    img.src = gambarLove[Math.floor(acak(0, gambarLove.length))];
    img.alt = '';
    img.style.width = `${ukuran}px`;
    wadah.appendChild(img);

    const putar = acak(-35, 35);
    const posisi = (px, py, s, r) =>
      `translate(${px}px, ${py}px) translate(-50%, -50%) scale(${s}) rotate(${r}deg)`;

    img.animate(
      [
        { transform: posisi(awalX, awalY, 0, 0), opacity: 0 },
        { opacity: 1, offset: 0.2 },
        { transform: posisi(x, y, 1, putar), opacity: 1 }
      ],
      {
        duration: 1100,
        delay: (i / titikTujuan.length) * 1100,
        easing: 'cubic-bezier(.2,.7,.3,1)',
        fill: 'both'
      }
    );
  });
}

amplop.addEventListener('click', () => {
  if (amplop.classList.contains('buka')) return;
  terkunci = true;
  document.documentElement.classList.add('terbuka');
  document.body.classList.add('terbuka');       // kunci scroll belakang & sembunyikan titik
  amplop.classList.add('buka');                 // 1. amplop goyang
  loveKeluar();                                 //    love keluar dari amplop
  petunjuk.style.visibility = 'hidden';

  timer = [
    setTimeout(semburanLove, 1700),             // 2. love menyebar ke seluruh layar
    setTimeout(() => {                          // 3. di balik love, ganti ke surat
      pesan.classList.add('tampil');
      amplop.style.opacity = 0;
    }, 4200),
    setTimeout(() => {                          // 4. love memudar
      animasiFade = wadah.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1400, fill: 'forwards' });
      animasiFade.onfinish = () => {
        wadah.innerHTML = '';
        animasiFade.cancel();
        animasiFade = null;
        pesan.focus({ preventScroll: true });
      };
    }, 5100)
  ];
});