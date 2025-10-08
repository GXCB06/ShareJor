# ShareJor 🚀

**Share Your Screen in 3 Clicks** | Created by **Garfield Bouraphan**

[![Deploy on Railway](https://railway.app/button.svg)](https://railway.app/template/deploy?template=https://github.com/GXCB06/ShareJor)
[![Deploy on Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/GXCB06/ShareJor)

A revolutionary browser-first, zero-accessory screen-sharing platform that enables instant screen sharing through links, short codes, or QR codes. **No installations, no cables, no boundaries.**

## ✨ **What Makes ShareJor Special?**

🎯 **3-Click Setup** - Start sharing in literally 3 clicks  
🌐 **Universal Access** - Works on any device, any browser  
⚡ **Instant Connection** - WebRTC-powered real-time streaming  
📱 **QR Code Support** - Scan and join from mobile devices  
🔗 **Multiple Access Methods** - Link, 6-character code, or QR  
🚫 **Zero Downloads** - Pure browser-based solution  

## 🚀 **Live Demo & Quick Start**

### **Try ShareJor Now:**
1. **Deploy instantly:** Click the Railway/Render buttons above
2. **Or run locally:**
```bash
git clone https://github.com/GXCB06/ShareJor.git
cd ShareJor
npm run install-all && npm run dev
```
3. **Access:** http://localhost:3000

## 📱 **How It Works**

### **For Hosts (Screen Sharers):**
1. **Click** "Start Sharing Now"
2. **Select** your screen/window/tab
3. **Share** the generated link, code, or QR code

### **For Viewers:**
1. **Enter** the 6-character code, OR
2. **Click** the share link, OR  
3. **Scan** the QR code
4. **View** the shared screen instantly

## 🏗️ **Advanced Architecture**

### **Hybrid P2P/SFU System**
- **P2P Mode:** Direct peer-to-peer for 1-2 viewers (cost-effective)
- **SFU Mode:** Selective Forwarding Unit for multiple viewers (scalable)
- **Smart Switching:** Automatically optimizes based on viewer count

### **Technology Stack**
```
Frontend:  React + Vite + Tailwind CSS
Backend:   Node.js + Express + Socket.IO  
Real-Time: WebRTC (P2P) + MediaSoup (SFU)
Database:  PostgreSQL + Redis
Deploy:    Railway/Render/Docker
```

## 🛠️ **Development Setup**

### **Prerequisites**
- Node.js 18+
- npm or yarn
- Git

### **Installation**
```bash
# Clone the repository
git clone https://github.com/GXCB06/ShareJor.git
cd ShareJor

# Install all dependencies
npm run install-all

# Start development servers
npm run dev
```

### **Available Scripts**
```bash
npm run dev              # Start both client and server
npm run client           # Frontend only (http://localhost:3000)
npm run server           # Backend only (http://localhost:3001)
npm run build            # Build for production
npm start               # Start production server
```

## 🚀 **Production Deployment**

### **Option 1: Railway (Recommended)**
1. Click the Railway deploy button above
2. Connect your GitHub account
3. Select the ShareJor repository
4. Deploy automatically!

### **Option 2: Render**
1. Click the Render deploy button above
2. Connect GitHub repository
3. Set build command: `npm run build`
4. Set start command: `npm start`

### **Option 3: Docker**
```bash
docker-compose up --build
```

## 🔧 **Configuration**

### **Environment Variables**
```env
# Server Configuration
PORT=3001
NODE_ENV=production
CLIENT_URL=https://your-domain.com

# Database (Optional - uses in-memory for demo)
DATABASE_URL=postgresql://user:pass@host:port/db
REDIS_URL=redis://host:port

# WebRTC Configuration
ANNOUNCED_IP=your-public-ip
```

## 📊 **API Documentation**

### **REST Endpoints**
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/health` | GET | Server health check |
| `/api/session/:id` | GET | Get session information |
| `/api/qr/:sessionId` | GET | Generate QR code |

### **WebSocket Events**
| Event | Direction | Description |
|-------|-----------|-------------|
| `create-session` | Client → Server | Create new sharing session |
| `join-session` | Client → Server | Join existing session |
| `offer/answer` | Bidirectional | WebRTC signaling |
| `ice-candidate` | Bidirectional | ICE candidate exchange |

## 🧪 **Testing ShareJor**

### **Manual Testing Guide**
1. **Start the app:** `npm run dev`
2. **Open:** http://localhost:3000
3. **Create session:** Click "Start Sharing Now"
4. **Share:** Copy link/code and open in another browser
5. **Test:** Verify screen sharing works

### **Multi-Device Testing**
- **Desktop → Mobile:** Share QR code, scan with phone
- **Cross-Browser:** Test Chrome, Firefox, Safari, Edge
- **Network Testing:** Test on different WiFi networks

## 🎯 **Use Cases**

### **Perfect For:**
- **Remote Work** - Share screens in meetings
- **Education** - Teachers sharing with students  
- **Presentations** - Quick screen sharing without setup
- **Support** - Help desk screen sharing
- **Gaming** - Share gameplay with friends
- **Content Creation** - Stream screen content

## 🤝 **Contributing to ShareJor**

We welcome contributions! Here's how to get started:

1. **Fork** the repository
2. **Create** a feature branch: `git checkout -b amazing-feature`
3. **Commit** your changes: `git commit -m 'Add amazing feature'`
4. **Push** to the branch: `git push origin amazing-feature`
5. **Open** a Pull Request

### **Development Guidelines**
- Follow existing code style
- Add tests for new features
- Update documentation
- Test on multiple browsers

## 📄 **License & Credits**

### **License**
This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details.

### **Author**
**Garfield Bouraphan**  
- 🐙 GitHub: [@GXCB06](https://github.com/GXCB06)
- 🚀 Project: [ShareJor](https://github.com/GXCB06/ShareJor)
- 📧 Contact: Available through GitHub

### **Acknowledgments**
- **WebRTC Community** - For real-time communication protocols
- **MediaSoup Team** - For SFU implementation
- **React & Node.js Communities** - For excellent tooling and support

## 🌟 **Star ShareJor**

If you find ShareJor useful, please give it a ⭐ star on GitHub! It helps others discover this project.

## 📞 **Support & Feedback**

- **Issues:** Report bugs or request features via [GitHub Issues](https://github.com/GXCB06/ShareJor/issues)
- **Discussions:** Join the conversation in [GitHub Discussions](https://github.com/GXCB06/ShareJor/discussions)
- **Contributions:** Help improve ShareJor by submitting pull requests

---

<div align="center">

**ShareJor** - Making screen sharing as simple as sharing a link.

*Built with ❤️ by [Garfield Bouraphan](https://github.com/GXCB06)*

[![GitHub stars](https://img.shields.io/github/stars/GXCB06/ShareJor?style=social)](https://github.com/GXCB06/ShareJor)
[![GitHub forks](https://img.shields.io/github/forks/GXCB06/ShareJor?style=social)](https://github.com/GXCB06/ShareJor)

</div>