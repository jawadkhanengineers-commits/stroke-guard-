/**
 * WebSocket Service
 * ─────────────────
 * Manages the real-time bidirectional connection to the FastAPI backend.
 * Handles vitals streaming, risk assessment reception, and alert handling.
 */

class WebSocketService {
  constructor(url = null) {
    this.url = url || `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/ws`;
    this.ws = null;
    this.listeners = new Map();
    this._reconnectAttempts = 0;
    this._maxReconnectAttempts = 10;
    this._reconnectDelay = 2000;
    this._shouldReconnect = true;
  }

  /**
   * Connect to the WebSocket server
   */
  connect() {
    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(this.url);

        this.ws.onopen = () => {
          console.log("✅ WebSocket connected to", this.url);
          this._reconnectAttempts = 0;
          this._emit("connectionChange", { connected: true });
          resolve(this.ws);
        };

        this.ws.onmessage = (event) => {
          try {
            const message = JSON.parse(event.data);
            this._emit(message.type, message.payload || message);
            this._emit("message", message);
          } catch (err) {
            console.error("Failed to parse WS message:", err);
          }
        };

        this.ws.onclose = (event) => {
          console.log("WebSocket closed:", event.code, event.reason);
          this._emit("connectionChange", { connected: false });
          if (this._shouldReconnect) {
            this._attemptReconnect();
          }
        };

        this.ws.onerror = (error) => {
          console.error("WebSocket error:", error);
          this._emit("error", error);
          reject(error);
        };
      } catch (err) {
        reject(err);
      }
    });
  }

  /**
   * Send a structured message to the backend
   */
  send(type, payload) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({
          type,
          payload,
          timestamp: new Date().toISOString(),
        })
      );
    }
  }

  /**
   * Send vital signs data to the backend
   */
  sendVitals(vitals) {
    this.send("vitals_update", vitals);
  }

  /**
   * Send user location for emergency dispatch
   */
  sendLocation(location) {
    this.send("location_update", location);
  }

  /**
   * Acknowledge an alert to cancel escalation
   */
  acknowledgeAlert(alertId) {
    this.send("alert_acknowledge", { alert_id: alertId });
  }

  /**
   * Update user profile
   */
  updateProfile(profile) {
    this.send("update_profile", profile);
  }

  /**
   * Force an immediate inference cycle
   */
  forceInference() {
    this.send("force_inference", {});
  }

  /**
   * Disconnect and stop reconnection attempts
   */
  disconnect() {
    this._shouldReconnect = false;
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this._emit("connectionChange", { connected: false });
  }

  get isConnected() {
    return this.ws && this.ws.readyState === WebSocket.OPEN;
  }

  /**
   * Reconnect with exponential backoff
   */
  _attemptReconnect() {
    if (this._reconnectAttempts >= this._maxReconnectAttempts) {
      console.error("Max reconnection attempts reached");
      this._emit("reconnectFailed", {});
      return;
    }

    const delay =
      this._reconnectDelay * Math.pow(1.5, this._reconnectAttempts);
    this._reconnectAttempts++;

    console.log(
      `Reconnecting in ${Math.round(delay)}ms (attempt ${this._reconnectAttempts})`
    );

    setTimeout(() => {
      this.connect().catch(() => {});
    }, delay);
  }

  // ── Event Emitter ──

  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event).push(callback);
    return () => this.off(event, callback);
  }

  off(event, callback) {
    const cbs = this.listeners.get(event);
    if (cbs) {
      this.listeners.set(event, cbs.filter((cb) => cb !== callback));
    }
  }

  _emit(event, data) {
    const cbs = this.listeners.get(event) || [];
    cbs.forEach((cb) => cb(data));
  }
}

const wsService = new WebSocketService();
export default wsService;
export { WebSocketService };
