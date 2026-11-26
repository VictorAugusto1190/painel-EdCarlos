# Checklist EdCarlos para Android e Vercel

O app Android continua carregando o checklist localmente, mas os registros são enviados para uma API na Vercel. A API grava no PostgreSQL do Neon; a senha do banco fica somente nas variáveis de ambiente da Vercel, nunca no HTML nem no APK.

## Configuração da Vercel e do Neon

1. Crie um banco PostgreSQL Neon pela integração Neon no Marketplace da Vercel.
2. Na Vercel, importe ou faça o deploy desta pasta como projeto. A raiz do projeto deve ser `painel-EdCarlos`.
3. Configure `DATABASE_URL` nas variáveis de ambiente da Vercel com a connection string fornecida pelo Neon.
4. Configure também:
   - `APP_ORIGIN`: origem pública do site, por exemplo `https://painel-edcarlos.vercel.app` (sem barra no final).
   - `CRON_SECRET`: uma senha longa e aleatória para proteger a rotina agendada.
5. No SQL Editor do Neon, execute `neon/schema.sql`.
6. Faça um deploy de produção. A Vercel servirá o `index.html` e as funções em `api/`.

O arquivo `vercel.json` agenda a limpeza diariamente às 03:00 UTC. Ela remove registros cuja data seja anterior a 15 dias atrás. As observações e as tarefas do dia são apagadas junto com o registro.

## Configurar o app Android

Depois que a Vercel fornecer o domínio definitivo, substitua `https://SEU-PROJETO.vercel.app` em `index.html` e em `app/src/main/assets/index.html` pelo domínio real. O site hospedado usa automaticamente sua própria origem; essa URL configurada é para o app Android. Depois, abra o projeto no Android Studio e gere/instale novamente o app.

O Android precisa de internet para registrar os dados.

## Migrar registros do Supabase

A migração copia para o Neon somente os registros dentro da janela de retenção de 15 dias. O projeto Supabase precisa estar ativo para permitir a exportação.

1. Copie `.env.example` para `.env`.
2. Preencha `DATABASE_URL`, `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` no `.env`. Obtenha a chave de serviço no painel do Supabase; não a coloque no HTML, no APK ou em arquivos versionados.
3. No terminal, na raiz do projeto, execute:

   ```powershell
   npm install
   node --env-file=.env scripts/migrate-supabase-to-neon.js
   ```

O script é repetível: registros com a mesma data no Neon serão atualizados com os dados do Supabase. Confira os registros no Neon antes de desativar o projeto Supabase.

## Abrir e executar no Android Studio

1. Abra a pasta `painel-EdCarlos` no Android Studio usando **Open**.
2. Aguarde a sincronização do Gradle. O projeto usa JDK 17 e Android SDK 35.
3. Conecte um aparelho Android ou inicie um emulador e pressione **Run**.

O HTML carregado pelo app fica em `app/src/main/assets/index.html`. Ao editar a página original na raiz, mantenha essa cópia sincronizada.
