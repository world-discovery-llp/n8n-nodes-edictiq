const fs = require('node:fs');
fs.mkdirSync('dist/nodes/EdictIq', {recursive:true});
fs.copyFileSync('nodes/EdictIq/edictiq.svg','dist/nodes/EdictIq/edictiq.svg');
