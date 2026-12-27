/* ================= SMOOTH VIDEO (FRAME BY FRAME) =================
   Studio only, loaded when someone picks "Smooth (frame by frame)" in the Video maker or Video templates.
   Each frame is drawn on the canvas at its exact time, then encoded with the browser's own video encoder (WebCodecs)
   and written straight into an MP4 (or WebM) file by Mediabunny (free, MPL-2.0). Frames are never kept in memory,
   so memory stays about the same as a live recording. The music is mixed ahead of time with an OfflineAudioContext
   (same level and fade-out as a live recording) and joined to the picture. */
import { Output, BufferTarget, Mp4OutputFormat, WebMOutputFormat, CanvasSource, AudioBufferSource,
  getFirstEncodableVideoCodec, getFirstEncodableAudioCodec } from 'mediabunny';
import { musicLevel, frameTimes } from './maker';

/** True when this browser has the encoders a frame-by-frame video needs. */
function smoothSupported(){
  return typeof window!=="undefined" && typeof window.VideoEncoder==="function" && typeof window.VideoFrame==="function"
    && typeof (window.OfflineAudioContext||window.webkitOfflineAudioContext)==="function";
}

/** The music for the whole video, mixed ahead of time: looped from musicStart, with the same level and fade as live. */
async function mixMusic(audio,total,{ volume=.8, musicStart=0, fadeOut=true, rate=48000 }={}){
  const OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  const ac=new OAC(2,Math.max(1,Math.ceil(total*rate)),rate);
  const src=ac.createBufferSource(); src.buffer=audio; src.loop=true;
  const gain=ac.createGain(); src.connect(gain).connect(ac.destination);
  for (let s=0;s<=total+.1;s+=.1) gain.gain.setValueAtTime(musicLevel(s,total,volume,fadeOut),s);
  src.start(0,musicStart%Math.max(.1,audio.duration));
  return await ac.startRendering();
}

/** Picks the file type: MP4 (H.264 + AAC) when the browser can, else WebM (VP9/VP8 + Opus). */
async function pickFormat(w,h,bitrate,withAudio){
  const vOpts={ width:w, height:h, bitrate };
  const avc=await getFirstEncodableVideoCodec(["avc"],vOpts);
  if (avc){
    const a=withAudio?await getFirstEncodableAudioCodec(["aac","opus"],{ numberOfChannels:2, sampleRate:48000, bitrate:128000 }):null;
    if (!withAudio||a) return { format:new Mp4OutputFormat({ fastStart:"in-memory" }), video:avc, audio:a, mime:"video/mp4", ext:"mp4" };
  }
  const vp=await getFirstEncodableVideoCodec(["vp9","vp8","av1"],vOpts);
  if (!vp) return null;
  const a=withAudio?await getFirstEncodableAudioCodec(["opus","vorbis"],{ numberOfChannels:2, sampleRate:48000, bitrate:128000 }):null;
  if (withAudio&&!a) return null;
  return { format:new WebMOutputFormat(), video:vp, audio:a, mime:"video/webm", ext:"webm" };
}

/** Makes the video frame by frame. drawAt(g,t) draws the frame for time t (and may wait for clips to reach it).
    audio: the decoded track, or audio(seconds) giving { audio, volume, musicStart, fadeOut, mixed } once the length is known (mixed for a
    video whose voices start where its slides turned out to be).
    until(): asked after each frame is drawn, true = the video ended before this one (R.tl.total is then only the longest it may be).
    Returns { blob, type, ext, seconds } or null when stopped. Throws when this browser can't do it. */
async function renderSmooth(R,{ drawAt, audio=null, volume=.8, musicStart=0, fadeOut=true, mixed=false, bitrate, fps=30, until=null, onProgress=()=>{}, signal={aborted:false} }){
  if (!smoothSupported()) throw new Error("This browser can't make smooth videos");
  const total=R.tl.total;
  const pick=await pickFormat(R.w,R.h,bitrate,!!audio);
  if (!pick) throw new Error("This browser can't encode video frame by frame");
  const c=document.createElement("canvas"); c.width=R.w; c.height=R.h; const g=c.getContext("2d");
  const out=new Output({ format:pick.format, target:new BufferTarget() });
  const vsrc=new CanvasSource(c,{ codec:pick.video, bitrate, keyFrameInterval:2, latencyMode:"quality" });
  out.addVideoTrack(vsrc,{ frameRate:fps });
  let asrc=null;
  if (audio&&pick.audio){ asrc=new AudioBufferSource({ codec:pick.audio, bitrate:128000 }); out.addAudioTrack(asrc); }
  await out.start();
  let seconds=total;
  try {
    const sound=async secs=>{ if (asrc){ const s=typeof audio==="function"?await audio(secs):{ audio, volume, musicStart, fadeOut, mixed }; await asrc.add(s.mixed?s.audio:await mixMusic(s.audio,secs,s)); asrc.close(); } };
    if (!until) await sound(total);
    const times=frameTimes(total,fps), dt=1/fps;
    for (let i=0;i<times.length;i++){
      if (signal.aborted){ await out.cancel(); return null; }
      const t=Math.min(times[i],total-.001);
      await drawAt(g,t);
      if (until&&i&&until()){ seconds=times[i]; break; }
      await vsrc.add(times[i],dt);
      if (i%3===0) onProgress(times[i]);
    }
    vsrc.close();
    if (until) await sound(seconds);
    await out.finalize();
  } catch(e){ try { if (out.state!=="finalized"&&out.state!=="canceled") await out.cancel(); } catch { /* already closed */ } throw e; }
  onProgress(seconds);
  const buf=out.target.buffer;
  return { blob:new Blob([buf],{ type:pick.mime }), type:pick.mime, ext:pick.ext, seconds };
}

export { smoothSupported, renderSmooth, mixMusic };
