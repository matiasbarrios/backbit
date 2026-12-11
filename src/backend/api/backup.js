// Requirements
import { doAsync } from '../helpers/iterator.js';
import { dirname, join } from '../helpers/path.js';


// Constants
const CONTINUOUS_PROGRESS_THROTTLE = 50; // ms

const CHUNK_SIZE = 1024 * 1024; // bytes


// Internal
// tjs.remove also deletes folders, recursively. Only ever remove files here,
// like Node's unlink did.
const unlink = async (p) => {
    const st = await tjs.lstat(p);
    if (st.isDirectory) throw new Error(`Not a file: ${p}`);
    await tjs.remove(p);
};


// Copies in chunks so progress can be reported and a cancel takes effect
// mid-file. Resolves false when cancelled.
const fileCopy = async ({ from, to, token, onChunk }) => {
    const read = await tjs.open(from, 'r');
    try {
        const write = await tjs.open(to, 'w');
        try {
            const buffer = new Uint8Array(CHUNK_SIZE);
            const copyNext = async (position) => {
                if (token?.cancelled) return false;
                const n = await read.read(buffer, position);
                if (!n) return true;
                await write.write(buffer.subarray(0, n), position);
                onChunk(n);
                return copyNext(position + n);
            };
            return await copyNext(0);
        } finally {
            await write.close();
        }
    } finally {
        await read.close();
    }
};


// Exported
export const planRun = async ({
    source,
    destination,
    plan,
    onProgress,
    token,
}) => {
    // On Each step
    await doAsync(plan, async (step) => {
        const stepPath = step.relativePath;
        const sourceAbsolutePath = join(source, stepPath);
        const destinationAbsolutePath = join(destination, stepPath);

        if (token.cancelled) return;

        // Delete
        if (step.action === 'delete') {
            onProgress({ progressType: 'backup-file-start', stepPath });
            try {
                await unlink(destinationAbsolutePath);
            } catch {
                // Ignore
            }
            onProgress({ progressType: 'backup-file-done', stepPath });
            return;
        }

        // Copy (add or update)

        // Ensure destination directory exists
        await tjs.makeDir(dirname(destinationAbsolutePath), { recursive: true });

        // Initialize a temporary file
        onProgress({ progressType: 'backup-file-start', stepPath, stepCopiedBytes: 0 });

        let stepCopiedBytes = 0;
        const destinationTemporaryPath = `${destinationAbsolutePath}.backbit.${crypto.randomUUID()}.tmp`;

        try {
            const completed = await fileCopy({
                from: sourceAbsolutePath,
                to: destinationTemporaryPath,
                token,
                onChunk: (n) => {
                    stepCopiedBytes += n;
                    onProgress({
                        progressType: 'backup-file-progress',
                        stepPath,
                        stepCopiedBytes,
                    });
                },
            });

            if (!completed || token?.cancelled) {
                // Cleanup tmp file if present
                try {
                    await unlink(destinationTemporaryPath);
                } catch {
                    // Do nothing
                }
                return;
            }

            // Delete destination file if it exists
            try {
                await unlink(destinationAbsolutePath);
            } catch {
                // Do nothing
            }

            // Rename temporary file to destination
            await tjs.rename(destinationTemporaryPath, destinationAbsolutePath);

            // Preserve mtime to match comparison logic
            try {
                const { atim, mtim } = await tjs.stat(sourceAbsolutePath);
                await tjs.utime(destinationAbsolutePath, atim, mtim);
            } catch {
                // Do nothing
            }
        } catch (e) {
            // On error, ensure tmp file is removed
            try {
                await unlink(destinationTemporaryPath);
            } catch {
                // Do nothing
            }
            throw e;
        }

        // File done
        onProgress({ progressType: 'backup-file-done', stepPath, stepCopiedBytes });
    });
};


export const backupRun = async ({
    source,
    destination,
    token,
    plan,
    onProgress,
}) => {
    let lastEmit = Date.now();

    // Define our own progress emitter
    const progressEmitter = (payload) => {
        // Emit control messages immediately
        if (payload?.progressType && payload.progressType !== 'backup-file-progress') {
            onProgress(payload);
            return;
        }

        // Throttle continuous progress updates
        const now = Date.now();
        if (now - lastEmit > CONTINUOUS_PROGRESS_THROTTLE) {
            onProgress(payload);
            lastEmit = now;
        }
    };

    // Run the plan
    await planRun({
        source,
        destination,
        plan,
        onProgress: progressEmitter,
        token,
    });

    if (token.cancelled) return;

    // Emit plan done message
    onProgress({ planDone: true });
};
