#!/usr/bin/env node
/**
 * Mendaftarkan / mencabut super admin SesiCermat Exam lewat terminal.
 *
 * Panduan lengkap: docs/pendaftaran-super-admin.md
 *
 * Cara pakai (dari folder repo):
 *   SESICERMAT_SERVICE_ACCOUNT=~/sesicermat-service-account.json node tools/register-super-admin.js
 *   SESICERMAT_SERVICE_ACCOUNT=~/sesicermat-service-account.json node tools/register-super-admin.js --revoke
 *
 * Keamanan:
 * - Skrip ini TIDAK memuat rahasia apa pun dan aman berada di repo publik.
 * - Kunci service account dibaca dari LUAR repo: env
 *   SESICERMAT_SERVICE_ACCOUNT, atau default ~/sesicermat-service-account.json.
 *   Jangan pernah menaruh file kunci di dalam repo / meng-commit-nya.
 * - Skrip berhenti jika kunci bukan milik project Firebase "sesicermat".
 * - Password diminta lewat prompt tersembunyi dan tidak pernah dicetak.
 */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const readline = require('readline');

const EXPECTED_PROJECT_ID = 'sesicermat';

function loadFirebaseAdmin() {
  const candidates = [
    'firebase-admin',
    // Skrip ada di tools/, dependensi ada di functions/node_modules.
    path.join(__dirname, '..', 'functions', 'node_modules', 'firebase-admin'),
    path.join(process.cwd(), 'functions', 'node_modules', 'firebase-admin'),
    path.join(process.cwd(), 'node_modules', 'firebase-admin'),
  ];
  for (const candidate of candidates) {
    try {
      return require(candidate);
    } catch (_) {
      // coba kandidat berikutnya
    }
  }
  console.error('STOP: firebase-admin tidak ditemukan.');
  console.error('Pastikan menjalankan skrip dari folder repo, dan pasang dependensinya:');
  console.error('  cd functions && npm install && cd ..');
  process.exit(1);
}

function loadServiceAccount() {
  const keyPath =
    process.env.SESICERMAT_SERVICE_ACCOUNT ||
    path.join(os.homedir(), 'sesicermat-service-account.json');

  if (!fs.existsSync(keyPath)) {
    console.error('STOP: kunci service account tidak ditemukan di: ' + keyPath);
    console.error('Lihat docs/pendaftaran-super-admin.md untuk cara mengambilnya.');
    process.exit(1);
  }

  let serviceAccount;
  try {
    serviceAccount = JSON.parse(fs.readFileSync(keyPath, 'utf8'));
  } catch (_) {
    console.error('STOP: file kunci service account tidak bisa dibaca sebagai JSON.');
    process.exit(1);
  }

  if (serviceAccount.project_id !== EXPECTED_PROJECT_ID) {
    console.error(
      'STOP: kunci ini milik project "' + serviceAccount.project_id +
      '", bukan "' + EXPECTED_PROJECT_ID + '". Tidak ada perubahan yang dibuat.'
    );
    process.exit(1);
  }

  return serviceAccount;
}

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (question) => new Promise((resolve) => rl.question(question, resolve));

/** Prompt password tersembunyi (tidak ditampilkan di layar). */
function askPassword(question) {
  return new Promise((resolve) => {
    if (!process.stdin.isTTY) {
      rl.question(question, (answer) => resolve(answer));
      return;
    }
    process.stdout.write(question);
    const stdin = process.stdin;
    const wasRaw = stdin.isRaw;
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    let value = '';
    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === '\n' || ch === '\r') {
          stdin.setRawMode(wasRaw);
          stdin.removeListener('data', onData);
          process.stdout.write('\n');
          resolve(value);
          return;
        }
        if (ch === '\u0003') {
          stdin.setRawMode(wasRaw);
          process.stdout.write('\nDibatalkan.\n');
          process.exit(130);
        }
        if (ch === '\u007f' || ch === '\b') {
          value = value.slice(0, -1);
        } else {
          value += ch;
        }
      }
    };
    stdin.on('data', onData);
  });
}

async function askNewPassword() {
  for (;;) {
    const password = await askPassword('Password baru (min. 8 karakter, tidak ditampilkan): ');
    if (password.length < 8) {
      console.log('Password terlalu pendek, coba lagi.');
      continue;
    }
    const again = await askPassword('Ulangi password baru: ');
    if (password !== again) {
      console.log('Password tidak sama, coba lagi.');
      continue;
    }
    return password;
  }
}

function maskUid(uid) {
  return uid.slice(0, 4) + '...' + uid.slice(-4);
}

async function findUser(admin, email) {
  try {
    return await admin.auth().getUserByEmail(email);
  } catch (e) {
    if (e.code === 'auth/user-not-found') return null;
    throw e;
  }
}

async function register(admin) {
  const email = (await ask('Email super admin: ')).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.error('STOP: format email tidak valid.');
    process.exit(1);
  }

  let user = await findUser(admin, email);
  let passwordToSet = null;

  if (!user) {
    console.log('Akun belum terdaftar di project ' + EXPECTED_PROJECT_ID + ', akan dibuat baru.');
    passwordToSet = await askNewPassword();
  } else {
    console.log('Akun sudah terdaftar, UID: ' + maskUid(user.uid));
    console.log('Claim saat ini: ' + JSON.stringify(user.customClaims || {}));
    if (user.disabled) {
      console.log('PERINGATAN: akun ini berstatus disabled di Firebase Auth.');
    }
    const reset = await ask(
      'Password tidak akan diubah. Ketik RESET bila sekalian ingin mengganti password, Enter bila tidak: '
    );
    if (reset.trim() === 'RESET') {
      passwordToSet = await askNewPassword();
    }
  }

  const confirm = await ask(
    'Ketik SUPERADMIN untuk menetapkan ' + email + ' sebagai super admin: '
  );
  if (confirm.trim() !== 'SUPERADMIN') {
    console.log('Dibatalkan, tidak ada perubahan.');
    return;
  }

  if (!user) {
    user = await admin.auth().createUser({ email, password: passwordToSet });
    console.log('Akun Auth dibuat, UID: ' + maskUid(user.uid));
  } else if (passwordToSet) {
    await admin.auth().updateUser(user.uid, { password: passwordToSet });
    await admin.auth().revokeRefreshTokens(user.uid);
    console.log('Password diganti dan sesi lama dicabut.');
  }

  await admin.auth().setCustomUserClaims(user.uid, {
    ...(user.customClaims || {}),
    role: 'super_admin',
  });
  await admin.firestore().collection('users').doc(user.uid).set(
    {
      role: 'super_admin',
      email,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  const after = await admin.auth().getUser(user.uid);
  const doc = await admin.firestore().collection('users').doc(user.uid).get();
  console.log('--- Verifikasi ---');
  console.log('Project        : ' + EXPECTED_PROJECT_ID);
  console.log('Email          : ' + email);
  console.log('UID            : ' + maskUid(user.uid));
  console.log('Claim sekarang : ' + JSON.stringify(after.customClaims || {}));
  console.log('Role dokumen   : ' + (doc.data() && doc.data().role));
  console.log('SELESAI. Login di aplikasi memakai email + password ini pada field "Kode Sekolah / Email".');
}

async function revoke(admin) {
  const email = (await ask('Email yang claim super admin-nya dicabut: ')).trim().toLowerCase();
  const user = await findUser(admin, email);
  if (!user) {
    console.error('STOP: akun tidak ditemukan di project ' + EXPECTED_PROJECT_ID + '.');
    process.exit(1);
  }
  console.log('Akun ditemukan, UID: ' + maskUid(user.uid));
  console.log('Claim saat ini: ' + JSON.stringify(user.customClaims || {}));

  const confirm = await ask('Ketik CABUT untuk mencabut claim super admin akun ini: ');
  if (confirm.trim() !== 'CABUT') {
    console.log('Dibatalkan, tidak ada perubahan.');
    return;
  }

  const claims = { ...(user.customClaims || {}) };
  delete claims.role;
  await admin.auth().setCustomUserClaims(user.uid, claims);
  await admin.firestore().collection('users').doc(user.uid).set(
    {
      role: admin.firestore.FieldValue.delete(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );
  await admin.auth().revokeRefreshTokens(user.uid);

  const after = await admin.auth().getUser(user.uid);
  console.log('--- Verifikasi ---');
  console.log('Claim sekarang : ' + JSON.stringify(after.customClaims || {}));
  console.log('SELESAI. Akun dan password tidak dihapus, hanya role super admin yang dicabut.');
}

async function main() {
  const arg = process.argv[2];
  if (arg === '--help' || arg === '-h') {
    console.log('Pakai (dari folder repo):');
    console.log('  node tools/register-super-admin.js           daftarkan / tetapkan super admin');
    console.log('  node tools/register-super-admin.js --revoke  cabut claim super admin');
    console.log('Panduan lengkap: docs/pendaftaran-super-admin.md');
    rl.close();
    return;
  }
  if (arg && arg !== '--revoke') {
    console.error('STOP: argumen tidak dikenal: ' + arg + ' (pakai --help)');
    process.exit(1);
  }

  const admin = loadFirebaseAdmin();
  const serviceAccount = loadServiceAccount();
  admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
  console.log('Project Firebase: ' + EXPECTED_PROJECT_ID);

  if (arg === '--revoke') {
    await revoke(admin);
  } else {
    await register(admin);
  }
  rl.close();
}

main().catch((e) => {
  console.error('GAGAL: ' + e.message);
  rl.close();
  process.exit(1);
});
