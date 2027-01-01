import { FINAL_CLOSE_MESSAGES, PROTOCOL_VERSION, RECONNECT_BASE_MS, RECONNECT_MAX_MS } from "./constants.js";

// The /v1/stream/fe connection: opens the session and reconnects with growing, randomised delays.
export function createStreamClient({ url, robotId, onReady, onMessage, onDown, onClosed }) {
  let socket = null;
  let timer = null;
  let attempts = 0;
  let ready = false;
  let closed = false;

  const connect = () => {
    socket = new WebSocket(url);
    socket.onopen = () =>
      socket.send(JSON.stringify({ type: "session.start", protocol: PROTOCOL_VERSION, robot_id: robotId }));
    socket.onmessage = (event) => {
      if (closed) return;
      const message = JSON.parse(event.data);
      if (message.type !== "ready") return onMessage(message);
      ready = true;
      attempts = 0;
      onReady();
    };
    socket.onclose = (event) => {
      ready = false;
      if (closed) return;
      if (FINAL_CLOSE_MESSAGES[event.code]) {
        closed = true;
        onClosed(FINAL_CLOSE_MESSAGES[event.code]);
        return;
      }
      console.warn("stream closed, reconnecting", event.code);
      const delay = Math.min(RECONNECT_MAX_MS, RECONNECT_BASE_MS * 2 ** attempts++);
      timer = setTimeout(connect, delay * (0.5 + Math.random() / 2));
      onDown();
    };
  };

  connect();

  return {
    isReady: () => ready,
    // Returns false if there is no session to send on.
    send(message) {
      if (ready) socket.send(JSON.stringify(message));
      return ready;
    },
    close() {
      closed = true;
      ready = false;
      clearTimeout(timer);
      socket.close();
    },
  };
}
