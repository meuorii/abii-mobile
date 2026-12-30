import assert from "node:assert/strict";
import { test } from "node:test";
import { LOGIN_AGAIN, readToken, rememberInMemory, restoreSession, saveToken } from "../src/auth/token.ts";

const broken = new Error("Call to function 'ExpoSecureStore.getValueWithKeyAsync' has been rejected. Caused by: Could not decrypt the value for key 'abii.session' under keychain 'key_v1'. Caused by: Keystore operation failed");

function store(value, { readError, deleteError } = {}) {
  const state = { value, deleted: 0, readError };
  return {
    state,
    getItemAsync: async () => { if (state.readError) throw state.readError; return state.value; },
    setItemAsync: async (_key, next) => { state.value = next; },
    deleteItemAsync: async () => { if (deleteError) throw new Error("delete failed"); state.deleted++; state.value = null; state.readError = undefined; },
  };
}
const restore = (s, fetchUser) => restoreSession(s, "k", fetchUser, () => {});

test("an unreadable token is deleted once and asks for a new login", async () => {
  const s = store("x", { readError: broken });
  assert.deepEqual(await restore(s, async () => assert.fail("no request")), { status: "signedOut", notice: LOGIN_AGAIN });
  assert.equal(s.state.deleted, 1);
  assert.deepEqual(await restore(s, async () => ({})), { status: "signedOut" });
});

test("offline with a good token keeps the token", async () => {
  const s = store("good");
  const result = await restore(s, async () => { throw Object.assign(new Error("No connection."), { status: 0 }); });
  assert.equal(result.status, "offline");
  assert.equal(s.state.value, "good");
  assert.equal(s.state.deleted, 0);
});

test("a server error keeps the token", async () => {
  const s = store("good");
  await restore(s, async () => { throw Object.assign(new Error("Down."), { status: 503 }); });
  assert.equal(s.state.value, "good");
});

test("a rejected token is removed", async () => {
  const s = store("old");
  assert.deepEqual(await restore(s, async () => { throw Object.assign(new Error("No."), { status: 401 }); }), { status: "signedOut" });
  assert.equal(s.state.value, null);
});

test("a failed delete shows a clear storage error", async () => {
  const result = await restore(store("x", { readError: broken, deleteError: true }), async () => ({}));
  assert.equal(result.status, "offline");
  assert.equal(result.storage, true);
  assert.match(result.message, /Clear the app’s storage/);
});

test("other read errors delete nothing", async () => {
  const s = store("good", { readError: new Error("User interaction is not allowed.") });
  await assert.rejects(readToken(s, "k"));
  assert.equal(s.state.deleted, 0);
});

test("a save that keeps failing has a readable message", async () => {
  const s = { ...store(null), setItemAsync: async () => { throw new Error("native"); } };
  await assert.rejects(saveToken(s, "k", "t"), /couldn’t save your login/);
});

test("a token that cannot be read back still works until the app closes", async () => {
  const disk = store(null);
  const kept = rememberInMemory(disk);
  await saveToken(kept, "k", "new");
  disk.state.readError = broken;
  assert.deepEqual(await readToken(kept, "k"), { token: "new", unreadable: false });
  await kept.deleteItemAsync("k");
  assert.equal(disk.state.value, null);
  assert.equal((await readToken(kept, "k")).token, null);
});
