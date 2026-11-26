import { timingSafeEqual } from "node:crypto";
import { neon } from "@neondatabase/serverless";

function sendJson(res, status, body) {
  return res.status(status).json(body);
}

function hasValidCronSecret(authorization, secret) {
  if (typeof authorization !== "string") {
    return false;
  }

  const supplied = Buffer.from(authorization);
  const expected = Buffer.from(`Bearer ${secret}`);
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return sendJson(res, 405, { error: "Método não permitido." });
  }

  if (!process.env.CRON_SECRET) {
    return sendJson(res, 500, { error: "CRON_SECRET não foi configurada." });
  }

  if (!hasValidCronSecret(req.headers.authorization, process.env.CRON_SECRET)) {
    return sendJson(res, 401, { error: "Não autorizado." });
  }

  if (!process.env.DATABASE_URL) {
    return sendJson(res, 500, { error: "DATABASE_URL não foi configurada." });
  }

  try {
    const sql = neon(process.env.DATABASE_URL);
    const deleted = await sql`
      delete from public.lista_do_lider
      where data < current_date - 15
      returning data
    `;

    return sendJson(res, 200, { apagados: deleted.length });
  } catch (error) {
    console.error("Erro ao limpar checklists antigos:", error);
    return sendJson(res, 500, { error: "Não foi possível limpar os registros." });
  }
}
