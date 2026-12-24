import { Agent, createServer, get, type Server } from "node:http";
import type { AddressInfo, Socket } from "node:net";
import { connect } from "node:net";
import { once } from "node:events";
import { afterEach, expect, test, vi } from "vitest";
import { stopServer } from "./shutdown.ts";

const servers: Server[] = [];
const sockets: Socket[] = [];

afterEach(() => {
  for (const socket of sockets) socket.destroy();
  for (const server of servers) server.close();
  sockets.length = 0;
  servers.length = 0;
  vi.useRealTimers();
});

async function startServer(): Promise<{ server: Server; port: number }> {
  const server = createServer((_request, response) => response.end("ok"));
  servers.push(server);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return { server, port: (server.address() as AddressInfo).port };
}

test("a stuck request and an idle keep-alive connection do not hold up stopping", async () => {
  const { server, port } = await startServer();

  // A request that finishes, so its keep-alive connection sits idle in the pool.
  const agent = new Agent({ keepAlive: true });
  await new Promise<void>((resolve) => {
    get({ host: "127.0.0.1", port, path: "/", agent }, (response) => {
      response.resume();
      response.on("end", resolve);
    });
  });

  // A request that never finishes: its headers stop short.
  const stuck = connect(port, "127.0.0.1");
  sockets.push(stuck);
  await once(stuck, "connect");
  stuck.write("GET / HTTP/1.1\r\nHost: test\r\n");

  const afterClose = vi.fn();
  const started = Date.now();
  const code = await new Promise<number>((resolve) => {
    stopServer(server, afterClose, resolve);
  });

  expect(code).toBe(0);
  expect(afterClose).toHaveBeenCalledOnce();
  expect(Date.now() - started).toBeLessThan(1000);
  agent.destroy();
});

test("exits with an error if the server does not close in time", async () => {
  vi.useFakeTimers();
  const neverCloses = { close: () => {}, closeAllConnections: () => {} };
  const exit = vi.fn();
  stopServer(neverCloses, () => {}, exit, 2000);
  expect(exit).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(2000);
  expect(exit).toHaveBeenCalledWith(1);
});
