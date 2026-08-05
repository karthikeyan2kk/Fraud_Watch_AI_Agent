"""API-layer in-memory session store."""

from __future__ import annotations

from dataclasses import dataclass
import os
import uuid

from agent import Agent, AnthropicLLM, Environment, ExecutionSandbox, Memory, OpenAILLM, Tools

DEFAULT_OPENAI_MODEL = "gpt-4o"
DEFAULT_ANTHROPIC_MODEL = "claude-haiku-4-5"
DEFAULT_TEMPERATURE = 0.0


def _default_provider() -> str:
    """Pick a default provider from LLM_PROVIDER, falling back to key presence."""

    configured = os.environ.get("LLM_PROVIDER")
    if configured:
        return configured.strip().lower()
    if os.environ.get("CLAUDE_API_KEY"):
        return "anthropic"
    return "openai"


def _default_model_for(provider: str) -> str:
    """Return the default model name for one provider."""

    if provider == "anthropic":
        return DEFAULT_ANTHROPIC_MODEL
    return DEFAULT_OPENAI_MODEL


DEFAULT_PROVIDER = _default_provider()
DEFAULT_MODEL = _default_model_for(DEFAULT_PROVIDER)


@dataclass
class AgentSession:
    """One live API session backed by a reusable agent instance."""

    id: str
    agent: Agent


class InMemoryAgentSessionStore:
    """Store live agent sessions in memory for one API process."""

    def __init__(self) -> None:
        self._sessions: dict[str, AgentSession] = {}

    def create(
        self,
        *,
        model: str | None = None,
        temperature: float = DEFAULT_TEMPERATURE,
        provider: str | None = None,
    ) -> str:
        """Create one live agent session and return its ID."""

        resolved_provider = (provider or DEFAULT_PROVIDER).strip().lower()
        resolved_model = model or _default_model_for(resolved_provider)

        if resolved_provider == "anthropic":
            llm = AnthropicLLM(model=resolved_model, temperature=temperature)
        else:
            llm = OpenAILLM(model=resolved_model, temperature=temperature)

        session_id = uuid.uuid4().hex[:12]
        agent = Agent(
            llm=llm,
            memory=Memory(),
            environment=Environment(inputs={}, sandbox=ExecutionSandbox()),
            tools=Tools(),
        )
        self._sessions[session_id] = AgentSession(id=session_id, agent=agent)
        return session_id

    def get(self, session_id: str) -> AgentSession:
        """Retrieve one live session by ID."""

        if session_id not in self._sessions:
            raise KeyError(session_id)

        return self._sessions[session_id]

    def delete(self, session_id: str) -> None:
        """Delete one session if it exists."""

        self._sessions.pop(session_id, None)
