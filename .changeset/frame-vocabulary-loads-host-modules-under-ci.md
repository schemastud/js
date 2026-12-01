---
"@schemastud/frame": patch
---

`frame-vocabulary` loads a host's source `--widgets` and `--readers` modules under CI. It reads the host's vite.config without its plugins and resolves tsconfig `paths`. laravel-vite-plugin refuses a dev server under CI, so `CI=true` no longer needs `LARAVEL_BYPASS_ENV_CHECK`. A plugin-supplied virtual module, loader or alias that tsconfig `paths` does not also name is outside the source-module contract: put a module that needs one behind a package specifier.
