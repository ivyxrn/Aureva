import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../src/server.js";

test("GET /api/health returns 200 ok payload", async () => {
  const res = await request(app).get("/api/health");
  assert.equal(res.status, 200);
  assert.equal(res.body.status, "ok");
  assert.equal(res.body.service, "aureva-backend");
  assert.ok(typeof res.body.timestamp === "string");
});

test("POST /api/auth/signup rejects invalid email with 400", async () => {
  const res = await request(app)
    .post("/api/auth/signup")
    .send({ email: "not-an-email", password: "password123" });
  assert.equal(res.status, 400);
  assert.ok(typeof res.body.error === "string");
});

test("POST /api/auth/signup rejects short password with 400", async () => {
  const res = await request(app)
    .post("/api/auth/signup")
    .send({ email: "valid@example.com", password: "123" });
  assert.equal(res.status, 400);
  assert.ok(typeof res.body.error === "string");
});

test("POST /api/auth/login rejects missing credentials with 400", async () => {
  const res = await request(app)
    .post("/api/auth/login")
    .send({ email: "valid@example.com" });
  assert.equal(res.status, 400);
  assert.ok(typeof res.body.error === "string");
});

test("POST /api/auth/refresh rejects missing refreshToken with 400", async () => {
  const res = await request(app).post("/api/auth/refresh").send({});
  assert.equal(res.status, 400);
  assert.ok(typeof res.body.error === "string");
});

test("Protected routes reject unauthenticated requests with 401", async () => {
  const protectedGets = [
    "/api/auth/me",
    "/api/wardrobe/items",
    "/api/wardrobe/favorites",
  ];
  for (const path of protectedGets) {
    const res = await request(app).get(path);
    assert.equal(res.status, 401, `Expected 401 for GET ${path}`);
  }

  const postRes = await request(app).post("/api/wardrobe/items");
  assert.equal(postRes.status, 401);

  const delRes = await request(app).delete("/api/wardrobe/items/fake-id");
  assert.equal(delRes.status, 401);

  const favPost = await request(app)
    .post("/api/wardrobe/favorites")
    .send({ itemId: "fake-id" });
  assert.equal(favPost.status, 401);
});
