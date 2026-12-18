export const project = "foragario4-collab/quranlearn";
export const releases = "https://github.com/" + project + "/releases";
export function newer(tag: string, current: string) {
  if (!/^v\d+\.\d+\.\d+$/.test(tag)) return false;
  const parts = tag.slice(1).split(".").map(Number);
  const local = current.split(".").map(Number);
  for (let i = 0; i < 3; i++)
    if (parts[i] !== local[i]) return parts[i] > local[i];
  return false;
}
export function checksum(value: string) {
  const match = /^([a-f0-9]{64})\s+\*?QuranLearn\.apk$/.exec(value.trim());
  if (!match) throw Error("checksum");
  return match[1];
}
