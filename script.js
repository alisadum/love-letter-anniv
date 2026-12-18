/* =========================================================
   LOVE LETTER — script.js
   Struktur: Navigasi → Slide 1 → Slide 2 → Slide 3 → Slide 4
   ========================================================= */

const $ = id => document.getElementById(id);


/* =========================================================
   NAVIGASI (dipakai semua slide)
   - tombol Continue, swipe/drag, dan panah keyboard
   - slide selalu masuk dari kanan
   ========================================================= */
const track    = $('track');
const slides   = [...track.querySelectorAll('.slide')];
const titik    = [...document.querySelectorAll('.titik span')];
const terakhir = slides.length - 1;

let index = 0;
let terkunci = false;   // true saat amplop sedang dibuka (swipe dimatikan)

function pasang(dx = 0, animasi = true) {
  track.style.transition = animasi ? '' : 'none';
  track.style.transform = `translate3d(${-index * innerWidth + dx}px, 0, 0)`;
}

function ke(i) {
  index = Math.max(0, Math.min(terakhir, i));
  pasang();
  slides.forEach((s, n) => { s.inert = n !== index; });   // slide yang tak terlihat tidak bisa difokus
  titik.forEach((t, n) => t.classList.toggle('aktif', n === index));
}

// Pakai slideAsal supaya klik dobel / telat di HP nggak pernah loncat 2 slide
document.querySelectorAll('[data-lanjut]').forEach(b => {
  const slideAsal = slides.indexOf(b.closest('.slide'));
  b.addEventListener('click', () => {
    if (terkunci || slideAsal !== index) return;
    ke(slideAsal + 1);
  });
});

// --- swipe / drag ---
let mulaiX = 0, mulaiY = 0, dx = 0;
let arah = null;        // 'x' = geser slide, 'y' = gerakan vertikal (diabaikan)
let menggeser = false, habisGeser = false, idPointer = null;
let waktuGeserSelesai = 0;

track.addEventListener('pointerdown', e => {
  if (terkunci || e.isPrimary === false) return;
  // Jangan anggap sentuhan di tombol, link, input, atau area bar lagu sebagai swipe
  if (e.target.closest('button, a, input, .progres, [data-lanjut]')) return;
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  mulaiX = e.clientX;
  mulaiY = e.clientY;
  dx = 0;
  arah = null;
  menggeser = true;
  habisGeser = false;
  idPointer = e.pointerId;
});

window.addEventListener('pointermove', e => {
  if (!menggeser || e.pointerId !== idPointer) return;
  dx = e.clientX - mulaiX;
  const dy = e.clientY - mulaiY;

  // Kunci arah geser supaya sentuhan miring/vertikal di HP nggak ikut mindahin slide
  if (!arah) {
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
    if (Math.abs(dy) > Math.abs(dx)) {
      menggeser = false;
      idPointer = null;
      return;
    }
    arah = 'x';
  }

  habisGeser = true;
  const diTepi = (index === 0 && dx > 0) || (index === terakhir && dx < 0);
  pasang(diTepi ? dx * 0.25 : dx, false);                   // ada "tahanan" di ujung
});

function selesaiGeser(e) {
  if (!menggeser || e.pointerId !== idPointer) return;
  const geserAkhir = dx;
  menggeser = false;
  idPointer = null;
  arah = null;
  dx = 0;

  // Kalau sentuhan dibatalkan sistem HP, balik ke slide sekarang (jangan loncat)
  if (e.type === 'pointercancel') {
    ke(index);
    return;
  }

  const batas = Math.min(90, innerWidth * 0.18);
  if (habisGeser) waktuGeserSelesai = Date.now();

  if (geserAkhir < -batas) ke(index + 1);
  else if (geserAkhir > batas) ke(index - 1);
  else ke(index);

  setTimeout(() => { habisGeser = false; }, 350);
}
window.addEventListener('pointerup', selesaiGeser);
window.addEventListener('pointercancel', selesaiGeser);

// Geseran jangan dihitung sebagai klik (diperpanjang ke 350ms khusus browser HP)
track.addEventListener('click', e => {
  if (habisGeser || Date.now() - waktuGeserSelesai < 350) {
    e.stopPropagation();
    e.preventDefault();
  }
}, true);

window.addEventListener('keydown', e => {
  if (terkunci || e.target.closest('input[type="range"]')) return;
  if (e.key === 'ArrowRight') ke(index + 1);
  if (e.key === 'ArrowLeft')  ke(index - 1);
});

window.addEventListener('resize', () => pasang(0, false));
ke(0);


/* =========================================================
   Slide 1 — Pembuka
   (tidak ada logika khusus; hanya tombol Continue di atas)
   ========================================================= */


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
   Slide 3 — Sebelum amplop
   (statis; motif bulat-bulat murni CSS)
   ========================================================= */


/* =========================================================
   Slide 4 — Amplop
   Urutan & timing animasi sama persis dengan kode referensi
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
  const jarak = Math.max(55, Math.min(lebar, tinggi) / 9); // makin kecil = makin rapat

  // titik tujuan disusun kotak-kotak supaya seluruh layar tertutup
  const titikTujuan = [];
  for (let y = 0; y <= tinggi + jarak; y += jarak) {
    for (let x = 0; x <= lebar + jarak; x += jarak) {
      titikTujuan.push([x + acak(-20, 20), y + acak(-20, 20)]);
    }
  }
  // yang dekat amplop muncul duluan, jadi terlihat mekar ke luar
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
  terkunci = true;                              // matikan swipe selama amplop terbuka
  document.body.classList.add('terbuka');       // sembunyikan titik penanda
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