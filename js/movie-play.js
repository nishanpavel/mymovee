// ===== MOVIE PLAY PAGE LOGIC =====

const params = new URLSearchParams(window.location.search);
const movieId = params.get('id');
let currentMovie = null;
let allMovies = [];
let isLiked = false;
let descExpanded = false;

// Load movie data + all movies for related/playlist
if (movieId) {
  // Load current movie
  db.collection('movies').doc(movieId).get().then(doc => {
    if (doc.exists) {
      currentMovie = { id: doc.id, ...doc.data() };
      renderPlayer();
      // Check like status
      const likes = JSON.parse(localStorage.getItem('moviehub_likes') || '[]');
      if (likes.includes(movieId)) {
        isLiked = true;
        document.getElementById('likeBtn').classList.add('active');
        document.getElementById('likeBtn').innerHTML = '<i class="fas fa-heart"></i>';
      }
    } else {
      showError('Movie Not Found');
    }
  }).catch(err => {
    console.error(err);
    showError('Error Loading Movie');
  });

  // Load all movies for related & playlist
  db.collection('movies').orderBy('createdAt', 'desc').get().then(snapshot => {
    allMovies = [];
    snapshot.forEach(doc => {
      allMovies.push({ id: doc.id, ...doc.data() });
    });
    renderRelatedMovies();
    renderPlaylist();
  });
} else {
  showError('No Movie Selected');
}

function formatVideoUrl(url) {
  if (!url) return "";
  url = url.trim();

  // If it's already an iframe string, return as is
  if (url.startsWith("<iframe")) return url;

  // YouTube conversion
  if (url.includes("youtube.com/watch?v=")) {
    const id = url.split("v=")[1].split("&")[0];
    return `https://www.youtube.com/embed/${id}?autoplay=1`;
  }
  if (url.includes("youtu.be/")) {
    const id = url.split("youtu.be/")[1].split("?")[0];
    return `https://www.youtube.com/embed/${id}?autoplay=1`;
  }

  // Google Drive conversion
  if (url.includes("drive.google.com/file/d/")) {
    const id = url.split("/d/")[1].split("/")[0];
    return `https://drive.google.com/file/d/${id}/preview`;
  }

  return url;
}

function renderPlayer() {
  const m = currentMovie;
  document.title = `Watch ${m.title} — MovieHub`;
  document.getElementById('nowPlaying').textContent = m.title;
  document.getElementById('playTitle').textContent = m.title;

  // Description
  const descEl = document.getElementById('playDesc');
  const desc = m.description || 'No description available.';
  descEl.textContent = desc;
  if (desc.length > 120) {
    descEl.textContent = desc.substring(0, 120) + '...';
    document.getElementById('descToggle').style.display = 'inline-block';
  }

  // Meta tags
  document.getElementById('playMeta').innerHTML = `
    <div class="tag"><i class="fas fa-calendar"></i> ${m.year || 'N/A'}</div>
    <div class="tag"><i class="fas fa-masks-theater"></i> ${m.genre || 'N/A'}</div>
    <div class="tag rating-tag"><i class="fas fa-star"></i> ${m.rating || 'N/A'}/10</div>
    ${m.featured ? '<div class="tag" style="color:#F59E0B;border-color:rgba(245,158,11,0.3);"><i class="fas fa-crown" style="color:#F59E0B;"></i> Featured</div>' : ''}
  `;

  // Setup video/iframe player
  const playerContent = document.getElementById('playerContent');
  const overlay = document.getElementById('playOverlay');

  if (m.videoUrl) {
    const formattedUrl = formatVideoUrl(m.videoUrl);
    
    if (formattedUrl.startsWith("<iframe")) {
      playerContent.innerHTML = formattedUrl;
      overlay.classList.add('hidden');
    } else if (isEmbedUrl(formattedUrl)) {
      playerContent.innerHTML = `<iframe src="${formattedUrl}" allowfullscreen allow="autoplay; encrypted-media" frameborder="0"></iframe>`;
      overlay.classList.add('hidden');
    } else {
      playerContent.innerHTML = `
        <video id="videoPlayer" poster="${m.bannerUrl || ''}" preload="metadata">
          <source src="${formattedUrl}" type="video/mp4">
          Your browser does not support the video tag.
        </video>
      `;
    }
    
    if (m.videoServers && m.videoServers.length > 0) {
      renderServers(m.videoServers);
    }
  } else {
    playerContent.innerHTML = `
      <div class="no-video">
        <i class="fas fa-video-slash"></i>
        <h4>No Video Available</h4>
        <p>Video URL not set for this movie</p>
      </div>
    `;
    overlay.classList.add('hidden');
  }
}

// Check if URL is an embed/iframe URL
function isEmbedUrl(url) {
  if (!url) return false;
  const embedPatterns = [
    'youtube.com/embed', 'youtube-nocookie.com/embed',
    'player.vimeo.com', 'dailymotion.com/embed',
    'drive.google.com/file', '/preview', 'iframe', 'embed', 'vidsrc', 'superembed'
  ];
  return embedPatterns.some(p => url.toLowerCase().includes(p));
}

// Render server buttons
function renderServers(servers) {
  const section = document.getElementById('serverSection');
  const list = document.getElementById('serverList');
  section.style.display = 'block';
  
  const mainUrl = formatVideoUrl(currentMovie.videoUrl);
  list.innerHTML = `<button class="server-btn active" onclick="switchServer(\`${mainUrl.replace(/`/g, '\\`')}\`, this)">
    <i class="fas fa-server"></i> Server 1
  </button>`;
  
  servers.forEach((server, i) => {
    const sUrl = formatVideoUrl(server.url);
    list.innerHTML += `<button class="server-btn" onclick="switchServer(\`${sUrl.replace(/`/g, '\\`')}\`, this)">
      <i class="fas fa-server"></i> ${server.name || 'Server ' + (i + 2)}
    </button>`;
  });
}

// Switch video server
function switchServer(url, btn) {
  document.querySelectorAll('.server-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  const playerContent = document.getElementById('playerContent');
  
  if (url.startsWith("<iframe")) {
    playerContent.innerHTML = url;
  } else if (isEmbedUrl(url)) {
    playerContent.innerHTML = `<iframe src="${url}" allowfullscreen allow="autoplay; encrypted-media" frameborder="0"></iframe>`;
  } else {
    playerContent.innerHTML = `
      <video id="videoPlayer" controls autoplay>
        <source src="${url}" type="video/mp4">
      </video>
    `;
  }
  document.getElementById('playOverlay').classList.add('hidden');
}

// Start playing video
function startPlaying() {
  const video = document.getElementById('videoPlayer');
  if (video) {
    video.controls = true;
    video.play();
    document.getElementById('playOverlay').classList.add('hidden');
  }
}

// Fullscreen toggle
function toggleFullscreen() {
  const wrapper = document.getElementById('playerWrapper');
  if (document.fullscreenElement) {
    document.exitFullscreen();
  } else {
    wrapper.requestFullscreen().catch(() => {});
  }
}

// Picture-in-Picture
function togglePiP() {
  const video = document.getElementById('videoPlayer');
  if (video && document.pictureInPictureEnabled) {
    if (document.pictureInPictureElement) {
      document.exitPictureInPicture();
    } else {
      video.requestPictureInPicture().catch(() => {
        showToast('PiP not available for this video', 'error');
      });
    }
  } else {
    showToast('PiP not supported', 'error');
  }
}

// Share movie
function shareMovie() {
  const url = window.location.href;
  if (navigator.share) {
    navigator.share({ title: currentMovie.title, text: `Watch ${currentMovie.title} on MovieHub`, url });
  } else {
    navigator.clipboard.writeText(url).then(() => showToast('Link copied!'));
  }
}

// Download (opens video URL)
function downloadMovie() {
  if (currentMovie && currentMovie.videoUrl && !isEmbedUrl(currentMovie.videoUrl)) {
    const a = document.createElement('a');
    a.href = currentMovie.videoUrl; a.download = currentMovie.title || 'movie';
    a.target = '_blank'; a.click();
  } else {
    showToast('Download not available for embedded videos', 'error');
  }
}

// Go to detail page
function goToDetail() {
  window.location.href = `movie-detail.html?id=${movieId}`;
}

// Go to home
function goHome() {
  window.location.href = 'index.html';
}

// Toggle like
function toggleLike() {
  const btn = document.getElementById('likeBtn');
  let likes = JSON.parse(localStorage.getItem('moviehub_likes') || '[]');
  if (isLiked) {
    likes = likes.filter(id => id !== movieId);
    btn.classList.remove('active');
    btn.innerHTML = '<i class="far fa-heart"></i>';
    showToast('Removed from favorites');
  } else {
    likes.push(movieId);
    btn.classList.add('active');
    btn.innerHTML = '<i class="fas fa-heart"></i>';
    showToast('Added to favorites ❤️');
  }
  isLiked = !isLiked;
  localStorage.setItem('moviehub_likes', JSON.stringify(likes));
}

// Add to playlist notification
function addToPlaylist() {
  showToast('Added to your watch list! 📋');
}

// Toggle description
function toggleDescription() {
  const descEl = document.getElementById('playDesc');
  const btn = document.getElementById('descToggle');
  const desc = currentMovie.description || '';
  if (descExpanded) {
    descEl.textContent = desc.substring(0, 120) + '...';
    btn.innerHTML = 'Show More <i class="fas fa-chevron-down" style="font-size:10px;margin-left:4px;"></i>';
  } else {
    descEl.textContent = desc;
    btn.innerHTML = 'Show Less <i class="fas fa-chevron-up" style="font-size:10px;margin-left:4px;"></i>';
  }
  descExpanded = !descExpanded;
}

// Content tab switching
function switchContentTab(tabId, btnEl) {
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.getElementById(tabId).classList.add('active');
  if (btnEl) btnEl.classList.add('active');
}

// ===== RELATED MOVIES =====
function renderRelatedMovies() {
  if (!currentMovie || allMovies.length === 0) return;
  const related = allMovies.filter(m => m.id !== movieId);
  const sameGenre = allMovies.filter(m => m.id !== movieId && m.genre === currentMovie.genre);

  // "You May Also Like" — shuffle and pick up to 10
  const shuffled = [...related].sort(() => 0.5 - Math.random()).slice(0, 10);
  const relatedRow = document.getElementById('relatedRow');
  relatedRow.innerHTML = '';
  if (shuffled.length === 0) {
    relatedRow.innerHTML = '<p style="color:var(--text-muted);font-size:13px;padding:20px 0;">No related movies yet.</p>';
  } else {
    shuffled.forEach(m => { relatedRow.innerHTML += buildScrollCard(m); });
  }

  // Same genre
  const genreRow = document.getElementById('sameGenreRow');
  genreRow.innerHTML = '';
  if (sameGenre.length === 0) {
    genreRow.innerHTML = '<p style="color:var(--text-muted);font-size:13px;padding:20px 0;">No movies in this genre yet.</p>';
  } else {
    sameGenre.slice(0, 10).forEach(m => { genreRow.innerHTML += buildScrollCard(m); });
  }
}

function buildScrollCard(movie) {
  const imgSrc = movie.bannerUrl || `https://via.placeholder.com/260x370/10B981/FFFFFF?text=${encodeURIComponent(movie.title || 'M')}`;
  return `
    <a class="scroll-card" href="movie-play.html?id=${movie.id}">
      <img class="poster" src="${imgSrc}" alt="${movie.title}" onerror="this.src='https://via.placeholder.com/260x370/1a1a2e/666?text=${encodeURIComponent(movie.title || 'Movie')}'">
      <div class="sc-info">
        <h5>${movie.title || 'Untitled'}</h5>
        <div class="sc-meta">
          <span>${movie.year || ''}</span>
          <span class="star"><i class="fas fa-star"></i> ${movie.rating || '-'}</span>
        </div>
      </div>
    </a>
  `;
}

// ===== PLAYLIST =====
function renderPlaylist() {
  const list = document.getElementById('playlistList');
  const count = document.getElementById('playlistCount');
  list.innerHTML = '';
  count.textContent = allMovies.length + ' movies';

  if (allMovies.length === 0) {
    list.innerHTML = '<p style="color:var(--text-muted);font-size:13px;text-align:center;padding:30px 0;">No movies in playlist.</p>';
    return;
  }

  allMovies.forEach((movie, i) => {
    const isActive = movie.id === movieId;
    const imgSrc = movie.bannerUrl || `https://via.placeholder.com/200x120/10B981/FFFFFF?text=${encodeURIComponent(movie.title || 'M')}`;
    list.innerHTML += `
      <a class="playlist-item ${isActive ? 'active' : ''}" href="movie-play.html?id=${movie.id}">
        <div class="pl-index">${isActive ? '<i class="fas fa-play" style="font-size:11px;"></i>' : (i + 1)}</div>
        <div class="pl-thumb" style="position:relative;">
          <img src="${imgSrc}" alt="${movie.title}" style="width:100%;height:100%;object-fit:cover;border-radius:8px;"
            onerror="this.src='https://via.placeholder.com/200x120/1a1a2e/666?text=Movie'">
          <div class="pl-play-icon"><i class="fas fa-play"></i></div>
        </div>
        <div class="pl-info">
          <h5>${movie.title || 'Untitled'}</h5>
          <div class="pl-meta">
            <span>${movie.year || ''}</span>
            <span>${movie.genre || ''}</span>
            <span style="color:#F59E0B;"><i class="fas fa-star" style="font-size:9px;"></i> ${movie.rating || '-'}</span>
          </div>
        </div>
      </a>
    `;
  });
}

// Error state
function showError(msg) {
  document.getElementById('nowPlaying').textContent = msg;
  document.getElementById('playTitle').textContent = msg;
  document.getElementById('playOverlay').classList.add('hidden');
  document.getElementById('playerContent').innerHTML = `
    <div class="no-video">
      <i class="fas fa-exclamation-triangle"></i>
      <h4>${msg}</h4>
      <p>Go back and try again</p>
    </div>
  `;
}
