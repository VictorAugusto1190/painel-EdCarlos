import { neon } from "@neondatabase/serverless";

const androidOrigin = "https://appassets.androidplatform.net";

function sendJson(res, status, body) {
  return res.status(status).json(body);
}

function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function validStringArray(value) {
  return (
    Array.isArray(value) &&
    value.length <= 100 &&
    value.every((item) => typeof item === "string" && item.length <= 500)
  );
}

export default async function handler(req, res) {
  const origin = req.headers.origin;
  const allowedOrigin =
    typeof origin === "string" &&
    (origin === androidOrigin ||
      (typeof process.env.APP_ORIGIN === "string" && origin === process.env.APP_ORIGIN));

  if (!allowedOrigin) {
    return sendJson(res, 403, { error: "Origem não autorizada." });
  }

  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST, OPTIONS");
    return sendJson(res, 405, { error: "Método não permitido." });
  }

  const body = req.body;
  if (
    !body ||
    !validDate(body.data) ||
    body.lider !== "EdCarlos" ||
    typeof body.assinatura !== "string" ||
    body.assinatura.trim().length === 0 ||
    body.assinatura.length > 200 ||
    !validStringArray(body.conformes) ||
    !validStringArray(body.nao_conformes) ||
    typeof body.observacoes !== "string" ||
    body.observacoes.length > 10000
  ) {
    return sendJson(res, 400, { error: "Dados do checklist inválidos." });
  }

  if (!process.env.DATABASE_URL) {
    return sendJson(res, 500, { error: "DATABASE_URL não foi configurada." });
  }

  try {
    const sql = neon(process.env.DATABASE_URL);
    await sql`
      insert into public.lista_do_lider
        (data, lider, assinatura, conformes, nao_conformes, observacoes)
      values (
        ${body.data}::date,
        ${body.lider},
        ${body.assinatura.trim()},
        ${JSON.stringify(body.conformes)}::jsonb,
        ${JSON.stringify(body.nao_conformes)}::jsonb,
        ${body.observacoes}
      )
      on conflict (data) do update set
        lider = excluded.lider,
        assinatura = excluded.assinatura,
        conformes = excluded.conformes,
        nao_conformes = excluded.nao_conformes,
        observacoes = excluded.observacoes
    `;

    return sendJson(res, 200, { ok: true });
  } catch (error) {
    console.error("Erro ao salvar checklist:", error);
    return sendJson(res, 500, { error: "Não foi possível salvar o checklist." });
  }
}
