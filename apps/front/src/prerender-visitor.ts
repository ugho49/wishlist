/**
 * The visitor for whom the build writes the pages: nobody is signed in, nothing is saved on the device. Imported first,
 * since the session is read as soon as its file is loaded.
 */
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => null } });
