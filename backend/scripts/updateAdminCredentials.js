import dns from 'node:dns';
import process from 'node:process';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { pathToFileURL } from 'node:url';
import bcrypt from 'bcrypt';
import env from '../src/config/env.js';
import { connectToDatabase, disconnectFromDatabase } from '../src/config/db.js';
import User from '../src/models/User.js';
import Session from '../src/models/Session.js';
import { recordAudit } from '../src/services/audit.service.js';
import { ROLES, USER_STATUS } from '../src/config/constants.js';
import { z } from 'zod';
import { passwordSchema } from '../src/validators/auth.validator.js';

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Enter a valid email address')
  .max(254, 'Email is too long');

if (env.isDevelopment) {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
}

const TARGET_CURRENT_EMAIL = 'demo-admin@example.com';
const TARGET_NEW_EMAIL = 'jeanremymiami@gmail.com';

function fail(message) {
  console.error(`Admin credential update failed: ${message}`);
  process.exitCode = 1;
}

function maskPrompt(prompt) {
  return new Promise((resolve, reject) => {
    if (!input.isTTY || !output.isTTY) {
      reject(new Error('A TTY is required to enter the temporary password securely'));
      return;
    }
    output.write(prompt);
    input.resume();
    input.setRawMode(true);
    input.setEncoding('utf8');
    let value = '';
    const onData = (char) => {
      if (char === '\u0003') {
        input.setRawMode(false);
        input.pause();
        input.removeListener('data', onData);
        reject(new Error('Interrupted'));
        return;
      }
      if (char === '\r' || char === '\n') {
        input.setRawMode(false);
        input.pause();
        input.removeListener('data', onData);
        output.write('\n');
        resolve(value);
        return;
      }
      if (char === '\u0008' || char === '\u007f') {
        if (value.length > 0) value = value.slice(0, -1);
        return;
      }
      value += char;
    };
    input.on('data', onData);
  });
}

async function promptForPassword() {
  const first = await maskPrompt('Temporary password: ');
  const second = await maskPrompt('Confirm temporary password: ');
  if (first !== second) throw new Error('Passwords do not match');
  const parsed = passwordSchema.safeParse(first);
  if (!parsed.success) {
    const issue = parsed.error.issues[0]?.message ?? 'Password does not meet requirements';
    throw new Error(issue);
  }
  return parsed.data;
}

async function findTargetAdmin() {
  const currentEmail = emailSchema.parse(TARGET_CURRENT_EMAIL);
  const admins = await User.find({ role: ROLES.ADMIN, status: USER_STATUS.ACTIVE, email: currentEmail }).select('_id name email role status mustChangePassword');
  return { currentEmail, admins };
}

async function preflight() {
  await connectToDatabase();
  const { currentEmail, admins } = await findTargetAdmin();
  const newEmail = emailSchema.parse(TARGET_NEW_EMAIL);
  const collision = await User.findOne({ email: newEmail }).select('_id email role status');

  const result = {
    ok: admins.length === 1 && (!collision || String(collision._id) === String(admins[0]?._id)),
    dbConnected: true,
    activeAdminMatches: admins.length,
    target: admins.length === 1 ? { id: String(admins[0]._id), email: admins[0].email, role: admins[0].role, status: admins[0].status } : null,
    requestedNewEmailAvailable: !collision || String(collision._id) === String(admins[0]?._id),
    collision: collision ? { id: String(collision._id), role: collision.role, status: collision.status, sameAccount: String(collision._id) === String(admins[0]?._id) } : null,
    notes: [],
  };

  if (admins.length !== 1) result.notes.push('Expected exactly one active ADMIN matching the intended current account.');
  if (collision && String(collision._id) !== String(admins[0]?._id)) result.notes.push('Requested new email is already used by another account.');
  if (admins.length === 1 && admins[0].email === newEmail) result.notes.push('Target account already uses the requested email; only password/reset state would change if applied.');

  console.log(JSON.stringify(result, null, 2));
  return result;
}

async function apply() {
  await connectToDatabase();
  const pre = await (async () => {
    const { admins } = await findTargetAdmin();
    const newEmail = emailSchema.parse(TARGET_NEW_EMAIL);
    const collision = await User.findOne({ email: newEmail }).select('_id email role status');
    return {
      ok: admins.length === 1 && (!collision || String(collision._id) === String(admins[0]._id)),
      admins,
      newEmail,
      collision,
    };
  })();

  if (!pre.ok) {
    throw new Error('Preflight checks failed; refusing to modify records');
  }

  const temporaryPassword = await promptForPassword();
  const user = await User.findById(pre.admins[0]._id).select('+passwordHash');
  if (!user || user.role !== ROLES.ADMIN || user.status !== USER_STATUS.ACTIVE) {
    throw new Error('Target admin is no longer eligible for update');
  }

  const previousEmail = user.email;
  const passwordHash = await bcrypt.hash(temporaryPassword, env.BCRYPT_ROUNDS);
  user.email = pre.newEmail;
  user.passwordHash = passwordHash;
  user.mustChangePassword = true;
  user.passwordChangedAt = new Date();
  await user.save();

  const revoked = await Session.updateMany(
    { user: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );

  await recordAudit(
    {
      user: { id: String(user._id), email: user.email },
      ip: 'script',
      get: (name) => (name?.toLowerCase() === 'user-agent' ? 'server-script:updateAdminCredentials' : null),
      id: null,
    },
    {
      action: 'admin.credentials.update',
      targetType: 'user',
      targetId: String(user._id),
      summary: 'Administrator credentials updated by controlled script',
      metadata: {
        emailChanged: previousEmail !== user.email,
        mustChangePassword: true,
        sessionsRevoked: revoked.modifiedCount ?? 0,
      },
    },
  );

  console.log(JSON.stringify({
    ok: true,
    updated: { id: String(user._id), role: user.role, status: user.status, mustChangePassword: user.mustChangePassword },
    emailChanged: previousEmail !== user.email,
    sessionsRevoked: revoked.modifiedCount ?? 0,
  }));
}

async function main() {
  const mode = process.argv[2];
  if (!['--preflight', '--apply'].includes(mode)) {
    fail('Usage: node scripts/updateAdminCredentials.js --preflight|--apply');
    return;
  }
  if (mode === '--preflight') {
    const result = await preflight();
    if (!result.ok) process.exitCode = 2;
    return;
  }
  await apply();
}

const invokedDirectly = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (invokedDirectly) {
  main()
    .catch((error) => {
      fail(error instanceof Error ? error.message : 'unexpected error');
    })
    .finally(async () => {
      await disconnectFromDatabase().catch(() => {});
    });
}
