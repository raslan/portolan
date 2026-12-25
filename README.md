# Portolan

A start page for your homelab. It shows links to the things you run, and nothing else. You add and edit the links in the page itself, so there are no config files.

If you have more than one server, you can run a copy on each. They keep each other in sync, so when one is down you open another.

![Links in four groups, each with its icon and name](docs/screenshot.png)

Some things worth knowing:

- Icons come from [selfh.st](https://selfh.st/icons/), or you upload your own. They are part of the image, so the page also works when the internet is down.
- A link can have more than one address, for example one for your LAN and one for Tailscale. You switch between them at the top of the page.
- There are 16 themes, all dark, and a few fonts. You can set a background picture.
- Anyone who can open the page can see every link. Changing anything needs a password.

The name comes from the charts that sailors used in the Middle Ages, which showed harbours and the routes between them.

## Install

You need Docker. The image runs on Intel, AMD and 64-bit ARM machines, such as a Raspberry Pi.

Make a folder and save this in it as `compose.yml`:

```yaml
name: portolan

services:
  portolan:
    image: ghcr.io/raslan/portolan:latest
    restart: unless-stopped
    ports:
      - "8420:8420"
    volumes:
      - data:/data

volumes:
  data:
```

Then:

1. Run `docker compose up -d` in that folder.
2. Open `http://<your server>:8420`. The page asks for a new password and a code.
3. Run `docker compose logs` to see the code.

If you use a reverse proxy, make sure it passes on the `Host` and `X-Forwarded-Proto` headers.

## Update

```sh
docker compose pull
docker compose up -d
```

`latest` is the newest release. You can also pin a version, such as `1.0.0` or `1.0`. `nightly` is built on every change to the `develop` branch, and it can be broken.

## More than one server

Install it on each machine. Then open one of them, go to Settings, Servers, and add the others. For each one you need its address and its API key, which is on the same page in its own settings.

A server that joins takes over the links and the background of the others. If it already has links, you are asked first.

Theme, font and password are separate on each server.

The servers send each other links and API keys. On a network you don't trust, use `https://` or Tailscale addresses.

## Forgotten password

```sh
docker compose exec portolan node server/reset-password.ts
```

Your links stay. The page asks for a new password, with a new code from `docker compose logs`.

## Backup

When you delete a link, it is deleted on all your servers, so they are not a backup of each other. To make one:

```sh
docker compose exec -T portolan node server/backup.ts > portolan-backup.db
```

The server keeps running while you do this. If you have several servers, a backup of one is enough. The file contains your API keys, so keep it somewhere private.

To restore it:

```sh
docker compose stop
docker compose run --rm -T portolan node server/restore.ts < portolan-backup.db
docker compose up -d
```

Everything in the backup comes back the way it was, on all your servers. Links you added later stay. Passwords, API keys, themes and fonts don't change.

On a new machine the same commands restore everything, including the password and the API keys. That machine then takes the place of the server you made the backup on, so only do this if that server is gone. If your other servers still work, you don't need the backup. Install a new one and add it to them.

If it says the data on the server is damaged, move the old data away and restore again:

```sh
docker compose run --rm portolan mv /data/portolan.db /data/damaged.db
```

## Development

You need Node 24, pnpm and Docker. Run this once:

```sh
pnpm install
git config core.hooksPath .githooks
sh scripts/fetch-icons.sh
pnpm run build
```

Then run `pnpm run dev:server` and `pnpm run dev` side by side. The code for the first password is in the output of the server.

- `pnpm run check` runs the linters and type checks.
- `pnpm test` runs the server tests.
- `pnpm run build && pnpm run e2e` runs the browser tests. The first time, run `pnpm exec playwright install --only-shell chromium`.
- `docker build -t ghcr.io/raslan/portolan .` builds the image, and `docker compose up -d` then uses it.

Work goes to `develop`. Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/), because the version number and the changelog are made from them. After `develop` is merged into `main`, a pull request with the next version opens by itself. Merging that one publishes the release.

## License

[MIT](LICENSE). The icons are from [selfh.st](https://selfh.st/icons/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
