/* ================= NEWS AND BLOG SCHEDULING =================
   A published post can have a time it goes live ("Show from") and a time it comes down ("Hide after").
   The site checks these every time a page loads, so a scheduled post appears by itself at its time: nothing has
   to run on a server and no one has to be online. Times are stored in UTC (ISO) and shown in the editor's time.
   Pure functions only, tested in tests/schedule.test.ts. */

import { inCategory } from "./libcats";
const POST_KINDS = [["article","Blog article"],["news","News"]];
const SHOW_KINDS = [["all","News and articles"],["news","News only"],["article","Articles only"]];
const when = v => { if (!v) return NaN; const t=Date.parse(v); return Number.isFinite(t)?t:NaN; };

/** draft (not published) · scheduled (published, its time hasn't come) · live · ended (past its hide time). */
function postState(p,now=Date.now()){
  if (!p || !p.published) return "draft";
  const s=when(p.publishAt), e=when(p.hideAt);
  if (Number.isFinite(s) && s>now) return "scheduled";
  if (Number.isFinite(e) && e<=now) return "ended";
  return "live";
}
const postLive = (p,now=Date.now()) => postState(p,now)==="live";
const kindOf = p => p && p.kind==="news" ? "news" : "article";
/** Does a Blog posts section show this post? (category, with its sub-categories when cfg is given, and kind) */
function sectionShows(sec,p,cfg){
  if (sec && sec.category && p.category!==sec.category && !(cfg && inCategory(cfg,p.category,sec.category))) return false; // a main category also shows its sub-categories' posts
  const k=sec&&sec.show||"all"; return k==="all" || kindOf(p)===k;
}
/** Newest first: by the time it goes live, else its date. */
const sortKey = p => String(p.publishAt||p.date||"");
const byNewest = (a,b) => sortKey(b).localeCompare(sortKey(a));
/** Scheduled posts, soonest first. */
function upcoming(posts,now=Date.now()){
  return (posts||[]).filter(p=>postState(p,now)==="scheduled").sort((a,b)=>when(a.publishAt)-when(b.publishAt));
}
/** ISO (UTC) → the value of a datetime-local box in this browser's time, and back. */
function toLocalInput(iso){
  const t=when(iso); if (!Number.isFinite(t)) return "";
  const d=new Date(t), p=n=>String(n).padStart(2,"0");
  return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
function fromLocalInput(v){ if (!v) return ""; const t=new Date(v).getTime(); return Number.isFinite(t)?new Date(t).toISOString():""; }
/** "in 3 days", "in 5 hours", "in 12 minutes" */
function untilText(iso,now=Date.now()){
  const ms=when(iso)-now; if (!Number.isFinite(ms)) return ""; if (ms<=0) return "now";
  const m=Math.round(ms/60000), hh=Math.round(ms/3600000), d=Math.round(ms/86400000);
  return m<60?`in ${m} minute${m===1?"":"s"}`:hh<48?`in ${hh} hour${hh===1?"":"s"}`:`in ${d} days`;
}

export { POST_KINDS, SHOW_KINDS, postState, postLive, kindOf, sectionShows, sortKey, byNewest, upcoming, toLocalInput, fromLocalInput, untilText };
