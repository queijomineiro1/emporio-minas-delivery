import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read .env if not already loaded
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

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('DATABASE_URL not found in environment or .env');
  process.exit(1);
}

const client = new pg.Client({
  connectionString,
  ssl: { rejectUnauthorized: false },
});

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 0) {
    console.log('Usage:');
    console.log('  node scripts/db.js "SELECT ... "');
    console.log('  node scripts/db.js -f path/to/file.sql');
    console.log('  node scripts/db.js --tables');
    process.exit(0);
  }

  await client.connect();

  try {
    if (args[0] === '--tables') {
      const res = await client.query(`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        ORDER BY table_name;
      `);
      console.log('Public tables in Supabase:');
      console.table(res.rows);
    } else if (args[0] === '-f') {
      const filePath = path.resolve(process.cwd(), args[1]);
      const sql = fs.readFileSync(filePath, 'utf8');
      console.log(`Executing file: ${filePath}`);
      const res = await client.query(sql);
      console.log('Execution successful:', res);
    } else {
      const sql = args.join(' ');
      console.log(`Executing SQL: ${sql}`);
      const res = await client.query(sql);
      if (Array.isArray(res)) {
        res.forEach((r, i) => {
          console.log(`Result set #${i + 1}:`);
          console.table(r.rows);
        });
      } else {
        if (res.rows && res.rows.length > 0) {
          console.table(res.rows);
        } else {
          console.log('Query completed successfully with no rows returned.');
        }
      }
    }
  } catch (err) {
    console.error('SQL Execution Error:', err.message);
    if (err.position) console.error('Position:', err.position);
    process.exit(1);
  } finally {
    await client.end();
  }
}

main();
