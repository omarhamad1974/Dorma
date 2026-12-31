import { describe, it, expect } from "vitest";
import { isModelFile, libraryRefuses, modelAccept, LIBRARY_ACCEPT, uploadAccept, uploadKind, videoUploadType, uploadCategory, uploadDoneText } from "../src/studio/deviceupload.js";

const f = (name: string, type: string) => ({ name, type });

describe("upload from this device", () => {
  it("accepts what the picker shows", () => {
    expect(uploadAccept(["image"])).toBe("image/*");
    expect(uploadAccept(["image", "video"])).toContain("video/mp4");
    expect(uploadAccept(["image", "video"])).toContain(".mov");
    expect(uploadAccept(["image", "lottie"])).toContain(".json");
    expect(uploadAccept([])).toBe("image/*");
    expect(uploadAccept(["image"])).not.toContain("capture");
  });
  it("tells each file's kind", () => {
    expect(uploadKind(f("a.jpg", "image/jpeg"), ["image"])).toBe("image");
    expect(uploadKind(f("a.heic", "image/heic"), ["image", "video"])).toBe("image");
    expect(uploadKind(f("a.mov", "video/quicktime"), ["image", "video"])).toBe("video");
    expect(uploadKind(f("a.mov", ""), ["image", "video"])).toBe("video");
    expect(uploadKind(f("a.mp4", "video/mp4"), ["image"])).toBe("");
    expect(uploadKind(f("a.json", "application/json"), ["image", "lottie"])).toBe("lottie");
    expect(uploadKind(f("a.pdf", "application/pdf"), ["image", "video"])).toBe("");
  });
  it("stores phone videos as MP4", () => {
    expect(videoUploadType(f("IMG_1.MOV", "video/quicktime"))).toEqual({ type: "video/mp4", name: "IMG_1.mp4" });
    expect(videoUploadType(f("a.mp4", "video/mp4"))).toEqual({ type: "video/mp4", name: "a.mp4" });
    expect(videoUploadType(f("a.webm", ""))).toEqual({ type: "video/webm", name: "a.webm" });
  });
  it("picks the category", () => {
    const categories: any[] = [{ id: "print" }, { id: "signs" }, { id: "new" }];
    expect(uploadCategory({ slotCat: "signs", pickCat: "print", newCat: "new", categories })).toBe("signs");
    expect(uploadCategory({ slotCat: "gone", pickCat: "print", categories })).toBe("print");
    expect(uploadCategory({ newCat: "new", categories })).toBe("new");
    expect(uploadCategory({ categories })).toBe("print");
    expect(uploadCategory({ categories: [] as any[] })).toBe("");
  });
  it("words the result", () => {
    expect(uploadDoneText(0)).toMatch(/Nothing/);
    expect(uploadDoneText(1)).toMatch(/placed here/);
    expect(uploadDoneText(3, { multi: true, itemName: "slide" })).toMatch(/3 files.*new slide/);
  });
});

import { normalize, UNCLASSIFIED, defaultCategory } from "../src/studio/data.js";
import { removeCategory } from "../src/studio/libcats.js";
describe("Unclassified category", () => {
  it("every site has it, bilingual", () => {
    const c: any = normalize({ categories: [{ id: "print", label: "Print" }] });
    const u = c.categories.find((x: any) => x.id === UNCLASSIFIED);
    expect(u.label.en).toBe("Unclassified");
    expect(u.label.ar).toBeTruthy();
    expect(c.categories.filter((x: any) => x.id === UNCLASSIFIED).length).toBe(1);
  });
  it("is the fallback for uploads", () => {
    expect(uploadCategory({ categories: [{ id: "print" }, { id: "unclassified" }] as any[] })).toBe("unclassified");
    expect(defaultCategory({ kind: "image" })).toBe("unclassified");
  });
  it("can't be removed", () => {
    const c: any = normalize({});
    expect(removeCategory(c, "unclassified", "print").ok).toBe(false);
    expect(c.categories.some((x: any) => x.id === "unclassified")).toBe(true);
  });
});

describe("3D models from a phone", () => {
  it("has no filter on touch screens, where .glb files would be greyed out", () => {
    expect(uploadAccept(["model"], true)).toBe(""); expect(modelAccept(LIBRARY_ACCEPT, true)).toBe("");
    expect(uploadAccept(["model"])).toContain("application/octet-stream"); expect(uploadAccept(["image"], true)).toBe("image/*");
  });
  it("knows a model by its name or its first letters", async () => {
    expect(await isModelFile(new File(["glTF...."], "document", { type: "application/octet-stream" }))).toBe(true);
    expect(await isModelFile(new File(["x"], "a.glb"))).toBe(true);
    expect(await isModelFile(new File(["PK.."], "a.zip", { type: "application/zip" }))).toBe(false);
  });
  it("says what to do with files the Library can't take", () => {
    expect(libraryRefuses(new File([""], "notebook.zip", { type: "application/zip" }))).toMatch(/GLB/);
    expect(libraryRefuses(new File([""], "a.docx"))).toMatch(/isn't a kind/);
    for (const [n, ty] of [["a.jpg", "image/jpeg"], ["a.heic", ""], ["a.mp3", "audio/mpeg"], ["a.pdf", ""], ["a.json", ""]]) expect(libraryRefuses(new File([""], n, { type: ty }))).toBe("");
  });
});
