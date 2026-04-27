// Movie Detail Page Logic
const params = new URLSearchParams(window.location.search);
const movieId = params.get('id');

if (movieId) {
  db.collection('movies').doc(movieId).get().then(doc => {
    if (doc.exists) {
      const m = doc.data();
      document.title = `${m.title} — MovieHub`;
      document.getElementById('detailBanner').src = m.bannerUrl || '';
      document.getElementById('detailBanner').onerror = function () {
        this.src = 'https://via.placeholder.com/800x400/10B981/FFFFFF?text=MovieHub';
      };
      document.getElementById('detailTitle').textContent = m.title;
      document.getElementById('detailMeta').innerHTML = `
        <div class="tag"><i class="fas fa-calendar"></i> ${m.year || 'N/A'}</div>
        <div class="tag"><i class="fas fa-masks-theater"></i> ${m.genre || 'N/A'}</div>
        <div class="tag"><i class="fas fa-star"></i> ${m.rating || 'N/A'}/10</div>
      `;
      document.getElementById('detailDesc').textContent = m.description || 'No description available.';
      // Show Watch Now button if video URL exists
      if (m.videoUrl) {
        document.getElementById('playBtnWrap').style.display = 'block';
        document.getElementById('watchBtn').href = `movie-play.html?id=${movieId}`;
      }
    } else {
      document.getElementById('detailTitle').textContent = 'Movie Not Found';
    }
  }).catch(err => {
    console.error(err);
    document.getElementById('detailTitle').textContent = 'Error Loading Movie';
  });
} else {
  document.getElementById('detailTitle').textContent = 'No Movie Selected';
}
