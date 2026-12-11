// BackBit backend. Runs on txiki.js inside tinyjs: the page calls
// tiny.api.call(name, { args }) and listens with tiny.api.on(event).


// Requirements
import { settingsRead, settingsWrite } from './api/settings.js';
import { historyRead, historyWrite } from './api/history.js';
import { analysisRun } from './api/analysis.js';
import { backupRun } from './api/backup.js';
import { folderPick, folderRevealInOrigin } from './api/folders.js';
import { dataDirSet } from './helpers/files.js';
import { electronDataMigrate } from './helpers/migration.js';


// Constants
// Analysis finds one step per file. Pushing them one by one floods the
// bridge on big trees, so they go out in batches.
const STEPS_FLUSH_INTERVAL = 50; // ms


// Variables
let dataReady = null;

const analysisToken = { cancelled: false };

const backupToken = { cancelled: false };


// Internal
const dataInit = (app) => {
    if (!dataReady) {
        dataReady = (async () => {
            const { data } = await app.paths();
            dataDirSet(data);
            await electronDataMigrate(data);
        })();
    }
    return dataReady;
};


// Page calls are tiny.api.call(name, { args: [...] }), spread into the handler
const handler = fn => async ({ args = [] } = {}, app) => {
    await dataInit(app);
    return fn(app, ...args);
};


const stepsBatcher = (app) => {
    let pending = [];
    let timer = null;

    const flush = () => {
        if (timer) clearTimeout(timer);
        timer = null;
        if (!pending.length) return;
        app.push('analysis-steps-added', pending);
        pending = [];
    };

    const add = (step) => {
        pending.push(step);
        if (!timer) timer = setTimeout(flush, STEPS_FLUSH_INTERVAL);
    };

    return { add, flush };
};


// Exported
export const api = {
    // Settings
    settingsRead: handler(() => settingsRead()),
    settingsWrite: handler((_app, s) => settingsWrite(s)),

    // History
    historyRead: handler(() => historyRead()),
    historyWrite: handler((_app, h) => historyWrite(h)),

    // Folders
    folderPick: handler(app => folderPick(app)),
    folderRevealInOrigin: handler((app, source, relativePath) => folderRevealInOrigin(app, source, relativePath)),

    // Analysis
    analysisStart: handler(async (app, source, destination) => {
        analysisToken.cancelled = false;
        const steps = stepsBatcher(app);
        try {
            await analysisRun({
                source,
                destination,
                token: analysisToken,
                onProgress: (data) => {
                    app.push('analysis-progress', data);
                },
                onStepAdded: steps.add,
            });
        } finally {
            steps.flush();
        }
        if (!analysisToken.cancelled) app.push('analysis-completed');
    }),

    analysisCancel: handler(() => {
        analysisToken.cancelled = true;
        return { ok: true };
    }),

    // Backup
    backupStart: handler(async (app, source, destination, plan) => {
        backupToken.cancelled = false;
        await backupRun({
            source,
            destination,
            token: backupToken,
            plan,
            onProgress: (payload) => {
                app.push('backup-progress', payload);
            },
        });
        if (backupToken.cancelled) app.push('backup-cancelled');
        return { ok: true };
    }),

    backupCancel: handler(() => {
        backupToken.cancelled = true;
        return { ok: true };
    }),
};


export function init(app) {
    dataInit(app);
}
