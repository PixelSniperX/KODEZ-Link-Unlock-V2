/**
 * One-time admin provisioning script.
 *
 * Usage:
 *   npx tsx scripts/setup-admin.ts
 *
 * Requires ADMIN_USERNAME and ADMIN_PASSWORD in environment (or .env.local).
 * Will refuse to run if an admin already exists.
 */

import mongoose from 'mongoose';
import argon2 from 'argon2';
import * as fs from 'fs';
import * as path from 'path';

// Load .env.local if present
function loadEnv() {
  const envPath = path.join(process.cwd(), '.env.local');
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, 'utf-8');
    for (const line of content.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let value = trimmed.slice(eqIdx + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = value;
      }
    }
  }
}

loadEnv();

const MONGODB_URI = process.env.MONGODB_URI;
const ADMIN_USERNAME = process.env.ADMIN_USERNAME;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

async function main() {
  if (!MONGODB_URI) {
    console.error('ERROR: MONGODB_URI is required');
    process.exit(1);
  }
  if (!ADMIN_USERNAME || ADMIN_USERNAME.length < 3) {
    console.error('ERROR: ADMIN_USERNAME is required (min 3 characters)');
    process.exit(1);
  }
  if (!ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8) {
    console.error('ERROR: ADMIN_PASSWORD is required (min 8 characters)');
    process.exit(1);
  }

  console.log('Connecting to MongoDB...');
  await mongoose.connect(MONGODB_URI);
  console.log('Connected.');

  const AdminSchema = new mongoose.Schema(
    {
      username: { type: String, required: true, unique: true },
      passwordHash: { type: String, required: true },
    },
    { timestamps: true, collection: 'admins' }
  );

  const Admin =
    mongoose.models.Admin || mongoose.model('Admin', AdminSchema);

  const existing = await Admin.countDocuments();
  if (existing > 0) {
    console.error('ERROR: An admin account already exists. Setup is disabled.');
    console.error('If you need to reset, delete the admin document from MongoDB first.');
    await mongoose.disconnect();
    process.exit(1);
  }

  console.log('Hashing password with Argon2id...');
  const passwordHash = await argon2.hash(ADMIN_PASSWORD, {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 4,
  });

  await Admin.create({
    username: ADMIN_USERNAME,
    passwordHash,
  });

  console.log('');
  console.log('✓ Admin account created successfully!');
  console.log(`  Username: ${ADMIN_USERNAME}`);
  console.log('');
  console.log('You can now log in via your configured ADMIN_LOGIN_PATH.');
  console.log('Remember to keep your credentials secure.');
  console.log('');

  await mongoose.disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error('Setup failed:', err);
  process.exit(1);
});
