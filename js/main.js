document.addEventListener('DOMContentLoaded', () => {
  // 1. Calcular edad automáticamente desde 26/11/2001
  const edadSpan = document.getElementById('edad-actual');
  if (edadSpan) {
    const nacimiento = new Date(2001, 10, 26); // Noviembre = mes 10 (índice 0)
    const hoy = new Date();
    let edad = hoy.getFullYear() - nacimiento.getFullYear();
    const diffMes = hoy.getMonth() - nacimiento.getMonth();
    if (diffMes < 0 || (diffMes === 0 && hoy.getDate() < nacimiento.getDate())) {
      edad--;
    }
    edadSpan.textContent = edad;
  }

  // 2. Año actual en el footer
  const anioSpan = document.getElementById('anio-actual');
  if (anioSpan) {
    anioSpan.textContent = new Date().getFullYear();
  }

  // 3. Efecto de navbar al hacer scroll (avatar -> texto)
  const navbar = document.querySelector('.navbar');
  window.addEventListener('scroll', () => {
    if (!navbar) return;
    navbar.classList.toggle('is-scrolled', window.scrollY > 280);
  }, { passive: true });

  // 4. Filtro de portafolio, enlaces de marca y póster previo en videos
  const MARCAS = {
    'intelligent-sound': {
      nombre: 'Intelligent Sound',
      logo: 'assets/img/intelligent/93649639_2561031410837537_8473475291048574976_n.jpg',
      url: 'https://www.instagram.com/intelligentsound/',
      textoBtn: 'Ver en Instagram'
    },
    'tigres-de-aragua': {
      nombre: 'Tigres de Aragua',
      logo: 'assets/img/tigres/830572764_18422967592144061_90294671986587013_n.jpg',
      url: 'https://www.instagram.com/tigresoficiales/',
      textoBtn: 'Ver en Instagram'
    },
    'josmery-silva': {
      nombre: 'Josmery Silva',
      logo: 'assets/img/josmery/386863639_2167152560282614_3597020571102033835_n.jpg',
      url: 'https://www.instagram.com/silvajosmery/',
      textoBtn: 'Ver perfil'
    },
    'las-americas': {
      nombre: 'C.C Las Américas',
      logo: 'assets/img/americas/logo-trazo.png',
      url: 'https://www.instagram.com/cclasamericas/',
      textoBtn: 'Ver en Instagram'
    }
  };

  const filterButtons = document.querySelectorAll('.filter-btn');
  const portfolioItems = document.querySelectorAll('.portfolio-item');
  const brandBar = document.getElementById('brand-link-bar');
  const brandLogo = document.getElementById('brand-bar-logo');
  const brandName = document.getElementById('brand-bar-name');
  const brandUrl = document.getElementById('brand-bar-url');

  function hidratarEnlacesTarjetas() {
    const clavesMarca = Object.keys(MARCAS);

    portfolioItems.forEach((item) => {
      const linkBtn = item.querySelector('.portfolio-item__ext');
      if (!linkBtn) return;

      const categorias = (item.dataset.category || '').trim().split(/\s+/);
      const claveEncontrada = categorias.find((cat) => clavesMarca.includes(cat));
      const marca = claveEncontrada ? MARCAS[claveEncontrada] : null;

      if (!marca) {
        linkBtn.style.display = 'none';
        return;
      }

      linkBtn.style.display = 'flex';
      linkBtn.href = marca.url || '#';
      linkBtn.setAttribute('aria-label', `Ver perfil de ${marca.nombre}`);
      linkBtn.innerHTML = `<img src="${marca.logo}" alt="Logo de ${marca.nombre}" width="24" height="24">`;
    });
  }

  function actualizarBarraMarca(categoria) {
    if (!brandBar) return;
    const marca = MARCAS[categoria];
    if (!marca) {
      brandBar.classList.add('is-hidden');
      return;
    }
    if (brandLogo) {
      brandLogo.src = marca.logo;
      brandLogo.alt = `Logo de ${marca.nombre}`;
    }
    if (brandName) brandName.textContent = marca.nombre;
    if (brandUrl) {
      brandUrl.href = marca.url || '#';
      if (!brandUrl.dataset.i18n) {
        brandUrl.textContent = marca.textoBtn;
      }
    }
    brandBar.classList.remove('is-hidden');
  }

  // Genera una imagen previa desde el propio video si no tiene atributo poster
  function prepararPostersVideos() {
    portfolioItems.forEach((item) => {
      const video = item.querySelector('video');
      if (!video) return;

      video.removeAttribute('autoplay');
      video.pause();

      if (video.getAttribute('poster')) return;

      const srcVideo = video.currentSrc || video.getAttribute('src');
      if (!srcVideo) return;

      const tempVideo = document.createElement('video');
      tempVideo.src = srcVideo;
      tempVideo.muted = true;
      tempVideo.playsInline = true;
      tempVideo.preload = 'metadata';

      tempVideo.addEventListener('loadeddata', () => {
        tempVideo.currentTime = Math.min(0.5, (tempVideo.duration || 1) * 0.1);
      }, { once: true });

      tempVideo.addEventListener('seeked', () => {
        try {
          if (!tempVideo.videoWidth || !tempVideo.videoHeight) return;
          const canvas = document.createElement('canvas');
          canvas.width = tempVideo.videoWidth;
          canvas.height = tempVideo.videoHeight;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(tempVideo, 0, 0, canvas.width, canvas.height);
          video.setAttribute('poster', canvas.toDataURL('image/jpeg', 0.75));
        } catch (_) {
          // Si el navegador bloquea canvas por CORS, se ignora sin error
        }
      }, { once: true });
    });
  }

  function pausarVideosOcultos() {
    portfolioItems.forEach((item) => {
      const video = item.querySelector('video');
      if (video && item.classList.contains('is-hidden')) {
        video.pause();
      }
    });
  }

  function filtrarPortafolio(categoria) {
    portfolioItems.forEach((item) => {
      const categorias = (item.dataset.category || '').trim().split(/\s+/);
      const coincide = categorias.includes(categoria);
      item.classList.toggle('is-hidden', !coincide);
    });

    actualizarBarraMarca(categoria);
    pausarVideosOcultos();
  }

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterButtons.forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      filtrarPortafolio(btn.dataset.filter);
    });
  });

  // 5. Ventana emergente (visor flotante) para imágenes y videos
  const lightbox = document.getElementById('media-lightbox');
  const lightboxStage = document.getElementById('lightbox-stage');
  const lightboxCaption = document.getElementById('lightbox-caption');
  const lightboxClose = document.getElementById('lightbox-close');
  const lightboxBackdrop = lightbox ? lightbox.querySelector('.lightbox__backdrop') : null;

  function obtenerSrcVideo(video) {
    if (video.currentSrc) return video.currentSrc;
    if (video.getAttribute('src')) return video.getAttribute('src');
    const source = video.querySelector('source');
    return source ? source.getAttribute('src') : '';
  }

  function abrirVisor(item) {
    if (!lightbox || !lightboxStage) {
      console.warn('No se encontró #media-lightbox o #lightbox-stage en index.html');
      return;
    }

    const video = item.querySelector('video');
    const img = item.querySelector('img:not(.portfolio-item__ext img)');
    const desc = item.querySelector('.portfolio-item__desc');

    lightboxStage.innerHTML = '';

    if (video) {
      const src = obtenerSrcVideo(video);
      if (!src) return;
      video.pause();

      const videoClon = document.createElement('video');
      videoClon.src = src;
      if (video.getAttribute('poster')) {
        videoClon.poster = video.getAttribute('poster');
      }
      videoClon.controls = true;
      videoClon.autoplay = true;
      videoClon.loop = true;
      videoClon.playsInline = true;
      videoClon.muted = false;
      lightboxStage.appendChild(videoClon);
      videoClon.play().catch(() => {
        videoClon.muted = true;
        videoClon.play().catch(() => {});
      });
    } else if (img) {
      const src = img.currentSrc || img.getAttribute('src');
      if (!src) return;

      const imgClon = document.createElement('img');
      imgClon.src = src;
      imgClon.alt = img.alt || '';
      lightboxStage.appendChild(imgClon);
    }

    if (lightboxCaption) {
      lightboxCaption.textContent = desc ? desc.textContent.trim() : '';
    }

    lightbox.classList.remove('is-hidden');
  }

  function cerrarVisor() {
    if (!lightbox || !lightboxStage) return;
    const videoActivo = lightboxStage.querySelector('video');
    if (videoActivo) {
      videoActivo.pause();
      videoActivo.removeAttribute('src');
      videoActivo.load();
    }
    lightboxStage.innerHTML = '';
    lightbox.classList.add('is-hidden');
  }

  // Delegación de clics sobre tarjetas (más fiable al agregar tarjetas nuevas)
  document.addEventListener('click', (e) => {
    if (e.target.closest('.portfolio-item__ext')) return;

    const tarjeta = e.target.closest('.portfolio-item');
    if (tarjeta && !tarjeta.classList.contains('is-hidden')) {
      abrirVisor(tarjeta);
    }
  });

  if (lightboxClose) lightboxClose.addEventListener('click', cerrarVisor);
  if (lightboxBackdrop) lightboxBackdrop.addEventListener('click', cerrarVisor);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && lightbox && !lightbox.classList.contains('is-hidden')) {
      cerrarVisor();
    }
  });

  // 6. Selector de idioma (EN por defecto, ES y NL)
  function calcularEdad(fechaStr) {
    const [anio, mes, dia] = fechaStr.split('-').map(Number);
    const nacimiento = new Date(anio, mes - 1, dia);
    const hoy = new Date();
    let edad = hoy.getFullYear() - nacimiento.getFullYear();
    const diffMes = hoy.getMonth() - nacimiento.getMonth();
    if (diffMes < 0 || (diffMes === 0 && hoy.getDate() < nacimiento.getDate())) {
      edad--;
    }
    return edad;
  }

  function aplicarIdioma(lang) {
    const dict = (typeof TRANSLATIONS !== 'undefined' && TRANSLATIONS[lang])
      ? TRANSLATIONS[lang]
      : (typeof TRANSLATIONS !== 'undefined' ? TRANSLATIONS.en : null);
    if (!dict) return;

    const edadActual = calcularEdad('2001-11-26');
    document.documentElement.lang = lang;

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.dataset.i18n;
      if (dict[key]) {
        el.textContent = dict[key].replace('{age}', edadActual);
      }
    });

    if (lightbox && dict['lightbox.ariaLabel']) {
      lightbox.setAttribute('aria-label', dict['lightbox.ariaLabel']);
    }
    if (lightboxClose && dict['lightbox.closeLabel']) {
      lightboxClose.setAttribute('aria-label', dict['lightbox.closeLabel']);
    }

    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.lang === lang);
    });

    localStorage.setItem('portfolio_lang', lang);
  }

  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.addEventListener('click', () => aplicarIdioma(btn.dataset.lang));
  });

  hidratarEnlacesTarjetas();
  prepararPostersVideos();
  const idiomaInicial = localStorage.getItem('portfolio_lang') || 'en';
  aplicarIdioma(idiomaInicial);
  filtrarPortafolio('destacados');
});