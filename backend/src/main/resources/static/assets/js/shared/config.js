const GLOBAL_CONFIG = {
    // Anniversary Config
    anniversary: {
        startDate: '2018-03-13',
        nameMale: 'Nino 🤵 🌟',
        nameFemale: 'Béo 👸 💮',
        zodiacMale: 'Scorpio',
        zodiacFemale: 'Virgo',
        imgMale: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
        imgFemale: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=200&q=80'
    },
    // Exam/Academic Config
    academic: {
        examName: 'UET Final Exams',
        examDate: '2025-06-15T08:00:00',
        hackerrankUser: 'h25020423'
    },
    // Music Config
    music: {
        title: 'Perfect - Ed Sheeran',
        url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'
    }
};

var API_CONFIG = window.API_CONFIG || {
    // Automatically detect the environment to call the backend API
    // Monolith deployment (Option 1): leaving it as an empty string '' is correct.
    // Separate frontend/backend deployment (Option 2): put the Render backend URL here.
    BASE_URL: (window.location.hostname === '127.0.0.1' || 
               window.location.hostname === 'localhost' || 
               window.location.protocol === 'file:')
        ? 'http://localhost:8080' 
        : '' // e.g. 'https://backend-mtruong.onrender.com'
};

// Export for use in other scripts
if (typeof module !== 'undefined') {
    module.exports = GLOBAL_CONFIG;
}
