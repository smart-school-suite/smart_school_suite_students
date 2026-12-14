// A fake of the parts of @ably/pubsub-device the app uses: records the
// options a client was created with, and lets a test drive the connection
// and deliver messages.

export class ErrorInfo extends Error {
  constructor(message, code, statusCode) {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
  }
}

export const clients = [];

export function createClient(options) {
  const connectionListeners = new Set();
  const channels = new Map();
  const client = {
    options,
    closed: false,
    calls: [],
    connection: {
      state: options.autoConnect === false ? "initialized" : "connecting",
      on(fn) { connectionListeners.add(fn); },
      off(fn) { connectionListeners.delete(fn); },
      connect() { client.calls.push("connect"); },
      close() { client.calls.push("connection.close"); },
      /** Test helper: move to a state and notify listeners. */
      emit(current, reason) {
        const previous = this.state;
        this.state = current;
        connectionListeners.forEach((fn) => fn({ previous, current, reason }));
      },
      listenerCount: () => connectionListeners.size,
    },
    channels: {
      get(name) {
        if (!channels.has(name)) {
          const listeners = new Set();
          channels.set(name, {
            name,
            subscribeCalls: 0,
            listeners,
            async subscribe(fn) { this.subscribeCalls += 1; listeners.add(fn); },
            unsubscribe(fn) { listeners.delete(fn); },
            /** Test helper: deliver a message. */
            deliver(message) { [...listeners].forEach((fn) => fn(message)); },
          });
        }
        return channels.get(name);
      },
      all: channels,
    },
    close() { client.closed = true; client.calls.push("close"); },
  };
  clients.push(client);
  return client;
}
