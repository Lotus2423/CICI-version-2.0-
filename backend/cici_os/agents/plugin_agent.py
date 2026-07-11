from __future__ import annotations

import importlib.util
import json
import logging
from pathlib import Path
from typing import Any

from .base import BaseAgent
from ..events import AgentResult, Event


class PluginAgent(BaseAgent):
    """Dynamic plugin loader and manager."""

    event_types = (
        "plugin.load",
        "plugin.unload",
        "plugin.list",
        "plugin.call",
        "plugin.manifest",
    )

    def __init__(self, plugins_dir: str = "plugins") -> None:
        super().__init__("plugin")
        self.plugins_dir = Path(plugins_dir)
        self.plugins_dir.mkdir(parents=True, exist_ok=True)
        self._plugins: dict[str, dict[str, Any]] = {}
        self._instances: dict[str, Any] = {}

    async def initialize(self) -> None:
        """Load all plugins on startup."""
        await self._discover_plugins()

    async def _discover_plugins(self) -> None:
        for plugin_path in self.plugins_dir.iterdir():
            if plugin_path.is_dir() and (plugin_path / "plugin.json").exists():
                await self._load_plugin(plugin_path.name)

    async def handle(self, event: Event) -> AgentResult:
        action = event.type.replace("plugin.", "")

        if action == "load":
            return await self._load_plugin(event.payload.get("name", ""))
        elif action == "unload":
            return await self._unload_plugin(event.payload.get("name", ""))
        elif action == "list":
            return self._list_plugins()
        elif action == "call":
            return await self._call_plugin(event)
        elif action == "manifest":
            return self._get_manifest(event.payload.get("name", ""))

        return AgentResult(False, f"Unknown plugin action: {action}")

    async def _load_plugin(self, name: str) -> AgentResult:
        if name in self._plugins:
            return AgentResult(False, f"Plugin '{name}' already loaded")

        plugin_path = self.plugins_dir / name
        if not plugin_path.exists():
            return AgentResult(False, f"Plugin directory not found: {name}")

        manifest_path = plugin_path / "plugin.json"
        if not manifest_path.exists():
            return AgentResult(False, f"Plugin manifest not found: {name}")

        try:
            manifest = json.loads(manifest_path.read_text())
            entry_point = manifest.get("entry_point", "main.py")
            module_path = plugin_path / entry_point

            # Load module
            spec = importlib.util.spec_from_file_location(f"plugin_{name}", module_path)
            if spec is None or spec.loader is None:
                return AgentResult(False, f"Cannot load plugin module: {name}")

            module = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(module)

            # Initialize plugin if it has init function
            if hasattr(module, "initialize"):
                if asyncio.iscoroutinefunction(module.initialize):
                    await module.initialize()
                else:
                    module.initialize()

            self._plugins[name] = {
                "manifest": manifest,
                "module": module,
                "path": plugin_path,
            }
            self._logger.info("Loaded plugin: %s v%s", name, manifest.get("version", "1.0"))
            return AgentResult(True, f"Plugin '{name}' loaded", data={"name": name, "manifest": manifest})

        except Exception as e:
            self._logger.exception("Failed to load plugin %s", name)
            return AgentResult(False, f"Plugin load failed: {e}")

    async def _unload_plugin(self, name: str) -> AgentResult:
        if name not in self._plugins:
            return AgentResult(False, f"Plugin '{name}' not loaded")

        plugin = self._plugins[name]
        if hasattr(plugin["module"], "shutdown"):
            try:
                if asyncio.iscoroutinefunction(plugin["module"].shutdown):
                    await plugin["module"].shutdown()
                else:
                    plugin["module"].shutdown()
            except Exception:
                pass

        del self._plugins[name]
        return AgentResult(True, f"Plugin '{name}' unloaded")

    def _list_plugins(self) -> AgentResult:
        plugins = [
            {
                "name": name,
                "version": info["manifest"].get("version", "1.0"),
                "description": info["manifest"].get("description", ""),
                "author": info["manifest"].get("author", ""),
                "enabled": True,
            }
            for name, info in self._plugins.items()
        ]
        return AgentResult(True, f"Loaded plugins: {len(plugins)}", data={"plugins": plugins})

    def _get_manifest(self, name: str) -> AgentResult:
        if name not in self._plugins:
            return AgentResult(False, f"Plugin '{name}' not loaded")

        return AgentResult(True, f"Manifest for {name}", data=self._plugins[name]["manifest"])

    async def _call_plugin(self, event: Event) -> AgentResult:
        name = str(event.payload.get("plugin", "")).strip()
        method = str(event.payload.get("method", "")).strip()
        args = event.payload.get("args", [])
        kwargs = event.payload.get("kwargs", {})

        if name not in self._plugins:
            return AgentResult(False, f"Plugin '{name}' not loaded")

        plugin = self._plugins[name]
        module = plugin["module"]

        if not hasattr(module, method):
            return AgentResult(False, f"Plugin '{name}' has no method '{method}'")

        try:
            func = getattr(module, method)
            if asyncio.iscoroutinefunction(func):
                result = await func(*args, **kwargs)
            else:
                result = func(*args, **kwargs)

            return AgentResult(True, f"Plugin method executed", data={"result": result})
        except Exception as e:
            return AgentResult(False, f"Plugin call failed: {e}")