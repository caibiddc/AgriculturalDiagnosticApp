// Exact-source backports. Do not change upstream versions to conceal audit alerts.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const root = path.resolve(__dirname, '..');
const manifest = require('./security-patches.json');
const checkOnly = process.argv.includes('--check');
const hash = text => createHash('sha256').update(text).digest('hex');
function validateSources(base = root, patches = manifest.patches) {
  return patches.map(patch => {
    const file = path.resolve(base, patch.file);
    if (!file.startsWith(path.join(base, 'node_modules') + path.sep)) throw new Error('Unsafe patch target');
    const original = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    if (hash(original) === patch.patchedSha256) return {file, content:original, alreadyPatched:true};
    if (hash(original) !== patch.originalSha256) throw new Error('Unsupported dependency source: ' + patch.file);
    let content = original;
    for (const edit of patch.edits) {
      if (content.split(edit.before).length !== 2) throw new Error('Ambiguous patch context: ' + patch.file);
      content = content.replace(edit.before, edit.after);
    }
    if (hash(content) !== patch.patchedSha256) throw new Error('Patch hash mismatch: ' + patch.file);
    return {file, content, alreadyPatched:false};
  });
}
function applyPatches(base = root, check = checkOnly, patches = manifest.patches) {
  // Preflight every source before mutating anything; changed dependencies fail closed.
  const prepared = validateSources(base, patches);
  if (check && prepared.some(item => !item.alreadyPatched)) throw new Error('Required security patches are missing');
  if (!check) for (const item of prepared) if (!item.alreadyPatched) fs.writeFileSync(item.file, item.content);
  return prepared.length;
}
if (require.main === module) console.log('Security patches verified: ' + applyPatches());
module.exports = {applyPatches, validateSources};
