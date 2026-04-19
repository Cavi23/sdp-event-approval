const bcrypt = require('bcryptjs');
const start = Date.now();
const password = 'Password@123';
const hash = bcrypt.hashSync(password, 8);
console.log('Hash time:', Date.now() - start, 'ms');

const startComp = Date.now();
bcrypt.compareSync(password, hash);
console.log('Compare time:', Date.now() - startComp, 'ms');
