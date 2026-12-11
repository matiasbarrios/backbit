// Path helpers. txiki.js has no `path` module, and '/' works as a separator
// on every OS, Windows included.


// Internal
const isAbsolute = p => p.startsWith('/') || /^[A-Za-z]:[\\/]/.test(p);


// Exported
// Like Node's path.join: drops empty and '.' segments and resolves '..', so
// join('.', 'a') is 'a', which keeps relative paths comparable.
export const join = (...parts) => {
    const joined = parts.filter(p => p !== '').join('/').replace(/\\/g, '/');
    const absolute = isAbsolute(joined);
    const out = [];
    joined.split('/').forEach((segment, i) => {
        if (segment === '' && i > 0) return;
        if (segment === '.') return;
        if (segment === '..' && out.length && out[out.length - 1] !== '..'
            && !(absolute && out.length === 1)) {
            out.pop();
            return;
        }
        out.push(segment);
    });
    const result = out.join('/');
    if (result === '') return absolute ? '/' : '.';
    return result;
};


export const dirname = (p) => {
    const normalized = join(p);
    const i = normalized.lastIndexOf('/');
    if (i === -1) return '.';
    if (i === 0) return '/';
    return normalized.slice(0, i);
};
