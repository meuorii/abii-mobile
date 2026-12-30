import assert from "node:assert/strict";
import { test } from "node:test";
import { pagePath, readPage, relativeTime, targetRoute, unreadBadge } from "../src/notifications/logic.ts";

const a = "a".repeat(24);
const b = "b".repeat(24);

test("unread badge hides at zero and caps at 99+", () => {
  assert.deepEqual([null, 0, 1, 99, 100].map(unreadBadge), ["", "", "1", "99", "99+"]);
});

test("filters ask the server the way the web does", () => {
  assert.equal(pagePath("all"), "/api/notifications?limit=20");
  assert.equal(pagePath("unread"), "/api/notifications?limit=20&unread=true");
  assert.equal(pagePath("progress"), "/api/notifications?limit=20&type=weekly_progress");
  assert.equal(pagePath("system", "a+b="), "/api/notifications?limit=20&group=system&cursor=a%2Bb%3D");
});

test("web routes map to app screens", () => {
  assert.equal(targetRoute("/dashboard").href, "/");
  assert.equal(targetRoute("/badges/").href, "/badges");
  assert.equal(targetRoute(`/subjects/${a}/topics/${b}`).href.pathname, "/subjects/[subjectId]/topic/[topicId]");
  assert.equal(targetRoute(`/subjects/${a}`).href.params.subjectId, a);
  assert.equal(targetRoute(`/quiz/${a}/resume`).href.pathname, "/quiz/[sessionId]");
});

test("anything else opens nothing", () => {
  for (const target of [null, "", "https://example.com", "//example.com", "/admin", "/subjects/1", `/quiz/${a}`, "/progress?x=1", "/review/../admin"]) assert.equal(targetRoute(target), null, String(target));
});

test("relative time reads like the web", () => {
  const now = Date.parse("2026-12-30T12:00:00Z");
  const ago = (seconds) => relativeTime(new Date(now - seconds * 1000).toISOString(), now);
  assert.deepEqual([ago(5), ago(60), ago(7200), ago(86_400), ago(3 * 86_400)], ["just now", "1 minute ago", "2 hours ago", "yesterday", "3 days ago"]);
  assert.equal(relativeTime("nope", now), "");
});

test("unknown types are left out of a page", () => {
  const page = readPage({ notifications: [{ id: "1", type: "whats_new", title: "t" }, { id: "2", type: "later_type", title: "t" }], nextCursor: null, hasMore: false });
  assert.equal(page.notifications.length, 1);
  assert.throws(() => readPage({}));
});
