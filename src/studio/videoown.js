/* The video looks kept with thumbs up (Design → Da Vinci → A video), in the shape of the ready ones. Apart from videolooks.js
   because videotemplates.js reads it too. Pure. */
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
export const ownVideoLooks = (cfg) => ((cfg && isObj(cfg.davinci) && Array.isArray(cfg.davinci.videos) && cfg.davinci.videos) || []).filter((e) => isObj(e) && e.id && isObj(e.video) && isObj(e.video.set))
  .map((e) => ({ scope: 'general', ad: {}, ...e.video, id: e.id, name: e.name, hint: e.say || 'Kept with Da Vinci.', by: e.by, mine: true }));
