# 📱 Academic Project Manager

A comprehensive mobile application for managing student project submissions and teacher grading workflows.

## 🌟 Features

### For Students:
- ✅ **Submit Project Work** - Upload projects with demo links and video URLs
- ✅ **Real-time Validation** - Instant feedback on form inputs
- ✅ **Update Submissions** - Modify submissions before deadlines
- ✅ **Track Status** - View submission status and grades
- ✅ **YouTube Integration** - Submit video demonstrations

### For Teachers:
- ✅ **View All Submissions** - Centralized submission dashboard
- ✅ **Grade Projects** - Comprehensive grading system with rubrics
- ✅ **Provide Feedback** - Detailed feedback and comments
- ✅ **Track Progress** - Monitor student submission patterns
- ✅ **Export Data** - Download submission reports

## 🛠️ Technology Stack

### Frontend:
- **React Native** with Expo
- **Expo Router** for navigation
- **AsyncStorage** for local data
- **Vector Icons** for UI elements

### Backend:
- **Node.js** with Express.js
- **MongoDB** with Mongoose
- **JWT Authentication**
- **RESTful API** design

## 📱 Screenshots

### Student Interface:
- Login/Registration Screen
- Project Submission Form
- Submission Status Dashboard
- Update Submission Form

### Teacher Interface:
- Teacher Dashboard
- Submissions List
- Grading Interface
- Student Management

## 🚀 Quick Start

### Prerequisites:
- Node.js (v14 or higher)
- MongoDB (local or cloud)
- Expo CLI
- Android Studio (for APK builds)

### Installation:

1. **Clone the repository:**
   ```bash
   git clone https://github.com/yourusername/academic-project-manager.git
   cd academic-project-manager
   ```

2. **Install backend dependencies:**
   ```bash
   cd backend
   npm install
   ```

3. **Install frontend dependencies:**
   ```bash
   cd ../app
   npm install --legacy-peer-deps
   ```

4. **Set up MongoDB:**
   - Install MongoDB locally or use MongoDB Atlas
   - Update connection string in `backend/server.js`

5. **Start the backend server:**
   ```bash
   cd backend
   node server.js
   ```

6. **Start the frontend app:**
   ```bash
   cd app
   npx expo start
   ```

## 🔧 Configuration

### Backend Configuration:
```javascript
// backend/server.js
const MONGODB_URI = 'mongodb://localhost:27017/project-management';
const JWT_SECRET = 'your-jwt-secret-key';
const PORT = 3000;
```

### Frontend Configuration:
```javascript
// app/services/apiService.js
const BASE_URL = 'http://localhost:3000/api';
```

## 📖 API Documentation

### Authentication Endpoints:
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login

### Project Endpoints:
- `GET /api/projects` - Get all projects
- `POST /api/projects` - Create new project
- `PUT /api/projects/:id` - Update project

### Submission Endpoints:
- `GET /api/submissions` - Get all submissions
- `POST /api/submissions` - Create submission
- `PUT /api/submissions/:id` - Update submission
- `POST /api/submissions/:id/grade` - Grade submission

## 🧪 Testing

### Run Tests:
```bash
# Backend tests
cd backend
npm test

# Frontend tests
cd app
npm test
```

### Test Accounts:
- **Student**: student@example.com / password123
- **Teacher**: teacher@example.com / password123

## 📦 Building for Production

### Android APK:
```bash
cd app
npx eas build --platform android --profile production
```

### iOS App:
```bash
cd app
npx eas build --platform ios --profile production
```

## 🌐 Deployment

### Backend Deployment (Heroku):
```bash
cd backend
heroku create your-app-name
git push heroku main
```

### Frontend Deployment (Expo):
```bash
cd app
npx eas submit --platform android
```

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👥 Authors

- **Your Name** - *Initial work* - [YourGitHub](https://github.com/yourusername)

## 🙏 Acknowledgments

- React Native team for the excellent framework
- Expo team for simplified development
- MongoDB for reliable database solutions
- All contributors and testers

## 📞 Support

For support, email your-email@example.com or create an issue on GitHub.

## 🔄 Changelog

### Version 1.0.0
- Initial release
- Student submission system
- Teacher grading interface
- JWT authentication
- MongoDB integration
- Real-time validation

---

**Built with ❤️ for academic excellence**