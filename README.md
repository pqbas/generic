# Generic

A domain-free AI agent you can turn into almost any agent product by swapping
parts, not rewriting the core.

Most AI agent startups (sales agents, support bots, booking assistants) share
the same engine. What changes is the prompt, the tools and the channel. Generic
is that engine, built so each of those pieces can be replaced or extended on its
own.

## What you can swap

- **Prompt and behavior:** the system prompt and agent settings live in
  configuration, not in code.
- **Capabilities via MCP:** new tools come from MCP servers declared in the
  config. Adding a capability never touches the core.
- **Channels:** the core doesn't know who is talking to it. The HTTP API, a web
  chat and WhatsApp (through [Kapso](https://kapso.ai)) are separate
  implementations of the same interface.
- **Model:** the LLM provider is chosen in the config. Claude by default.

## One core, many products

The same agent becomes a different product depending on its config.

- **Sales agent:** a sales prompt, a CRM MCP server and WhatsApp.
- **Support agent:** a support prompt, a knowledge base MCP server and web chat.
- **Booking assistant:** a booking prompt, a calendar MCP server and the API.

## Stack

- Python and LangGraph
- MCP for tools
- Kapso for WhatsApp
- uv for the environment

## Project layout

```
pyproject.toml
agents/
└── sales/              # an agent defined only by config: settings, prompt, MCP servers
app/
├── shared/             # domain errors and the interfaces every feature shares
├── db/                 # PostgreSQL engine and the LangGraph checkpointer that stores history
├── agent/              # the core: ReAct graph, init_chat_model, MCP tool loading
├── channels/           # the common channel interface the core talks through
└── features/
    └── conversations/  # send a message (streamed), read a conversation's history
tests/
├── unit/               # services and the core against fakes, no database
└── integration/        # real PostgreSQL and the HTTP API
```
