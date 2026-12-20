import test from "node:test";
import assert from "node:assert/strict";
import { RecoverableError } from "../../game/core/errors.js";
import { SAVE_STORAGE_KEY, createSaveStore } from "../../game/app/save-store.js";
import { createFakeStorage } from "../fixtures/game-data.js";

test("writes and reads the single slot under silent-realm.save", () => {
  const storage = createFakeStorage();
  const store = createSaveStore(storage);
  assert.equal(store.read(), null);
  store.write("first");
  store.write("second");
  assert.equal(SAVE_STORAGE_KEY, "silent-realm.save");
  assert.equal(storage.items.get("silent-realm.save"), "second");
  assert.equal(store.read(), "second");
});

test("reads damaged content as text; validation is save/'s job", () => {
  const store = createSaveStore(createFakeStorage({ "silent-realm.save": "{broken" }));
  assert.equal(store.read(), "{broken");
});

test("storage exceptions become recoverable errors and a failed write keeps the old content", () => {
  const storage = createFakeStorage({ "silent-realm.save": "old" });
  const store = createSaveStore(storage);
  storage.failWrites = true;
  assert.throws(() => store.write("new"), (e) => e instanceof RecoverableError && e.code === "save.storage_write_failed");
  assert.equal(storage.items.get("silent-realm.save"), "old");
  storage.failReads = true;
  assert.throws(() => store.read(), (e) => e instanceof RecoverableError && e.code === "save.storage_read_failed");
});

test("without storage, reads find nothing and writes fail recoverably", () => {
  const store = createSaveStore(null);
  assert.equal(store.read(), null);
  assert.throws(() => store.write("x"), (e) => e instanceof RecoverableError && e.code === "save.storage_unavailable");
});
