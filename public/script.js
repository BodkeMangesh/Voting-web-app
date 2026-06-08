const baseApi = '/api';

function showMessage(target, text, type = 'success') {
  if (!target) return;
  target.textContent = text;
  target.className = `message ${type}`;
}

async function postJson(url, data) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return response.json();
}

const adminToken = localStorage.getItem('adminToken');

const registerForm = document.getElementById('registerForm');
if (registerForm) {
  registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = {
      name: event.target.name.value.trim(),
      surname: event.target.surname.value.trim(),
      age: event.target.age.value,
      gender: event.target.gender.value.trim(),
      district: event.target.district.value.trim(),
      aadhaar: event.target.aadhaar.value.trim(),
      mobile: event.target.mobile.value.trim()
    };

    const result = await postJson(`${baseApi}/register`, data);
    if (result.status === 'success') {
      window.location.href = `registration-success.html?voterId=${encodeURIComponent(result.voterId)}`;
    } else {
      showMessage(document.getElementById('formMessage'), result.error || 'Registration failed.', 'error');
    }
  });
}

const voteForm = document.getElementById('voteForm');
if (voteForm) {
  voteForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = {
      voterId: event.target.voterId.value.trim(),
      candidate: event.target.candidate.value
    };

    const result = await postJson(`${baseApi}/vote`, data);
    showMessage(document.getElementById('voteMessage'), result.message || result.error, result.status === 'success' ? 'success' : 'error');
  });
}

const searchForm = document.getElementById('searchForm');
if (searchForm) {
  searchForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const query = event.target.query.value.trim();
    if (!query) return;

    const response = await fetch(`${baseApi}/search?q=${encodeURIComponent(query)}`);
    const results = await response.json();
    const container = document.getElementById('searchResults');
    if (!results.length) {
      container.innerHTML = '<div class="message error">No voter found with that search term.</div>';
      return;
    }

    container.innerHTML = `
      <div class="table-wrapper">
        <table>
          <thead><tr><th>Voter ID</th><th>Name</th><th>District</th><th>Age</th><th>Status</th></tr></thead>
          <tbody>${results.map(v => `
            <tr>
              <td>${v.voterId || '—'}</td>
              <td>${v.name} ${v.surname || ''}</td>
              <td>${v.district || '—'}</td>
              <td>${v.age || '—'}</td>
              <td>${v.hasVoted ? 'Voted' : 'Not voted'}</td>
            </tr>`).join('')}</tbody>
        </table>
      </div>`;
  });
}

const contactForm = document.getElementById('contactForm');
if (contactForm) {
  contactForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = {
      name: event.target.name.value.trim(),
      email: event.target.email.value.trim(),
      message: event.target.message.value.trim()
    };
    const result = await postJson(`${baseApi}/contact`, data);
    showMessage(document.getElementById('contactMessage'), result.message || result.error, result.success ? 'success' : 'error');
    if (result.success) event.target.reset();
  });
}

const feedbackForm = document.getElementById('feedbackForm');
if (feedbackForm) {
  feedbackForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = {
      name: event.target.name.value.trim(),
      email: event.target.email.value.trim(),
      message: event.target.message.value.trim()
    };
    const result = await postJson(`${baseApi}/feedback`, data);
    showMessage(document.getElementById('feedbackMessage'), result.message || result.error, result.success ? 'success' : 'error');
    if (result.success) event.target.reset();
  });
}

const adminLoginForm = document.getElementById('adminLoginForm');
if (adminLoginForm) {
  adminLoginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const username = event.target.username.value.trim();
    const password = event.target.password.value.trim();

    const result = await postJson(`${baseApi}/admin/login`, { username, password });
    if (result.success) {
      localStorage.setItem('adminToken', result.token);
      window.location.href = 'admin.html';
    } else {
      showMessage(document.getElementById('loginMessage'), result.message || 'Login failed.', 'error');
    }
  });
}

const adminLogoutButton = document.getElementById('adminLogout');
if (adminLogoutButton) {
  adminLogoutButton.addEventListener('click', () => {
    localStorage.removeItem('adminToken');
    window.location.href = 'admin-login.html';
  });
}

const adminSummaryTarget = document.getElementById('adminSummary');
if (adminSummaryTarget) {
  if (!adminToken) {
    window.location.href = 'admin-login.html';
  } else {
    fetch(`${baseApi}/admin/summary`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    })
      .then(res => res.json())
      .then(data => {
        if (data.error) {
          showMessage(document.getElementById('adminMessage'), data.error, 'error');
          return;
        }
        document.getElementById('totalVoters').textContent = data.total;
        document.getElementById('eligible').textContent = data.eligible;
        document.getElementById('seniors').textContent = data.seniors;
        document.getElementById('districtsList').innerHTML = Object.entries(data.districts).map(([d, count]) => `<li>${d}: ${count}</li>`).join('');
      })
      .catch(() => showMessage(document.getElementById('adminMessage'), 'Unable to fetch dashboard data.', 'error'));
  }
}

const registrationSuccess = document.getElementById('registeredId');
if (registrationSuccess) {
  const params = new URLSearchParams(window.location.search);
  const voterId = params.get('voterId');
  if (voterId) {
    registrationSuccess.textContent = voterId;
  }
}

    