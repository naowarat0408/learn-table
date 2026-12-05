import fs from 'node:fs';
import path from 'node:path';

const WORKSPACE = process.cwd();
const TOKEN_FILE = path.join(WORKSPACE, 'Github.md');

if (!fs.existsSync(TOKEN_FILE)) {
  throw new Error('Github.md not found in workspace');
}

const rawTokenFile = fs.readFileSync(TOKEN_FILE, 'utf8');
const match = rawTokenFile.match(/(github_pat_[A-Za-z0-9_]+|ghp_[A-Za-z0-9_]+)/);
const token = match ? match[1] : rawTokenFile.trim();

if (!token) {
  throw new Error('GitHub token not found in Github.md');
}

const EXCLUDED_DIRS = new Set(['node_modules', 'dist', '.git', '.firebase']);
const EXCLUDED_FILES = new Set(['.env', 'Github.md', 'Filebase.md']);
const COMMIT_MESSAGE =
  process.argv[2] || 'chore: sync latest code changes to GitHub';

function collectFiles(dir, prefix = '') {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (EXCLUDED_DIRS.has(entry.name)) continue;
      results.push(...collectFiles(path.join(dir, entry.name), `${prefix}${entry.name}/`));
    } else if (entry.isFile()) {
      if (
        EXCLUDED_FILES.has(entry.name) ||
        (entry.name.startsWith('.env.') && entry.name !== '.env.example')
      ) {
        continue;
      }
      results.push({
        repoPath: `${prefix}${entry.name}`,
        fullPath: path.join(dir, entry.name),
      });
    }
  }
  return results;
}

async function gh(url, options = {}) {
  const res = await fetch(`https://api.github.com${url}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw new Error(`GitHub API ${res.status} on ${url}: ${JSON.stringify(data)}`);
  }
  return data;
}

async function main() {
  const user = await gh('/user');
  const owner = user.login;
  const repoName = 'learn-table';

  const repo = await gh(`/repos/${owner}/${repoName}`);
  const ref = await gh(`/repos/${owner}/${repoName}/git/ref/heads/main`);
  const baseCommitSha = ref.object.sha;

  const files = collectFiles(WORKSPACE);
  const treeItems = [];

  for (const f of files) {
    const content = fs.readFileSync(f.fullPath).toString('base64');
    const blob = await gh(`/repos/${owner}/${repoName}/git/blobs`, {
      method: 'POST',
      body: JSON.stringify({ content, encoding: 'base64' }),
    });
    treeItems.push({
      path: f.repoPath,
      mode: '100644',
      type: 'blob',
      sha: blob.sha,
    });
  }

  // Create full tree (without base_tree so deleted local files are also removed from GitHub)
  const tree = await gh(`/repos/${owner}/${repoName}/git/trees`, {
    method: 'POST',
    body: JSON.stringify({ tree: treeItems }),
  });

  const commit = await gh(`/repos/${owner}/${repoName}/git/commits`, {
    method: 'POST',
    body: JSON.stringify({
      message: COMMIT_MESSAGE,
      tree: tree.sha,
      parents: [baseCommitSha],
    }),
  });

  await gh(`/repos/${owner}/${repoName}/git/refs/heads/main`, {
    method: 'PATCH',
    body: JSON.stringify({ sha: commit.sha }),
  });

  console.log(
    `SUCCESS: Pushed ${files.length} files to ${repo.html_url} (commit ${commit.sha.slice(0, 7)})`
  );
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
