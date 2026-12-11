// Copies settings and history from the Electron app into the tinyjs data dir
// the first time tinyjs runs. Both versions use the same files and format.


// Requirements
import { exists } from './files.js';
import { join } from './path.js';


// Constants
// Packaged Electron builds use the productName, dev runs the package name
const ELECTRON_APP_NAMES = ['BackBit', 'backbit'];

const FILES = ['settings.json', 'history.json'];


// Internal
// Electron's userData parent: the OS app data dir
const electronAppDataDir = () => {
    const { env, homeDir } = tjs;
    if (env.OS === 'Windows_NT') return env.APPDATA || join(homeDir, 'AppData/Roaming');
    if (navigator.userAgentData?.platform === 'macOS') return join(homeDir, 'Library/Application Support');
    return env.XDG_CONFIG_HOME || join(homeDir, '.config');
};


const electronDataDirFind = async () => {
    const base = electronAppDataDir();
    const candidates = ELECTRON_APP_NAMES.map(name => join(base, name));
    const found = await Promise.all(candidates.map(dir => Promise.all(FILES.map(f => exists(join(dir, f))))));
    const i = found.findIndex(files => files.some(Boolean));
    return i === -1 ? null : candidates[i];
};


// Exported
export const electronDataMigrate = async (targetDir) => {
    try {
        const targetUsed = (await Promise.all(FILES.map(f => exists(join(targetDir, f))))).some(Boolean);
        if (targetUsed) return false;

        const sourceDir = await electronDataDirFind();
        if (!sourceDir || sourceDir === targetDir) return false;

        await tjs.makeDir(targetDir, { recursive: true });
        await Promise.all(FILES.map(async (f) => {
            if (await exists(join(sourceDir, f))) await tjs.copyFile(join(sourceDir, f), join(targetDir, f));
        }));
        return true;
    } catch (error) {
        console.error('Electron data migration failed:', error?.message ?? error);
        return false;
    }
};
