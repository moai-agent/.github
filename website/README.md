# moai-agent.com

Source for the published static website.

```sh
bun install --frozen-lockfile
bun run dev
```

Build the static site with `bun run build`. The output is written to `out/`.
Changes to `website/` on `main` deploy through the repository's
`.github/workflows/deploy.yml`. The custom domain is configured in the
repository's GitHub Pages settings.
