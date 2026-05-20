import json
from typing import AsyncIterator

from anthropic import AsyncAnthropic

from app.services.llm.base import BaseLLMProvider


class AnthropicProvider(BaseLLMProvider):
    provider_name = "anthropic"

    def __init__(self, api_key: str, model: str = "claude-sonnet-4-20250514"):
        self.client = AsyncAnthropic(api_key=api_key)
        self.model = model

    def _extract_system(self, messages: list[dict]) -> str:
        system_parts = []
        for m in messages:
            if m.get("role") == "system":
                system_parts.append(m["content"])
        return "\n".join(system_parts)

    def _convert_messages(self, messages: list[dict]) -> list[dict]:
        return [m for m in messages if m.get("role") != "system"]

    async def chat_stream(self, messages: list[dict], **kwargs) -> AsyncIterator[str]:
        system = self._extract_system(messages)
        converted = self._convert_messages(messages)

        async with self.client.messages.stream(
            model=self.model,
            max_tokens=kwargs.get("max_tokens", 4096),
            system=system or None,
            messages=converted,
        ) as stream:
            async for text in stream.text_stream:
                yield text

    async def chat_structured(self, messages: list[dict], output_schema: dict | None = None) -> dict:
        system = self._extract_system(messages)
        if output_schema:
            system = (system or "") + "\n\nOutput as JSON matching this schema:\n" + json.dumps(output_schema, ensure_ascii=False)
        converted = self._convert_messages(messages)

        response = await self.client.messages.create(
            model=self.model,
            max_tokens=4096,
            system=system or None,
            messages=converted,
        )

        text = response.content[0].text if response.content else "{}"
        try:
            return json.loads(text)
        except json.JSONDecodeError:
            start = text.find("{")
            end = text.rfind("}") + 1
            if start != -1 and end > start:
                return json.loads(text[start:end])
            return {"error": "Failed to parse JSON", "raw": text}
