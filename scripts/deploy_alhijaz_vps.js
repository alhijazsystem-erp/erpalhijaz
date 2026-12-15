const fs = require('fs');
const path = require('path');
const os = require('os');
const readline = require('readline');
const { execFileSync } = require('child_process');
const { Client } = require('ssh2');

const HOST = process.env.VPS_HOST || '103.30.195.81';
const PORT = Number(process.env.VPS_PORT || 22);
const USERNAME = process.env.VPS_USER || 'alhijaz-erp-vps';
const ROOT_DIR = process.cwd();

function askPasswordHidden(promptText) {
  return new Promise((resolve) => {
    if (process.env.VPS_PASSWORD) {
      return resolve(process.env.VPS_PASSWORD);
    }
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    });
    rl.stdoutMuted = true;
    rl._writeToOutput = function (str) {
      if (rl.stdoutMuted) {
        if (str.includes('\n') || str.includes('\r')) {
          rl.output.write(str);
        }
      } else {
        rl.output.write(str);
      }
    };
    rl.question(promptText, (answer) => {
      rl.close();
      process.stdout.write('\n');
      resolve(answer);
    });
  });
}

function copyRecursive(src, dest, normalizeLf = false) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      copyRecursive(path.join(src, entry), path.join(dest, entry), normalizeLf);
    }
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    if (normalizeLf && src.endsWith('.sh')) {
      const content = fs.readFileSync(src, 'utf8').replace(/\r\n/g, '\n');
      fs.writeFileSync(dest, content, 'utf8');
    } else {
      fs.copyFileSync(src, dest);
    }
  }
}

function buildBundle() {
  const stageDir = fs.mkdtempSync(path.join(os.tmpdir(), 'alhijaz-stage-'));
  const archivePath = path.join(os.tmpdir(), `alhijaz-deploy-${Date.now()}.tar.gz`);

  const filesToCopy = [
    'package.json',
    'package-lock.json',
    'next.config.mjs',
    'tsconfig.json',
    'tailwind.config.ts',
    'postcss.config.mjs',
    'Dockerfile',
    'docker-compose.yml',
    '.dockerignore',
    '.env.example',
  ];

  for (const rel of filesToCopy) {
    const abs = path.join(ROOT_DIR, rel);
    if (fs.existsSync(abs)) {
      fs.copyFileSync(abs, path.join(stageDir, rel));
    }
  }

  copyRecursive(path.join(ROOT_DIR, 'src'), path.join(stageDir, 'src'));
  copyRecursive(path.join(ROOT_DIR, 'public'), path.join(stageDir, 'public'));

  const scriptFiles = [
    'scripts/migrate_to_postgres.js',
    'scripts/backup_alhijaz_vps.sh',
    'scripts/vps_setup_nginx_docker.sh',
  ];
  for (const rel of scriptFiles) {
    const abs = path.join(ROOT_DIR, rel);
    if (fs.existsSync(abs)) {
      copyRecursive(abs, path.join(stageDir, rel), true);
    }
  }

  const dbJson = path.join(ROOT_DIR, '.data', 'alhijaz_erp_database.json');
  if (fs.existsSync(dbJson)) {
    fs.mkdirSync(path.join(stageDir, 'seed_data'), { recursive: true });
    fs.copyFileSync(dbJson, path.join(stageDir, 'seed_data', 'alhijaz_erp_database.json'));
  }
  const pushJson = path.join(ROOT_DIR, '.data', 'push_subscriptions.json');
  if (fs.existsSync(pushJson)) {
    fs.mkdirSync(path.join(stageDir, 'seed_data'), { recursive: true });
    fs.copyFileSync(pushJson, path.join(stageDir, 'seed_data', 'push_subscriptions.json'));
  }

  const pubUploads = path.join(ROOT_DIR, 'public', 'uploads');
  if (fs.existsSync(pubUploads)) {
    copyRecursive(pubUploads, path.join(stageDir, 'seed_uploads'));
  }

  console.log('[1/4] Membuat paket arsip deploy bersih...');
  execFileSync('tar', ['-czf', archivePath, '-C', stageDir, '.'], { stdio: 'inherit' });
  fs.rmSync(stageDir, { recursive: true, force: true });

  const sizeMb = (fs.statSync(archivePath).size / (1024 * 1024)).toFixed(2);
  console.log(`[1/4] Arsip siap: ${archivePath} (${sizeMb} MB)`);
  return archivePath;
}

function uploadViaSftp(conn, localPath, remotePath) {
  return new Promise((resolve, reject) => {
    conn.sftp((err, sftp) => {
      if (err) return reject(err);
      let lastPct = -1;
      sftp.fastPut(
        localPath,
        remotePath,
        {
          step: (transferred, _chunk, total) => {
            const pct = Math.floor((transferred / total) * 100);
            if (pct >= lastPct + 20 || pct === 100) {
              lastPct = pct;
              console.log(`[2/4] Upload progress: ${pct}%`);
            }
          },
        },
        (putErr) => {
          if (putErr) return reject(putErr);
          resolve();
        }
      );
    });
  });
}

function runRemoteCommand(conn, command, sudoPassword) {
  return new Promise((resolve, reject) => {
    conn.exec(command, { pty: true }, (err, stream) => {
      if (err) return reject(err);
      let sentPw = false;
      stream
        .on('close', (code) => {
          if (code === 0) resolve();
          else reject(new Error(`Remote command exited with code ${code}`));
        })
        .on('data', (data) => {
          const text = data.toString();
          if (!sentPw && /\[sudo\] password|Password:/i.test(text)) {
            sentPw = true;
            stream.write(`${sudoPassword}\n`);
            return;
          }
          process.stdout.write(text);
        });
    });
  });
}

async function main() {
  console.log(`=== DEPLOY AL HIJAZ GARMENT ERP -> ${USERNAME}@${HOST} ===`);
  const defaultKeyPath = path.join(os.homedir(), '.ssh', 'id_alhijaz_vps');
  const keyPath = process.env.VPS_KEY_PATH || (fs.existsSync(defaultKeyPath) ? defaultKeyPath : '');
  let privateKey = null;
  let password = process.env.VPS_PASSWORD || '';

  if (password) {
    console.log('[0/4] Menggunakan autentikasi password SSH dari environment...');
  } else if (keyPath && fs.existsSync(keyPath)) {
    privateKey = fs.readFileSync(keyPath, 'utf8');
    console.log(`[0/4] Menggunakan SSH Key: ${keyPath}`);
  } else {
    password = await askPasswordHidden(`Masukkan password SSH untuk ${USERNAME}@${HOST}: `);
    if (!password) {
      console.error('Password SSH kosong. Dibatalkan.');
      process.exit(1);
    }
  }

  const archivePath = buildBundle();
  const conn = new Client();

  try {
    await new Promise((resolve, reject) => {
      const connectOpts = {
        host: HOST,
        port: PORT,
        username: USERNAME,
        readyTimeout: 20000,
      };
      if (privateKey) connectOpts.privateKey = privateKey;
      else connectOpts.password = password;

      conn.on('ready', resolve).on('error', reject).connect(connectOpts);
    });

    console.log('[2/4] Terhubung ke VPS! Mengunggah paket deploy ke /tmp/alhijaz-deploy.tar.gz...');
    await uploadViaSftp(conn, archivePath, '/tmp/alhijaz-deploy.tar.gz');

    console.log('[3/4] Mengekstrak ke /opt/alhijaz-erp & menjalankan setup server (Docker + Postgres + Nginx SSL)...');
    const pubKeyFile = `${defaultKeyPath}.pub`;
    const pubKeyLine = fs.existsSync(pubKeyFile) ? fs.readFileSync(pubKeyFile, 'utf8').trim() : '';
    const sshKeyStep = pubKeyLine
      ? `mkdir -p /home/${USERNAME}/.ssh && grep -qxF "${pubKeyLine}" /home/${USERNAME}/.ssh/authorized_keys 2>/dev/null || echo "${pubKeyLine}" >> /home/${USERNAME}/.ssh/authorized_keys && chmod 700 /home/${USERNAME}/.ssh && chmod 600 /home/${USERNAME}/.ssh/authorized_keys && chown -R ${USERNAME}:${USERNAME} /home/${USERNAME}/.ssh && `
      : '';
    const setupCmd = `sudo bash -c '${sshKeyStep}mkdir -p /opt/alhijaz-erp && tar -xzf /tmp/alhijaz-deploy.tar.gz -C /opt/alhijaz-erp && rm -f /tmp/alhijaz-deploy.tar.gz && sed -i "s/\\r$//" /opt/alhijaz-erp/scripts/*.sh && chmod +x /opt/alhijaz-erp/scripts/*.sh && bash /opt/alhijaz-erp/scripts/vps_setup_nginx_docker.sh'`;

    await runRemoteCommand(conn, setupCmd, password);
    console.log('[4/4] Deploy ke VPS selesai! Cek https://www.alhijaz-management-system.com');
  } finally {
    conn.end();
    if (fs.existsSync(archivePath)) {
      fs.rmSync(archivePath, { force: true });
    }
  }
}

main().catch((err) => {
  console.error('\n[ERROR DEPLOY]', err.message || err);
  process.exit(1);
});
