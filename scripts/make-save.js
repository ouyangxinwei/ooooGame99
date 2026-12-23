// Makes the save of a checkpoint by letting the demo play up to it: npm run save -- CH03-CP04 save.json
// For looking at one place in the browser: import the file in the game. A file already there is never replaced.
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { AUTOPILOT_PHASE, STEP_MS } from "../game/rules/constants.js";
import { data, enterNextChapter, newController } from "../tests/fixtures/playthrough.js";

/** @returns {string} The text of the save the game itself writes at the checkpoint. */
export function makeSave(checkpointId) {
  if (!Object.hasOwn(data.checkpoints, checkpointId)) throw new Error(`没有这个存档点：${checkpointId}`);
  let controller = newController();
  controller.start();
  for (;;) {
    const { save, state } = controller.getSnapshot();
    if (save?.checkpointId === checkpointId) return controller.exportSave().text;
    if (state.autopilot.phase === AUTOPILOT_PHASE.STUCK) throw new Error(`自动演示停在 ${state.progress.areaId}`);
    if (state.autopilot.phase === AUTOPILOT_PHASE.COMPLETED) {
      const chapter = state.progress.areaId.slice(0, 4);
      controller = enterNextChapter(controller.exportSave().text);
      if (controller.getSnapshot().state.progress.areaId.slice(0, 4) === chapter) throw new Error(`自动演示不经过 ${checkpointId}`);
    } else controller.advance(STEP_MS);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [checkpointId, file] = process.argv.slice(2);
  try {
    if (!checkpointId || !file) throw new Error("用法：npm run save -- 存档点编号 文件名，例如 npm run save -- CH03-CP04 save.json");
    writeFileSync(file, makeSave(checkpointId), { flag: "wx" });
    console.log(`${checkpointId} 的存档写好了：${file}`);
  } catch (error) {
    console.error(error.code === "EEXIST" ? `文件已经存在，没有覆盖：${file}` : error.message);
    process.exitCode = 1;
  }
}
