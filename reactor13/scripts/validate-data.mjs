import { validateRegistries, registryCounts } from '../src/core/validators.js';
console.log(registryCounts());
const bad = validateRegistries();
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log('Registries valid.');
