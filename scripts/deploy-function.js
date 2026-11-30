import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envPath = path.resolve(__dirname, '../.env');
const envVars = { ...process.env };

if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
      const idx = trimmed.indexOf('=');
      const key = trimmed.substring(0, idx).trim();
      let val = trimmed.substring(idx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.substring(1, val.length - 1);
      }
      envVars[key] = val;
    }
  }
}

const funcName = process.argv[2] || 'mercadopago-create-payment';
const projectRef = envVars.VITE_SUPABASE_PROJECT_ID || 'daoallmgzkikyzjvupij';

console.log(`Deploying function "${funcName}" to project "${projectRef}"...`);
console.log('SUPABASE_ACCESS_TOKEN configured:', !!envVars.SUPABASE_ACCESS_TOKEN);

const child = spawn('npx.cmd', [
  'supabase',
  'functions',
  'deploy',
  funcName,
  '--project-ref',
  projectRef,
  '--no-verify-jwt'
], {
  env: envVars,
  stdio: 'inherit',
  shell: true,
});

child.on('exit', (code) => {
  console.log(`Deploy process exited with code ${code}`);
  process.exit(code || 0);
});
