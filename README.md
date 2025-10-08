# ShareJor - Share Your Screen in 3 Clicks

Universal, browser-based screen sharing platform. No installations, no cables, no boundaries.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- Docker & Docker Compose (recommended)
- Modern browser with WebRTC support

### Option 1: Docker Compose (Recommended)

1. **Clone and start services:**
   ```bash
   git clone <repository-url>
   cd ShareJor
   docker-compose up --build
   ```

2. **Access the application:**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:3001
   - Database: PostgreSQL on port 5432
   - Cache: Redis on port 6379

### Option 2: Local Development

1. **Install dependencies:**
   ```bash
   npm run install-all
   ```

2. **Start development servers:**
   ```bash
   npm run dev
   ```

3. **Access the application:**
   - Frontend: http://localhost:3000
   - Backend: http://localhost:3001

## 🎯 Features (MVP)

- ✅ **3-Click Screen Sharing**: Select → Confirm → Share
- ✅ **Multiple Access Methods**: Share link, join code, QR code
- ✅ **Browser-Based**: No installations required
- ✅ **Real-time Streaming**: WebRTC P2P connection
- ✅ **Cross-Platform**: Works on any device with a browser
- ✅ **Session Management**: Stop, revoke, viewer controls

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   React SPA     │    │   Node.js API   │    │   PostgreSQL    │
│   (Frontend)    │◄──►│   (Backend)     │◄──►│   (Database)    │
│   Port 3000     │    │   Port 3001     │    │   Port 5432     │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   WebRTC P2P    │    │   Socket.IO     │    │     Redis       │
│   (Screen Share)│    │   (Signaling)   │    │   (Cache)       │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 🔧 Tech Stack

### Frontend
- **React 18** - UI framework
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **Socket.IO Client** - Real-time communication
- **Lucide React** - Icons

### Backend
- **Node.js** - Runtime
- **Express** - Web framework
- **Socket.IO** - WebSocket server
- **PostgreSQL** - Primary database
- **Redis** - Caching and sessions

### Infrastructure
- **Docker** - Containerization
- **WebRTC** - Peer-to-peer communication
- **STUN/TURN** - NAT traversal

## 📱 Usage

### Host (Screen Sharer)
1. Go to http://localhost:3000
2. Click "Start Sharing Now"
3. Select screen/window to share
4. Confirm selection
5. Share the generated link, code, or QR

### Viewer
1. Open shared link OR
2. Go to join page and enter 6-character code OR
3. Scan QR code
4. View screen in browser

## 🚧 Development Roadmap

### Phase 1: MVP (Current)
- [x] Basic P2P WebRTC screen sharing
- [x] 3-click UI flow
- [x] Link/code/QR generation
- [x] Session management

### Phase 2: Scaling
- [ ] Mediasoup SFU integration for multi-viewer
- [ ] TURN server setup
- [ ] Performance optimization
- [ ] Error handling improvements

### Phase 3: Features
- [ ] Recording functionality
- [ ] User accounts
- [ ] Session history
- [ ] Mobile app

## 🔒 Security

- Ephemeral session tokens (24h expiry)
- HTTPS/WSS encryption
- Rate limiting on API endpoints
- Input validation and sanitization
- CORS protection

## 🐛 Troubleshooting

### Common Issues

**Screen sharing not working:**
- Ensure browser permissions are granted
- Check if HTTPS is required (some browsers)
- Verify WebRTC support

**Connection failures:**
- Check firewall settings
- Ensure ports 3000, 3001 are open
- Verify STUN/TURN server availability

**Database connection errors:**
- Ensure PostgreSQL is running
- Check connection string in environment variables
- Verify database credentials

## 📄 License

MIT License - see LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📞 Support

For issues and questions:
- Create an issue on GitHub
- Check the troubleshooting section
- Review browser console for errors

---

**Built with ❤️ for seamless screen sharing**
