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
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}

function animarNumero(el, fin) {
  const inicio = 0;
  const dur = 700;
  const t0 = performance.now();
  function paso(t) {
    const p = Math.min((t - t0) / dur, 1);
    el.textContent = Math.floor(inicio + (fin - inicio) * p).toLocaleString();
    if (p < 1) requestAnimationFrame(paso);
  }
  requestAnimationFrame(paso);
}

async function compartir(titulo, texto, url) {
  if (navigator.share) {
    try {
      await navigator.share({ title: titulo, text: texto, url });
      return;
    } catch (e) {}
  }
  const wa = `https://wa.me/?text=${encodeURIComponent(texto + ' ' + url)}`;
  window.open(wa, '_blank');
}

// ========== TEMA CLARO / OSCURO ==========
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
    this.audio.addEventListener('play', () => this.setEq(true));
    this.audio.addEventListener('pause', () => this.setEq(false));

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
        if (this.audio.paused) this.audio.play();
        else this.audio.pause();
      };
    }

    // Restaurar sesión anterior
    const saved = localStorage.getItem('sp_player_actual');
    if (saved) {
      try {
        const c = JSON.parse(saved);
        this.actual = c;
        this.actualizarUI(c);
        this.audio.src = c.audio_url;
        const t = parseFloat(localStorage.getItem('sp_player_time') || '0');
        this.audio.addEventListener('loadedmetadata', () => {
          if (t > 0 && t < this.audio.duration) this.audio.currentTime = t;
        }, { once: true });
      } catch (e) {}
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
    if (Math.floor(this.audio.currentTime) % 3 === 0) {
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
    localStorage.setItem('sp_player_actual', JSON.stringify(cancion));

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
    if (this.shuffle) {
      this.idx = Math.floor(Math.random() * this.cola.length);
    } else {
      this.idx = (this.idx + 1) % this.cola.length;
    }
    this.play(this.cola[this.idx], this.cola);
  }
};
