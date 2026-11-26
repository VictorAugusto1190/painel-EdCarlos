import { neon } from "@neondatabase/serverless";

const pageSize = 500;
const retentionDays = 15;

function requiredEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Variável ${name} não foi configurada no arquivo .env.`);
  }
  return value;
}

function localDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

async function main() {
  const supabaseUrl = requiredEnv("SUPABASE_URL");
  const supabaseKey = requiredEnv("SUPABASE_SERVICE_ROLE_KEY");
  const databaseUrl = requiredEnv("DATABASE_URL");
  const today = new Date();
  const cutoffDate = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - retentionDays,
  );
  const cutoff = localDateString(cutoffDate);
  const sql = neon(databaseUrl);
  let offset = 0;
  let imported = 0;

  while (true) {
    const url = new URL("/rest/v1/lista_do_lider", supabaseUrl);
    url.searchParams.set(
      "select",
      "data,lider,assinatura,conformes,nao_conformes,observacoes",
    );
    url.searchParams.set("data", `gte.${cutoff}`);
    url.searchParams.set("order", "data.asc");

    const response = await fetch(url, {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        "Range-Unit": "items",
        Range: `${offset}-${offset + pageSize - 1}`,
      },
    });

    if (!response.ok) {
      const message = await response.text();
      throw new Error(`Supabase respondeu ${response.status}: ${message}`);
    }

    const rows = await response.json();
    if (!Array.isArray(rows)) {
      throw new Error("A resposta do Supabase não contém uma lista de registros.");
    }

    for (const row of rows) {
      if (
        typeof row.data !== "string" ||
        typeof row.lider !== "string" ||
        typeof row.assinatura !== "string" ||
        !Array.isArray(row.conformes) ||
        !Array.isArray(row.nao_conformes)
      ) {
        throw new Error(`Registro inválido retornado pelo Supabase (data: ${row.data}).`);
      }

      await sql`
        insert into public.lista_do_lider
          (data, lider, assinatura, conformes, nao_conformes, observacoes)
        values (
          ${row.data}::date,
          ${row.lider},
          ${row.assinatura},
          ${JSON.stringify(row.conformes)}::jsonb,
          ${JSON.stringify(row.nao_conformes)}::jsonb,
          ${row.observacoes ?? ""}
        )
        on conflict (data) do update set
          lider = excluded.lider,
          assinatura = excluded.assinatura,
          conformes = excluded.conformes,
          nao_conformes = excluded.nao_conformes,
          observacoes = excluded.observacoes
      `;
      imported += 1;
    }

    if (rows.length < pageSize) {
      break;
    }
    offset += pageSize;
  }

  console.log(`Migração concluída: ${imported} registro(s) com data a partir de ${cutoff}.`);
}

main().catch((error) => {
  console.error("Migração não concluída:", error.message);
  process.exitCode = 1;
});
