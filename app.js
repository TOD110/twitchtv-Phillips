var grid = document.getElementById('stream-grid');
var statusMsg = document.getElementById('status-msg');
var setupBox = document.getElementById('setup-box');
var inputClientId = document.getElementById('input-client-id');
var btnConnect = document.getElementById('btn-connect');
var btnSettings = document.getElementById('btn-settings');
var searchInput = document.getElementById('search-input');
var btnDe = document.getElementById('btn-de');
var btnGlobal = document.getElementById('btn-global');

var navItems = [];
var currentIndex = 0;

if (window.location.hash && window.location.hash.indexOf('access_token=') !== -1) {
  var params = new URLSearchParams(window.location.hash.substring(1));
  var newToken = params.get('access_token');
  if (newToken) {
    localStorage.setItem('twitch_oauth_token', newToken);
    history.replaceState(null, null, window.location.pathname);
  }
}

var savedId = localStorage.getItem('twitch_client_id') || '';
var savedToken = localStorage.getItem('twitch_oauth_token') || '';

if (savedId) {
  inputClientId.value = savedId;
}

if (savedId && savedToken) {
  setupBox.classList.add('hidden');
} else {
  statusMsg.textContent = 'Bereit! Bitte Client-ID einfügen und auf "Mit Twitch verbinden" klicken.';
}

btnSettings.addEventListener('click', function() {
  setupBox.classList.toggle('hidden');
  updateNavItems();
});

btnConnect.addEventListener('click', function() {
  var id = inputClientId.value.trim();
  if (!id) {
    statusMsg.style.color = '#ff4f4d';
    statusMsg.textContent = 'Bitte zuerst deine Client-ID eintragen!';
    return;
  }
  localStorage.setItem('twitch_client_id', id);
  var redirectUri = 'https://github.io';
  var authUrl = 'https://twitch.tv' + encodeURIComponent(id) +
                '&redirect_uri=' + encodeURIComponent(redirectUri) +
                '&response_type=token';
  window.location.href = authUrl;
});

function fetchStreams(url, label) {
  if (!savedId || !savedToken) {
    setupBox.classList.remove('hidden');
    return;
  }
  statusMsg.style.color = '#adadb8';
  statusMsg.textContent = 'Lade ' + label + '...';
  grid.innerHTML = '';

  fetch(url, {
    headers: {
      'Client-ID': savedId,
      'Authorization': 'Bearer ' + savedToken
    }
  })
  .then(function(res) {
    if (res.status === 401) {
      throw new Error('Token abgelaufen – bitte oben auf "Verbindung" -> "Mit Twitch verbinden" klicken.');
    }
    return res.json();
  })
  .then(function(data) {
    if (!data.data) {
      throw new Error(data.message || 'Unbekannter API-Fehler');
    }
    statusMsg.textContent = label + ' (' + data.data.length + ' Live-Kanäle)';
    renderStreams(data.data);
  })
  .catch(function(err) {
    statusMsg.style.color = '#ff4f4d';
    statusMsg.textContent = 'Fehler: ' + err.message;
    setupBox.classList.remove('hidden');
    updateNavItems();
  });
}

function renderStreams(streams) {
  grid.innerHTML = '';
  streams.forEach(function(stream) {
    var thumbUrl = stream.thumbnail_url.replace('{width}', '440').replace('{height}', '248');
    var card = document.createElement('button');
    card.className = 'nav-item stream-card';
    card.innerHTML = '<div class="thumb-wrapper">' +
      '<img src="' + thumbUrl + '" alt="">' +
      '<span class="live-badge">LIVE</span>' +
      '<span class="viewer-badge">' + stream.viewer_count.toLocaleString('de-DE') + ' Zuschauer</span>' +
      '</div>' +
      '<div class="card-info">' +
      '<div class="stream-title">' + stream.title + '</div>' +
      '<div class="streamer-name">' + stream.user_name + '</div>' +
      '<div class="game-name">' + (stream.game_name || 'Just Chatting') + '</div>' +
      '</div>';

    card.addEventListener('click', function() {
      window.location.href = 'https://twitch.tv' + stream.user_login;
    });
    grid.appendChild(card);
  });
  updateNavItems();
}

function searchChannels(query) {
  var cleanQuery = query.trim();
  if (!cleanQuery || !savedId || !savedToken) return;
  var url = 'https://twitch.tv' + encodeURIComponent(cleanQuery) + '&live_only=true&first=20';

  statusMsg.style.color = '#adadb8';
  statusMsg.textContent = 'Suche nach "' + cleanQuery + '"...';

  fetch(url, {
    headers: {
      'Client-ID': savedId,
      'Authorization': 'Bearer ' + savedToken
    }
  })
  .then(function(res) { return res.json(); })
  .then(function(data) {
    grid.innerHTML = '';
    statusMsg.textContent = 'Suchergebnisse für "' + cleanQuery + '" (' + data.data.length + ' live)';
    data.data.forEach(function(ch) {
      var card = document.createElement('button');
      card.className = 'nav-item stream-card';
      card.innerHTML = '<div class="thumb-wrapper">' +
        '<img src="' + ch.thumbnail_url + '" alt="">' +
        '<span class="live-badge">LIVE</span>' +
        '</div>' +
        '<div class="card-info">' +
        '<div class="stream-title">' + ch.title + '</div>' +
        '<div class="streamer-name">' + ch.display_name + '</div>' +
        '<div class="game-name">' + (ch.game_name || '') + '</div>' +
        '</div>';
      card.addEventListener('click', function() {
        window.location.href = 'https://twitch.tv' + ch.broadcaster_login;
      });
      grid.appendChild(card);
    });
    updateNavItems();
  })
  .catch(function(e) {
    statusMsg.style.color = '#ff4f4d';
    statusMsg.textContent = 'Suchfehler: ' + e.message;
  });
}

function updateNavItems() {
  navItems = Array.from(document.querySelectorAll('.nav-item'));
  currentIndex = 0;
  if (navItems[currentIndex]) {
    navItems[currentIndex].focus();
  }
}

btnDe.addEventListener('click', function() {
  fetchStreams('https://twitch.tv', 'Top Live-Kanäle (Deutsch)');
});

btnGlobal.addEventListener('click', function() {
  fetchStreams('https://twitch.tv', 'Top Live-Kanäle (Weltweit)');
});

searchInput.addEventListener('keydown', function(e) {
  if (e.key === 'Enter') {
    searchChannels(searchInput.value);
    searchInput.blur();
  }
});

document.addEventListener('keydown', function(e) {
  if (document.activeElement && document.activeElement.tagName === 'INPUT' && e.key !== 'ArrowDown') return;
  var columns = 4;

  if (e.key === 'ArrowRight') {
    currentIndex = Math.min(currentIndex + 1, navItems.length - 1);
    navItems[currentIndex].focus();
    navItems[currentIndex].scrollIntoView({ behavior: 'smooth', block: 'center' });
    e.preventDefault();
  } else if (e.key === 'ArrowLeft') {
    currentIndex = Math.max(currentIndex - 1, 0);
    navItems[currentIndex].focus();
    navItems[currentIndex].scrollIntoView({ behavior: 'smooth', block: 'center' });
    e.preventDefault();
  } else if (e.key === 'ArrowDown') {
    currentIndex = Math.min(currentIndex + columns, navItems.length - 1);
    if (navItems[currentIndex]) {
      navItems[currentIndex].focus();
      navItems[currentIndex].scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    e.preventDefault();
  } else if (e.key === 'ArrowUp') {
    currentIndex = Math.max(currentIndex - columns, 0);
    if (navItems[currentIndex]) {
      navItems[currentIndex].focus();
      navItems[currentIndex].scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    e.preventDefault();
  } else if (e.key === 'Enter' && document.activeElement.tagName !== 'INPUT') {
    if (navItems[currentIndex]) navItems[currentIndex].click();
    e.preventDefault();
  }
});

if (savedId && savedToken) {
  fetchStreams('https://twitch.tv', 'Top Live-Kanäle (Deutsch)');
} else {
  updateNavItems();
}
