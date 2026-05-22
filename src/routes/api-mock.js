const express = require('express');
const router = express.Router();

// Mock user data
const mockUsers = [
  {
    id: 1,
    full_name: 'John Doe',
    email: 'john@example.com',
    age: 35,
    guardian: {
      name: 'Jane Doe',
      phone: '+1234567890',
      email: 'jane@example.com'
    }
  }
];

// Mock health data
const mockHealthData = {
  symptoms: [],
  vitals: {
    heartRate: 72,
    bloodPressure: { systolic: 120, diastolic: 80 },
    bloodSugar: 95,
    temperature: 98.6
  },
  medications: []
};

// User endpoints
router.post('/auth/register', (req, res) => {
  res.json({ success: true, user: mockUsers[0] });
});

router.post('/auth/login', (req, res) => {
  res.json({ success: true, token: 'mock-token', user: mockUsers[0] });
});

router.get('/user/profile', (req, res) => {
  res.json({ success: true, data: mockUsers[0] });
});

// AI Analysis endpoints
router.post('/ai/analyze', (req, res) => {
  const analysis = {
    success: true,
    analysis: {
      timestamp: new Date().toISOString(),
      severity: 'moderate',
      urgency: 'medium',
      possibleConditions: [
        { name: 'Tension Headache', probability: 75, severity: 'moderate' },
        { name: 'Stress', probability: 65, severity: 'low' }
      ],
      recommendations: [
        { icon: '💊', text: 'Take over-the-counter pain reliever if needed' },
        { icon: '🧘', text: 'Practice stress reduction techniques' },
        { icon: '💧', text: 'Stay hydrated and rest' }
      ],
      riskScore: 25,
      confidenceLevel: 78,
      predictiveInsights: [
        {
          type: 'recovery_prediction',
          message: 'Estimated recovery time: 2-3 days',
          priority: 'medium',
          action: 'Follow treatment plan consistently'
        }
      ],
      personalizedRecommendations: [
        {
          icon: '🧘',
          category: 'stress',
          text: 'Practice 10 minutes of meditation daily',
          priority: 'medium'
        }
      ]
    }
  };
  res.json(analysis);
});

// Appointment endpoints
router.get('/appointments', (req, res) => {
  const appointments = [
    {
      id: 1,
      doctor: 'Dr. Smith',
      specialty: 'General Practice',
      date: '2026-04-10',
      time: '10:00 AM',
      status: 'confirmed',
      type: 'consultation'
    }
  ];
  res.json({ success: true, data: appointments });
});

router.post('/appointments', (req, res) => {
  res.json({ success: true, appointmentId: Date.now() });
});

router.put('/appointments/:id', (req, res) => {
  res.json({ success: true, message: 'Appointment updated' });
});

router.delete('/appointments/:id', (req, res) => {
  res.json({ success: true, message: 'Appointment cancelled' });
});

// Treatment endpoints
router.post('/treatment/analyze', (req, res) => {
  const treatmentPlan = {
    success: true,
    plan: {
      condition: req.body.condition || 'General Health',
      medications: [
        {
          name: 'Multivitamin',
          dosage: '1 tablet daily',
          frequency: 'Once daily',
          instructions: 'Take with breakfast'
        }
      ],
      diet: {
        recommendations: [
          'Increase fruits and vegetables',
          'Reduce processed foods',
          'Stay hydrated with 8 glasses of water'
        ]
      },
      lifestyle: {
        exercise: '30 minutes moderate activity daily',
        sleep: '7-8 hours per night',
        stress: 'Practice relaxation techniques'
      }
    }
  };
  res.json(treatmentPlan);
});

// Daily tracking endpoints
router.get('/tracking/data', (req, res) => {
  res.json({ 
    success: true, 
    data: {
      medicines: [
        {
          id: 1,
          name: 'Vitamin D',
          dosage: '1000IU',
          frequency: 'once',
          times: ['09:00'],
          instructions: 'Take with breakfast',
          taken: []
        }
      ],
      tasks: [
        {
          id: 1,
          name: 'Morning walk',
          time: '07:00',
          frequency: 'daily',
          completed: false
        }
      ],
      waterIntake: 5,
      exercise: [],
      symptoms: []
    }
  });
});

router.post('/tracking/medicine', (req, res) => {
  res.json({ success: true, message: 'Medication logged' });
});

router.post('/tracking/task', (req, res) => {
  res.json({ success: true, message: 'Task added' });
});

router.post('/tracking/metrics', (req, res) => {
  res.json({ success: true, message: 'Metrics logged' });
});

// Emergency endpoints
router.post('/emergency/alert', (req, res) => {
  res.json({ success: true, message: 'Emergency alert sent' });
});

router.post('/emergency/notify-guardian', (req, res) => {
  res.json({ success: true, message: 'Guardian notified' });
});

// Senior care endpoints
router.get('/senior-care/data', (req, res) => {
  res.json({ 
    success: true, 
    data: {
      patientAge: 65,
      guardianAccess: 'full',
      guardians: mockUsers.map(u => u.guardian),
      emergencyContacts: [
        { id: 1, name: 'Emergency Services', number: '108', type: 'emergency' }
      ]
    }
  });
});

router.post('/senior-care/guardian', (req, res) => {
  res.json({ success: true, message: 'Guardian added' });
});

router.post('/senior-care/emergency', (req, res) => {
  res.json({ success: true, message: 'Emergency services contacted' });
});

// Recovery tracking endpoints
router.get('/recovery/data', (req, res) => {
  res.json({ 
    success: true, 
    data: {
      activeRecovery: null,
      completedRecoveries: [],
      dailyCheckins: [],
      symptoms: [],
      medications: []
    }
  });
});

router.post('/recovery/start', (req, res) => {
  res.json({ success: true, recoveryId: Date.now() });
});

router.post('/recovery/checkin', (req, res) => {
  res.json({ success: true, message: 'Check-in logged' });
});

// AI Monitoring endpoints
router.get('/monitoring/data', (req, res) => {
  res.json({ 
    success: true, 
    data: {
      active: true,
      paused: false,
      vitals: {
        heartRate: [],
        bloodPressure: [],
        bloodSugar: [],
        temperature: []
      },
      alerts: [],
      devices: [],
      emergencyContacts: []
    }
  });
});

router.post('/monitoring/emergency', (req, res) => {
  res.json({ success: true, message: 'Emergency triggered' });
});

// Generic catch-all for other endpoints
router.all('*', (req, res) => {
  console.log(`Mock API called: ${req.method} ${req.originalUrl}`);
  res.json({ 
    success: true, 
    message: 'Mock response for ' + req.method + ' ' + req.originalUrl,
    data: null
  });
});

module.exports = router;
