import io from 'socket.io-client';

export class SFUClient {
  constructor(socketUrl, sessionId) {
    this.socket = io(socketUrl);
    this.sessionId = sessionId;
    this.device = null;
    this.sendTransport = null;
    this.recvTransport = null;
    this.producer = null;
    this.consumers = new Map();
    
    this.setupEventHandlers();
  }

  async initialize() {
    try {
      // Get RTP capabilities from server
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/rtp-capabilities`);
      const routerRtpCapabilities = await response.json();
      
      // Create device
      this.device = new mediasoupClient.Device();
      await this.device.load({ routerRtpCapabilities });
      
      console.log('✅ SFU client initialized');
      return true;
    } catch (error) {
      console.error('❌ Failed to initialize SFU client:', error);
      return false;
    }
  }

  setupEventHandlers() {
    this.socket.on('transport-created', async (data) => {
      await this.handleTransportCreated(data);
    });

    this.socket.on('transport-connected', (data) => {
      console.log(`Transport ${data.direction} connected`);
    });

    this.socket.on('produced', (data) => {
      console.log('Producer created:', data.producerInfo);
    });

    this.socket.on('consumed', async (data) => {
      await this.handleConsumed(data);
    });

    this.socket.on('consumer-resumed', (data) => {
      console.log('Consumer resumed:', data.consumerId);
    });

    this.socket.on('new-producer', async (data) => {
      await this.handleNewProducer(data);
    });

    this.socket.on('error', (error) => {
      console.error('SFU Error:', error);
    });
  }

  async createSendTransport() {
    this.socket.emit('create-transport', {
      sessionId: this.sessionId,
      direction: 'sendrecv'
    });
  }

  async createRecvTransport() {
    this.socket.emit('create-transport', {
      sessionId: this.sessionId,
      direction: 'sendrecv'
    });
  }

  async handleTransportCreated(data) {
    const { direction, transportInfo } = data;
    
    if (direction === 'sendrecv' && !this.sendTransport) {
      // Create send transport
      this.sendTransport = this.device.createSendTransport(transportInfo);
      
      this.sendTransport.on('connect', async ({ dtlsParameters }, callback, errback) => {
        try {
          this.socket.emit('connect-transport', {
            direction: 'sendrecv',
            dtlsParameters
          });
          callback();
        } catch (error) {
          errback(error);
        }
      });

      this.sendTransport.on('produce', async ({ kind, rtpParameters }, callback, errback) => {
        try {
          this.socket.emit('produce', {
            sessionId: this.sessionId,
            kind,
            rtpParameters
          });
          
          this.socket.once('produced', (data) => {
            callback({ id: data.producerInfo.id });
          });
        } catch (error) {
          errback(error);
        }
      });

      console.log('✅ Send transport created');
    } else if (direction === 'sendrecv' && !this.recvTransport) {
      // Create receive transport
      this.recvTransport = this.device.createRecvTransport(transportInfo);
      
      this.recvTransport.on('connect', async ({ dtlsParameters }, callback, errback) => {
        try {
          this.socket.emit('connect-transport', {
            direction: 'sendrecv',
            dtlsParameters
          });
          callback();
        } catch (error) {
          errback(error);
        }
      });

      console.log('✅ Receive transport created');
    }
  }

  async produce(stream) {
    if (!this.sendTransport) {
      await this.createSendTransport();
    }

    const videoTrack = stream.getVideoTracks()[0];
    if (videoTrack) {
      this.producer = await this.sendTransport.produce({ track: videoTrack });
      console.log('✅ Video producer created');
      return this.producer;
    }
  }

  async handleNewProducer(data) {
    const { producerId, kind } = data;
    
    if (kind === 'video') {
      await this.consume(producerId);
    }
  }

  async consume(producerId) {
    if (!this.recvTransport) {
      await this.createRecvTransport();
    }

    try {
      this.socket.emit('consume', {
        sessionId: this.sessionId,
        producerId,
        rtpCapabilities: this.device.rtpCapabilities
      });
    } catch (error) {
      console.error('Error consuming:', error);
    }
  }

  async handleConsumed(data) {
    const { consumerInfo } = data;
    
    try {
      const consumer = await this.recvTransport.consume(consumerInfo);
      this.consumers.set(consumerInfo.producerId, consumer);
      
      // Resume the consumer
      this.socket.emit('resume-consumer', {
        consumerId: consumer.id
      });
      
      console.log('✅ Consumer created for producer:', consumerInfo.producerId);
      return consumer;
    } catch (error) {
      console.error('Error handling consumed:', error);
    }
  }

  async cleanup() {
    if (this.producer) {
      this.producer.close();
    }
    
    for (const consumer of this.consumers.values()) {
      consumer.close();
    }
    
    if (this.sendTransport) {
      this.sendTransport.close();
    }
    
    if (this.recvTransport) {
      this.recvTransport.close();
    }
    
    this.socket.disconnect();
  }
}
