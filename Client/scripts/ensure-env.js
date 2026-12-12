const fs = require('node:fs');
const path = require('node:path');

const clientDirectory = path.resolve(__dirname, '..');
const envPath = path.join(clientDirectory, '.env');
const templatePath = path.join(clientDirectory, '.env.example');

if (fs.existsSync(envPath)) {
  console.log('Using existing Client/.env.');
  process.exit(0);
}

if (!fs.existsSync(templatePath)) {
  console.warn('Client/.env.example is missing; skipped creating Client/.env.');
  process.exit(0);
}

try {
  fs.copyFileSync(templatePath, envPath, fs.constants.COPYFILE_EXCL);
  console.log('Created Client/.env from Client/.env.example.');
} catch (error) {
  if (error.code === 'EEXIST') {
    console.log('Using existing Client/.env.');
  } else {
    throw error;
  }
}
