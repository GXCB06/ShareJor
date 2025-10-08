const mediasoup = require('mediasoup');
const config = require('./mediasoup-config');

class MediaSoupService {
  constructor() {
    this.worker = null;
    this.router = null;
    this.producers = new Map(); // sessionId -> producers
    this.consumers = new Map(); // socketId -> consumers
    this.transports = new Map(); // socketId -> transports
  }

  async initialize() {
    console.log('🚀 Initializing MediaSoup...');

    // Create worker
    this.worker = await mediasoup.createWorker({
      ...config.worker,
      logLevel: 'warn', // Reduce log noise
    });

    this.worker.on('died', () => {
      console.error('❌ MediaSoup worker died, exiting in 2 seconds...');
      setTimeout(() => process.exit(1), 2000);
    });

    // Create router
    this.router = await this.worker.createRouter({
      mediaCodecs: config.router.mediaCodecs,
    });

    console.log('✅ MediaSoup initialized successfully');
    return this;
  }

  async createWebRtcTransport(socketId, sessionId, direction = 'sendrecv') {
    const transport = await this.router.createWebRtcTransport({
      ...config.webRtcTransport,
      appData: { socketId, sessionId },
    });

    // Store transport
    if (!this.transports.has(socketId)) {
      this.transports.set(socketId, new Map());
    }
    this.transports.get(socketId).set(direction, transport);

    return {
      id: transport.id,
      iceParameters: transport.iceParameters,
      iceCandidates: transport.iceCandidates,
      dtlsParameters: transport.dtlsParameters,
    };
  }

  async connectTransport(socketId, direction, dtlsParameters) {
    const transport = this.transports.get(socketId)?.get(direction);
    if (!transport) {
      throw new Error(`Transport not found for ${socketId}:${direction}`);
    }

    await transport.connect({ dtlsParameters });
  }

  async produce(socketId, sessionId, rtpParameters, kind) {
    const transport = this.transports.get(socketId)?.get('sendrecv');
    if (!transport) {
      throw new Error(`Send transport not found for ${socketId}`);
    }

    const producer = await transport.produce({
      kind,
      rtpParameters,
      appData: { sessionId, socketId },
    });

    // Store producer
    if (!this.producers.has(sessionId)) {
      this.producers.set(sessionId, new Map());
    }
    this.producers.get(sessionId).set(socketId, producer);

    // Notify all consumers in this session
    await this.notifyNewProducer(sessionId, producer);

    return { id: producer.id };
  }

  async consume(socketId, sessionId, producerId, rtpCapabilities) {
    const transport = this.transports.get(socketId)?.get('sendrecv');
    if (!transport) {
      throw new Error(`Receive transport not found for ${socketId}`);
    }

    if (!this.router.canConsume({ producerId, rtpCapabilities })) {
      throw new Error('Cannot consume this producer');
    }

    const consumer = await transport.consume({
      producerId,
      rtpCapabilities,
      appData: { sessionId, socketId },
    });

    // Store consumer
    if (!this.consumers.has(socketId)) {
      this.consumers.set(socketId, new Map());
    }
    this.consumers.get(socketId).set(producerId, consumer);

    return {
      id: consumer.id,
      producerId: consumer.producerId,
      kind: consumer.kind,
      rtpParameters: consumer.rtpParameters,
    };
  }

  async notifyNewProducer(sessionId, producer) {
    const sessionProducers = this.producers.get(sessionId);
    if (!sessionProducers) return;

    // Get all consumers in this session
    const sessionConsumers = [];
    for (const [socketId, consumers] of this.consumers.entries()) {
      const transport = this.transports.get(socketId);
      if (transport && transport.get('sendrecv')?.appData?.sessionId === sessionId) {
        sessionConsumers.push({ socketId, consumers });
      }
    }

    // Notify each consumer about the new producer
    for (const { socketId, consumers } of sessionConsumers) {
      if (consumers.has(producer.id)) continue; // Already consuming this producer

      // This would be handled by the socket handler
      // For now, we'll just log it
      console.log(`📺 New producer ${producer.id} available for consumer ${socketId}`);
    }
  }

  async closeSession(sessionId) {
    // Close all producers for this session
    const sessionProducers = this.producers.get(sessionId);
    if (sessionProducers) {
      for (const producer of sessionProducers.values()) {
        producer.close();
      }
      this.producers.delete(sessionId);
    }

    // Close all consumers for this session
    for (const [socketId, consumers] of this.consumers.entries()) {
      const transport = this.transports.get(socketId);
      if (transport && transport.get('sendrecv')?.appData?.sessionId === sessionId) {
        for (const consumer of consumers.values()) {
          consumer.close();
        }
        consumers.clear();
      }
    }

    console.log(`🗑️ Closed session ${sessionId}`);
  }

  async closeSocket(socketId) {
    // Close all transports for this socket
    const socketTransports = this.transports.get(socketId);
    if (socketTransports) {
      for (const transport of socketTransports.values()) {
        transport.close();
      }
      this.transports.delete(socketId);
    }

    // Close all consumers for this socket
    const socketConsumers = this.consumers.get(socketId);
    if (socketConsumers) {
      for (const consumer of socketConsumers.values()) {
        consumer.close();
      }
      this.consumers.delete(socketId);
    }

    // Remove producers created by this socket
    for (const [sessionId, producers] of this.producers.entries()) {
      if (producers.has(socketId)) {
        const producer = producers.get(socketId);
        producer.close();
        producers.delete(socketId);
        
        // If no more producers in this session, clean up
        if (producers.size === 0) {
          this.producers.delete(sessionId);
        }
      }
    }

    console.log(`🔌 Closed socket ${socketId}`);
  }

  getRtpCapabilities() {
    return this.router.rtpCapabilities;
  }

  async getStats() {
    return {
      worker: await this.worker.getResourceUsage(),
      router: this.router.rtpCapabilities,
      producers: this.producers.size,
      consumers: this.consumers.size,
      transports: this.transports.size,
    };
  }
}

module.exports = MediaSoupService;
