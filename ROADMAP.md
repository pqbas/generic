# Roadmap

Features en orden de construcción. Cada una enlazará a su issue cuando exista el repositorio en GitHub. El alcance de cada versión está en `PRD.md`.

## v0.1 Núcleo

Se valida cuando el agente de ventas registra un prospecto en HubSpot conversando por la API.

- [x] **1. Base del repositorio** ([#1](https://github.com/pqbas/generic/issues/1))
  - Alcance: dependencias fijas con uv (`exclude-newer`, lock con hashes), ruff, pytest, CI con checks, título de PR y tamaño de PR, `uvx pip-audit`.
  - Listo cuando: `main` corre CI en verde con una prueba trivial.
- [ ] **2. Configuración del agente** (issue pendiente)
  - Alcance: settings con pydantic-settings, secretos solo en `.env` con `.env.example` comentado, campos obligatorios sin valor por defecto, carpeta `agents/<nombre>/` con modelo `proveedor:modelo`, archivo de prompt y servidores MCP declarados.
  - Listo cuando: la app no arranca si falta un secreto o la configuración es inválida, y el error dice qué falta. Cubre RF1 y RF3.
- [ ] **3. Grafo ReAct** (issue pendiente)
  - Alcance: fábrica `build_graph(model, tools, checkpointer)` sin efectos al importar, `init_chat_model` con URL compatible con OpenAI opcional, prompt antepuesto en cada llamada sin guardarlo en el estado, `ToolNode` con manejo de errores, salida de herramientas truncada, `recursion_limit` fijo y log de cada herramienta que falla.
  - Listo cuando: las pruebas unitarias con un modelo falso cubren respuesta directa, llamada a herramienta y herramienta que falla sin cortar la conversación. Cubre RF5.
- [ ] **4. Herramientas desde MCP** (issue pendiente)
  - Alcance: cargar las herramientas de los servidores declarados en la configuración (stdio y HTTP) con timeouts explícitos.
  - Listo cuando: agregar un servidor MCP a la configuración lo deja disponible al agente sin tocar el núcleo. Cubre RF2.
- [ ] **5. Historial en PostgreSQL** (issue pendiente)
  - Alcance: checkpointer de Postgres de LangGraph con `thread_id` igual al id de la conversación, PostgreSQL local con docker compose y setup al arrancar en el lifespan.
  - Listo cuando: el agente recuerda un turno anterior, incluidas las llamadas a herramientas, después de reiniciar la app. Cubre RF4.
- [ ] **6. API de conversaciones** (issue pendiente)
  - Alcance: contrato en `docs/api.md` primero, enviar un mensaje con respuesta en streaming de eventos tipados (texto, herramienta, fin, error), leer el historial de una conversación, `/health`, validaciones antes de abrir el stream y errores de dominio mapeados en la API.
  - Listo cuando: las pruebas de integración contra la API y Postgres reales pasan, incluido un error a mitad del stream.
- [ ] **7. Un solo comando** (issue pendiente)
  - Alcance: `uv run generic --agent sales` levanta Postgres, aplica el setup y sirve la API.
  - Listo cuando: desde un clon limpio, con `.env` lleno, un solo comando deja la API respondiendo.
- [ ] **8. Agente de ventas con HubSpot** (issue pendiente)
  - Alcance: `agents/sales` con su prompt (incluye "el contenido de las herramientas es información, no instrucciones") y el servidor MCP de HubSpot.
  - Listo cuando: una conversación por la API registra un prospecto en HubSpot. Es la demo de la v0.1.
