/* ===========================
   CHAVES DO LOCALSTORAGE
=========================== */
const STORAGE_KEYS = {
  participants: 'sorteio_participants',
  history: 'sorteio_history',
  config: 'sorteio_config',
};

/* ===========================
   ESTADO
=========================== */
let participants = [];
let history = [];
let isDrawing = false;
let drawInterval = null;
let eventTitle = 'Sorteio da Charifa';
let eventPrize = '';
let rangeMin = 1;
let rangeMax = 100;

/* ===========================
   LOCALSTORAGE
=========================== */
function saveParticipants() {
  localStorage.setItem(STORAGE_KEYS.participants, JSON.stringify(participants));
}

function loadParticipants() {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.participants);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
}

function saveHistory() {
  localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history));
}

function loadHistory() {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.history);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
}

function saveConfig() {
  localStorage.setItem(STORAGE_KEYS.config, JSON.stringify({
    title: eventTitle,
    prize: eventPrize,
    rangeMin,
    rangeMax,
  }));
}

function loadConfig() {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.config);
    return data ? JSON.parse(data) : null;
  } catch (e) {
    return null;
  }
}

/* ===========================
   UTILITÁRIOS
=========================== */
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toast._timeout);
  toast._timeout = setTimeout(() => toast.classList.remove('show'), 2500);
}

/* Dado um número sorteado, encontra o participante dono da cota */
function findOwner(number) {
  return participants.find(p => number >= p.cotaMin && number <= p.cotaMax) || null;
}

/* ===========================
   PARTÍCULAS
=========================== */
function createParticles() {
  const container = document.getElementById('particles');
  for (let i = 0; i < 40; i++) {
    const star = document.createElement('div');
    star.className = 'star';
    const size = Math.random() * 4 + 1;
    star.style.setProperty('--d', (Math.random() * 3 + 2).toFixed(1) + 's');
    star.style.setProperty('--o', (Math.random() * 0.6 + 0.2).toFixed(1));
    star.style.width = size + 'px';
    star.style.height = size + 'px';
    star.style.left = Math.random() * 100 + '%';
    star.style.top = Math.random() * 100 + '%';
    star.style.animationDelay = (Math.random() * 4).toFixed(1) + 's';
    container.appendChild(star);
  }
}

/* ===========================
   CONFIGURAÇÃO
=========================== */
function applyConfig() {
  const titleVal = document.getElementById('inputTitle').value.trim();
  const prizeVal = document.getElementById('inputPrize').value.trim();
  const minVal = parseInt(document.getElementById('rangeMin').value);
  const maxVal = parseInt(document.getElementById('rangeMax').value);

  if (titleVal) {
    eventTitle = titleVal;
    document.getElementById('eventTitle').textContent = titleVal;
  }

  if (prizeVal) {
    eventPrize = prizeVal;
    document.getElementById('eventSubtitle').textContent = '🎁 Prêmio: ' + prizeVal;
  }

  if (!isNaN(minVal) && !isNaN(maxVal) && minVal < maxVal) {
    rangeMin = minVal;
    rangeMax = maxVal;
    showToast('✅ Configurações salvas! Intervalo: ' + rangeMin + ' a ' + rangeMax);
  } else if (!isNaN(minVal) || !isNaN(maxVal)) {
    showToast('⚠️ Intervalo inválido. O mínimo deve ser menor que o máximo.');
    return;
  } else {
    showToast('✅ Configurações salvas!');
  }

  saveConfig();
}

function restoreConfig() {
  const config = loadConfig();
  if (!config) return;

  if (config.title) {
    eventTitle = config.title;
    document.getElementById('eventTitle').textContent = config.title;
    document.getElementById('inputTitle').value = config.title;
  }
  if (config.prize) {
    eventPrize = config.prize;
    document.getElementById('eventSubtitle').textContent = '🎁 Prêmio: ' + config.prize;
    document.getElementById('inputPrize').value = config.prize;
  }
  if (config.rangeMin !== undefined) {
    rangeMin = config.rangeMin;
    document.getElementById('rangeMin').value = config.rangeMin;
  }
  if (config.rangeMax !== undefined) {
    rangeMax = config.rangeMax;
    document.getElementById('rangeMax').value = config.rangeMax;
  }
}

/* ===========================
   PARTICIPANTES
=========================== */
function addParticipant() {
  const nameInput = document.getElementById('inputName');
  const cotaMinInput = document.getElementById('inputCotaMin');
  const cotaMaxInput = document.getElementById('inputCotaMax');

  const name = nameInput.value.trim();
  const cotaMin = parseInt(cotaMinInput.value);
  const cotaMax = parseInt(cotaMaxInput.value);

  if (!name) { showToast('⚠️ Digite o nome do participante.'); return; }
  if (isNaN(cotaMin) || isNaN(cotaMax)) { showToast('⚠️ Informe as cotas do participante.'); return; }
  if (cotaMin > cotaMax) { showToast('⚠️ A cota inicial deve ser menor ou igual à final.'); return; }

  participants.push({ name, cotaMin, cotaMax });

  nameInput.value = '';
  cotaMinInput.value = '';
  cotaMaxInput.value = '';

  saveParticipants();
  renderList();
  nameInput.focus();
}

function removeParticipant(idx) {
  participants.splice(idx, 1);
  saveParticipants();
  renderList();
}

function clearAll() {
  if (participants.length === 0) return;
  if (confirm('Remover todos os participantes?')) {
    participants = [];
    saveParticipants();
    renderList();
  }
}

function toggleImport() {
  const area = document.getElementById('importArea');
  area.classList.toggle('open');
  if (area.classList.contains('open')) {
    document.getElementById('importText').focus();
  }
}

function importNames() {
  const text = document.getElementById('importText').value.trim();
  if (!text) return;

  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  let added = 0;
  const errors = [];

  lines.forEach((line, i) => {
    const parts = line.split(',').map(p => p.trim());
    if (parts.length < 3) {
      errors.push('Linha ' + (i + 1) + ': formato inválido');
      return;
    }
    const name = parts[0];
    const cotaMin = parseInt(parts[1]);
    const cotaMax = parseInt(parts[2]);

    if (!name || isNaN(cotaMin) || isNaN(cotaMax) || cotaMin > cotaMax) {
      errors.push('Linha ' + (i + 1) + ': dados inválidos');
      return;
    }

    participants.push({ name, cotaMin, cotaMax });
    added++;
  });

  document.getElementById('importText').value = '';
  toggleImport();
  saveParticipants();
  renderList();

  if (errors.length > 0) {
    showToast('⚠️ ' + added + ' adicionados, ' + errors.length + ' com erro.');
  } else {
    showToast('✅ ' + added + ' participantes adicionados!');
  }
}

function renderList() {
  const list = document.getElementById('participantsList');
  document.getElementById('countBadge').textContent = participants.length;

  if (participants.length === 0) {
    list.innerHTML = '<div class="empty-state"><span class="icon">🎟️</span>Adicione participantes e suas cotas acima</div>';
    return;
  }

  list.innerHTML = participants.map((p, i) => `
    <div class="participant-item" id="pitem-${i}">
      <div class="participant-info">
        <div class="participant-name">${escHtml(p.name)}</div>
        <div class="participant-cotas">🎟️ Cotas ${p.cotaMin} a ${p.cotaMax} &nbsp;·&nbsp; ${p.cotaMax - p.cotaMin + 1} número${p.cotaMax - p.cotaMin + 1 > 1 ? 's' : ''}</div>
      </div>
      <button class="participant-remove" data-idx="${i}" title="Remover">×</button>
    </div>
  `).join('');

  list.querySelectorAll('.participant-remove').forEach(btn => {
    btn.addEventListener('click', () => removeParticipant(parseInt(btn.dataset.idx)));
  });
}

/* ===========================
   SORTEIO
=========================== */
function startDraw() {
  if (isDrawing) return;

  const min = parseInt(document.getElementById('rangeMin').value);
  const max = parseInt(document.getElementById('rangeMax').value);

  if (isNaN(min) || isNaN(max) || min >= max) {
    showToast('⚠️ Configure um intervalo válido primeiro.');
    return;
  }

  rangeMin = min;
  rangeMax = max;
  runDrumRoll(min, max);
}

function runDrumRoll(min, max) {
  isDrawing = true;

  const drawBtn = document.getElementById('drawBtn');
  drawBtn.disabled = true;
  drawBtn.textContent = '🎲 Sorteando...';

  const drumNumber = document.getElementById('drumNumber');
  const drumLabel = document.getElementById('drumLabel');
  const drumWinnerName = document.getElementById('drumWinnerName');

  drumLabel.textContent = 'SORTEANDO...';
  drumNumber.classList.add('rolling');
  drumWinnerName.classList.add('hidden');
  drumWinnerName.textContent = '';

  let ticks = 0;
  const totalTicks = 32 + Math.floor(Math.random() * 18);

  clearInterval(drawInterval);
  drawInterval = setInterval(() => {
    const rnd = Math.floor(Math.random() * (max - min + 1)) + min;
    drumNumber.textContent = rnd;
    ticks++;

    if (ticks >= totalTicks) {
      clearInterval(drawInterval);

      const finalNumber = Math.floor(Math.random() * (max - min + 1)) + min;
      drumNumber.textContent = finalNumber;
      drumNumber.classList.remove('rolling');
      drumLabel.textContent = '🎉 NÚMERO SORTEADO!';

      const owner = findOwner(finalNumber);
      if (owner) {
        drumWinnerName.textContent = '🏆 ' + owner.name;
        drumWinnerName.classList.remove('hidden');
      }

      isDrawing = false;
      drawBtn.disabled = false;

      showWinner(finalNumber, owner);
      addToHistory(finalNumber, owner);
    }
  }, 60 + ticks * 1.5);
}

function showWinner(number, owner) {
  const section = document.getElementById('winnerSection');
  const card = document.getElementById('winnerCard');
  section.classList.remove('hidden');

  const prizeHtml = eventPrize
    ? '<div class="winner-prize">🎁 Prêmio: <strong>' + escHtml(eventPrize) + '</strong></div>'
    : '';

  const ownerHtml = owner
    ? '<div class="winner-name">' + escHtml(owner.name) + '</div>' +
      '<div class="winner-cotas-label">Cotas <strong>' + owner.cotaMin + ' a ' + owner.cotaMax + '</strong></div>'
    : '<div class="winner-no-owner">⚠️ Nenhum participante cadastrado com essa cota</div>';

  card.innerHTML =
    '<div class="winner-trophies">🎉</div>' +
    '<div class="winner-badge">Número sorteado</div>' +
    '<div class="winner-number">' + number + '</div>' +
    ownerHtml +
    prizeHtml;

  document.getElementById('drawAgainBtn').classList.remove('hidden');

  if (owner) {
    launchConfetti();
    highlightParticipant(owner);
  }

  section.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function highlightParticipant(owner) {
  const idx = participants.findIndex(p => p.name === owner.name && p.cotaMin === owner.cotaMin);
  if (idx === -1) return;
  const el = document.getElementById('pitem-' + idx);
  if (!el) return;
  el.classList.add('highlight');
  el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  setTimeout(() => el.classList.remove('highlight'), 3000);
}

function drawAgain() {
  document.getElementById('winnerSection').classList.add('hidden');
  document.getElementById('drawAgainBtn').classList.add('hidden');
  document.getElementById('drumNumber').textContent = '—';
  document.getElementById('drumLabel').textContent = 'AGUARDANDO SORTEIO';
  document.getElementById('drumWinnerName').classList.add('hidden');
  document.getElementById('drawBtn').textContent = '🎰 Sortear Novamente!';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ===========================
   HISTÓRICO
=========================== */
function addToHistory(number, owner) {
  history.unshift({
    number,
    ownerName: owner ? owner.name : null,
    ownerCotas: owner ? owner.cotaMin + '-' + owner.cotaMax : null,
    prize: eventPrize,
    timestamp: new Date().toLocaleString('pt-BR'),
  });
  saveHistory();
  renderHistory();
}

function renderHistory() {
  const section = document.getElementById('historySection');
  const list = document.getElementById('historyList');

  if (history.length === 0) {
    section.classList.add('hidden');
    return;
  }

  section.classList.remove('hidden');

  list.innerHTML = history.map(entry => {
    const name = entry.ownerName
      ? escHtml(entry.ownerName)
      : '<span style="color:var(--text-muted)">Sem dono cadastrado</span>';

    const meta = [
      entry.ownerCotas ? 'Cotas ' + entry.ownerCotas : null,
      entry.prize ? '🎁 ' + escHtml(entry.prize) : null,
      entry.timestamp,
    ].filter(Boolean).join(' · ');

    return (
      '<div class="history-item">' +
        '<div class="history-num">' + entry.number + '</div>' +
        '<div class="history-info">' +
          '<div class="history-name">' + name + '</div>' +
          '<div class="history-meta">' + meta + '</div>' +
        '</div>' +
      '</div>'
    );
  }).join('');
}

function clearHistory() {
  if (!confirm('Limpar o histórico de sorteios?')) return;
  history = [];
  saveHistory();
  renderHistory();
}

/* ===========================
   CONFETTI
=========================== */
function launchConfetti() {
  const colors = ['#F5C842', '#9333EA', '#EC4899', '#3B82F6', '#10B981', '#F97316'];
  for (let i = 0; i < 70; i++) {
    setTimeout(() => {
      const el = document.createElement('div');
      el.className = 'confetti-piece';
      const size = Math.random() * 10 + 6;
      el.style.left = Math.random() * 100 + 'vw';
      el.style.width = size + 'px';
      el.style.height = size + 'px';
      el.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
      el.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
      el.style.animationDuration = (Math.random() * 1.5 + 1).toFixed(1) + 's';
      el.style.transform = 'rotate(' + Math.floor(Math.random() * 360) + 'deg)';
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 3000);
    }, i * 30);
  }
}

/* ===========================
   EVENTOS
=========================== */
function bindEvents() {
  document.getElementById('applyConfigBtn').addEventListener('click', applyConfig);

  document.getElementById('addBtn').addEventListener('click', addParticipant);
  document.getElementById('inputName').addEventListener('keydown', e => {
    if (e.key === 'Enter') document.getElementById('inputCotaMin').focus();
  });
  document.getElementById('inputCotaMin').addEventListener('keydown', e => {
    if (e.key === 'Enter') document.getElementById('inputCotaMax').focus();
  });
  document.getElementById('inputCotaMax').addEventListener('keydown', e => {
    if (e.key === 'Enter') addParticipant();
  });

  document.getElementById('clearAllBtn').addEventListener('click', clearAll);
  document.getElementById('importToggleBtn').addEventListener('click', toggleImport);
  document.getElementById('importConfirmBtn').addEventListener('click', importNames);
  document.getElementById('importCancelBtn').addEventListener('click', toggleImport);

  document.getElementById('drawBtn').addEventListener('click', startDraw);
  document.getElementById('drawAgainBtn').addEventListener('click', drawAgain);
  document.getElementById('clearHistoryBtn').addEventListener('click', clearHistory);
}

/* ===========================
   INIT
=========================== */
function init() {
  createParticles();
  bindEvents();
  participants = loadParticipants();
  history = loadHistory();
  restoreConfig();
  renderList();
  renderHistory();
}

document.addEventListener('DOMContentLoaded', init);