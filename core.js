// ========== UTILIDADES GLOBALES ==========
function getDeviceId() {
  let id = localStorage.getItem('sp_device');
  if (!id) {
    id = 'dev_' + Math.random().toString(36).slice(2) + Date.now();
    localStorage.setItem('sp_device', id);
  }
  return id;
}

function toast(msg, tipo = 'ok') {
  let box = document.getElementById('toast-box');
  if (!box) {
    box = document.createElement('div');
    box.id = 'toast-box';
    document.body.appendChild(box);
  }
  const t = document.createElement('div');
  t.className = 'toast ' + (tipo === 'error' ? 'error' : '');
  t.textContent = msg;
  box.appendChild(t);
  setTimeout(() => {
    t.style.opacity = '0';
    setTimeout(() => t.remove(), 300);
  }, 3200);
}

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function animarNumero(el, fin) {
  const inicio = 0;
  const dur = 700;
  const t0 = performance.now();
  function paso(t) {
    const p = Math.min((t - t0) / dur, 1);
    el.textContent = formatoNum(Math.floor(inicio + (fin - inicio) * p));
    if (p < 1) requestAnimationFrame(paso);
  }
  requestAnimationFrame(paso);
}

async function compartir(titulo, texto, url) {
  if (navigator.share) {
    try { await navigator.share({ title: titulo, text: texto, url }); return; } catch (e) {}
  }
  const wa = `https://wa.me/?text=${encodeURIComponent(texto + ' ' + url)}`;
  window.open(wa, '_blank');
}

// ========== FORMATEO DE NÚMEROS (estilo YouTube) ==========
function formatoNum(n) {
  if (n === null || n === undefined || isNaN(n)) return '0';
  n = Number(n);
  if (n < 1000) return String(n);
  if (n < 1000000) {
    const v = n / 1000;
    return (v >= 100 ? Math.floor(v) : v.toFixed(1).replace(/\.0$/, '')) + 'K';
  }
  if (n < 1000000000) {
    const v = n / 1000000;
    return (v >= 100 ? Math.floor(v) : v.toFixed(1).replace(/\.0$/, '')) + 'M';
  }
  const v = n / 1000000000;
  return (v >= 100 ? Math.floor(v) : v.toFixed(1).replace(/\.0$/, '')) + 'B';
}

// ========== TEMA ==========
function initTema() {
  const guardado = localStorage.getItem('sp_tema');
  if (guardado === 'claro') document.body.classList.add('claro');
  const btn = document.getElementById('btn-tema');
  if (btn) {
    btn.textContent = document.body.classList.contains('claro') ? '🌙' : '☀️';
    btn.onclick = () => {
      document.body.classList.toggle('claro');
      const esClaro = document.body.classList.contains('claro');
      localStorage.setItem('sp_tema', esClaro ? 'claro' : 'oscuro');
      btn.textContent = esClaro ? '🌙' : '☀️';
      toast(esClaro ? 'Modo claro activado' : 'Modo oscuro activado');
    };
  }
}

// ========== TOP BEST (promedio para el index) ==========
function topBest(todas, likesMap, comentariosMap, n = 5) {
  return [...todas].map(c => {
    const likes = likesMap[c.id]?.length || 0;
    const comentarios = comentariosMap[c.id] || 0;
    const reproducciones = c.reproducciones || 0;
    const descargas = c.descargas || 0;
    const score = (likes * 3 + comentarios * 2 + reproducciones * 0.1 + descargas * 2);
    return { ...c, _score: score };
  }).sort((a, b) => b._score - a._score).slice(0, n);
}

// ========== REPRODUCTOR GLOBAL PERSISTENTE ==========
const SP = {
  audio: null,
  cola: [],
  idx: 0,
  shuffle: false,
  repeat: false,
  actual: null,
  origen: 'directo',

  init() {
    this.audio = document.getElementById('audio-global');
    if (!this.audio) return;

    this.audio.addEventListener('timeupdate', () => this.onTime());
    this.audio.addEventListener('ended', () => this.onEnded());
    this.audio.addEventListener('play', () => { this.setEq(true); this.guardarEstado(); });
    this.audio.addEventListener('pause', () => { this.setEq(false); this.guardarEstado(); });

    const seek = document.getElementById('seek-global');
    if (seek) {
      seek.addEventListener('input', () => {
        if (this.audio.duration) {
          this.audio.currentTime = (seek.value / 100) * this.audio.duration;
        }
      });
    }

    const btnShuffle = document.getElementById('btn-shuffle');
    const btnRepeat = document.getElementById('btn-repeat');
    if (btnShuffle) {
      btnShuffle.onclick = () => {
        this.shuffle = !this.shuffle;
        btnShuffle.classList.toggle('activo', this.shuffle);
        toast(this.shuffle ? 'Aleatorio ON' : 'Aleatorio OFF');
      };
    }
    if (btnRepeat) {
      btnRepeat.onclick = () => {
        this.repeat = !this.repeat;
        btnRepeat.classList.toggle('activo', this.repeat);
        toast(this.repeat ? 'Repetir ON' : 'Repetir OFF');
      };
    }

    const btnPlay = document.getElementById('btn-play-global');
    if (btnPlay) {
      btnPlay.onclick = () => {
        if (this.audio.paused) this.audio.play().catch(()=>{});
        else this.audio.pause();
      };
    }

    const btnPrev = document.getElementById('btn-prev');
    const btnNext = document.getElementById('btn-next');
    if (btnPrev) btnPrev.onclick = () => this.prev();
    if (btnNext) btnNext.onclick = () => this.next();

    const saved = localStorage.getItem('sp_player_actual');
    const savedTime = parseFloat(localStorage.getItem('sp_player_time') || '0');
    const savedPlaying = localStorage.getItem('sp_player_playing') === '1';
    const savedCola = localStorage.getItem('sp_player_cola');

    if (saved) {
      try {
        const c = JSON.parse(saved);
        this.actual = c;
        this.actualizarUI(c);
        this.audio.src = c.audio_url;

        if (savedCola) {
          try {
            this.cola = JSON.parse(savedCola);
            this.idx = this.cola.findIndex(x => x.id === c.id);
          } catch (e) {}
        }

        this.audio.addEventListener('loadedmetadata', () => {
          if (savedTime > 0 && savedTime < this.audio.duration) {
            this.audio.currentTime = savedTime;
          }
          if (savedPlaying) {
            this.audio.play().catch(() => {
              this.mostrarBotonReanudar();
            });
          }
        }, { once: true });

        if (c.portada_url) {
          document.body.style.setProperty('--bg-cover', `url(${c.portada_url})`);
          document.body.style.setProperty('--bg-cover-op', '0.55');
        }
      } catch (e) {}
    }
  },

  mostrarBotonReanudar() {
    if (document.getElementById('reanudar-tap')) return;
    const b = document.createElement('button');
    b.id = 'reanudar-tap';
    b.textContent = '▶ Toca para continuar la música';
    b.style.cssText = 'position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:var(--accent);color:#000;border:none;padding:10px 18px;border-radius:20px;font-weight:bold;z-index:99999;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.5);';
    b.onclick = () => {
      this.audio.play().catch(()=>{});
      b.remove();
    };
    document.body.appendChild(b);
  },

  guardarEstado() {
    if (!this.actual) return;
    localStorage.setItem('sp_player_actual', JSON.stringify(this.actual));
    localStorage.setItem('sp_player_playing', this.audio && !this.audio.paused ? '1' : '0');
    if (this.cola.length) {
      localStorage.setItem('sp_player_cola', JSON.stringify(this.cola));
    }
  },

  setEq(playing) {
    const eq = document.getElementById('eq-global');
    if (eq) eq.classList.toggle('playing', playing);
    const btnPlay = document.getElementById('btn-play-global');
    if (btnPlay) btnPlay.textContent = playing ? '⏸' : '▶';
  },

  onTime() {
    const seek = document.getElementById('seek-global');
    const cur = document.getElementById('time-cur');
    const dur = document.getElementById('time-dur');
    if (this.audio.duration) {
      if (seek) seek.value = (this.audio.currentTime / this.audio.duration) * 100;
      if (cur) cur.textContent = this.fmt(this.audio.currentTime);
      if (dur) dur.textContent = this.fmt(this.audio.duration);
    }
    if (Math.floor(this.audio.currentTime) % 2 === 0) {
      localStorage.setItem('sp_player_time', this.audio.currentTime);
    }
  },

  fmt(s) {
    const m = Math.floor(s / 60);
    const r = Math.floor(s % 60);
    return m + ':' + (r < 10 ? '0' : '') + r;
  },

  async play(cancion, cola = null) {
    if (!cancion) return;
    this.actual = cancion;
    if (cola) {
      this.cola = cola;
      this.idx = cola.findIndex(x => x.id === cancion.id);
    }
    this.audio.src = cancion.audio_url;
    this.audio.play().catch(() => {});
    this.actualizarUI(cancion);
    localStorage.setItem('sp_player_time', '0');
    this.guardarEstado();

    if (cancion.portada_url) {
      document.body.style.setProperty('--bg-cover', `url(${cancion.portada_url})`);
      document.body.style.setProperty('--bg-cover-op', '0.55');
    }

    try {
      await window.supabaseClient.rpc('sumar_reproduccion', {
        p_cancion: cancion.id,
        p_origen: this.origen
      });
    } catch (e) {}
  },

  actualizarUI(c) {
    const img = document.getElementById('p-img');
    if (img) img.src = c.portada_url || 'icono.png';
    const tit = document.getElementById('p-titulo');
    if (tit) tit.textContent = c.titulo;
    const art = document.getElementById('p-artista');
    if (art) art.textContent = c.artista_nombre || c.perfiles?.nombre_artista || 'Artista';
  },

  onEnded() {
    if (this.repeat) {
      this.audio.currentTime = 0;
      this.audio.play();
      return;
    }
    if (!this.cola.length) return;
    if (this.shuffle) this.idx = Math.floor(Math.random() * this.cola.length);
    else this.idx = (this.idx + 1) % this.cola.length;
    this.play(this.cola[this.idx], this.cola);
  },

  prev() {
    if (!this.cola.length) return;
    if (this.audio.currentTime > 3) {
      this.audio.currentTime = 0;
      this.audio.play();
      return;
    }
    if (this.shuffle) this.idx = Math.floor(Math.random() * this.cola.length);
    else this.idx = (this.idx - 1 + this.cola.length) % this.cola.length;
    this.play(this.cola[this.idx], this.cola);
  },

  next() {
    if (!this.cola.length) return;
    if (this.shuffle) this.idx = Math.floor(Math.random() * this.cola.length);
    else this.idx = (this.idx + 1) % this.cola.length;
    this.play(this.cola[this.idx], this.cola);
  },

  async sumarDescarga(cancionId) {
    try {
      await window.supabaseClient.rpc('sumar_descarga', { p_cancion: cancionId });
    } catch (e) {}
  },

  async sumarCompartido(cancionId) {
    try {
      await window.supabaseClient.rpc('sumar_compartido', { p_cancion: cancionId });
    } catch (e) {}
  }
};
