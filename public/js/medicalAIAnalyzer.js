// Medical AI Analysis System
class MedicalAIAnalyzer {
    constructor() {
        this.emergencyKeywords = [
            'chest pain', 'heart attack', 'stroke', 'difficulty breathing', 'severe bleeding',
            'unconscious', 'seizure', 'head injury', 'broken bone', 'overdose', 'suicide',
            'severe pain', 'high fever', 'allergic reaction', 'burns', 'poisoning'
        ];
        
        this.ageRiskFactors = {
            elderly: 65,
            senior: 50,
            child: 12,
            infant: 2
        };
    }

    // Enhanced AI Analysis with Predictive Analytics
    async analyzeSymptoms(symptomsData) {
        try {
            const analysis = {
                timestamp: new Date().toISOString(),
                patientAge: symptomsData.age,
                method: symptomsData.method,
                severity: 'normal',
                urgency: 'low',
                possibleConditions: [],
                recommendations: [],
                emergencyActions: [],
                riskFactors: [],
                nextSteps: [],
                // New AI-enhanced features
                predictiveInsights: [],
                personalizedRecommendations: [],
                riskScore: 0,
                confidenceLevel: 0,
                suggestedTests: [],
                lifestyleRecommendations: [],
                followUpSchedule: {},
                mentalHealthAssessment: {},
                preventionStrategies: []
            };

            // Analyze based on method
            if (symptomsData.method === 'bodymap') {
                this.analyzeBodyMapSymptoms(symptomsData, analysis);
            } else if (symptomsData.method === 'chat') {
                this.analyzeChatSymptoms(symptomsData, analysis);
            } else if (symptomsData.method === 'text') {
                this.analyzeTextSymptoms(symptomsData, analysis);
            }

            // Enhanced AI processing
            await this.performAdvancedAnalysis(analysis, symptomsData);
            
            // Age-based risk assessment
            this.assessAgeRisk(symptomsData.age, analysis);

            // Determine severity and urgency
            this.determineSeverity(analysis);

            // Generate enhanced recommendations
            await this.generateEnhancedRecommendations(analysis, symptomsData);

            // Emergency detection
            this.detectEmergency(analysis);

            // Calculate confidence score
            this.calculateConfidenceScore(analysis);

            return {
                success: true,
                analysis: analysis
            };

        } catch (error) {
            console.error('Analysis error:', error);
            return {
                success: false,
                error: 'Analysis failed: ' + error.message
            };
        }
    }

    // Analyze body map symptoms
    analyzeBodyMapSymptoms(data, analysis) {
        const symptoms = data.bodyParts || [];
        
        symptoms.forEach(item => {
            const conditions = this.getConditionsForBodyPart(item.part, item.symptom);
            analysis.possibleConditions.push(...conditions);
            
            // Check for emergency indicators
            if (this.isEmergencySymptom(item.symptom, item.part)) {
                analysis.severity = 'emergency';
                analysis.urgency = 'critical';
            }
        });

        // Remove duplicates and sort by probability
        analysis.possibleConditions = this.deduplicateAndSort(analysis.possibleConditions);
    }

    // Analyze chat symptoms
    analyzeChatSymptoms(data, analysis) {
        const chatText = data.chatHistory.map(msg => msg.message).join(' ').toLowerCase();
        
        // Check for emergency keywords
        this.emergencyKeywords.forEach(keyword => {
            if (chatText.includes(keyword)) {
                analysis.severity = 'emergency';
                analysis.urgency = 'critical';
                analysis.emergencyActions.push(`Emergency keyword detected: ${keyword}`);
            }
        });

        // Extract symptoms from chat
        const extractedSymptoms = this.extractSymptomsFromText(chatText);
        analysis.possibleConditions = extractedSymptoms.map(symptom => ({
            name: symptom,
            probability: this.calculateProbability(symptom, data.age),
            severity: this.estimateSymptomSeverity(symptom)
        }));
    }

    // Analyze text symptoms
    analyzeTextSymptoms(data, analysis) {
        const text = data.textDescription.toLowerCase();
        const severity = data.severity || 'mild';
        
        // Check for emergency keywords
        this.emergencyKeywords.forEach(keyword => {
            if (text.includes(keyword)) {
                analysis.severity = 'emergency';
                analysis.urgency = 'critical';
            }
        });

        // Extract symptoms
        const symptoms = this.extractSymptomsFromText(text);
        analysis.possibleConditions = symptoms.map(symptom => ({
            name: symptom,
            probability: this.calculateProbability(symptom, data.age),
            severity: severity
        }));

        // Consider duration
        if (data.duration) {
            analysis.duration = data.duration;
            this.adjustForDuration(analysis);
        }
    }

    // Get conditions for specific body parts
    getConditionsForBodyPart(bodyPart, symptom) {
        const bodyPartConditions = {
            'head': ['Migraine', 'Tension Headache', 'Sinusitis', 'Concussion'],
            'chest': ['Angina', 'Heart Attack', 'Pneumonia', 'Bronchitis', 'GERD'],
            'abdomen': ['Gastritis', 'Appendicitis', 'IBS', 'Kidney Stones', 'Ulcer'],
            'back': ['Muscle Strain', 'Herniated Disc', 'Kidney Infection', 'Spinal Issues'],
            'neck': ['Neck Strain', 'Cervical Spondylosis', 'Torticollis'],
            'left-arm': ['Muscle Strain', 'Fracture', 'Nerve Compression', 'Heart Attack (referred)'],
            'right-arm': ['Muscle Strain', 'Fracture', 'Tendonitis', 'Carpal Tunnel'],
            'left-leg': ['Muscle Strain', 'DVT', 'Arthritis', 'Fracture'],
            'right-leg': ['Muscle Strain', 'Arthritis', 'Fracture', 'Sciatica']
        };

        const conditions = bodyPartConditions[bodyPart] || ['General Pain'];
        
        return conditions.map(condition => ({
            name: condition,
            probability: this.calculateProbability(condition, 25), // Default age
            severity: this.estimateSeverity(bodyPart, symptom),
            bodyPart: bodyPart
        }));
    }

    // Suggest specialty based on symptoms text
    suggestSpecialty(text) {
        const lowerText = text.toLowerCase();
        
        const mapping = [
            { spec: 'Cardiology', keys: ['chest', 'heart', 'palpitation', 'cardiac'] },
            { spec: 'Neurology', keys: ['headache', 'brain', 'seizure', 'dizzy', 'nerve', 'numbness', 'stroke'] },
            { spec: 'Orthopedics', keys: ['bone', 'joint', 'fracture', 'spine', 'back pain', 'knee', 'shoulder'] },
            { spec: 'Dental', keys: ['tooth', 'mouth pain', 'gum', 'dental', 'teeth', 'cavity'] },
            { spec: 'ENT', keys: ['ear', 'nose', 'throat', 'sinus', 'hearing', 'swallowing', 'mouth pain'] },
            { spec: 'Dermatology', keys: ['skin', 'rash', 'itch', 'acne', 'mole', 'burn'] },
            { spec: 'Pediatrics', keys: ['child', 'baby', 'infant', 'pediatric'] },
            { spec: 'Gastroenterology', keys: ['stomach', 'digestion', 'acid', 'gerd', 'bowel', 'constipation'] },
            { spec: 'Pulmonology', keys: ['lung', 'breath', 'cough', 'asthma', 'respiratory'] },
            { spec: 'Gynecology', keys: ['menstrual', 'pregnancy', 'uterine', 'ovary'] },
            { spec: 'Urology', keys: ['urinary', 'kidney', 'bladder', 'prostate'] },
            { spec: 'Ophthalmology', keys: ['eye', 'vision', 'blind', 'cornea'] }
        ];

        for (const item of mapping) {
            if (item.keys.some(k => lowerText.includes(k))) {
                return item.spec;
            }
        }

        return 'General Medicine';
    }

    // Extract symptoms from text
    extractSymptomsFromText(text) {
        const symptomPatterns = {
            'headache': /headache|migraine|head pain/i,
            'fever': /fever|temperature|hot|chills/i,
            'cough': /cough|chesty|dry cough/i,
            'breathing': /breath|shortness|difficulty breathing|wheeze/i,
            'pain': /pain|ache|hurt|sore|discomfort/i,
            'nausea': /nausea|vomit|sick|queasy/i,
            'fatigue': /tired|fatigue|exhausted|weak/i,
            'dizziness': /dizzy|lightheaded|vertigo/i
        };

        const foundSymptoms = [];
        
        Object.entries(symptomPatterns).forEach(([symptom, pattern]) => {
            if (pattern.test(text)) {
                foundSymptoms.push(symptom);
            }
        });

        return foundSymptoms.length > 0 ? foundSymptoms : ['General Symptoms'];
    }

    // Calculate probability based on age and symptom
    calculateProbability(condition, age) {
        let baseProbability = 50;
        
        // Age-based adjustments
        if (age > 65) {
            if (condition.includes('Heart') || condition.includes('Stroke')) {
                baseProbability += 20;
            }
            if (condition.includes('Arthritis') || condition.includes('Blood Pressure')) {
                baseProbability += 15;
            }
        }
        
        if (age < 12) {
            if (condition.includes('Fever') || condition.includes('Cold')) {
                baseProbability += 15;
            }
        }

        return Math.min(baseProbability, 95);
    }

    // Estimate severity based on body part and symptom
    estimateSeverity(bodyPart, symptom) {
        const highSeverityParts = ['chest', 'head', 'abdomen'];
        const highSeveritySymptoms = ['severe', 'emergency', 'critical', 'unbearable'];
        
        if (highSeverityParts.includes(bodyPart)) {
            return 'high';
        }
        
        if (highSeveritySymptoms.some(s => symptom.toLowerCase().includes(s))) {
            return 'high';
        }
        
        return 'moderate';
    }

    // Assess age-related risks
    assessAgeRisk(age, analysis) {
        if (age > this.ageRiskFactors.elderly) {
            analysis.riskFactors.push('Elderly patient (65+) - higher risk for complications');
            analysis.urgency = this.increaseUrgency(analysis.urgency);
        } else if (age > this.ageRiskFactors.senior) {
            analysis.riskFactors.push('Senior patient (50+) - moderate risk factors');
            analysis.urgency = this.increaseUrgency(analysis.urgency);
        } else if (age < this.ageRiskFactors.child) {
            analysis.riskFactors.push('Pediatric patient - requires special attention');
            analysis.urgency = this.increaseUrgency(analysis.urgency);
        }
    }

    // Determine overall severity
    determineSeverity(analysis) {
        const highSeverityConditions = analysis.possibleConditions.filter(c => 
            c.severity === 'high' || c.probability > 80
        );
        
        if (analysis.severity === 'emergency' || highSeverityConditions.length > 0) {
            analysis.severity = 'emergency';
            analysis.urgency = 'critical';
        } else if (analysis.urgency === 'high' || highSeverityConditions.length > 2) {
            analysis.severity = 'severe';
            analysis.urgency = 'high';
        } else if (analysis.urgency === 'medium') {
            analysis.severity = 'moderate';
        } else {
            analysis.severity = 'mild';
        }
    }

    // Advanced AI Analysis with Machine Learning Insights
    async performAdvancedAnalysis(analysis, symptomsData) {
        try {
            // Predictive Analytics
            await this.generatePredictiveInsights(analysis, symptomsData);
            
            // Risk Assessment
            this.calculateRiskScore(analysis, symptomsData);
            
            // Suggested Diagnostic Tests
            this.suggestDiagnosticTests(analysis);
            
            // Mental Health Assessment
            this.assessMentalHealth(analysis, symptomsData);
            
            // Prevention Strategies
            this.generatePreventionStrategies(analysis, symptomsData);
            
            // Personalized Lifestyle Recommendations
            await this.generatePersonalizedLifestyleRecommendations(analysis, symptomsData);
            
        } catch (error) {
            console.error('Advanced analysis error:', error);
        }
    }

    // Generate Predictive Insights
    async generatePredictiveInsights(analysis, symptomsData) {
        const insights = [];
        
        // Predict potential complications
        if (analysis.possibleConditions.some(c => c.name.includes('Diabetes'))) {
            insights.push({
                type: 'complication_risk',
                message: 'High risk of cardiovascular complications. Regular heart monitoring recommended.',
                priority: 'high',
                action: 'Schedule cardiac evaluation'
            });
        }
        
        // Predict recovery timeline
        const recoveryTime = this.predictRecoveryTime(analysis);
        insights.push({
            type: 'recovery_prediction',
            message: `Estimated recovery time: ${recoveryTime}`,
            priority: 'medium',
            action: 'Follow treatment plan consistently'
        });
        
        // Predict seasonal patterns
        const seasonalRisk = this.assessSeasonalRisk(analysis);
        if (seasonalRisk) {
            insights.push({
                type: 'seasonal_risk',
                message: seasonalRisk.message,
                priority: 'medium',
                action: seasonalRisk.action
            });
        }
        
        // Predict medication needs
        const medicationNeeds = this.predictMedicationNeeds(analysis);
        insights.push({
            type: 'medication_prediction',
            message: medicationNeeds.message,
            priority: 'low',
            action: medicationNeeds.action
        });
        
        analysis.predictiveInsights = insights;
    }

    // Calculate Comprehensive Risk Score
    calculateRiskScore(analysis, symptomsData) {
        let riskScore = 0;
        const factors = [];
        
        // Age-related risk
        if (symptomsData.age > 65) {
            riskScore += 25;
            factors.push('Age over 65');
        } else if (symptomsData.age > 50) {
            riskScore += 15;
            factors.push('Age over 50');
        }
        
        // Symptom severity risk
        const highSeverityConditions = analysis.possibleConditions.filter(c => c.severity === 'high');
        riskScore += highSeverityConditions.length * 20;
        if (highSeverityConditions.length > 0) {
            factors.push('High severity symptoms');
        }
        
        // Multiple symptoms risk
        if (analysis.possibleConditions.length > 3) {
            riskScore += 15;
            factors.push('Multiple symptoms');
        }
        
        // Emergency keyword risk
        if (analysis.severity === 'emergency') {
            riskScore += 40;
            factors.push('Emergency indicators');
        }
        
        // Chronic condition indicators
        const chronicIndicators = this.assessChronicIndicators(analysis);
        riskScore += chronicIndicators.score;
        if (chronicIndicators.score > 0) {
            factors.push(chronicIndicators.reason);
        }
        
        analysis.riskScore = Math.min(riskScore, 100);
        analysis.riskFactors = factors;
    }

    // Suggest Diagnostic Tests
    suggestDiagnosticTests(analysis) {
        const tests = [];
        
        // Blood tests for various conditions
        if (analysis.possibleConditions.some(c => 
            ['Fever', 'Fatigue', 'Infection'].some(s => c.name.includes(s)))) {
            tests.push({
                name: 'Complete Blood Count (CBC)',
                reason: 'To check for infection, anemia, and overall health status',
                urgency: analysis.severity === 'emergency' ? 'stat' : 'routine'
            });
        }
        
        // Heart-related tests
        if (analysis.possibleConditions.some(c => 
            ['Heart', 'Chest', 'Breathing'].some(s => c.name.includes(s)))) {
            tests.push({
                name: 'ECG/EKG',
                reason: 'To evaluate heart rhythm and function',
                urgency: analysis.severity === 'emergency' ? 'stat' : 'urgent'
            });
            tests.push({
                name: 'Cardiac Enzymes',
                reason: 'To check for heart damage',
                urgency: analysis.severity === 'emergency' ? 'stat' : 'urgent'
            });
        }
        
        // Imaging tests
        if (analysis.possibleConditions.some(c => 
            ['Pain', 'Injury', 'Headache'].some(s => c.name.includes(s)))) {
            tests.push({
                name: 'X-ray/CT Scan',
                reason: 'To identify structural abnormalities or injuries',
                urgency: 'routine'
            });
        }
        
        // Metabolic tests
        if (analysis.possibleConditions.some(c => 
            ['Diabetes', 'Thyroid', 'Hormone'].some(s => c.name.includes(s)))) {
            tests.push({
                name: 'Metabolic Panel',
                reason: 'To assess organ function and metabolic status',
                urgency: 'routine'
            });
        }
        
        analysis.suggestedTests = tests;
    }

    // Mental Health Assessment
    assessMentalHealth(analysis, symptomsData) {
        const assessment = {
            stressLevel: 'low',
            depressionRisk: 'low',
            anxietyRisk: 'low',
            recommendations: []
        };
        
        // Analyze symptoms for mental health indicators
        const mentalHealthSymptoms = ['fatigue', 'headache', 'sleep', 'appetite'];
        const foundSymptoms = analysis.possibleConditions.filter(c => 
            mentalHealthSymptoms.some(s => c.name.toLowerCase().includes(s))
        );
        
        if (foundSymptoms.length >= 3) {
            assessment.stressLevel = 'moderate';
            assessment.anxietyRisk = 'moderate';
            assessment.recommendations.push('Consider stress management techniques');
        }
        
        if (symptomsData.age > 50) {
            assessment.recommendations.push('Regular mental health check-ups recommended');
        }
        
        // Duration-based assessment
        if (symptomsData.duration && symptomsData.duration.includes('month')) {
            assessment.depressionRisk = 'moderate';
            assessment.recommendations.push('Consider professional mental health evaluation');
        }
        
        analysis.mentalHealthAssessment = assessment;
    }

    // Generate Prevention Strategies
    generatePreventionStrategies(analysis, symptomsData) {
        const strategies = [];
        
        // Age-appropriate prevention
        if (symptomsData.age > 50) {
            strategies.push({
                category: 'cardiovascular',
                title: 'Heart Health Prevention',
                strategies: [
                    'Regular blood pressure monitoring',
                    'Low-sodium diet',
                    'Regular cardiovascular exercise',
                    'Annual cardiac check-ups'
                ]
            });
        }
        
        // Symptom-specific prevention
        if (analysis.possibleConditions.some(c => c.name.includes('Diabetes'))) {
            strategies.push({
                category: 'metabolic',
                title: 'Diabetes Prevention',
                strategies: [
                    'Maintain healthy weight',
                    'Regular blood sugar monitoring',
                    'Balanced diet with low glycemic foods',
                    'Regular physical activity'
                ]
            });
        }
        
        // Lifestyle prevention
        strategies.push({
            category: 'general',
            title: 'General Health Maintenance',
            strategies: [
                'Adequate sleep (7-8 hours)',
                'Stress management through meditation/yoga',
                'Regular health screenings',
                'Vaccination updates'
            ]
        });
        
        analysis.preventionStrategies = strategies;
    }

    // Generate Personalized Lifestyle Recommendations
    async generatePersonalizedLifestyleRecommendations(analysis, symptomsData) {
        const recommendations = [];
        
        // Diet recommendations based on conditions
        if (analysis.possibleConditions.some(c => c.name.includes('Blood Pressure'))) {
            recommendations.push({
                category: 'diet',
                title: 'Heart-Healthy Diet',
                items: [
                    'Reduce sodium intake to less than 1500mg/day',
                    'Increase potassium-rich foods (bananas, spinach)',
                    'Choose whole grains over refined grains',
                    'Limit processed foods and added sugars'
                ],
                priority: 'high'
            });
        }
        
        // Exercise recommendations
        const exerciseRec = this.generateExerciseRecommendations(analysis, symptomsData);
        recommendations.push(exerciseRec);
        
        // Sleep recommendations
        recommendations.push({
            category: 'sleep',
            title: 'Sleep Optimization',
            items: [
                'Maintain consistent sleep schedule',
                'Avoid screens 1 hour before bedtime',
                'Keep bedroom cool and dark',
                'Limit caffeine after 2 PM'
            ],
            priority: 'medium'
        });
        
        // Stress management
        recommendations.push({
            category: 'stress',
            title: 'Stress Management',
            items: [
                'Practice deep breathing exercises',
                'Consider mindfulness meditation',
                'Engage in hobbies you enjoy',
                'Maintain social connections'
            ],
            priority: 'medium'
        });
        
        analysis.lifestyleRecommendations = recommendations;
    }

    // Generate Exercise Recommendations
    generateExerciseRecommendations(analysis, symptomsData) {
        const baseRecommendation = {
            category: 'exercise',
            title: 'Personalized Exercise Plan',
            items: [],
            priority: 'medium'
        };
        
        if (symptomsData.age > 65) {
            baseRecommendation.items = [
                'Low-impact activities (walking, swimming)',
                'Balance exercises 3 times per week',
                'Strength training with light weights',
                'Flexibility and stretching exercises'
            ];
        } else if (symptomsData.age > 50) {
            baseRecommendation.items = [
                'Moderate cardio (30 minutes, 5 days/week)',
                'Strength training (2-3 days/week)',
                'Flexibility exercises',
                'Balance and coordination activities'
            ];
        } else {
            baseRecommendation.items = [
                '150 minutes moderate exercise per week',
                'Strength training (2 days/week)',
                'Include both cardio and flexibility',
                'Vary activities to prevent boredom'
            ];
        }
        
        // Adjust for current symptoms
        if (analysis.severity === 'emergency' || analysis.severity === 'severe') {
            baseRecommendation.items = ['Rest and avoid exercise until symptoms improve'];
            baseRecommendation.priority = 'high';
        }
        
        return baseRecommendation;
    }

    // Enhanced Recommendations Generator
    async generateEnhancedRecommendations(analysis, symptomsData) {
        const recommendations = [];
        
        // Basic recommendations (from original method)
        this.generateRecommendations(analysis);
        
        // Add personalized recommendations
        analysis.personalizedRecommendations = [
            ...this.getPersonalizedMedicalAdvice(analysis, symptomsData),
            ...this.getPersonalizedLifestyleAdvice(analysis, symptomsData),
            ...this.getPersonalizedFollowUpCare(analysis, symptomsData)
        ];
        
        // Generate follow-up schedule
        analysis.followUpSchedule = this.generateFollowUpSchedule(analysis, symptomsData);
    }

    // Get Personalized Medical Advice
    getPersonalizedMedicalAdvice(analysis, symptomsData) {
        const advice = [];
        
        // Age-specific advice
        if (symptomsData.age > 65) {
            advice.push({
                icon: '👴',
                category: 'senior_care',
                text: 'Consider consulting with a geriatric specialist for comprehensive care',
                priority: 'medium'
            });
        }
        
        // Condition-specific advice
        analysis.possibleConditions.forEach(condition => {
            if (condition.name.includes('Diabetes')) {
                advice.push({
                    icon: '🩸',
                    category: 'diabetes',
                    text: 'Monitor blood sugar levels regularly and maintain a diabetes-friendly diet',
                    priority: 'high'
                });
            }
            if (condition.name.includes('Heart')) {
                advice.push({
                    icon: '❤️',
                    category: 'cardiac',
                    text: 'Avoid strenuous activities until cleared by a cardiologist',
                    priority: 'high'
                });
            }
        });
        
        return advice;
    }

    // Get Personalized Lifestyle Advice
    getPersonalizedLifestyleAdvice(analysis, symptomsData) {
        const advice = [];
        
        // Stress management
        advice.push({
            icon: '🧘',
            category: 'stress',
            text: 'Practice 10 minutes of meditation daily to reduce stress and improve overall health',
            priority: 'medium'
        });
        
        // Hydration
        advice.push({
            icon: '💧',
            category: 'hydration',
            text: 'Drink 8 glasses of water daily, more if you have fever or are taking certain medications',
            priority: 'medium'
        });
        
        return advice;
    }

    // Get Personalized Follow-up Care
    getPersonalizedFollowUpCare(analysis, symptomsData) {
        const advice = [];
        
        if (analysis.severity === 'severe') {
            advice.push({
                icon: '📅',
                category: 'followup',
                text: 'Schedule follow-up within 48-72 hours to monitor symptom progression',
                priority: 'high'
            });
        } else if (analysis.severity === 'moderate') {
            advice.push({
                icon: '📅',
                category: 'followup',
                text: 'Schedule follow-up within 1-2 weeks if symptoms don\'t improve',
                priority: 'medium'
            });
        }
        
        return advice;
    }

    // Generate Follow-up Schedule
    generateFollowUpSchedule(analysis, symptomsData) {
        const schedule = {};
        
        switch (analysis.severity) {
            case 'emergency':
                schedule.immediate = 'Seek emergency care immediately';
                schedule.followup = 'Emergency department follow-up within 24 hours';
                break;
            case 'severe':
                schedule.immediate = 'Urgent medical consultation within 24 hours';
                schedule.followup = 'Follow-up appointment in 2-3 days';
                schedule.monitoring = 'Daily symptom tracking recommended';
                break;
            case 'moderate':
                schedule.immediate = 'Schedule doctor appointment within 3-5 days';
                schedule.followup = 'Follow-up in 1-2 weeks';
                schedule.monitoring = 'Monitor symptoms every 2-3 days';
                break;
            case 'mild':
                schedule.immediate = 'Self-care and monitoring';
                schedule.followup = 'Consult doctor if symptoms worsen or persist beyond 1 week';
                schedule.monitoring = 'Weekly check-ins recommended';
                break;
        }
        
        // Add age-specific follow-up
        if (symptomsData.age > 65) {
            schedule.additional = 'Consider geriatric specialist consultation';
        }
        
        return schedule;
    }

    // Calculate Confidence Score
    calculateConfidenceScore(analysis) {
        let confidence = 50; // Base confidence
        
        // More symptoms increase confidence
        if (analysis.possibleConditions.length > 0) {
            confidence += Math.min(analysis.possibleConditions.length * 5, 20);
        }
        
        // High severity conditions increase confidence
        const highSeverityCount = analysis.possibleConditions.filter(c => c.severity === 'high').length;
        confidence += highSeverityCount * 10;
        
        // Emergency indicators increase confidence
        if (analysis.severity === 'emergency') {
            confidence += 20;
        }
        
        // Risk score affects confidence
        if (analysis.riskScore > 70) {
            confidence += 15;
        }
        
        analysis.confidenceLevel = Math.min(confidence, 95);
    }

    // Helper Methods for Advanced Analysis
    predictRecoveryTime(analysis) {
        const baseTime = {
            'mild': '3-7 days',
            'moderate': '1-2 weeks',
            'severe': '2-4 weeks',
            'emergency': 'Depends on treatment'
        };
        
        return baseTime[analysis.severity] || '1-2 weeks';
    }

    assessSeasonalRisk(analysis) {
        const month = new Date().getMonth();
        const winterMonths = [11, 0, 1]; // Dec, Jan, Feb
        const fluSeason = winterMonths;
        
        if (fluSeason.includes(month) && 
            analysis.possibleConditions.some(c => c.name.includes('Fever') || c.name.includes('Cough'))) {
            return {
                message: 'Increased flu risk during current season. Consider flu vaccination if not already done.',
                action: 'Get flu shot and practice extra hygiene measures'
            };
        }
        
        return null;
    }

    predictMedicationNeeds(analysis) {
        const medications = [];
        
        if (analysis.possibleConditions.some(c => c.name.includes('Pain'))) {
            medications.push('Pain relievers (acetaminophen or NSAIDs)');
        }
        
        if (analysis.possibleConditions.some(c => c.name.includes('Fever'))) {
            medications.push('Antipyretics for fever management');
        }
        
        return {
            message: medications.length > 0 ? `Likely medications needed: ${medications.join(', ')}` : 'Over-the-counter medications may help with symptom management',
            action: 'Consult pharmacist for appropriate medication choices'
        };
    }

    assessChronicIndicators(analysis) {
        const chronicConditions = ['Diabetes', 'Hypertension', 'Arthritis', 'Heart Disease'];
        const foundChronic = analysis.possibleConditions.filter(c => 
            chronicConditions.some(cc => c.name.includes(cc))
        );
        
        return {
            score: foundChronic.length * 10,
            reason: foundChronic.length > 0 ? `Chronic condition indicators: ${foundChronic.map(c => c.name).join(', ')}` : ''
        };
    }

    // Generate basic recommendations
    generateRecommendations(analysis) {
        const recommendations = [];
        
        switch (analysis.severity) {
            case 'emergency':
                recommendations.push({
                    icon: '🚨',
                    text: 'Call emergency services immediately (108/112)'
                });
                recommendations.push({
                    icon: '📞',
                    text: 'Contact guardian/emergency contact'
                });
                recommendations.push({
                    icon: '🏥',
                    text: 'Go to nearest emergency room'
                });
                break;
                
            case 'severe':
                recommendations.push({
                    icon: '📅',
                    text: 'Book urgent doctor appointment within 24 hours'
                });
                recommendations.push({
                    icon: '💊',
                    text: 'Take prescribed pain medication if available'
                });
                recommendations.push({
                    icon: '👁️',
                    text: 'Monitor symptoms closely'
                });
                break;
                
            case 'moderate':
                recommendations.push({
                    icon: '📅',
                    text: 'Schedule doctor appointment within 3-5 days'
                });
                recommendations.push({
                    icon: '💧',
                    text: 'Stay hydrated and rest'
                });
                recommendations.push({
                    icon: '🌡️',
                    text: 'Monitor temperature and symptoms'
                });
                break;
                
            case 'mild':
                recommendations.push({
                    icon: '🏠',
                    text: 'Home care and rest recommended'
                });
                recommendations.push({
                    icon: '💊',
                    text: 'Over-the-counter medication may help'
                });
                recommendations.push({
                    icon: '📱',
                    text: 'Use AI chat for follow-up questions'
                });
                break;
        }
        
        analysis.recommendations = recommendations;
    }

    // Detect emergency situations
    detectEmergency(analysis) {
        if (analysis.severity === 'emergency') {
            analysis.emergencyActions = [
                'Call emergency services (108/112)',
                'Notify guardian immediately',
                'Prepare medical history for emergency responders',
                'Unlock doors for emergency access',
                'Gather current medications'
            ];
            
            // Trigger emergency notification system
            this.triggerEmergencyAlert(analysis);
        }
    }

    // Trigger emergency alert system
    async triggerEmergencyAlert(analysis) {
        try {
            // Get user information and guardian details
            const userInfo = await this.getUserInfo();
            
            if (userInfo && userInfo.guardian) {
                // Send SMS to guardian
                await this.sendEmergencySMS(userInfo.guardian.phone, {
                    patientName: userInfo.full_name,
                    severity: analysis.severity,
                    symptoms: analysis.possibleConditions.map(c => c.name).join(', '),
                    timestamp: new Date().toISOString()
                });
                
                // Send email notification
                await this.sendEmergencyEmail(userInfo.guardian.email, {
                    patientName: userInfo.full_name,
                    severity: analysis.severity,
                    analysis: analysis
                });
            }
            
            // Log emergency event
            await this.logEmergencyEvent(analysis);
            
        } catch (error) {
            console.error('Emergency alert failed:', error);
        }
    }

    // Send emergency SMS
    async sendEmergencySMS(phoneNumber, details) {
        // This would integrate with an SMS service
        console.log(`Emergency SMS sent to ${phoneNumber}:`, details);
        return true;
    }

    // Send emergency email
    async sendEmergencyEmail(email, details) {
        // This would integrate with an email service
        console.log(`Emergency email sent to ${email}:`, details);
        return true;
    }

    // Log emergency event
    async logEmergencyEvent(analysis) {
        try {
            await MedicalAI.request('/emergency-log', {
                method: 'POST',
                body: {
                    timestamp: analysis.timestamp,
                    severity: analysis.severity,
                    conditions: analysis.possibleConditions,
                    actions: analysis.emergencyActions
                }
            });
        } catch (error) {
            console.error('Failed to log emergency:', error);
        }
    }

    // Get user information
    async getUserInfo() {
        try {
            return await MedicalAI.request('/user/profile');
        } catch (error) {
            console.error('Failed to get user info:', error);
            return null;
        }
    }

    // Utility functions
    isEmergencySymptom(symptom, bodyPart) {
        const emergencySymptoms = ['chest pain', 'difficulty breathing', 'severe pain', 'unconscious'];
        const emergencyBodyParts = ['chest', 'head', 'abdomen'];
        
        return emergencySymptoms.some(s => symptom.toLowerCase().includes(s)) ||
               emergencyBodyParts.includes(bodyPart);
    }

    deduplicateAndSort(conditions) {
        const unique = conditions.filter((condition, index, self) =>
            index === self.findIndex((c) => c.name === condition.name)
        );
        
        // Normalize probabilities to sum to 100%
        const total = unique.reduce((sum, c) => sum + (c.probability || 0), 0);
        if (total > 0) {
            unique.forEach(c => {
                c.probability = Math.round(((c.probability || 0) / total) * 100);
            });
            
            // Adjust the first one if rounding leads to 99 or 101
            const newTotal = unique.reduce((sum, c) => sum + c.probability, 0);
            if (newTotal !== 100 && unique.length > 0) {
                unique[0].probability += (100 - newTotal);
            }
        }
        
        return unique.sort((a, b) => b.probability - a.probability);
    }

    increaseUrgency(current) {
        const urgencyLevels = ['low', 'medium', 'high', 'critical'];
        const currentIndex = urgencyLevels.indexOf(current);
        return urgencyLevels[Math.min(currentIndex + 1, urgencyLevels.length - 1)];
    }

    adjustForDuration(analysis) {
        const duration = analysis.duration;
        
        if (duration === 'few-hours' || duration === '1-day') {
            // Acute conditions might be more urgent
            analysis.urgency = this.increaseUrgency(analysis.urgency);
        } else if (duration === 'several-months') {
            // Chronic conditions might need specialist care
            analysis.recommendations.push({
                icon: '��',
                text: 'Consider specialist consultation for chronic symptoms'
            });
        }
    }

    estimateSymptomSeverity(symptom) {
        const severeSymptoms = ['chest pain', 'difficulty breathing', 'severe', 'emergency'];
        const moderateSymptoms = ['pain', 'fever', 'cough', 'nausea'];
        
        if (severeSymptoms.some(s => symptom.includes(s))) {
            return 'high';
        } else if (moderateSymptoms.some(s => symptom.includes(s))) {
            return 'moderate';
        }
        
        return 'low';
    }
}

// Initialize the analyzer
const medicalAIAnalyzer = new MedicalAIAnalyzer();

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = MedicalAIAnalyzer;
}
