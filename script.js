// ---------- Data ----------
// Placeholder images (random photos). Swap in your own poster/backdrop URLs any time.
const poster = seed => `https://picsum.photos/seed/${seed}/400/600`;
const backdrop = seed => `https://picsum.photos/seed/${seed}-wide/1600/900`;
const TRAILER = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4';

// Builds one movie object. Ratings are sample values.
function movie(id, title, type, genre, rating, year, rows, description) {
  return { id, title, type, genre, rating, year, rows, description,
    poster: poster('reelix' + id), background: backdrop('reelix' + id) };
}

const movies = [
  movie(1, 'Interstellar', 'movie', 'Sci-Fi', 8.7, 2014, ['trending', 'popular'], 'Explorers travel through a wormhole to find humanity a new home.'),
  movie(2, 'Inception', 'movie', 'Sci-Fi', 8.8, 2010, ['popular'], 'A thief who steals secrets from dreams is asked to plant an idea instead.'),
  movie(3, 'The Dark Knight', 'movie', 'Action', 9.0, 2008, ['trending'], 'Batman faces the Joker, who wants to plunge Gotham into chaos.'),
  movie(4, 'Stranger Things', 'tv', 'Sci-Fi', 8.6, 2016, ['trending', 'popular'], 'A missing boy leads his friends into a supernatural mystery.'),
  movie(5, 'Wednesday', 'tv', 'Comedy', 8.0, 2022, ['trending', 'popular'], 'Wednesday Addams investigates strange events at her new school.'),
  movie(6, 'Extraction', 'movie', 'Action', 6.8, 2020, ['popular'], 'A mercenary takes on a dangerous rescue mission in Dhaka.'),
  movie(7, 'The Adam Project', 'movie', 'Sci-Fi', 6.7, 2022, ['trending'], 'A time-travelling pilot teams up with his younger self.'),
  movie(8, 'Jumanji: Welcome to the Jungle', 'movie', 'Comedy', 6.9, 2017, ['popular'], 'Four teens are pulled into a video game and become its heroes.'),
  movie(9, 'Mad Max: Fury Road', 'movie', 'Action', 8.1, 2015, [], 'A desert chase to escape a tyrant and his war party.'),
  movie(10, 'John Wick', 'movie', 'Action', 7.4, 2014, [], 'A retired hitman returns to settle a personal score.'),
  movie(11, 'The Office', 'tv', 'Comedy', 9.0, 2005, [], 'Everyday chaos among the staff of a paper company.'),
  movie(12, 'Free Guy', 'movie', 'Comedy', 7.1, 2021, [], 'A bank teller discovers he is a character inside a video game.'),
  movie(13, 'Dark', 'tv', 'Sci-Fi', 8.7, 2017, [], 'A child’s disappearance exposes a time-bending secret in a small town.')
];

// Each row is a title plus a rule that decides which movies belong in it
const categories = [
  ['Trending Now', m => m.rows.includes('trending')],
  ['Popular on Netflix', m => m.rows.includes('popular')],
  ['Action Movies', m => m.genre === 'Action'],
  ['Comedy Movies', m => m.genre === 'Comedy'],
  ['Sci-Fi Movies', m => m.genre === 'Sci-Fi'],
  ['Top Rated', m => m.rating >= 8]
];

// ---------- State ----------
const $ = id => document.getElementById(id);
let view = 'home';   // home, tv, movie or list
let genre = 'All';
let myList = loadList();
let current;         // movie shown in the modal
const featured = movies[0];

// Reads saved IDs from localStorage (returns [] if nothing valid is saved)
function loadList() {
  try { return JSON.parse(localStorage.getItem('reelixList')) || []; }
  catch { return []; }
}

// Adds or removes a movie, saves the list and refreshes the screen
function toggleList(id) {
  const saved = myList.includes(id);
  myList = saved ? myList.filter(x => x !== id) : [...myList, id];
  localStorage.setItem('reelixList', JSON.stringify(myList));
  showToast(saved ? 'Removed from My List' : 'Added to My List');
  render();
  if (current) $('modalList').textContent = listLabel(current.id);
}

const listLabel = id => myList.includes(id) ? '✓ Remove from My List' : '+ Add to My List';

function showToast(text) {
  $('toast').textContent = text;
  $('toast').classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => $('toast').classList.remove('show'), 1800);
}

// ---------- Rendering ----------
// Creates one movie card with its click actions
function createCard(m) {
  const card = document.createElement('article');
  card.className = 'card';
  card.tabIndex = 0;
  card.innerHTML = `
    <img src="${m.poster}" alt="${m.title} poster" loading="lazy" onerror="this.remove()">
    <div class="info">
      <h3>${m.title}</h3>
      <small>★ ${m.rating.toFixed(1)} | ${m.year}</small>
      <div class="extra">
        <p>${m.genre}</p>
        <button data-action="play" aria-label="Play">▶</button>
        <button data-action="list" aria-label="${listLabel(m.id)}">${myList.includes(m.id) ? '✓' : '+'}</button>
      </div>
    </div>`;
  card.onclick = e => {
    const action = e.target.dataset.action;
    if (action === 'list') toggleList(m.id);
    else openModal(m, action === 'play');
  };
  card.onkeydown = e => { if (e.key === 'Enter' && e.target === card) openModal(m); };
  return card;
}

// Creates a titled row with left and right scroll arrows
function createRow(title, items) {
  const row = document.createElement('section');
  row.className = 'row';
  row.innerHTML = `<h2>${title}</h2><button class="arrow left" aria-label="Scroll left">‹</button>
    <div class="track"></div><button class="arrow right" aria-label="Scroll right">›</button>`;
  const track = row.querySelector('.track');
  items.forEach(m => track.appendChild(createCard(m)));
  const scroll = direction => track.scrollBy({ left: direction * track.clientWidth * 0.8 });
  row.querySelector('.left').onclick = () => scroll(-1);
  row.querySelector('.right').onclick = () => scroll(1);
  return row;
}

// Draws the page using the current view, genre and search text
function render() {
  const query = $('search').value.trim().toLowerCase();
  const matches = movies.filter(m =>
    (view === 'home' || (view === 'list' ? myList.includes(m.id) : m.type === view)) &&
    (genre === 'All' || m.genre === genre) &&
    `${m.title} ${m.genre}`.toLowerCase().includes(query));

  // Remember how far each row was scrolled so it does not jump back
  const positions = {};
  document.querySelectorAll('.row').forEach(r =>
    positions[r.querySelector('h2').textContent] = r.querySelector('.track').scrollLeft);
  $('rows').innerHTML = '';

  if (!matches.length) {
    $('rows').innerHTML = `<p class="empty">${view === 'list' && !myList.length
      ? 'Your list is empty. Press + on any title to save it.'
      : 'No titles match. Try another search or genre.'}</p>`;
  } else if (query || view === 'list') {
    // Search results and My List appear as a wrapping grid
    const grid = createRow(view === 'list' ? 'My List' : 'Search results', matches);
    grid.classList.add('grid');
    grid.querySelectorAll('.arrow').forEach(a => a.remove());
    $('rows').appendChild(grid);
  } else {
    categories.forEach(([title, belongs]) => {
      const items = matches.filter(belongs);
      if (!items.length) return;
      const row = createRow(title, items);
      $('rows').appendChild(row);
      const track = row.querySelector('.track');
      track.style.scrollBehavior = 'auto';
      track.scrollLeft = positions[title] || 0;
      track.style.scrollBehavior = '';
    });
  }
  $('hero').hidden = Boolean(query) || view !== 'home';
  // Leave room for the fixed navbar when the hero is hidden
  document.querySelector('main').style.paddingTop = $('hero').hidden ? $('navbar').offsetHeight + 'px' : '0';
}

// ---------- Modal ----------
// Shows details and the demo trailer. autoplay is true for Play buttons.
function openModal(m, autoplay = false) {
  current = m;
  $('modalTitle').textContent = m.title;
  $('modalMeta').textContent = `★ ${m.rating.toFixed(1)} | ${m.year} | ${m.genre}`;
  $('modalDesc').textContent = m.description;
  $('modalList').textContent = listLabel(m.id);
  $('trailer').poster = m.background;
  $('trailer').src = TRAILER;
  $('modal').showModal();
  if (autoplay) $('trailer').play().catch(() => {}); // the browser may block autoplay
}

// ---------- Setup and events ----------
$('hero').style.backgroundImage =
  `linear-gradient(90deg, #000d, #0003), linear-gradient(transparent 60%, #141414), url(${featured.background})`;
$('heroTitle').textContent = featured.title;
$('heroMeta').textContent = `${featured.genre} | ${featured.year} | ★ ${featured.rating}`;
$('heroDesc').textContent = featured.description;
$('heroPlay').onclick = () => openModal(featured, true);
$('heroInfo').onclick = () => openModal(featured);

// Genre filter chips
['All', 'Action', 'Comedy', 'Sci-Fi'].forEach(name => {
  const chip = document.createElement('button');
  chip.className = 'chip' + (name === 'All' ? ' active' : '');
  chip.textContent = name;
  chip.onclick = () => {
    genre = name;
    document.querySelectorAll('.chip').forEach(c => c.classList.toggle('active', c === chip));
    render();
  };
  $('filters').appendChild(chip);
});

// Navigation: switch view without reloading the page
document.querySelectorAll('[data-view]').forEach(link => link.onclick = e => {
  e.preventDefault();
  view = link.dataset.view;
  $('search').value = '';
  document.querySelectorAll('.nav-link').forEach(l => l.classList.toggle('active', l.dataset.view === view));
  render();
  window.scrollTo(0, 0);
});

$('search').oninput = () => { render(); window.scrollTo(0, 0); };
$('avatar').onclick = () => $('profileMenu').hidden = !$('profileMenu').hidden;
$('clearList').onclick = () => {
  myList = [];
  localStorage.removeItem('reelixList');
  $('profileMenu').hidden = true;
  showToast('My List cleared');
  render();
};

$('closeModal').onclick = () => $('modal').close();
$('modal').onclick = e => { if (e.target === $('modal')) $('modal').close(); }; // click outside
$('modal').onclose = () => { $('trailer').pause(); current = null; };
$('modalList').onclick = () => toggleList(current.id);
window.onscroll = () => $('navbar').classList.toggle('scrolled', window.scrollY > 30);

render();
