# Checklist EdCarlos para Android

Projeto Android Studio que abre o checklist existente em uma WebView. A página continua usando o Supabase configurado no `index.html`; o aparelho precisa de acesso à internet para carregar a biblioteca Supabase e registrar os dados.

## Abrir e executar

1. Abra a pasta `painel-EdCarlos` no Android Studio usando **Open**.
2. Aguarde a sincronização do Gradle. O projeto usa JDK 17 e Android SDK 35.
3. Conecte um aparelho Android ou inicie um emulador e pressione **Run**.

O HTML carregado pelo app fica em `app/src/main/assets/index.html`. Se alterar a página original na raiz, copie a versão atualizada para esse arquivo antes de executar o app.
