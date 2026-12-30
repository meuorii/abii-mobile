import assert from "node:assert/strict";
import { test } from "node:test";
import { FOLDER_HEIGHT, folderLayers, folderSheets } from "../src/subjects/folder-shape.ts";
import { groupByFolder, nextPage, PAGE_SIZE, pageCount } from "../src/subjects/logic.ts";

test("cards arrive twenty at a time and never past the end", () => {
  let page = { query: "", count: PAGE_SIZE };
  assert.equal(pageCount(page, ""), 20);
  page = nextPage(page, "", 50);
  assert.equal(page.count, 40);
  page = nextPage(page, "", 50);
  assert.equal(page.count, 50);
  assert.equal(nextPage(page, "", 50).count, 50);
});

test("a new search starts at the first page", () => {
  const page = { query: "", count: 60 };
  assert.equal(pageCount(page, "noun"), 20);
  assert.deepEqual(nextPage(page, "noun", 90), { query: "noun", count: 40 });
});

test("subjects are grouped in folder order with No folder last", () => {
  const folders = [{ id: "a", name: "A" }, { id: "b", name: "B" }, { id: "c", name: "Empty" }];
  const subjects = [{ n: 1, subjectFolderId: null }, { n: 2, subjectFolderId: "b" }, { n: 3, subjectFolderId: "a" }, { n: 4, subjectFolderId: "gone" }];
  assert.deepEqual(groupByFolder(subjects, folders).map((group) => [group.name, group.subjects.map((s) => s.n)]), [["A", [3]], ["B", [2]], ["No folder", [1, 4]]]);
});

test("a folder shows one sheet per subject up to three", () => {
  assert.deepEqual([0, 1, 2, 3, 9].map(folderSheets), [0, 1, 2, 3, 3]);
  assert.equal(folderLayers(342, 0).sheets, null);
  assert.equal(folderLayers(342, 1).sheets.match(/rotate\(/g).length, 1);
  assert.equal(folderLayers(342, 5).sheets.match(/rotate\(/g).length, 3);
  assert.ok(folderLayers(272, 2).front.includes(`viewBox="0 0 272 ${FOLDER_HEIGHT}"`));
});
