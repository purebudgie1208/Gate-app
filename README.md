# GATE War Room

A comprehensive GATE (Graduate Aptitude Test in Engineering) exam preparation application built with React, TypeScript, and Tailwind CSS.

## 🎯 Features

- **Dashboard**: Overview of preparation progress and key metrics
- **Task Management**: Organize and track study tasks with priorities
- **Backlog Tracking**: Monitor topic completion and progress trajectory
- **Syllabus Coverage**: Track completion status of GATE 2027 syllabus
- **Capacity Planning**: Assess workload vs available study hours
- **Risk Analysis**: Calculate preparation risk based on covered topics and time remaining
- **Revision Buffer**: Plan and track revision schedules
- **Consequences Calculator**: Analyze impact of different study scenarios
- **Daily Check-ins**: Log daily progress and insights
- **Focus Mode**: Distraction-free study environment
- **Data Management**: Export/import preparation data for backup

## 🛠️ Tech Stack

- **Frontend**: React 18, TypeScript
- **Styling**: Tailwind CSS
- **State Management**: Zustand
- **Build Tool**: Vite
- **Testing**: Vitest
- **UI Components**: Custom components with modals and charts

## 📋 Prerequisites

- Node.js (v16 or higher)
- npm or yarn

## 🚀 Getting Started

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/gate-war-room.git
   cd gate-war-room
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start development server**
   ```bash
   npm run dev
   ```
   The app will be available at `http://localhost:5173`

4. **Build for production**
   ```bash
   npm run build
   ```

5. **Run tests**
   ```bash
   npm test
   ```

## 📁 Project Structure

```
src/
├── components/          # React components
│   ├── charts/         # Chart components for data visualization
│   ├── modals/         # Modal dialog components
│   └── ...             # Other UI components
├── core/               # Business logic
│   ├── data/           # Static data (GATE syllabus)
│   ├── domain/         # Domain logic and calculations
│   └── types/          # TypeScript type definitions
├── store/              # Zustand state management stores
└── test/               # Unit tests
```

## 📊 Core Domains

- **Backlog**: Track topics and study progress
- **Capacity**: Calculate available study capacity and hours
- **Trajectory**: Analyze preparation completion trajectory
- **Risk**: Calculate preparation risk metrics
- **Simulation**: Run hypothetical scenarios
- **Consequences**: Analyze impact of different study strategies
- **Check-ins**: Daily preparation tracking
- **Persistence**: Local storage and data persistence

## 🧪 Testing

Run all tests:
```bash
npm test
```

Watch mode for development:
```bash
npm run test:watch
```

## 📝 License

[Add your license information here - MIT, Apache 2.0, etc.]

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📧 Contact

[Add contact information]

## 🎓 About GATE

The Graduate Aptitude Test in Engineering (GATE) is an all-India examination conducted jointly by IISc, IIT Bombay, IIT Delhi, IIT Guwahati, IIT Kharagpur, IIT Madras, IIT Roorkee, and IIIT Hyderabad.

For more information, visit: [GATE Official Website](https://gate.iitm.ac.in/)
