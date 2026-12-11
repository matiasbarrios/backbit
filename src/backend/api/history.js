// Requirements
import { dataPath, readJson, writeJson } from '../helpers/files.js';


// Constants
const HISTORY_FILE_NAME = 'history.json';


// Exported
export const historyRead = async () => {
    try {
        const res = await readJson(dataPath(HISTORY_FILE_NAME));
        if (Array.isArray(res)) return res;
    } catch {
        // Do nothing
    }
    return [];
};


export const historyWrite = async (h) => {
    try {
        await writeJson(dataPath(HISTORY_FILE_NAME), h);
    } catch (error) {
        console.error('Error saving history:', error.message);
    }
};
