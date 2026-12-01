const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const {applyPatches} = require('../scripts/apply-security-patches.cjs');
const manifest = require('../scripts/security-patches.json');
const root = path.resolve(__dirname, '..');
function child(script) {
  const result = spawnSync(process.execPath, ['--max-old-space-size=128', '-e', script], {cwd:root,timeout:3000,maxBuffer:8192,encoding:'utf8'});
  assert.equal(result.error, undefined, 'Isolated dependency test exceeded its execution limit');
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}
const rsaFixture = `
const forge=require('node-forge');
const key=forge.pki.rsa.generateKeyPair({bits:1024,e:3});
const digest=forge.md.sha256.create().update('controlled security fixture').digest().getBytes();
const a=forge.asn1;
function signed(parts) {
 const algorithm=a.create(a.Class.UNIVERSAL,a.Type.SEQUENCE,true,[a.create(a.Class.UNIVERSAL,a.Type.OID,false,a.oidToDer(forge.oids.sha256).getBytes()),...parts]);
 const info=a.create(a.Class.UNIVERSAL,a.Type.SEQUENCE,true,[algorithm,a.create(a.Class.UNIVERSAL,a.Type.OCTETSTRING,false,digest)]);
 return key.privateKey.sign(a.toDer(info).getBytes(),'NONE');
}
const emptyNull=()=>a.create(a.Class.UNIVERSAL,a.Type.NULL,false,'');
`;
test('all exact-source patches are installed; reapplication is idempotent', () => {
  assert.equal(applyPatches(root,true),7);
  assert.equal(applyPatches(root,false),7);
  assert.equal(applyPatches(root,true),7);
});
test('source drift fails closed before any unrelated dependency is changed', () => {
  const temporary=fs.mkdtempSync(path.join(os.tmpdir(),'agri-patch-fixture-'));
  try {
    for(const patch of manifest.patches) {
      let text=fs.readFileSync(path.join(root,patch.file),'utf8');
      for(const edit of [...patch.edits].reverse()) text=text.replace(edit.after,edit.before);
      const file=path.join(temporary,patch.file);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,text);
    }
    const first=path.join(temporary,manifest.patches[0].file);
    const untouched=path.join(temporary,manifest.patches[1].file);
    const before=fs.readFileSync(untouched);
    fs.appendFileSync(first,'\n// unexpected source drift\n');
    assert.throws(()=>applyPatches(temporary,false),/Unsupported dependency source/);
    assert.deepEqual(fs.readFileSync(untouched),before);
  } finally {
    assert.ok(temporary.startsWith(path.join(os.tmpdir(),'agri-patch-fixture-')));
    fs.rmSync(temporary,{recursive:true,force:true});
  }
});
test('braces rejects deep curly/parenthesis strings and supplied ASTs before stack exhaustion', () => {
  const braces=require('braces');
  // Stay below the existing 10k character guard to exercise the new depth guard.
  for(const pattern of ['{'.repeat(3000)+'a,b'+'}'.repeat(3000),'('.repeat(3000)+'x'+')'.repeat(3000)]) {
    for(const operation of ['compile','expand','stringify','parse']) assert.throws(()=>braces[operation](pattern),error=>error.code==='SECURITY_BRACE_DEPTH');
  }
  let ast={type:'text',value:'x'};
  for(let i=0;i<10000;i++) ast={type:'root',nodes:[ast]};
  for(const operation of ['compile','expand','stringify']) assert.throws(()=>braces[operation](ast),error=>error.code==='SECURITY_BRACE_DEPTH');
});
test('normal nested glob expansion and compile behavior remain available', () => {
  const braces=require('braces');
  assert.deepEqual(braces.expand('src/{a,{b,c}}/{1..2}.ts'),['src/a/1.ts','src/a/2.ts','src/b/1.ts','src/b/2.ts','src/c/1.ts','src/c/2.ts']);
  const expression=new RegExp('^'+braces.compile('src/{a,b}.ts')+'$');
  assert.ok(expression.test('src/a.ts'));assert.ok(!expression.test('src/c.ts'));
});
test('isolated original braces walker reaches native stack exhaustion on the same deep AST', () => {
  const result=child(`
 const fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
 const patch=require('./scripts/security-patches.json').patches.find(p=>p.file.endsWith('braces/lib/compile.js'));
 const filename=path.resolve(patch.file);let source=fs.readFileSync(filename,'utf8');
 for(const edit of [...patch.edits].reverse())source=source.replace(edit.after,edit.before);
 const isolated=new Module(filename+'.original');isolated.filename=filename;isolated.paths=Module._nodeModulePaths(path.dirname(filename));isolated._compile(source,filename);
 let ast={type:'text',value:'x'};for(let i=0;i<10000;i++)ast={type:'root',nodes:[ast]};
 let exhausted=false;try{isolated.exports(ast);}catch(error){exhausted=/Maximum call stack size exceeded/.test(error.message);}
 console.log(JSON.stringify({exhausted}));`);
  assert.equal(result.exhausted,true);
});
test('sprintf hostile precisions/widths complete without native RangeError or unbounded allocation', () => {
  const {sprintf}=require('sprintf-js');
  for(const conversion of ['e','f','g']) assert.ok(sprintf('%.'+'9'.repeat(80)+conversion,1.23).length<120);
  assert.ok(sprintf('%.0g',1.23).length>0);
  assert.equal(sprintf('%999999999s','x').length,10000);
  assert.equal(sprintf('%.2f',1.234),'1.23');assert.equal(sprintf('%05d',23),'00023');
  assert.equal(sprintf('%(name)s',{name:'tomato'}),'tomato');
});
test('isolated original sprintf throws native RangeError for hostile precision', () => {
  const result=child(`
 const fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
 const patch=require('./scripts/security-patches.json').patches.find(p=>p.file.endsWith('sprintf-js/src/sprintf.js'));
 const filename=path.resolve(patch.file);let source=fs.readFileSync(filename,'utf8');
 for(const edit of [...patch.edits].reverse())source=source.replace(edit.after,edit.before);
 const isolated=new Module(filename+'.original');isolated.filename=filename;isolated.paths=Module._nodeModulePaths(path.dirname(filename));isolated._compile(source,filename);
 let invalid=false;try{isolated.exports.sprintf('%.99999f',1.23);}catch(error){invalid=error instanceof RangeError;}
 console.log(JSON.stringify({invalid}));`);
  assert.equal(result.invalid,true);
});
test('forge rejects extra nested DigestAlgorithm elements and nonempty NULL, preserving valid SHA256 signatures', () => {
  const result=child(rsaFixture+`
 const invalid=[[emptyNull(),emptyNull()],[emptyNull(),a.create(a.Class.UNIVERSAL,a.Type.OCTETSTRING,false,'extra')],[a.create(a.Class.UNIVERSAL,a.Type.NULL,false,'garbage')]];
 const rejected=invalid.map(parts=>{try{return !key.publicKey.verify(digest,signed(parts));}catch{return true;}});
 console.log(JSON.stringify({rejected,standard:key.publicKey.verify(digest,signed([emptyNull()])),optionalNull:key.publicKey.verify(digest,signed([]))}));`);
  assert.deepEqual(result.rejected,[true,true,true]);assert.equal(result.standard,true);assert.equal(result.optionalNull,true);
});
test('isolated original forge source demonstrably accepts the extra nested element fixed by the patch', () => {
  const result=child(`
 const fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
 require('node-forge');
 const patch=require('./scripts/security-patches.json').patches.find(p=>p.file.endsWith('node-forge/lib/rsa.js'));
 const filename=path.resolve(patch.file);let source=fs.readFileSync(filename,'utf8');
 for(const edit of [...patch.edits].reverse())source=source.replace(edit.after,edit.before);
 const isolated=new Module(filename+'.original');isolated.filename=filename;isolated.paths=Module._nodeModulePaths(path.dirname(filename));isolated._compile(source,filename);
 `+rsaFixture+`console.log(JSON.stringify({accepted:key.publicKey.verify(digest,signed([emptyNull(),emptyNull()]))}));`);
  assert.equal(result.accepted,true);
});
test('fixed image-size rejects zero-length ICNS/HEIF boxes in an isolated bounded process', () => {
  const result=child(`
 const imageSize=require('image-size').imageSize;
 const icns=Buffer.alloc(16);icns.write('icns');icns.writeUInt32BE(16,4);icns.write('icp4',8);
 const heif=Buffer.alloc(24);heif.writeUInt32BE(16);heif.write('ftyp',4);heif.write('mif1',8);heif.write('free',20);
 console.log(JSON.stringify([icns,heif].map(input=>{try{imageSize(input);return false;}catch{return true;}})));`);
  assert.deepEqual(result,[true,true]);
});
test('real Metro asset pipeline reads a PNG file using image-size 2.x', async () => {
  const temporary=fs.mkdtempSync(path.join(os.tmpdir(),'agri-metro-asset-'));
  try {
    const file=path.join(temporary,'leaf.png');
    fs.writeFileSync(file,Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64'));
    const assets=require(path.join(root,'node_modules/metro/src/Assets.js'));
    const result=await assets.getAssetData(file,'leaf.png',[],'android','/assets');
    assert.equal(result.width,1);assert.equal(result.height,1);assert.ok(result.hash);
  } finally {
    assert.ok(temporary.startsWith(path.join(os.tmpdir(),'agri-metro-asset-')));
    fs.rmSync(temporary,{recursive:true,force:true});
  }
});
test('fixed XMLBuilder keeps comment and CDATA delimiters from creating injected elements', () => {
  const {XMLBuilder,XMLParser}=require('fast-xml-parser');
  for (const [property,payload] of [['#comment','--><injected>unexpected</injected><!--'],['#cdata','text]]><injected>unexpected</injected><![CDATA[more']]) {
    const options={commentPropName:'#comment',cdataPropName:'#cdata'};
    const builder=new XMLBuilder(options);
    try {
      const xml=builder.build({root:{[property]:payload,legitimate:'tomato'}});
      const parsed=new XMLParser(options).parse(xml);
      assert.equal(parsed.root.injected,undefined);
      assert.equal(parsed.root.legitimate,'tomato');
    } catch(error) {
      // The official fix may reject malformed comments; do not swallow assertions.
      if(error.code==='ERR_ASSERTION')throw error;
      assert.match(error.message,/comment|CDATA|invalid|delimiter/i);
    }
  }
});
test('updated XML parser reads the actual Android manifest with namespaced attributes', () => {
  const {XMLParser}=require('fast-xml-parser');
  const xml=fs.readFileSync(path.join(root,'android/app/src/main/AndroidManifest.xml'),'utf8');
  const parsed=new XMLParser({ignoreAttributes:false}).parse(xml);
  assert.ok(parsed.manifest.application);
  assert.ok(parsed.manifest.application.activity);
});
