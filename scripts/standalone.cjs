// A standalone file for desktop use. No build step is needed on Pages.
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..', 'docs');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const inline = Object.fromEntries(fs.readdirSync(path.join(root, 'data'))
  .filter(name => !name.startsWith('.'))
  .map(name => [name, fs.readFileSync(path.join(root, 'data', name)).toString('base64')]));
for (const file of ['Shorts-Farm-Field-Plan.html','Shorts-Farm-Proposal.html']) {
  inline[file] = Buffer.from(read(file)).toString('base64');
}
const html = read('index.html')
  .replace(/<link rel="stylesheet" href="\.\/([^"]+)">/g, (_, file) => '<style>' + read(file) + '</style>')
  .replace(/<script src="\.\/([^"]+)"><\/script>/g, (_, file) => {
    const license = file === 'assets/three.min.js' ? '/* ' + read('assets/THREE-LICENSE.txt') + ' */\n' : '';
    const data = file === 'loader.js' ? 'window.embedded=' + JSON.stringify(inline) + ';\n' : '';
    return '<script>' + license + data + read(file).replace(/<\/script/gi, '<\\/script') + '\n</script>';
  });
fs.writeFileSync(process.argv[2] || 'Chimacum-LiDAR.html', html);
