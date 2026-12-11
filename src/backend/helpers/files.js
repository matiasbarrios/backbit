// Requirements
import { dirname, join } from './path.js';


// Constants
const encoder = new TextEncoder();

const decoder = new TextDecoder();


// Variables
let dataDir = null;


// Exported
export const dataDirSet = (dir) => {
    dataDir = dir;
};


export const dataPath = (...parts) => join(dataDir, ...parts);


export const exists = async (p) => {
    try {
        await tjs.stat(p);
        return true;
    } catch {
        return false;
    }
};


export const readJson = async p => JSON.parse(decoder.decode(await tjs.readFile(p)));


export const writeJson = async (p, data) => {
    await tjs.makeDir(dirname(p), { recursive: true });
    await tjs.writeFile(p, encoder.encode(JSON.stringify(data, null, 2)));
};
