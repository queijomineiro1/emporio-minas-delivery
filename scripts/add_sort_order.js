import pg from 'pg';
import fs from 'fs';

const env = fs.readFileSync('.env', 'utf8');
const lines = env.split('\n');
const getV = (k) => {
  const line = lines.find(l => l.startsWith(k));
  if (!line) return '';
  return line.substring(line.indexOf('=') + 1).trim().replace(/^['"]|['"]$/g, '');
};

const dbUrl = getV('DATABASE_URL');
console.log('Connecting to Postgres...');
const client = new pg.Client({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

async function run() {
  await client.connect();
  console.log('Connected!');
  
  await client.query('ALTER TABLE products ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0;');
  console.log('sort_order column created or confirmed!');
  
  // Initialize sort_order for existing products based on id or created_at
  const res = await client.query('SELECT id FROM products ORDER BY id ASC;');
  console.log(`Updating ${res.rows.length} products with initial sort_order...`);
  for (let i = 0; i < res.rows.length; i++) {
    await client.query('UPDATE products SET sort_order = $1 WHERE id = $2;', [i + 1, res.rows[i].id]);
  }
  console.log('Products sort_order initialized successfully!');
  
  await client.end();
}

run().catch(err => {
  console.error('Migration error:', err);
  process.exit(1);
});
