(() => {
  const slide = document.querySelector('.slide-memori');
  if (!slide || !('IntersectionObserver' in window)) {
    slide && slide.classList.add('tampil');
    return;
  }
  new IntersectionObserver(([e]) => {
    slide.classList.toggle('tampil', e.isIntersecting && e.intersectionRatio >= 0.6);
  }, { threshold: [0, 0.6, 1] }).observe(slide);
})();