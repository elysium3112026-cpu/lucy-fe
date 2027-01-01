import { FINAL_CLOSE_MESSAGES, PROTOCOL_VERSION, RECONNECT_BASE_MS, RECONNECT_MAX_MS, UNAUTHORIZED_CLOSE } from "./constants.js";

// The /v1/stream/fe connection: opens the session and reconnects with growing, randomised delays.
// getToken(rejected) gives the access token for each connection; `rejected` is one the server refused.
export function createStreamClient({ url, robotId, getToken, onReady, onMessage, onDown, onClosed }) {
  let socket = null;
  let timer = null;
  let attempts = 0;
  let ready = false;
  let closed = false;
  let rejected = null;

  const reconnect = () => {
    const delay = Math.min(RECONNECT_MAX_MS, RECONNECT_BASE_MS * 2 ** attempts++);
    timer = setTimeout(connect, delay * (0.5 + Math.random() / 2));
    onDown();
  };

  const connect = async () => {
    let token;
    try {
      token = await getToken(rejected);
    } catch (error) {
      // If the user is signed out, the login screen replaces the call and closes this client.
      console.warn("no access token for the stream", error);
      if (!closed) reconnect();
      return;
    }
    if (closed) return;
    socket = new WebSocket(url);
    socket.onopen = () =>
      socket.send(JSON.stringify({ type: "session.start", protocol: PROTOCOL_VERSION, robot_id: robotId, token }));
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
      if (event.code === UNAUTHORIZED_CLOSE) rejected = token;
      console.warn("stream closed, reconnecting", event.code);
      reconnect();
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
      socket?.close();
    },
  };
}
