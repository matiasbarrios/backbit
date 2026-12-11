// Publishes the installers that build-all-in-mac left in out/ as a GitHub
// release, tagged v<version>. Created as a draft: review it on GitHub and
// publish it from there. Needs the gh CLI, logged in.


// Requirements
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { root, fail, versionGet } = require('./helpers');


// Constants
const folders = ['macos-arm64', 'macos-x86_64', 'windows-x64-exe', 'linux-amd64-deb'];


// Internal
const installersFind = (version) => {
    const missing = [];
    const files = folders.flatMap((folder) => {
        const dir = path.join(root, 'out', folder);
        const found = fs.existsSync(dir)
            ? fs.readdirSync(dir).filter(f => f.includes(version)).map(f => path.join(dir, f))
            : [];
        if (!found.length) missing.push(folder);
        return found;
    });
    if (missing.length) fail(`no ${version} installer in out/${missing.join(', out/')}. Run npm run build-all-in-mac first`);
    return files;
};


// Run
const release = () => {
    const version = versionGet();
    const tag = `v${version}`;
    const files = installersFind(version);

    files.forEach(f => console.log(`==> ${path.relative(root, f)}`));
    try {
        execFileSync('gh', [
            'release', 'create', tag, ...files,
            '--title', `BackBit ${tag}`,
            '--generate-notes',
            '--draft',
        ], { cwd: root, stdio: 'inherit' });
    } catch (error) {
        if (error.code === 'ENOENT') fail('gh not found. Install the GitHub CLI');
        process.exit(error.status || 1);
    }
};


release();
