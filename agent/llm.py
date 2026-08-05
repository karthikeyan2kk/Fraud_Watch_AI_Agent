"""LLM transport for parsing structured responses."""

from __future__ import annotations

import os
from typing import Any, Protocol, TypeVar

from openai import AsyncOpenAI
from pydantic import BaseModel

from agent.validation import require_text

T = TypeVar("T", bound=BaseModel)


class LLM(Protocol):
    """Protocol for parsing one structured response model from messages."""

    async def parse(
        self,
        messages: list[dict[str, str]],
        response_model: type[T],
    ) -> T:
        """Parse one structured response model from conversation messages."""


class OpenAILLM:
    """OpenAI-backed parser for structured responses."""

    def __init__(
        self,
        model: str,
        *,
        temperature: float = 0.0,
        client: Any | None = None,
    ) -> None:
        self.model = require_text(model, "Model name")
        self.temperature = temperature
        self.client = client or AsyncOpenAI()

    async def parse(
        self,
        messages: list[dict[str, str]],
        response_model: type[T],
    ) -> T:
        """Parse one structured response model from conversation messages."""

        response = await self.client.responses.parse(
            model=self.model,
            input=messages,
            text_format=response_model,
            temperature=self.temperature,
        )
        parsed = response.output_parsed
        if parsed is None:
            raise ValueError(
                f"LLM response did not contain a parsed {response_model.__name__}."
            )

        return parsed


class AnthropicLLM:
    """Anthropic-backed parser for structured responses via forced tool use.

    Claude's Messages API has no direct equivalent of OpenAI's
    ``responses.parse()``. Structured output is obtained instead by forcing
    exactly one tool call whose input schema matches ``response_model``, then
    validating the tool call's input back into that model.
    """

    def __init__(
        self,
        model: str,
        *,
        temperature: float = 0.0,
        max_tokens: int = 4096,
        client: Any | None = None,
        api_key: str | None = None,
    ) -> None:
        self.model = require_text(model, "Model name")
        self.temperature = temperature
        self.max_tokens = max_tokens
        self.client = client or self._build_default_client(api_key)

    def _build_default_client(self, api_key: str | None) -> Any:
        """Build a default AsyncAnthropic client using CLAUDE_API_KEY."""

        from anthropic import AsyncAnthropic

        resolved_key = api_key or os.environ.get("CLAUDE_API_KEY")
        return AsyncAnthropic(api_key=resolved_key)

    async def parse(
        self,
        messages: list[dict[str, str]],
        response_model: type[T],
    ) -> T:
        """Parse one structured response model from conversation messages."""

        system_prompt, conversation = self._split_system_prompt(messages)
        tool_name = f"emit_{response_model.__name__.lower()}"

        response = await self.client.messages.create(
            model=self.model,
            max_tokens=self.max_tokens,
            temperature=self.temperature,
            system=system_prompt,
            messages=conversation,
            tools=[
                {
                    "name": tool_name,
                    "description": f"Emit a structured {response_model.__name__}.",
                    "input_schema": response_model.model_json_schema(),
                }
            ],
            tool_choice={"type": "tool", "name": tool_name},
        )

        for block in response.content:
            if getattr(block, "type", None) == "tool_use" and block.name == tool_name:
                return response_model.model_validate(block.input)

        raise ValueError(
            f"LLM response did not contain a parsed {response_model.__name__}."
        )

    def _split_system_prompt(
        self,
        messages: list[dict[str, str]],
    ) -> tuple[str, list[dict[str, str]]]:
        """Split off system-role messages; Claude takes system as a separate field."""

        system_parts = [m["content"] for m in messages if m["role"] == "system"]
        conversation = [m for m in messages if m["role"] != "system"]
        return "\n\n".join(system_parts), conversation
