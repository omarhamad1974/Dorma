/* The debug mode switch (debugmode.js): kept in this browser only. Small on purpose: every page of the site reads it. */
const KEY = 'dorma.debug';
export function debugOn() { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } }
export function setDebug(on) { try { if (on) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch { /* storage blocked */ } }
