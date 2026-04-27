// ===== PUBLIC APP LOGIC (READ-ONLY) =====

let allMovies = [];
let currentGenre = 'all';
let bannerInterval = null;
let currentSlide = 0;

// Load all movies from Firestore
function loadMovies() {
  const grid = document.getElementById('movieGrid');
  const loading = document.getElementById('loading');
  const empty = document.getElementById('emptyState');

  loading.style.display = 'flex';
  grid.innerHTML = '';
  empty.style.display = 'none';

  db.collection('movies').orderBy('createdAt', 'desc').onSnapshot(snapshot => {
    allMovies = [];
    snapshot.forEach(doc => {
      allMovies.push({ id: doc.id, ...doc.data() });
    });
    loading.style.display = 'none';
    renderBanner();
    filterMovies();
  }, err => {
    loading.style.display = 'none';
    console.error('Error loading movies:', err);
    empty.style.display = 'block';
    empty.querySelector('h4').textContent = 'Connection Error';
    empty.querySelector('p').textContent = 'Could not load movies. Please try again.';
  });
}

// Render featured banner
function renderBanner() {
  const slider = document.getElementById('bannerSlider');
  const dots = document.getElementById('bannerDots');
  const section = document.getElementById('bannerSection');
  const featured = allMovies.filter(m => m.featured);

  if (featured.length === 0) {
    section.style.display = 'none';
    return;
  }
  section.style.display = 'block';
  slider.innerHTML = '';
  dots.innerHTML = '';

  featured.forEach((movie, i) => {
    const slide = document.createElement('div');
    slide.className = `banner-slide ${i === 0 ? 'active' : ''}`;
    slide.innerHTML = `
      <img src="${movie.bannerUrl}" alt="${movie.title}" onerror="this.src='https://via.placeholder.com/800x400/10B981/FFFFFF?text=MovieHub'">
      <div class="banner-overlay">
        <h2>${movie.title}</h2>
        <div class="banner-meta">
          <span>${movie.year || ''}</span>
          <span>${movie.genre || ''}</span>
          <span class="rating"><i class="fas fa-star"></i> ${movie.rating || 'N/A'}</span>
        </div>
      </div>
    `;
    slide.onclick = () => openMovie(movie.id);
    slider.appendChild(slide);

    const dot = document.createElement('div');
    dot.className = `banner-dot ${i === 0 ? 'active' : ''}`;
    dot.onclick = () => goToSlide(i);
    dots.appendChild(dot);
  });

  // Auto-slide
  if (bannerInterval) clearInterval(bannerInterval);
  if (featured.length > 1) {
    bannerInterval = setInterval(() => {
      currentSlide = (currentSlide + 1) % featured.length;
      goToSlide(currentSlide);
    }, 4000);
  }
}

function goToSlide(index) {
  currentSlide = index;
  const slides = document.querySelectorAll('.banner-slide');
  const dots = document.querySelectorAll('.banner-dot');
  slides.forEach((s, i) => s.classList.toggle('active', i === index));
  dots.forEach((d, i) => d.classList.toggle('active', i === index));
}

// Filter and render movie grid
function filterMovies() {
  const grid = document.getElementById('movieGrid');
  const empty = document.getElementById('emptyState');
  const searchTerm = document.getElementById('searchInput').value.toLowerCase();
  const title = document.getElementById('sectionTitle');

  let filtered = allMovies;

  if (currentGenre !== 'all') {
    filtered = filtered.filter(m => m.genre === currentGenre);
    title.textContent = currentGenre + ' Movies';
  } else {
    title.textContent = 'All Movies';
  }

  if (searchTerm) {
    filtered = filtered.filter(m =>
      m.title && m.title.toLowerCase().includes(searchTerm)
    );
    title.textContent = `Results for "${searchTerm}"`;
  }

  grid.innerHTML = '';

  if (filtered.length === 0) {
    empty.style.display = 'block';
    empty.querySelector('h4').textContent = 'No Movies Found';
    empty.querySelector('p').textContent = 'Try a different search or category';
    return;
  }
  empty.style.display = 'none';

  filtered.forEach((movie, i) => {
    const card = document.createElement('a');
    card.className = 'movie-card';
    card.href = `movie-detail.html?id=${movie.id}`;
    card.style.animationDelay = `${i * 0.05}s`;
    card.innerHTML = `
      <img class="poster" src="${movie.bannerUrl}" alt="${movie.title}" onerror="this.src='https://via.placeholder.com/400x600/10B981/FFFFFF?text=${encodeURIComponent(movie.title || 'Movie')}'">
      <div class="card-info">
        <h4>${movie.title}</h4>
        <div class="card-meta">
          <span>${movie.year || ''} · ${movie.genre || ''}</span>
          <span class="rating"><i class="fas fa-star"></i> ${movie.rating || '-'}</span>
        </div>
      </div>
    `;
    grid.appendChild(card);
  });
}

// Genre chip click
document.getElementById('genreChips').addEventListener('click', e => {
  const chip = e.target.closest('.genre-chip');
  if (!chip) return;
  document.querySelectorAll('.genre-chip').forEach(c => c.classList.remove('active'));
  chip.classList.add('active');
  currentGenre = chip.dataset.genre;
  filterMovies();
});

// Search input
document.getElementById('searchInput').addEventListener('input', filterMovies);

// Helper functions
function focusSearch() {
  document.getElementById('searchInput').focus();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function scrollToGenres() {
  document.getElementById('genreChips').scrollIntoView({ behavior: 'smooth' });
}

function openMovie(id) {
  window.location.href = `movie-detail.html?id=${id}`;
}

// Init
document.addEventListener('DOMContentLoaded', loadMovies);
