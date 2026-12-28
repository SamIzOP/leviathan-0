/** A real protocol client over WebSocket with simulated latency and loss, shared by
 * the movement bots (bots.ts) and the combat stress run (combat-stress.ts). */
import { WebSocket } from 'ws';
import {
  CONFIG,
  decodeServer,
  encode,
  getLevel,
  levelWorld,
  makeEntity,
  reconcile,
  stepPlayer,
  type ClientMessage,
  type Entity,
  type Input,
  type RoomView,
  type ServerMessage,
  type Snapshot,
} from '@leviathan/shared';
/** What the clients of one run share. */
export class Session {
  code = '';
  failure = '';
  reconnects = 0;
  /** Snapshots several clients received for the same tick, compared as sent. */
  comparisons = 0;
  private digests = new Map<number, string>();
  constructor(
    public url: string,
    public count: number,
    /** Round trip in ms and per cent of gameplay messages dropped. */
    public lag: number,
    public loss: number,
    /** Largest extra delay in ms of one message in one direction. */
    public jitter = 0,
  ) {}
  get drops() {
    return Math.random() * 100 < this.loss;
  }
  compare(m: Snapshot) {
    const digest = JSON.stringify(m.entities),
      previous = this.digests.get(m.tick);
    if (previous) {
      this.comparisons++;
      if (previous !== digest)
        this.failure = 'Clients received divergent world snapshots';
    } else this.digests.set(m.tick, digest);
    if (this.digests.size > 300)
      this.digests.delete(this.digests.keys().next().value!);
  }
}
export abstract class BotClient {
  ws?: WebSocket;
  token = '';
  id = '';
  room?: RoomView;
  seq = 0;
  tick = 0;
  tickRate: number = CONFIG.tickRate;
  snapshotRate: number = CONFIG.snapshotRate;
  pending: Input[] = [];
  state: Entity = makeEntity('pending');
  /** The snapshot being looked at: what this client would be drawing. */
  snapshot?: Snapshot;
  snapshots = 0;
  first = 0;
  last = 0;
  bytesIn = 0;
  bytesOut = 0;
  errors: number[] = [];
  stopped = false;
  protected firstSnapshot = true;
  private wasDisconnected = false;
  private timer?: ReturnType<typeof setInterval>;
  private previousStep = performance.now();
  private accumulator = 0;
  /** Messages under way per direction. Like TCP, a late one holds up the rest. */
  private wires = {
    up: { queue: [] as (() => void)[], last: 0 },
    down: { queue: [] as (() => void)[], last: 0 },
  };
  constructor(
    public index: number,
    public session: Session,
  ) {}
  /** This tick's input, without its sequence number. */
  protected abstract input(): Omit<Input, 'seq'>;
  protected step(state: Entity, input: Input): Entity {
    return stepPlayer(state, input, 1 / this.tickRate, this.world);
  }
  /** Every message as it arrives, before simulated latency and loss. */
  protected received(_m: ServerMessage) {}
  protected get world() {
    return levelWorld(getLevel(this.room?.levelId));
  }
  protected get playing() {
    return this.room?.phase === 'PLAYING';
  }
  /** Adopts the authoritative state and replays what the server has not seen. */
  protected reconcile(authoritative: Entity, ack: number) {
    const result = reconcile(
      authoritative,
      ack,
      this.pending,
      1 / this.tickRate,
      this.world,
    );
    if (this.playing) this.miss(result.state);
    this.state = result.state;
    this.pending = result.pending;
  }
  /** Records how far the prediction was from `state`. */
  protected miss(state: Entity) {
    this.errors.push(
      Math.hypot(
        state.position.x - this.state.position.x,
        state.position.y - this.state.position.y,
        state.position.z - this.state.position.z,
      ),
    );
    if (this.errors.length > 20000) this.errors.shift();
  }
  private deliver(way: 'up' | 'down', delay: number, arrive: () => void) {
    const wire = this.wires[way],
      now = performance.now(),
      { jitter } = this.session;
    wire.last = Math.max(wire.last, now + delay + Math.random() * jitter);
    wire.queue.push(arrive);
    setTimeout(() => wire.queue.shift()!(), wire.last - now);
  }
  send(m: ClientMessage) {
    const ws = this.ws,
      wire = encode(m),
      gameplay = m.type === 'inputs';
    if (gameplay && this.session.drops) return;
    const go = () => {
      if (ws?.readyState !== WebSocket.OPEN) return;
      this.bytesOut += wire.length;
      ws.send(wire);
    };
    if (gameplay) this.deliver('up', this.session.lag / 2, go);
    else setTimeout(go, 0);
  }
  /** Connects and waits for a seat in the room. */
  async join() {
    this.connect();
    for (let wait = 0; !this.token && wait < 100; wait++)
      await new Promise((r) => setTimeout(r, 100));
    if (!this.token)
      throw new Error(this.session.failure || 'Connection timeout');
  }
  stop() {
    this.stopped = true;
    clearInterval(this.timer);
    this.ws?.close();
  }
  private connect() {
    if (this.stopped) return;
    const { session } = this,
      ws = new WebSocket(session.url),
      protocol = CONFIG.protocol,
      name = `Bot ${this.index + 1}`;
    this.ws = ws;
    ws.on('open', () =>
      this.send(
        this.token
          ? { type: 'resume', protocol, code: session.code, token: this.token }
          : session.code
            ? { type: 'join', protocol, code: session.code, name }
            : { type: 'create', protocol, name },
      ),
    );
    ws.on('message', (raw) => {
      const wire = raw.toString(),
        m = decodeServer(wire);
      this.bytesIn += wire.length;
      if (m.type === 'ping') {
        // The server limits lag compensation by the round trip it measures here.
        const pong = () => {
          if (ws === this.ws) this.send({ type: 'pong', time: m.time });
        };
        const delay = session.lag + 2 * Math.random() * session.jitter;
        if (delay) setTimeout(pong, delay);
        else pong();
        return;
      }
      this.received(m);
      if (m.type === 'snapshot' && session.drops) return;
      const arrive = () => {
        if (ws === this.ws) this.receive(m);
      };
      if (m.type === 'snapshot') this.deliver('down', session.lag / 2, arrive);
      else setTimeout(arrive, 0);
    });
    ws.on('close', () => {
      if (!this.stopped) {
        this.wasDisconnected = true;
        setTimeout(() => this.connect(), 350);
      }
    });
    ws.on('error', (e) => {
      session.failure = e.message;
    });
    this.timer ??= setInterval(() => this.clock(), 4);
  }
  private receive(m: ServerMessage) {
    const { session } = this;
    if (m.type === 'hello') {
      this.tickRate = m.tickRate;
      this.snapshotRate = m.snapshotRate;
    }
    if (m.type === 'welcome') {
      if (this.id && this.id !== m.playerId)
        session.failure = 'Reconnect changed entity ID';
      if (this.wasDisconnected) {
        session.reconnects++;
        this.wasDisconnected = false;
      }
      this.id = m.playerId;
      this.token = m.token;
      session.code = m.room.code;
      this.seq = m.seq;
      this.pending = [];
      this.firstSnapshot = true;
      this.room = m.room;
      if (m.room.phase === 'LOBBY') this.send({ type: 'ready', ready: true });
    }
    if (m.type === 'room') {
      this.room = m.room;
      const { players, phase } = m.room,
        me = players.find((p) => p.id === this.id);
      if (phase === 'LOBBY' && !me?.ready)
        this.send({ type: 'ready', ready: true });
      if (
        this.index === 0 &&
        m.room.hostId === this.id &&
        phase === 'LOBBY' &&
        players.length === session.count &&
        players.every((p) => p.ready && p.connected)
      )
        this.send({ type: 'start' });
      if (phase === 'ENDED' && !me?.vote)
        this.send({ type: 'vote', vote: 'REPLAY' });
    }
    if (m.type === 'snapshot') {
      // Immediate resume snapshots can land between ticks; compare broadcasts only.
      if (!this.firstSnapshot) session.compare(m);
      this.firstSnapshot = false;
      this.snapshot = m;
      this.tick = m.tick;
      this.snapshots++;
      this.first ||= Date.now();
      this.last = Date.now();
      const entity = m.entities.find((e) => e.id === this.id);
      if (entity)
        this.reconcile(
          {
            ...entity,
            ...(m.move ? { move: m.move } : {}),
            ...(m.combat ? { combat: m.combat } : {}),
          },
          m.acks[this.id] ?? 0,
        );
    }
    if (m.type === 'error' && !m.message.includes('already started'))
      session.failure = m.message;
  }
  private clock() {
    const now = performance.now(),
      dt = 1000 / this.tickRate;
    this.accumulator += Math.min(now - this.previousStep, 250);
    this.previousStep = now;
    if (this.accumulator < dt) return;
    this.accumulator %= dt;
    // Like the game client, nothing until the welcome: it restarts the numbering, and
    // an input sent before it would take the number of a later one.
    if (
      this.ws?.readyState !== WebSocket.OPEN ||
      this.wasDisconnected ||
      !this.playing
    )
      return;
    const i: Input = { ...this.input(), seq: ++this.seq };
    this.pending.push(i);
    this.pending = this.pending.slice(-CONFIG.maxPending);
    this.state = this.step(this.state, i);
    this.send({ type: 'inputs', inputs: this.pending.slice(-CONFIG.maxBatch) });
  }
}
/** Server memory in bytes, with whatever else its health endpoint reports. */
export async function health(url: string) {
  const r = await fetch(url.replace(/^ws/, 'http').replace(/\/ws$/, '/health'));
  return (await r.json()) as { memory: number; tick: number; uptime: number };
}
