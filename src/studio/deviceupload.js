/* ================= UPLOAD FROM THIS DEVICE (pure rules) =================
   Every picture picker in the studio can take files from the phone or computer: they go into the Library
   (optimized, SEO file names) and straight into the slot. These helpers decide what the file box accepts,
   what kind each file is, and which Library category it lands in. No DOM here, so tests can import it. */

/** Everything the Library's own upload button takes. */
export const LIBRARY_ACCEPT = "image/*,video/mp4,video/webm,application/pdf,.pdf,audio/*,.mp3,.m4a,.aac,.wav,.ogg,.json,application/json,.glb,model/gltf-binary,application/octet-stream";
/** The filter for a box that takes 3D models. Phones grey out .glb files behind any filter (Android gives them no type of
    their own), so on touch screens there is none: the studio checks each file after it is picked instead. */
export const modelAccept = (accept, touch) => (touch ? "" : accept);
/** Is it a 3D model? By name, or by its first letters: some phones hand a file over without its .glb ending. */
export async function isModelFile(file) {
  if (/\.glb$/i.test(file.name || "")) return true;
  if (file.type && !/octet-stream|gltf/i.test(file.type)) return false;
  try { return new TextDecoder().decode(await file.slice(0, 4).arrayBuffer()) === "glTF"; } catch { return false; }
}
/** Why the Library can't take a file, in plain words ("" = it can). 3D models are looked at before this. */
export function libraryRefuses(file) {
  const type = String(file.type || ""), name = String(file.name || "");
  if (/\.(zip|gltf|bin|fbx|obj|blend|stl|usdz)$/i.test(name) || /zip/.test(type)) return "can't be used. For a 3D model, download the GLB version (one single .glb file) and upload that.";
  if (/^(image|video|audio)\//.test(type) || type === "application/pdf" || type === "application/json" || /\.(jpe?g|png|webp|gif|avif|heic|heif|svg|mp4|m4v|webm|mov|mp3|m4a|aac|wav|ogg|pdf|json)$/i.test(name)) return "";
  return "isn't a kind of file the Library takes.";
}

/** What the file box offers, from the kinds the picker shows. No `capture`, so phones offer the photo library and the camera.
    touch: a phone or tablet (see modelAccept). */
export function uploadAccept(kinds = ["image"], touch = false) {
  const k = new Set(kinds), out = [];
  if (k.has("model") && touch) return modelAccept("", true);
  if (k.has("image") || k.has("scene")) out.push("image/*");
  if (k.has("video")) out.push("video/mp4", "video/webm", "video/quicktime", ".mp4", ".webm", ".mov", ".m4v");
  if (k.has("lottie")) out.push(".json", "application/json");
  if (k.has("model")) out.push(".glb", "model/gltf-binary", "application/octet-stream");
  return out.join(",") || "image/*";
}

const VIDEO_EXT = /\.(mp4|m4v|webm|mov)$/i;

/** The Library kind a picked file becomes ("" when the picker can't take it). */
export function uploadKind(file, kinds = ["image"]) {
  const k = new Set(kinds), type = String(file && file.type || ""), name = String(file && file.name || "");
  if (type.startsWith("image/")) return k.has("image") || k.has("scene") ? "image" : "";
  if (type.startsWith("video/") || (!type && VIDEO_EXT.test(name))) return k.has("video") ? "video" : "";
  if (/\.glb$/i.test(name) || type === "model/gltf-binary") return k.has("model") ? "model" : "";
  if (/\.json$/i.test(name) || type === "application/json") return k.has("lottie") ? "lottie" : "";
  return "";
}

/** Phones (iPhone above all) hand videos over as QuickTime .mov, which storage doesn't take. The inside is the
    same MP4 family, so it is stored as an MP4 (video/mp4, .mp4 name) and plays in the browser. */
export function videoUploadType(file) {
  const type = String(file && file.type || ""), name = String(file && file.name || "video");
  if (type === "video/mp4" || type === "video/webm") return { type, name };
  if (/webm$/i.test(type) || /\.webm$/i.test(name)) return { type: "video/webm", name: name.replace(/\.[^.]+$/, "") + ".webm" };
  return { type: "video/mp4", name: (name.replace(/\.[^.]+$/, "") || "video") + ".mp4" };
}

/** Which Library category new uploads go into: the category of the picture already in the slot, else the one the
    picker is showing, else the Library's "new items go into" choice, else Unclassified (the default), else the first category. */
/** @param {{ slotCat?: string, pickCat?: string, newCat?: string, categories?: any[] }} [o] */
export function uploadCategory({ slotCat = "", pickCat = "", newCat = "", categories = [] } = {}) {
  const ids = new Set((categories || []).filter(Boolean).map(c => c.id));
  for (const c of [slotCat, pickCat, newCat, "unclassified"]) if (c && ids.has(c)) return c;
  return ((categories || []).find(Boolean) || {}).id || "";
}

/** Toast words after an upload into a picker. */
export function uploadDoneText(n, { multi = false, itemName = "" } = {}) {
  if (!n) return "Nothing was uploaded.";
  if (multi && itemName) return n === 1 ? "Uploaded 1 file to the Library and added it as a new " + itemName + "." : "Uploaded " + n + " files to the Library and added each as a new " + itemName + ".";
  if (multi) return n === 1 ? "Uploaded 1 file to the Library and added it here." : "Uploaded " + n + " files to the Library and added them here.";
  return "Uploaded to the Library and placed here.";
}
