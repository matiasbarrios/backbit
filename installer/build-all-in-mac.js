// From a Mac: Linux and Windows build on GitHub Actions and download into out/.
// Both macOS DMGs are built on this machine at the same time.


const { spawn } = require('child_process');
const { root } = require('./helpers');


const run = (label, command, args) => new Promise((resolve) => {
    const child = spawn(command, args, {
        cwd: root,
        env: process.env,
        stdio: ['ignore', 'pipe', 'pipe'],
    });
    const pending = { stdout: '', stderr: '' };

    const writeLines = (stream, key, chunk, ended) => {
        pending[key] += chunk ? chunk.toString() : '';
        const lines = pending[key].split('\n');
        pending[key] = ended ? '' : (lines.pop() ?? '');
        for (const line of lines) {
            if (line.length) stream.write(`[${label}] ${line}\n`);
        }
    };

    child.stdout.on('data', chunk => writeLines(process.stdout, 'stdout', chunk, false));
    child.stderr.on('data', chunk => writeLines(process.stderr, 'stderr', chunk, false));

    child.on('error', (error) => {
        process.stderr.write(`[${label}] ${error.message}\n`);
        resolve(1);
    });

    child.on('close', (code, signal) => {
        writeLines(process.stdout, 'stdout', null, true);
        writeLines(process.stderr, 'stderr', null, true);
        if (signal) {
            process.stderr.write(`[${label}] terminated by ${signal}\n`);
            resolve(1);
            return;
        }
        resolve(code ?? 1);
    });
});


const main = async () => {
    if (process.platform !== 'darwin') {
        console.error('build-all-in-mac: run it on a Mac');
        process.exit(1);
    }

    const jobs = [
        ['linux', run('linux', 'npm', ['run', 'build-linux-in-github'])],
        ['windows', run('windows', 'npm', ['run', 'build-windows-in-github'])],
        ['mac', run('mac', 'npm', ['run', 'build-mac'])],
    ];
    const codes = await Promise.all(jobs.map(([, job]) => job));
    const failed = jobs.filter((_, index) => codes[index] !== 0).map(([name]) => name);

    if (failed.length) {
        console.error(`build-all-in-mac: failed: ${failed.join(', ')}`);
        process.exit(1);
    }

    console.log('build-all-in-mac: installers are in out/linux-amd64-deb, out/windows-x64-exe, out/macos-arm64 and out/macos-x86_64');
};


main();
