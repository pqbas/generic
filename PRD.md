# PRD

Estado: plan por versiones hasta la v1.0, 19 de diciembre de 2026, con licencia MIT.

## Resumen

Generic es una plataforma de agentes de IA lista para producción que se administra desde su propio servidor MCP, en la que el desarrollador cambia prompts, herramientas y canales para obtener su propio agente sin construir el núcleo.

## Problema

Cada equipo que lanza un agente reescribe la misma infraestructura antes de llegar a lo que diferencia su producto, o termina en un SaaS cerrado que no puede modificar.

## Usuario objetivo

Generic es para desarrolladores de Python que quieren control total del código sin construir el núcleo, y sus perfiles principales son los siguientes:

- **Startup:** lanza un agente vertical y necesita llegar rápido a producción.
- **Freelance o consultora:** reutiliza la misma base para varios clientes.
- **Equipo interno:** construye un asistente con sus datos y sistemas.

## Objetivos y no objetivos

Generic busca ahorrar trabajo sin quitar control al desarrollador, con estos objetivos y no objetivos hasta la v1.0:

| Objetivos | No objetivos |
|---|---|
| Crear un agente nuevo editando solo configuración y MCP | Interfaz sin código |
| Agregar herramientas y canales sin tocar el núcleo | Hospedar agentes de terceros |
| Dejar listas las buenas prácticas de producción | Soportar todos los proveedores de LLM |
| Personalizar cada agente con su prompt y sus herramientas | Lógica propia por agente o flujos distintos de ReAct |
| Guardar el historial de cada conversación en PostgreSQL | Memoria de largo plazo, como resúmenes o datos del usuario, que se decidirá después de experimentar |

## Plan de versiones

Cada versión entrega algo que se puede probar por sí solo, empezando por la idea central, que es crear un agente sin tocar el núcleo, y dejando para el final el MCP de administración, que es lo más incierto y conviene construir sobre un núcleo estable, como se resume a continuación:

| Versión | Foco | Alcance | Se valida cuando |
|---|---|---|---|
| v0.1 | Núcleo | Agente ReAct en LangGraph, configuración con modelo y servidores MCP, prompt en un archivo, API HTTP con streaming, historial en PostgreSQL y un solo comando para levantarlo con uv | El agente de ventas registra un prospecto en HubSpot conversando por la API |
| v0.2 | Canales | Interfaz común de canales, página de web chat servida por Generic y WhatsApp vía Kapso | La misma conversación funciona por WhatsApp, web chat y la API |
| v0.3 | Producción | Langfuse para trazas y prompts versionados, límite de peticiones, imagen de contenedor y evaluaciones del agente de ventas | El agente usa la versión publicada de su prompt y aprueba sus evaluaciones |
| v1.0 | Administración | Servidor MCP propio, protegido con un token de API por desarrollador, y prompts personalizados por cliente | Un agente de código crea el agente de soporte solo desde el MCP de administración |

## Requisitos funcionales

Cada requisito se comprueba en la demo de la versión que lo introduce:

| ID | Requisito | Versión |
|---|---|---|
| RF1 | El comportamiento del agente se define en configuración, sin editar el núcleo | v0.1 |
| RF2 | Un servidor MCP se agrega declarándolo en la configuración | v0.1 |
| RF3 | El modelo y el proveedor se cambian en la configuración con `init_chat_model`, que también acepta una URL compatible con OpenAI para usar un gateway como LiteLLM | v0.1 |
| RF4 | El historial de cada conversación se guarda en PostgreSQL y el agente lo usa para responder | v0.1 |
| RF5 | Si una herramienta falla, el agente lo informa sin cortar la conversación | v0.1 |
| RF6 | Cada canal implementa una interfaz común y el núcleo no conoce el origen | v0.2 |
| RF7 | El mismo agente responde igual por API, web chat y WhatsApp | v0.2 |
| RF8 | Los prompts se versionan en Langfuse y el agente usa la versión publicada | v0.3 |
| RF9 | Desde el MCP de administración se crean agentes, se editan prompts y se agregan servidores MCP | v1.0 |
| RF10 | Cada cliente del desarrollador puede tener un prompt personalizado sobre el mismo agente | v1.0 |

## Requisitos no funcionales

Las buenas prácticas son la razón para elegir Generic, así que cada una entra en la primera versión que la necesita:

| Práctica | Requisito | Versión |
|---|---|---|
| Desarrollo | uv y un solo comando para levantar todo en local | v0.1 |
| Seguridad | Secretos fuera del código | v0.1 |
| Calidad | Pruebas del núcleo | v0.1 |
| Seguridad | Firma de los webhooks de WhatsApp validada | v0.2 |
| Calidad | Pruebas de cada canal | v0.2 |
| Observabilidad | Trazas de cada paso y de cada llamada a herramientas en Langfuse | v0.3 |
| Seguridad | Límite de peticiones | v0.3 |
| Despliegue | Imagen de contenedor | v0.3 |
| Calidad | Evaluaciones del agente de ventas | v0.3 |

## Métricas de éxito

La v1.0 se considera lograda cuando cumple estas métricas:

- **Tiempo hasta el primer agente:** menos de 30 minutos desde clonar el repositorio.
- **Cambios en el núcleo:** cero líneas para pasar del agente de ventas al de soporte.
- **Calidad:** el agente de ventas aprueba al menos el 90 % de sus evaluaciones.
