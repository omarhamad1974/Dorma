/* The sound of a video with a voiceover: the music and every scene's voice mixed into one track ahead of time, so the
   preview, Live recording and Smooth all play exactly the same thing. The rules are in voiceover.js. */
import { mediaItem, mediaUrl } from './core';
import { loadAudio } from './makerart';
import { musicLevel } from './maker';
import { voScenes, voOf, speaking, duckAt, stretch } from './voiceover';

const OAC = () => window.OfflineAudioContext||window.webkitOfflineAudioContext;
const files = new Map();   // decoded voice files, by Library id (and speed)

/** A voice file from the Library, decoded, at the chosen speed. Null when it is gone or won't load. */
export async function voiceBuffer(D,id,rate=1){
  const key=id+"@"+rate; if (files.has(key)) return files.get(key);
  const p=(async()=>{
    if (rate!==1){ const b=await voiceBuffer(D,id,1); if (!b) return null;
      const ch=[]; for (let i=0;i<b.numberOfChannels;i++) ch.push(b.getChannelData(i));
      const made=stretch(ch,rate,b.sampleRate), o=new AudioBuffer({ numberOfChannels:made.length, length:Math.max(1,made[0].length), sampleRate:b.sampleRate });
      made.forEach((c,i)=>o.copyToChannel(c,i)); return o; }
    const m=mediaItem(D,id); if (!m||m.kind!=="audio") return null;
    try { return await loadAudio(mediaUrl(m)); } catch { return null; }
  })();
  files.set(key,p); const r=await p; if (!r) files.delete(key); return r;
}

/**
 * What the player and the recorder need for this video's sound: { audio, volume, musicStart, fadeOut, mixed }.
 * music: the decoded track or null. tl: the video's timeline. onMissing(n): voice files that didn't load.
 */
export async function videoSound(D,v,tl,music,{ onMissing=()=>{}, rate=48000 }={}){
  const plain={ audio:music, volume:v.volume, musicStart:v.musicStart, fadeOut:v.fadeOut, mixed:false };
  const parts=new Map(tl.parts.map(p=>[p.type==="slide"?p.index:p.type,p]));
  const want=voScenes(v).map(s=>({ x:voOf(v,s.obj), part:parts.get(s.key) })).filter(s=>s.x&&s.x.file&&s.part);
  if (!want.length) return plain;
  const got=await Promise.all(want.map(async s=>({ at:s.part.start+s.x.delay, buf:await voiceBuffer(D,s.x.file,s.x.rate) })));
  const voices=got.filter(s=>s.buf).map(s=>({ ...s, secs:s.buf.duration }));
  if (voices.length<want.length) onMissing(want.length-voices.length);
  if (!voices.length) return plain;
  const total=tl.total, ac=new (OAC())(2,Math.max(1,Math.ceil(total*rate)),rate);
  if (music){
    const src=ac.createBufferSource(), g=ac.createGain(), talk=speaking(voices); src.buffer=music; src.loop=true; src.connect(g).connect(ac.destination);
    g.gain.setValueAtTime(0,0);
    for (let t=.05;t<=total;t+=.05) g.gain.linearRampToValueAtTime(musicLevel(t,total,v.volume,v.fadeOut)*duckAt(t,talk,v.voice.duck),t);
    src.start(0,v.musicStart%Math.max(.1,music.duration));
  }
  /* a gentle limiter, so a loud voice over loud music doesn't crackle */
  const top=ac.createDynamicsCompressor(); top.threshold.value=-3; top.knee.value=3; top.ratio.value=12; top.attack.value=.003; top.release.value=.15; top.connect(ac.destination);
  voices.forEach(x=>{ const src=ac.createBufferSource(), g=ac.createGain(); src.buffer=x.buf; g.gain.value=v.voice.volume; src.connect(g).connect(top); src.start(x.at); });
  return { audio:await ac.startRendering(), volume:1, musicStart:0, fadeOut:false, mixed:true };
}
