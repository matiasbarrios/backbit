// window.api on top of tinyjs: tiny.api.call to the backend, tiny.api.on for
// its pushes. Keeps the same shape the Electron preload exposed.


// Internal
const call = (method, ...args) => window.tiny.api.call(method, { args });


const on = (event, callback) => window.tiny.api.on(event, payload => callback(payload));


// Main
const api = {
    // Settings
    settingsRead: () => call('settingsRead'),
    settingsWrite: payload => call('settingsWrite', payload),

    // History
    historyRead: () => call('historyRead'),
    historyWrite: h => call('historyWrite', h),

    // Folders
    folderPick: () => call('folderPick'),
    foldersRevealInOrigin: (source, relativePath) => call('folderRevealInOrigin', source, relativePath),

    // Analysis
    onAnalysisStepAdded: callback => on('analysis-steps-added', (steps) => {
        steps.forEach(callback);
    }),
    onAnalysisProgress: callback => on('analysis-progress', callback),
    onAnalysisCompleted: callback => on('analysis-completed', callback),
    analysisStart: (source, destination) => call('analysisStart', source, destination),
    analysisCancel: () => call('analysisCancel'),

    // Backup
    backupStart: (source, destination, plan) => call('backupStart', source, destination, plan),
    backupCancel: () => call('backupCancel'),
    onBackupCancelled: callback => on('backup-cancelled', callback),
    onBackupProgress: callback => on('backup-progress', callback),
};


window.api = api;
