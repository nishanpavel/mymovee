// ===== ADMIN LOGIC (AUTH + CRUD) =====

let adminMovies = [];

// Auth state listener
auth.onAuthStateChanged(user => {
  if (user) {
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('adminPanel').style.display = 'block';
    document.getElementById('logoutBtn').style.display = 'flex';
    loadAdminMovies();
  } else {
    document.getElementById('loginScreen').style.display = 'flex';
    document.getElementById('adminPanel').style.display = 'none';
    document.getElementById('logoutBtn').style.display = 'none';
  }
});

// Login
function login() {
  const email = document.getElementById('loginEmail').value.trim();
  const pass = document.getElementById('loginPassword').value;
  if (!email || !pass) return showToast('Please fill all fields', 'error');

  const btn = document.getElementById('loginBtn');
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing In...';

  auth.signInWithEmailAndPassword(email, pass)
    .then(() => showToast('Welcome back, Admin!'))
    .catch(err => {
      showToast(err.message, 'error');
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Sign In';
    });
}

// Logout
function logout() {
  auth.signOut().then(() => showToast('Logged out'));
}

// Tab switching
function switchTab(tabId, el) {
  document.querySelectorAll('.admin-content').forEach(t => t.classList.remove('active'));
  document.getElementById(tabId).classList.add('active');
  document.querySelectorAll('#adminNav .nav-item').forEach(n => n.classList.remove('active'));
  if (el) el.classList.add('active');
}

// Load movies for admin
function loadAdminMovies() {
  const loading = document.getElementById('moviesLoading');
  loading.style.display = 'flex';

  db.collection('movies').orderBy('createdAt', 'desc').onSnapshot(snapshot => {
    adminMovies = [];
    snapshot.forEach(doc => adminMovies.push({ id: doc.id, ...doc.data() }));
    loading.style.display = 'none';
    renderAdminStats();
    renderRecentMovies();
    renderAllMovies();
  });
}

// Stats
function renderAdminStats() {
  document.getElementById('statTotal').textContent = adminMovies.length;
  document.getElementById('statFeatured').textContent = adminMovies.filter(m => m.featured).length;
}

// Recent movies (dashboard tab)
function renderRecentMovies() {
  const container = document.getElementById('recentMovies');
  const recent = adminMovies.slice(0, 5);
  container.innerHTML = '';
  recent.forEach((movie, i) => {
    container.innerHTML += buildMovieItem(movie, i);
  });
}

// All movies list
function renderAllMovies() {
  const container = document.getElementById('allMoviesList');
  const empty = document.getElementById('moviesEmpty');

  if (adminMovies.length === 0) {
    container.innerHTML = '';
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';
  container.innerHTML = '';
  adminMovies.forEach((movie, i) => {
    container.innerHTML += buildMovieItem(movie, i);
  });
}

function buildMovieItem(movie, index) {
  return `
    <div class="admin-movie-item" style="animation-delay:${index * 0.05}s">
      <img src="${movie.bannerUrl || ''}" alt="${movie.title}"
        onerror="this.src='https://via.placeholder.com/60x80/10B981/FFFFFF?text=M'">
      <div class="admin-movie-info">
        <h4>${movie.title}</h4>
        <p>${movie.year || ''} · ${movie.genre || ''} · ⭐ ${movie.rating || '-'}</p>
      </div>
      <div class="admin-movie-actions">
        <button class="edit-btn" onclick="editMovie('${movie.id}')"><i class="fas fa-pen"></i></button>
        <button class="delete-btn" onclick="openDeleteModal('${movie.id}')"><i class="fas fa-trash"></i></button>
      </div>
    </div>
  `;
}

// Image preview
function previewImage() {
  const url = document.getElementById('movieBanner').value;
  const preview = document.getElementById('imgPreview');
  if (url) {
    preview.innerHTML = `<img src="${url}" onerror="this.parentElement.innerHTML='<div class=\\'placeholder\\'><i class=\\'fas fa-exclamation-triangle\\'></i>Invalid URL</div>'">`;
  } else {
    preview.innerHTML = `<div class="placeholder"><i class="fas fa-image"></i>Paste image URL to preview</div>`;
  }
}

// Save movie (add or update)
function saveMovie() {
  const editId = document.getElementById('editMovieId').value;
  const title = document.getElementById('movieTitle').value.trim();
  const desc = document.getElementById('movieDesc').value.trim();
  const genre = document.getElementById('movieGenre').value;
  const year = parseInt(document.getElementById('movieYear').value) || null;
  const rating = parseFloat(document.getElementById('movieRating').value) || null;
  const bannerUrl = document.getElementById('movieBanner').value.trim();
  const videoUrl = document.getElementById('movieVideo').value.trim();
  const featured = document.getElementById('featuredToggle').classList.contains('active');

  if (!title) return showToast('Movie title is required', 'error');

  const btn = document.getElementById('saveBtn');
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';

  const movieData = { title, description: desc, genre, year, rating, bannerUrl, videoUrl, featured };

  let promise;
  if (editId) {
    promise = db.collection('movies').doc(editId).update(movieData);
  } else {
    movieData.createdAt = firebase.firestore.FieldValue.serverTimestamp();
    promise = db.collection('movies').add(movieData);
  }

  promise.then(() => {
    showToast(editId ? 'Movie updated!' : 'Movie added!');
    resetForm();
    switchTab('tabMovies', document.querySelectorAll('#adminNav .nav-item')[2]);
  }).catch(err => {
    showToast(err.message, 'error');
  }).finally(() => {
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-save"></i> Save Movie';
  });
}

// Edit movie
function editMovie(id) {
  const movie = adminMovies.find(m => m.id === id);
  if (!movie) return;

  document.getElementById('editMovieId').value = id;
  document.getElementById('movieTitle').value = movie.title || '';
  document.getElementById('movieDesc').value = movie.description || '';
  document.getElementById('movieGenre').value = movie.genre || '';
  document.getElementById('movieYear').value = movie.year || '';
  document.getElementById('movieRating').value = movie.rating || '';
  document.getElementById('movieBanner').value = movie.bannerUrl || '';
  document.getElementById('movieVideo').value = movie.videoUrl || '';
  document.getElementById('formTitle').textContent = 'Edit Movie';

  const toggle = document.getElementById('featuredToggle');
  toggle.classList.toggle('active', movie.featured);

  previewImage();
  switchTab('tabAdd', document.querySelectorAll('#adminNav .nav-item')[1]);
}

// Reset form
function resetForm() {
  document.getElementById('editMovieId').value = '';
  document.getElementById('movieTitle').value = '';
  document.getElementById('movieDesc').value = '';
  document.getElementById('movieGenre').value = '';
  document.getElementById('movieYear').value = '';
  document.getElementById('movieRating').value = '';
  document.getElementById('movieBanner').value = '';
  document.getElementById('movieVideo').value = '';
  document.getElementById('featuredToggle').classList.remove('active');
  document.getElementById('formTitle').textContent = 'Add New Movie';
  document.getElementById('imgPreview').innerHTML = '<div class="placeholder"><i class="fas fa-image"></i>Paste image URL to preview</div>';
}

// Delete modal
function openDeleteModal(id) {
  document.getElementById('deleteMovieId').value = id;
  document.getElementById('deleteModal').classList.add('show');
}

function closeDeleteModal() {
  document.getElementById('deleteModal').classList.remove('show');
}

function confirmDelete() {
  const id = document.getElementById('deleteMovieId').value;
  db.collection('movies').doc(id).delete()
    .then(() => {
      showToast('Movie deleted');
      closeDeleteModal();
    })
    .catch(err => showToast(err.message, 'error'));
}

// Enter key on login
document.getElementById('loginPassword').addEventListener('keypress', e => {
  if (e.key === 'Enter') login();
});
