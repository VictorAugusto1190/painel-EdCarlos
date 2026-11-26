import test from "node:test";
import assert from "node:assert/strict";
import checklistHandler from "../api/checklists.js";
import cleanupHandler from "../api/cleanup.js";

function createResponse() {
  return {
    headers: {},
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    setHeader(name, value) {
      this.headers[name] = value;
    },
    json(body) {
      this.body = body;
      return this;
    },
    end() {
      this.ended = true;
      return this;
    },
  };
}

test("checklist endpoint rejects an unapproved origin", async () => {
  const req = { method: "POST", headers: { origin: "https://example.com" } };
  const res = createResponse();

  await checklistHandler(req, res);

  assert.equal(res.statusCode, 403);
  assert.equal(res.body.error, "Origem não autorizada.");
});

test("checklist endpoint rejects requests without an origin", async () => {
  const req = { method: "POST", headers: {} };
  const res = createResponse();

  await checklistHandler(req, res);

  assert.equal(res.statusCode, 403);
  assert.equal(res.body.error, "Origem não autorizada.");
});

test("checklist endpoint accepts WebView preflight requests", async () => {
  const req = {
    method: "OPTIONS",
    headers: { origin: "https://appassets.androidplatform.net" },
  };
  const res = createResponse();

  await checklistHandler(req, res);

  assert.equal(res.statusCode, 204);
  assert.equal(res.headers["Access-Control-Allow-Origin"], req.headers.origin);
});

test("checklist endpoint rejects invalid data before accessing Neon", async () => {
  const req = {
    method: "POST",
    headers: { origin: "https://appassets.androidplatform.net" },
    body: {},
  };
  const res = createResponse();

  await checklistHandler(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.error, "Dados do checklist inválidos.");
});

test("checklist endpoint reports missing Neon configuration", async () => {
  const previousUrl = process.env.DATABASE_URL;
  delete process.env.DATABASE_URL;
  const req = {
    method: "POST",
    headers: { origin: "https://appassets.androidplatform.net" },
    body: {
      data: "2026-11-26",
      lider: "EdCarlos",
      assinatura: "EdCarlos",
      conformes: [],
      nao_conformes: [],
      observacoes: "",
    },
  };
  const res = createResponse();

  try {
    await checklistHandler(req, res);
    assert.equal(res.statusCode, 500);
    assert.equal(res.body.error, "DATABASE_URL não foi configurada.");
  } finally {
    if (previousUrl !== undefined) {
      process.env.DATABASE_URL = previousUrl;
    }
  }
});

test("cleanup endpoint rejects an incorrect cron secret", async () => {
  const previousSecret = process.env.CRON_SECRET;
  process.env.CRON_SECRET = "expected-secret";
  const req = {
    method: "GET",
    headers: { authorization: "Bearer wrong-secret" },
  };
  const res = createResponse();

  try {
    await cleanupHandler(req, res);
    assert.equal(res.statusCode, 401);
    assert.equal(res.body.error, "Não autorizado.");
  } finally {
    if (previousSecret === undefined) {
      delete process.env.CRON_SECRET;
    } else {
      process.env.CRON_SECRET = previousSecret;
    }
  }
});
