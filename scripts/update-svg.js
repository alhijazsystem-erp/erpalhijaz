const fs = require('fs');

const b64 = fs.readFileSync('public/armey-logo.png').toString('base64');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 341" width="1024" height="341">
  <image href="data:image/png;base64,${b64}" width="1024" height="341" />
</svg>
`;

fs.writeFileSync('public/armey-logo.svg', svg, 'utf-8');
console.log('armey-logo.svg successfully updated with purple gradient logo!');
