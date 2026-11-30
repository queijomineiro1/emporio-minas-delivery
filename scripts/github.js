import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read .env if available
const envPath = path.resolve(__dirname, '../.env');
if (fs.existsSync(envPath)) {
  const content = fs.readFileSync(envPath, 'utf8');
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
      const idx = trimmed.indexOf('=');
      const key = trimmed.substring(0, idx).trim();
      let val = trimmed.substring(idx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.substring(1, val.length - 1);
      }
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

const GITHUB_TOKEN = process.env.GITHUB_TOKEN || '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';

async function ghFetch(endpoint, options = {}) {
  const url = endpoint.startsWith('http') ? endpoint : `https://api.github.com${endpoint}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${GITHUB_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'Antigravity-IDE',
      ...(options.headers || {}),
    }
  });

  const text = await res.text();
  try {
    return { ok: res.ok, status: res.status, data: JSON.parse(text) };
  } catch {
    return { ok: res.ok, status: res.status, data: text };
  }
}

async function main() {
  const [,, cmd, ...rest] = process.argv;

  if (!cmd || cmd === 'help') {
    console.log('GitHub Management Tool');
    console.log('Commands:');
    console.log('  node scripts/github.js user                 - Show authenticated user');
    console.log('  node scripts/github.js repos                - List repositories');
    console.log('  node scripts/github.js repo <owner/repo>    - Get repository details');
    console.log('  node scripts/github.js commits <owner/repo> - List recent commits');
    console.log('  node scripts/github.js issues <owner/repo>  - List open issues');
    console.log('  node scripts/github.js prs <owner/repo>     - List pull requests');
    return;
  }

  if (cmd === 'user') {
    const res = await ghFetch('/user');
    console.log('Authenticated User:', res.data.login, `(${res.data.html_url})`);
  } else if (cmd === 'repos') {
    const res = await ghFetch('/user/repos?per_page=100');
    console.table(res.data.map(r => ({ name: r.name, full_name: r.full_name, private: r.private, url: r.html_url })));
  } else if (cmd === 'repo') {
    const repo = rest[0] || 'queijomineiro1/minas-gostinho-express';
    const res = await ghFetch(`/repos/${repo}`);
    console.log(res.data);
  } else if (cmd === 'commits') {
    const repo = rest[0] || 'queijomineiro1/minas-gostinho-express';
    const res = await ghFetch(`/repos/${repo}/commits?per_page=5`);
    console.table(res.data.map(c => ({ sha: c.sha.substring(0, 7), message: c.commit.message.split('\n')[0], author: c.commit.author.name, date: c.commit.author.date })));
  } else if (cmd === 'issues') {
    const repo = rest[0] || 'queijomineiro1/minas-gostinho-express';
    const res = await ghFetch(`/repos/${repo}/issues?state=all&per_page=10`);
    console.table(res.data.map(i => ({ number: i.number, title: i.title, state: i.state, user: i.user.login })));
  } else if (cmd === 'prs') {
    const repo = rest[0] || 'queijomineiro1/minas-gostinho-express';
    const res = await ghFetch(`/repos/${repo}/pulls?state=all&per_page=10`);
    console.table(res.data.map(p => ({ number: p.number, title: p.title, state: p.state, user: p.user.login })));
  } else {
    console.log(`Unknown command: ${cmd}`);
  }
}

main();
