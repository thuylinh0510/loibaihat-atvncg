'use strict';
const get = id => document.getElementById(id);
const query = get('query');
const results = get('results');
const count = get('count');
const clear = get('clear');
const normalize = value => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').trim().replace(/\s+/g, ' ');
let songs = [];
let selected = null;
let listScroll = 0;

function render() {
  const term = normalize(query.value);
  const matches = songs.filter(song => song.key.includes(term));
  clear.hidden = !query.value;
  count.textContent = matches.length
    ? matches.length + (term ? ' bài phù hợp' : ' mục lời bài hát')
    : 'Không tìm thấy bài hát. Hãy thử một phần tên bài.';
  const rows = matches.map(song => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.className = 'song';
    const note = document.createElement('span');
    note.className = 'note';
    note.setAttribute('aria-hidden', 'true');
    note.textContent = '♪';
    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = song.title;
    if (song.version || song.source) {
      const version = document.createElement('span');
      version.className = 'version';
      version.textContent = song.version || 'Lời trên Genius';
      name.append(version);
    }
    const chevron = document.createElement('span');
    chevron.className = 'chevron';
    chevron.setAttribute('aria-hidden', 'true');
    chevron.textContent = '›';
    button.append(note, name, chevron);
    button.addEventListener('click', () => {
      selected = button;
      listScroll = window.scrollY;
      history.pushState(null, '', '#bai-' + song.id);
      showPage();
    });
    item.append(button);
    return item;
  });
  results.replaceChildren(...rows);
}

function showPage() {
  const song = songs.find(item => location.hash === '#bai-' + item.id);
  get('catalog').hidden = Boolean(song);
  get('reader').hidden = !song;
  if (song) {
    get('title').textContent = song.title;
    get('version').textContent = song.version;
    const lyrics = get('lyrics');
    const source = get('source-link');
    lyrics.textContent = song.lyrics || '';
    lyrics.hidden = !song.lyrics;
    source.hidden = !song.source;
    if (song.source) {
      source.href = song.source;
    } else {
      source.removeAttribute('href');
    }
    window.scrollTo(0, 0);
    get('title').focus({ preventScroll: true });
  } else if (selected) {
    window.scrollTo(0, listScroll);
    selected.focus({ preventScroll: true });
    selected = null;
  }
}

get('back').addEventListener('click', () => {
  if (selected) {
    history.back();
  } else {
    history.replaceState(null, '', location.pathname + location.search);
    showPage();
  }
});
window.addEventListener('popstate', showPage);
fetch('songs.json?v=47').then(response => {
  if (!response.ok) throw new Error('Song catalog unavailable');
  return response.json();
}).then(data => {
  const totals = new Map();
  const seen = new Map();
  data.forEach(song => {
    const key = normalize(song.title);
    totals.set(key, (totals.get(key) || 0) + 1);
  });
  songs = data.map((song, index) => {
    const key = normalize(song.title);
    const ordinal = (seen.get(key) || 0) + 1;
    seen.set(key, ordinal);
    return { ...song, key, id: index + 1, version: totals.get(key) > 1 ? 'Bản ' + ordinal : '' };
  });
  query.addEventListener('input', render);
  clear.addEventListener('click', () => {
    query.value = '';
    render();
    query.focus();
  });
  render();
  showPage();
}).catch(() => {
  count.textContent = 'Không tải được danh sách. Hãy tải lại trang.';
});
