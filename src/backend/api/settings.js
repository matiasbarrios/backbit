// Requirements
import { dataPath, readJson, writeJson } from '../helpers/files.js';


// Constants
const SETTINGS_FILE_NAME = 'settings.json';


// Exported
export const settingsRead = async () => {
    try {
        return await readJson(dataPath(SETTINGS_FILE_NAME));
    } catch {
        // Do nothing
    }
    return {};
};


export const settingsWrite = async (settings) => {
    try {
        const current = await settingsRead();
        await writeJson(dataPath(SETTINGS_FILE_NAME), { ...current, ...settings });
    } catch (error) {
        console.error('Error saving settings:', error.message);
    }
};
