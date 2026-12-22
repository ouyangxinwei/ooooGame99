/**
 * @module ui/file-picker
 * Responsibility: let the player choose a save file and hand its text on; app/ parses and checks it (standard 7).
 * Owns state: none beyond its hidden element.
 * Public API: createFilePicker(host, { onText, onFailed }) -> { open() }
 * Depends on: none
 */
export function createFilePicker(host, { onText, onFailed }) {
  const input = host.ownerDocument.createElement("input");
  input.type = "file";
  input.accept = ".json,application/json";
  input.hidden = true;
  input.addEventListener("change", () => {
    const file = input.files?.[0];
    input.value = "";
    if (file) file.text().then(onText, onFailed);
  });
  host.append(input);
  return Object.freeze({ open: () => input.click() });
}
