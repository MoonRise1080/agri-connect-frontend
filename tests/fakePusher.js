/**
 * A small stand-in for pusher-js used by the Vitest suite (FE-4).
 * laravel-echo (the real library) runs against this client, so the tests exercise the real
 * Echo channels, whispers and connection-status plumbing without any network.
 */

export const instances = [];

export function resetPusher() {
  instances.length = 0;
}

class FakeConnection {
  constructor() {
    this.state = "connecting";
    this.socket_id = "1234.5678";
    this.listeners = new Map();
  }

  bind(event, listener) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event).add(listener);
  }

  unbind(event, listener) {
    this.listeners.get(event)?.delete(listener);
  }

  emit(event, payload) {
    [...(this.listeners.get(event) ?? [])].forEach((listener) => listener(payload));
  }

  setState(next) {
    const previous = this.state;
    this.state = next;
    this.emit("state_change", { previous, current: next });
    if (next === "connected") this.emit("connected", {});
    if (next === "disconnected") this.emit("disconnected", {});
  }
}

class FakeSubscription {
  constructor(pusher, name) {
    this.pusher = pusher;
    this.name = name;
    this.subscribed = true;
    this.listeners = new Map();
  }

  bind(event, listener) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event).add(listener);
    return this;
  }

  unbind(event, listener) {
    const set = this.listeners.get(event);
    if (!set) return this;
    if (listener) set.delete(listener);
    else this.listeners.delete(event);
    return this;
  }

  emit(event, data) {
    [...(this.listeners.get(event) ?? [])].forEach((listener) => listener(data));
  }

  // Client events (whispers) are not echoed back to the sender by Pusher; record them instead.
  trigger(event, data) {
    this.pusher.clientEvents.push({ channel: this.name, event, data });
  }
}

export default class FakePusher {
  constructor(key, options = {}) {
    this.key = key;
    this.options = options;
    this.connection = new FakeConnection();
    this.subscriptions = new Map();
    this.clientEvents = [];
    this.channels = { channels: {} };
    this.disconnected = false;
    instances.push(this);
  }

  subscribe(name) {
    if (!this.subscriptions.has(name)) {
      const subscription = new FakeSubscription(this, name);
      this.subscriptions.set(name, subscription);
      this.channels.channels[name] = subscription;
    }
    return this.subscriptions.get(name);
  }

  unsubscribe(name) {
    this.subscriptions.delete(name);
    delete this.channels.channels[name];
  }

  disconnect() {
    this.disconnected = true;
    this.connection.setState("disconnected");
  }

  // Test helpers

  setState(state) {
    this.connection.setState(state);
  }

  subscription(channelName) {
    const name = channelName.startsWith("private-") ? channelName : `private-${channelName}`;
    return this.subscriptions.get(name) ?? null;
  }

  /** Deliver a server event to listeners on a private channel. */
  emit(channelName, event, data) {
    const subscription = this.subscription(channelName);
    if (!subscription) throw new Error(`No subscription for ${channelName}`);
    subscription.emit(event, data);
  }

  /** Deliver a client whisper (`client-{whisperName}`) to listeners on a private channel. */
  emitWhisper(channelName, whisperName, data) {
    const subscription = this.subscription(channelName);
    if (!subscription) throw new Error(`No subscription for ${channelName}`);
    subscription.emit(`client-${whisperName}`, data);
  }

  /** Client whispers this client sent on a channel. */
  whispers(channelName) {
    const name = channelName.startsWith("private-") ? channelName : `private-${channelName}`;
    return this.clientEvents.filter((event) => event.channel === name);
  }
}
