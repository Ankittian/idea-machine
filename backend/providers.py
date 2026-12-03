"""Pluggable AI providers. Add a new one by subclassing Provider."""
import httpx


class Provider:
    def __init__(self, api_key: str, model: str, base_url: str):
        self.api_key, self.model, self.base_url = api_key, model, base_url.rstrip("/")

    async def complete(self, system: str, user: str) -> str:
        raise NotImplementedError


class OpenAICompatible(Provider):
    # Flipped off for the rest of the process if the provider rejects JSON mode.
    json_mode = True

    async def complete(self, system, user):
        body = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
            "temperature": 0.9,
        }
        async with httpx.AsyncClient(timeout=120) as c:
            if OpenAICompatible.json_mode:
                r = await c.post(
                    f"{self.base_url}/chat/completions",
                    headers={"Authorization": f"Bearer {self.api_key}"},
                    json={**body, "response_format": {"type": "json_object"}},
                )
                # Some OpenAI-compatible servers don't support JSON mode: retry without it.
                if r.status_code == 400 and "response_format" in r.text:
                    OpenAICompatible.json_mode = False
                else:
                    r.raise_for_status()
                    return r.json()["choices"][0]["message"]["content"]
            r = await c.post(
                f"{self.base_url}/chat/completions",
                headers={"Authorization": f"Bearer {self.api_key}"},
                json=body,
            )
            r.raise_for_status()
            return r.json()["choices"][0]["message"]["content"]


class Anthropic(Provider):
    async def complete(self, system, user):
        async with httpx.AsyncClient(timeout=120) as c:
            r = await c.post(
                f"{self.base_url}/v1/messages",
                headers={"x-api-key": self.api_key, "anthropic-version": "2023-06-01"},
                json={
                    "model": self.model,
                    "max_tokens": 4000,
                    "system": system,
                    "messages": [{"role": "user", "content": user}],
                },
            )
            r.raise_for_status()
            return "".join(b.get("text", "") for b in r.json()["content"])


def make_provider(name: str, api_key: str, model: str, base_url: str) -> Provider:
    if name == "anthropic":
        return Anthropic(api_key, model, base_url or "https://api.anthropic.com")
    if name == "openai":
        return OpenAICompatible(api_key, model, base_url or "https://api.openai.com/v1")
    raise ValueError(f"Unknown PROVIDER '{name}' (use 'openai' or 'anthropic')")
