const fs = require('fs');
const path = require('path');
let config = require('../config');

function updateTokens(accessToken, refreshToken) {
  config.gomerch.accessToken = accessToken;
  config.gomerch.refreshToken = refreshToken;

  const configPath = path.join(__dirname, '../config.js');
  let configStr = fs.readFileSync(configPath, 'utf8');

  configStr = configStr.replace(/accessToken:\s*['"][^'"]*['"]/, `accessToken: '${accessToken}'`);
  configStr = configStr.replace(/refreshToken:\s*['"][^'"]*['"]/, `refreshToken: '${refreshToken}'`);

  fs.writeFileSync(configPath, configStr);
}

async function refreshTokenIfNeeded() {
  const { baseUrl, refreshToken } = config.gomerch;
  if (!refreshToken) return false;

  try {
    const res = await fetch(`${baseUrl}/auth/refresh/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken })
    });

    const data = await res.json();
    if (data.success && data.data) {
      updateTokens(data.data.access_token, data.data.refresh_token);
      return true;
    }
    return false;
  } catch (e) {
    console.error('Failed to refresh token:', e);
    return false;
  }
}

async function request(endpoint, options = {}, isRetry = false) {
  const { baseUrl, accessToken } = config.gomerch;

  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };

  const body = options.body ? JSON.parse(options.body) : {};
  if (accessToken) {
    body.token = accessToken;
  }

  try {
    const res = await fetch(`${baseUrl}${endpoint}`, {
      method: options.method || 'POST',
      headers,
      body: options.method !== 'GET' ? JSON.stringify(body) : undefined
    });

    const data = await res.json();

    if (res.status === 401 && !isRetry) {
      const refreshed = await refreshTokenIfNeeded();
      if (refreshed) {
        return request(endpoint, options, true);
      }
    }

    return data;
  } catch (e) {
    console.error(`Gomerch API Error [${endpoint}]:`, e);
    return { success: false, error: e.message };
  }
}

async function checkStatus(amount, createdAt) {
  return request('/api/qris/status', {
    body: JSON.stringify({ amount, created_at: createdAt })
  });
}

function getQrisUrl(amount) {
  const { baseUrl, staticQr } = config.gomerch;
  return `${baseUrl}/api/qris/create?amount=${amount}&static_qr=${staticQr}`;
}

module.exports = {
  checkStatus,
  getQrisUrl,
  refreshTokenIfNeeded
};
