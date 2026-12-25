# Portolan

A page with links to everything in your homelab. You edit it in the page itself, and it works without the internet. It is named after the old sailors' charts that showed harbours and the routes between them.

## Run it

You need Docker. On each machine:

1. Copy this folder to the machine.
2. Start it with `docker compose up -d --build`, and open `http://<the machine>:8420`.
3. The page asks for a new password and for a code. `docker compose logs` shows the code.

Anyone who can open the page can see every link. Changing anything needs the password. Each server has its own, and you change it in Settings, Servers.

If you forget the password, run this in the same folder. The page then asks for a new one, with a new code from the log:

```sh
docker compose exec portolan node server/reset-password.ts
```

Behind a reverse proxy, pass on the `Host` and `X-Forwarded-Proto` headers.

## Update

Copy the new version into the same folder and run `docker compose up -d --build`. The links are in a Docker volume that is named after the folder, so a folder with another name starts empty.

### From the version called "start page"

Your links stay. Three things change:

- Add `--remove-orphans` this one time, because the old container still uses the port: `docker compose up -d --build --remove-orphans`. If you forgot it, run `docker compose down --remove-orphans` first, and then the usual command.
- `ADMIN_PASSWORD` is not used any more. Each server asks for a new password with a code from its log. You can delete `.env`.
- All servers now show the same background. If yours had different ones, the server you update last decides. The others lose theirs.

## Several servers

Run it on each machine as above. Then open one of them, go to Settings, Servers, and add the others with their address and the API key from their own settings. They all find each other from there, and any of them works while others are off.

A server that joins takes over the links and the background of the group. If it has links already, you are asked first.

The keys and links travel between the servers as they are. On a network you don't trust, use `https://` or Tailscale addresses.

## Back up and restore

A deletion reaches every server, so the other servers are not a backup. Run these commands in the folder with `compose.yml`.

**Back up**, while the server runs:

```sh
docker compose exec -T portolan node server/backup.ts > portolan-backup.db
```

One server is enough, because they all have the same links. The file holds everything on that server, also its keys and its password in a protected form, so keep it private.

**Restore**, on any server of the group:

```sh
docker compose stop
docker compose run --rm -T portolan node server/restore.ts < portolan-backup.db
docker compose up -d
```

What is in the backup comes back as it was, on all servers, also what was deleted or changed since. Links you added later stay. The servers, keys, passwords, themes and fonts are not touched.

If the restore says that the data on the server is damaged, move it away after `docker compose stop`, and then restore:

```sh
docker compose run --rm portolan mv /data/start-page.db /data/damaged.db
```

**On a new machine**, the same commands put everything in place, with the old password, theme and keys. The machine then is the server the backup was made on, so do this only when that server is gone. If other servers still run, you don't need a backup: start a new server and add it to them.

## Develop

Once: `pnpm install`, `git config core.hooksPath .githooks`, `sh scripts/fetch-icons.sh` for the icons, and `pnpm run build`, because the server starts from the built page.

Then run `pnpm run dev:server` and `pnpm run dev` side by side. The code for the first password is in the output of the server.

`pnpm run check` runs the checks and `pnpm test` the server tests. `pnpm run build && pnpm run e2e` runs the browser tests; the first time, install the browser with `pnpm exec playwright install --only-shell chromium`.

## Credits

The icons are from [selfh.st](https://selfh.st/icons/), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
