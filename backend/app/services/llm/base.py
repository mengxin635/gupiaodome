from abc import ABC, abstractmethod
from typing import AsyncIterator


class BaseLLMProvider(ABC):
    provider_name: str = "unknown"

    @abstractmethod
    async def chat_stream(self, messages: list[dict], **kwargs) -> AsyncIterator[str]:
        ...

    @abstractmethod
    async def chat_structured(self, messages: list[dict], output_schema: dict | None = None) -> dict:
        ...
