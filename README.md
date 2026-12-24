# Homelab start page

A page with links to everything in your homelab. You edit it in the page itself, and it works without the internet.

## Run it

You need Docker. On each machine:

1. Copy this folder to the machine.
2. Next to `compose.yml`, create a file called `.env` with the password that unlocks editing:

   ```
   ADMIN_PASSWORD=choose-something-long
   ```

3. Start it with `docker compose up -d --build`, and open `http://<the machine>:8420`.

Anyone who can open the page can see every link. Changing anything needs the password.

The links are in the Docker volume `data`. To update, copy the new version and run the same command again.

Behind a reverse proxy, pass on the `Host` and `X-Forwarded-Proto` headers.

## Several servers

Run it on each machine as above. Then open one of them, go to Settings, Servers, and add the others with their address and the API key from their own settings. They all find each other from there, and any of them works while others are off.

A server that joins takes over the list of the group. If it has links already, you are asked first.

The keys and links travel between the servers as they are. On a network you don't trust, use `https://` or Tailscale addresses.

## Develop

Once: `pnpm install`, `git config core.hooksPath .githooks`, `sh scripts/fetch-icons.sh` for the icons, and `pnpm run build`, because the server starts from the built page.

Then run `ADMIN_PASSWORD=development pnpm run dev:server` and `pnpm run dev` side by side.

`pnpm run check` runs the checks and `pnpm test` the server tests. `pnpm run build && pnpm run e2e` runs the browser tests; the first time, install the browser with `pnpm exec playwright install --only-shell chromium`.

## Credits

The icons are from [selfh.st](https://selfh.st/icons/), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
