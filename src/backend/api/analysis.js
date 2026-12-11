// Requirements
import { doAsync } from '../helpers/iterator.js';
import { join } from '../helpers/path.js';


// Constants
const FILE_MTIME_DIFF_TOLERANCE_MS = 1500;

const toIgnore = name => name.startsWith('._') || name === '.DS_Store';


// Internal
const readDir = async dir => Array.fromAsync(await tjs.readDir(dir));


const mtimeMs = st => st.mtim?.getTime() || 0;


// Exported
export const analysisRun = async ({
    source,
    destination,
    token,
    onProgress,
    onStepAdded,
}) => {
    const sourceSeen = new Set();

    // Navigate source, stream copy/updates
    const sourceStack = ['.'];

    const sourceProcess = async () => {
        if (!sourceStack.length) return;
        if (token.cancelled) return;

        const sourceRelativeDir = sourceStack.pop();
        const sourceAbsoluteDir = join(source, sourceRelativeDir);

        onProgress({ path: sourceAbsoluteDir });

        const sourceDirEntries = await readDir(sourceAbsoluteDir);

        // On Each entry
        await doAsync(sourceDirEntries, async (e) => {
            if (token.cancelled) return;
            if (toIgnore(e.name)) return;

            const sourceRelativePath = join(sourceRelativeDir, e.name);
            const sourceAbsolutePath = join(source, sourceRelativePath);
            const sourceStat = await tjs.stat(sourceAbsolutePath);

            // If a folder, add to stack
            if (e.isDirectory) {
                sourceStack.push(sourceRelativePath);
                return;
            }

            // If a file, compare with destination
            sourceSeen.add(sourceRelativePath);

            // Get destination stats, if it exists
            const destinationAbsolutePath = join(destination, sourceRelativePath);
            let destinationStat = null;
            try {
                destinationStat = await tjs.stat(destinationAbsolutePath);
            } catch {
                // Do nothing
            }

            // Check if needs to be added or copied
            const toAdd = !destinationStat || !destinationStat.isFile;
            let sizeDiffers = false;
            let mtimeDiffers = false;

            // If entry already exists in destination, check if it needs to be updated
            if (!toAdd) {
                sizeDiffers = destinationStat.size !== sourceStat.size;
                mtimeDiffers = Math.abs(mtimeMs(destinationStat) - mtimeMs(sourceStat)) > FILE_MTIME_DIFF_TOLERANCE_MS;
            }

            const needsCopy = toAdd || sizeDiffers || mtimeDiffers;

            if (needsCopy) {
                const step = {
                    action: 'copy',
                    relativePath: sourceRelativePath,
                    sourceSize: sourceStat.size,
                    toAdd,
                    sizeDiffers,
                    mtimeDiffers,
                };
                onStepAdded(step);
            }
        });
        await sourceProcess();
    };

    await sourceProcess();

    // Navigate destination, stream deletions
    const destinationStack = ['.'];
    const destinationProcess = async () => {
        if (!destinationStack.length) return;
        if (token.cancelled) return;

        const destinationRelativeDir = destinationStack.pop();
        const destinationAbsoluteDir = join(destination, destinationRelativeDir);

        onProgress({ path: destinationAbsoluteDir });

        const destinationDirEntries = await readDir(destinationAbsoluteDir);

        // On Each entry
        await doAsync(destinationDirEntries, async (e) => {
            if (token.cancelled) return;
            if (toIgnore(e.name)) return;

            const destinationRelativePath = join(destinationRelativeDir, e.name);

            // If a folder, add to stack
            if (e.isDirectory) {
                destinationStack.push(destinationRelativePath);
                return;
            }

            // If a file, check if it needs to be deleted
            if (!sourceSeen.has(destinationRelativePath)) {
                const step = {
                    action: 'delete',
                    relativePath: destinationRelativePath,
                };
                onStepAdded(step);
            }
        });
        await destinationProcess();
    };

    await destinationProcess();
};
