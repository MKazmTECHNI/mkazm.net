const API_BASE = 'http://localhost:3001/api';

function toast(msg, type = 'success') {
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

function getToken() { return localStorage.getItem('mkazm_token'); }
function setToken(t) { localStorage.setItem('mkazm_token', t); }
function clearToken() { localStorage.removeItem('mkazm_token'); }

async function api(path, opts = {}) {
  const headers = { 'Content-Type': 'application/json', ...opts.headers };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...opts, headers });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

// Auth UI
const authSection = document.getElementById('authSection');
const dashboardContent = document.getElementById('dashboardContent');

function showDashboard(user) {
  authSection.style.display = 'none';
  dashboardContent.style.display = 'block';
  document.getElementById('userName').textContent = user.name || user.email;
  document.getElementById('userEmail').textContent = user.email;
  loadDashboard();
}

function showAuth() {
  authSection.style.display = 'flex';
  dashboardContent.style.display = 'none';
}

document.getElementById('showLogin')?.addEventListener('click', (e) => {
  e.preventDefault();
  document.getElementById('signupCard').style.display = 'none';
  document.getElementById('loginCard').style.display = 'block';
});

document.getElementById('showSignup')?.addEventListener('click', (e) => {
  e.preventDefault();
  document.getElementById('signupCard').style.display = 'block';
  document.getElementById('loginCard').style.display = 'none';
});

document.getElementById('signupForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = document.getElementById('signupName').value;
  const email = document.getElementById('signupEmail').value;
  const password = document.getElementById('signupPassword').value;

  try {
    const data = await api('/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    setToken(data.token);
    showDashboard(data.user);
    toast('Account created! Here\'s your API key: ' + data.user.api_key);
  } catch (err) {
    toast(err.message, 'error');
  }
});

document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;

  try {
    const data = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setToken(data.token);
    showDashboard(data.user);
    toast('Welcome back!');
  } catch (err) {
    toast(err.message, 'error');
  }
});

document.getElementById('logoutBtn')?.addEventListener('click', () => {
  clearToken();
  showAuth();
  toast('Logged out');
});

// Dashboard
async function loadDashboard() {
  try {
    const [me, sub] = await Promise.all([
      api('/auth/me'),
      api('/subscription/current'),
    ]);

    document.getElementById('statTier').textContent = sub.tier;
    document.getElementById('statRequests').textContent = sub.usage.requests_today;
    document.getElementById('statTokens').textContent = sub.usage.tokens_used;
    document.getElementById('statLimit').textContent = sub.limits.requests_per_day;
  } catch (err) {
    toast(err.message, 'error');
  }

  loadKeys();
}

async function loadKeys() {
  try {
    const data = await api('/keys');
    const list = document.getElementById('keyList');
    list.innerHTML = data.keys.map(k => `
      <div class="key-item">
        <div>
          <div class="key-name">${k.name}</div>
          <div>${k.key}</div>
        </div>
        <div class="key-actions">
          <button class="copy-btn" onclick="copyKey('${k.key}')">Copy</button>
          <button class="copy-btn" onclick="deleteKey('${k.id}')" style="color:#ef4444">Delete</button>
        </div>
      </div>
    `).join('');
  } catch (err) {
    toast(err.message, 'error');
  }
}

window.copyKey = (key) => {
  navigator.clipboard.writeText(key).then(() => toast('API key copied!'));
};

window.deleteKey = async (id) => {
  if (!confirm('Delete this API key?')) return;
  try {
    await api(`/keys/${id}`, { method: 'DELETE' });
    loadKeys();
    toast('Key deleted');
  } catch (err) {
    toast(err.message, 'error');
  }
};

document.getElementById('createKeyForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = document.getElementById('keyName').value;
  try {
    await api('/keys', { method: 'POST', body: JSON.stringify({ name }) });
    document.getElementById('keyName').value = '';
    loadKeys();
    toast('API key created');
  } catch (err) {
    toast(err.message, 'error');
  }
});

document.getElementById('testApiForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const endpoint = document.getElementById('apiEndpoint').value;
  const prompt = document.getElementById('apiPrompt').value;
  const resultDiv = document.getElementById('apiResult');

  const keyItem = document.querySelector('.key-item');
  if (!keyItem) {
    toast('Create an API key first', 'error');
    return;
  }

  const keyText = keyItem.querySelector('.key-item div:nth-child(2)').textContent.trim();

  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': keyText },
      body: JSON.stringify({ prompt }),
    });
    const data = await res.json();
    resultDiv.textContent = JSON.stringify(data, null, 2);
  } catch (err) {
    resultDiv.textContent = `Error: ${err.message}`;
  }
});

document.getElementById('upgradeBtn')?.addEventListener('click', async () => {
  const tier = prompt('Enter tier (pro or enterprise):');
  if (!tier) return;
  try {
    const data = await api('/subscription/create-checkout', {
      method: 'POST',
      body: JSON.stringify({ tier }),
    });
    toast('Redirecting to checkout...');
    setTimeout(() => window.location.href = data.url, 500);
  } catch (err) {
    toast(err.message, 'error');
  }
});

document.getElementById('manageBillingBtn')?.addEventListener('click', async () => {
  try {
    const data = await api('/subscription/create-portal', {
      method: 'POST',
    });
    window.location.href = data.url;
  } catch (err) {
    toast(err.message, 'error');
  }
});

// Init
const token = getToken();
if (token) {
  api('/auth/me').then(data => showDashboard(data.user)).catch(() => { clearToken(); showAuth(); });
} else {
  showAuth();
}
