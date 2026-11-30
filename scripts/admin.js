import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envPath = path.resolve(__dirname, '../.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  for (const line of envContent.split('\n')) {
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

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://daoallmgzkikyzjvupij.supabase.co';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseServiceKey) {
  console.error('SUPABASE_SERVICE_ROLE_KEY not configured.');
  process.exit(1);
}

export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  }
});

async function main() {
  const [,, cmd, ...rest] = process.argv;
  if (!cmd || cmd === 'help') {
    console.log('Supabase Admin Tool');
    console.log('Commands:');
    console.log('  node scripts/admin.js users           - List auth users');
    console.log('  node scripts/admin.js buckets         - List storage buckets');
    console.log('  node scripts/admin.js select <table > - Select from table (bypassing RLS)');
    return;
  }

  if (cmd === 'users') {
    const { data: { users }, error } = await supabaseAdmin.auth.admin.listUsers();
    if (error) return console.error('Error fetching users:', error);
    console.log(`Found ${users.length} users:`);
    console.table(users.map(u => ({ id: u.id, email: u.email, created_at: u.created_at })));
  } else if (cmd === 'buckets') {
    const { data, error } = await supabaseAdmin.storage.listBuckets();
    if (error) return console.error('Error fetching buckets:', error);
    console.log('Storage Buckets:');
    console.table(data);
  } else if (cmd === 'select') {
    const table = rest[0];
    if (!table) return console.error('Specify a table name.');
    const { data, error } = await supabaseAdmin.from(table).select('*').limit(10);
    if (error) return console.error('Error selecting from table:', error);
    console.table(data);
  } else {
    console.log(`Unknown command: ${cmd}`);
  }
}

main();
