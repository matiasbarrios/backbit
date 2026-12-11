// Requirements
import { exists } from '../helpers/files.js';
import { dirname, join } from '../helpers/path.js';


// Exported
export const folderPick = app => app.dialog.pickFolder();


// Reveal the file in Finder. If it's gone, open the closest folder above it
// that still exists.
export const folderRevealInOrigin = async (app, root, relativePath) => {
    try {
        const target = join(root, relativePath);
        if (await exists(target)) {
            await app.shell.reveal(target);
            return;
        }

        const goUp = async (current) => {
            try {
                const st = await tjs.stat(current);
                if (st.isDirectory) {
                    await app.shell.open(current);
                    return;
                }
            } catch {
                // Do nothing
            }
            const parent = dirname(current);
            if (parent === current) return;
            await goUp(parent);
        };

        await goUp(dirname(target));
    } catch {
        // Do nothing
    }
};
