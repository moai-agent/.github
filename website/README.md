# moai-agent.com

Source for the published static website.

The site presents Ahu as a personal learning project in closed beta. See
[product guidance](PRODUCT.md) and [website design](DESIGN.md) for the framing.

```sh
bun install --frozen-lockfile
bun run dev
```

Build the static site with `bun run build`. The output is written to `out/`.
Changes to `website/` on `main` deploy through the repository's
`.github/workflows/deploy.yml`. The custom domain is configured in the
repository's GitHub Pages settings.
