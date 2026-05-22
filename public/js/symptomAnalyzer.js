// AI Symptom Visual Analyzer JavaScript
document.addEventListener('DOMContentLoaded', function() {
    // Check authentication
    const token = localStorage.getItem('mas_token');
    if (!token) {
        window.location.href = '/login.html';
        return;
    }
    
    // Initialize the analyzer
    new SymptomAnalyzer();
});

class SymptomAnalyzer {
    constructor() {
        this.selectedBodyPart = null;
        this.symptoms = [];
        this.selectedSeverity = 'moderate';
        this.token = localStorage.getItem('mas_token');
        this.init();
    }

    init() {
        this.setupBodyMap();
        this.setupSeverityButtons();
        this.loadSavedSymptoms();
        this.updateUI();
    }

    setupBodyMap() {
        const bodyParts = document.querySelectorAll('.body-part');
        bodyParts.forEach(part => {
            part.addEventListener('click', (e) => {
                this.selectBodyPart(e.target);
            });

            part.addEventListener('mouseenter', (e) => {
                this.highlightBodyPart(e.target);
            });

            part.addEventListener('mouseleave', (e) => {
                this.unhighlightBodyPart(e.target);
            });
        });
    }

    setupSeverityButtons() {
        const severityButtons = document.querySelectorAll('.severity-btn');
        severityButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.selectSeverity(e.target.dataset.severity);
            });
        });
    }

    selectBodyPart(element) {
        // Remove previous selection
        document.querySelectorAll('.body-part').forEach(part => {
            part.classList.remove('selected');
        });

        // Add selection to clicked part
        element.classList.add('selected');
        this.selectedBodyPart = {
            element: element,
            name: element.dataset.name,
            part: element.dataset.part
        };

        // Update UI
        this.updatePartDetails();
        this.updateSelectedPartDisplay();
    }

    highlightBodyPart(element) {
        if (!element.classList.contains('selected')) {
            element.style.filter = 'brightness(1.2)';
            element.style.cursor = 'pointer';
        }
    }

    unhighlightBodyPart(element) {
        if (!element.classList.contains('selected')) {
            element.style.filter = 'brightness(1)';
        }
    }

    selectSeverity(severity) {
        this.selectedSeverity = severity;
        
        // Update button states
        document.querySelectorAll('.severity-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`.severity-btn[data-severity="${severity}"]`).classList.add('active');
    }

    updatePartDetails() {
        const partDetails = document.getElementById('partDetails');
        const existingSymptoms = this.symptoms.filter(s => s.bodyPart === this.selectedBodyPart.part);
        
        partDetails.innerHTML = `
            <h3>${this.selectedBodyPart.name}</h3>
            <div class="part-symptoms">
                ${existingSymptoms.length > 0 ? `
                    <h4>Current Symptoms:</h4>
                    <div class="symptom-list">
                        ${existingSymptoms.map(symptom => `
                            <div class="symptom-item severity-${symptom.severity}">
                                <span class="symptom-text">${symptom.description}</span>
                                <span class="symptom-severity">${symptom.severity}</span>
                                <button onclick="symptomAnalyzer.removeSymptom('${symptom.id}')" class="remove-btn">×</button>
                            </div>
                        `).join('')}
                    </div>
                ` : '<p>No symptoms recorded for this area</p>'}
            </div>
        `;
    }

    updateSelectedPartDisplay() {
        const selectedPart = document.getElementById('selectedPart');
        selectedPart.innerHTML = `
            <span class="part-indicator">📍 ${this.selectedBodyPart.name}</span>
        `;
    }

    addSymptom() {
        if (!this.selectedBodyPart) {
            alert('Please select a body part first');
            return;
        }

        const description = document.getElementById('symptomDescription').value.trim();
        const duration = document.getElementById('symptomDuration').value;

        if (!description) {
            alert('Please describe your symptoms');
            return;
        }

        // Create symptom object
        const symptom = {
            id: Date.now().toString(),
            bodyPart: this.selectedBodyPart.part,
            bodyPartName: this.selectedBodyPart.name,
            description: description,
            severity: this.selectedSeverity,
            duration: duration,
            timestamp: new Date().toISOString()
        };

        // Add to symptoms array
        this.symptoms.push(symptom);

        // Update body part visualization
        this.updateBodyPartVisualization();

        // Clear form
        document.getElementById('symptomDescription').value = '';
        document.getElementById('symptomDuration').value = 'hours';

        // Update UI
        this.updatePartDetails();
        this.updateTimeline();
        this.runQuickAnalysis();

        // Save to localStorage
        this.saveSymptoms();

        // Show success feedback
        this.showFeedback('Symptom added successfully!');
    }

    removeSymptom(symptomId) {
        this.symptoms = this.symptoms.filter(s => s.id !== symptomId);
        this.updateBodyPartVisualization();
        this.updatePartDetails();
        this.updateTimeline();
        this.runQuickAnalysis();
        this.saveSymptoms();
        this.showFeedback('Symptom removed');
    }

    updateBodyPartVisualization() {
        // Clear all body part styling
        document.querySelectorAll('.body-part').forEach(part => {
            part.classList.remove('mild', 'moderate', 'severe');
        });

        // Apply severity styling based on symptoms
        this.symptoms.forEach(symptom => {
            const partElement = document.querySelector(`[data-part="${symptom.bodyPart}"]`);
            if (partElement) {
                partElement.classList.add(symptom.severity);
            }
        });
    }

    updateTimeline() {
        const timelineContent = document.getElementById('timelineContent');
        
        if (this.symptoms.length === 0) {
            timelineContent.innerHTML = '<p>No symptoms recorded yet</p>';
            return;
        }

        // Sort symptoms by timestamp
        const sortedSymptoms = [...this.symptoms].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

        timelineContent.innerHTML = `
            <div class="timeline-items">
                ${sortedSymptoms.map(symptom => `
                    <div class="timeline-item severity-${symptom.severity}">
                        <div class="timeline-time">${new Date(symptom.timestamp).toLocaleString()}</div>
                        <div class="timeline-content">
                            <strong>${symptom.bodyPartName}:</strong> ${symptom.description}
                            <div class="timeline-meta">
                                Severity: ${symptom.severity} | Duration: ${symptom.duration}
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    }

    async runQuickAnalysis() {
        if (this.symptoms.length === 0) return;

        const diagnosisContent = document.getElementById('diagnosisContent');
        diagnosisContent.innerHTML = '<div class="analysis-loading">🤖 Analyzing symptoms...</div>';

        try {
            // Simulate AI analysis (in real implementation, this would call your AI service)
            setTimeout(() => {
                const analysis = this.generateAIAnalysis();
                diagnosisContent.innerHTML = this.formatDiagnosis(analysis);
                
                // Update recommendations
                this.updateRecommendations(analysis);
            }, 1500);

        } catch (error) {
            diagnosisContent.innerHTML = '<div class="analysis-error">❌ Analysis failed. Please try again.</div>';
        }
    }

    generateAIAnalysis() {
        // Simulated AI analysis based on symptoms
        const symptomPatterns = this.analyzeSymptomPatterns();
        const severityScore = this.calculateSeverityScore();
        const possibleConditions = this.identifyPossibleConditions();
        const urgency = this.determineUrgency();

        return {
            patterns: symptomPatterns,
            severityScore: severityScore,
            possibleConditions: possibleConditions,
            urgency: urgency,
            confidence: this.calculateConfidence(),
            recommendations: this.generateRecommendations()
        };
    }

    analyzeSymptomPatterns() {
        const patterns = [];
        
        // Group symptoms by body region
        const regions = {};
        this.symptoms.forEach(symptom => {
            if (!regions[symptom.bodyPart]) {
                regions[symptom.bodyPart] = [];
            }
            regions[symptom.bodyPart].push(symptom);
        });

        // Analyze patterns
        Object.keys(regions).forEach(region => {
            const regionSymptoms = regions[region];
            const severityCount = regionSymptoms.filter(s => s.severity === 'severe').length;
            
            if (severityCount > 0) {
                patterns.push({
                    region: region,
                    severity: 'high',
                    symptoms: regionSymptoms.map(s => s.description)
                });
            } else if (regionSymptoms.length > 1) {
                patterns.push({
                    region: region,
                    severity: 'moderate',
                    symptoms: regionSymptoms.map(s => s.description)
                });
            }
        });

        return patterns;
    }

    calculateSeverityScore() {
        const severityWeights = { mild: 1, moderate: 2, severe: 3 };
        const totalScore = this.symptoms.reduce((sum, symptom) => {
            return sum + severityWeights[symptom.severity];
        }, 0);
        
        return Math.min(100, (totalScore / this.symptoms.length) * 33);
    }

    identifyPossibleConditions() {
        // Simplified condition identification based on symptom patterns
        const conditions = [];
        
        const chestSymptoms = this.symptoms.filter(s => s.bodyPart === 'chest');
        const headSymptoms = this.symptoms.filter(s => s.bodyPart === 'head');
        const abdomenSymptoms = this.symptoms.filter(s => s.bodyPart === 'abdomen');

        if (chestSymptoms.length > 0 && chestSymptoms.some(s => s.description.includes('pain'))) {
            conditions.push({
                name: 'Cardiac Issue',
                probability: 0.3,
                symptoms: chestSymptoms.map(s => s.description)
            });
        }

        if (headSymptoms.length > 0 && headSymptoms.some(s => s.description.includes('headache'))) {
            conditions.push({
                name: 'Migraine/Tension Headache',
                probability: 0.6,
                symptoms: headSymptoms.map(s => s.description)
            });
        }

        if (abdomenSymptoms.length > 0 && abdomenSymptoms.some(s => s.description.includes('pain'))) {
            conditions.push({
                name: 'Gastrointestinal Issue',
                probability: 0.4,
                symptoms: abdomenSymptoms.map(s => s.description)
            });
        }

        return conditions.sort((a, b) => b.probability - a.probability);
    }

    determineUrgency() {
        const severeSymptoms = this.symptoms.filter(s => s.severity === 'severe');
        const emergencyKeywords = ['chest pain', 'difficulty breathing', 'unconscious', 'severe bleeding'];
        
        if (severeSymptoms.length > 0 || this.symptoms.some(s => 
            emergencyKeywords.some(keyword => s.description.toLowerCase().includes(keyword)))) {
            return 'urgent';
        } else if (severeSymptoms.length > 1) {
            return 'high';
        } else if (this.symptoms.length > 3) {
            return 'medium';
        } else {
            return 'low';
        }
    }

    calculateConfidence() {
        const baseConfidence = 0.7;
        const symptomCount = this.symptoms.length;
        const detailBonus = Math.min(0.2, symptomCount * 0.05);
        
        return Math.min(0.95, baseConfidence + detailBonus);
    }

    generateRecommendations() {
        const recommendations = [];
        const urgency = this.determineUrgency();

        if (urgency === 'urgent') {
            recommendations.push({
                type: 'emergency',
                text: 'Seek immediate medical attention',
                action: 'call_emergency'
            });
        }

        recommendations.push({
            type: 'consultation',
            text: 'Schedule a doctor\'s appointment for proper evaluation',
            action: 'book_appointment'
        });

        if (this.symptoms.some(s => s.duration === 'chronic')) {
            recommendations.push({
                type: 'monitoring',
                text: 'Continue monitoring symptoms and maintain a symptom diary',
                action: 'track_symptoms'
            });
        }

        return recommendations;
    }

    formatDiagnosis(analysis) {
        return `
            <div class="diagnosis-result">
                <div class="confidence-score">
                    <strong>AI Confidence:</strong> 
                    <div class="confidence-bar">
                        <div class="confidence-fill" style="width: ${analysis.confidence * 100}%"></div>
                    </div>
                    <span class="confidence-text">${Math.round(analysis.confidence * 100)}%</span>
                </div>
                
                <div class="severity-assessment">
                    <strong>Overall Severity:</strong> 
                    <span class="severity-badge severity-${this.getSeverityLevel(analysis.severityScore)}">
                        ${this.getSeverityLevel(analysis.severityScore).toUpperCase()}
                    </span>
                    <div class="severity-score">${Math.round(analysis.severityScore)}/100</div>
                </div>
                
                <div class="possible-conditions">
                    <strong>Possible Conditions:</strong>
                    <div class="conditions-list">
                        ${analysis.possibleConditions.map(condition => `
                            <div class="condition-item">
                                <span class="condition-name">${condition.name}</span>
                                <span class="condition-probability">${Math.round(condition.probability * 100)}%</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
                
                <div class="urgency-indicator">
                    <strong>Recommended Action:</strong>
                    <span class="urgency-badge urgency-${analysis.urgency}">${analysis.urgency.toUpperCase()}</span>
                </div>
            </div>
        `;
    }

    getSeverityLevel(score) {
        if (score >= 70) return 'severe';
        if (score >= 40) return 'moderate';
        return 'mild';
    }

    updateRecommendations(analysis) {
        const recommendationsContent = document.getElementById('recommendationsContent');
        
        recommendationsContent.innerHTML = `
            <div class="recommendations-list">
                ${analysis.recommendations.map(rec => `
                    <div class="recommendation-item ${rec.type}">
                        <div class="recommendation-text">${rec.text}</div>
                        ${rec.action === 'book_appointment' ? 
                            '<button onclick="symptomAnalyzer.bookAppointment()" class="btn btn-sm btn-primary">Book Now</button>' : 
                            rec.action === 'call_emergency' ? 
                            '<button onclick="symptomAnalyzer.callEmergency()" class="btn btn-sm btn-danger">Call Emergency</button>' : 
                            ''
                        }
                    </div>
                `).join('')}
            </div>
        `;
    }

    async runFullAnalysis() {
        if (this.symptoms.length === 0) {
            alert('Please add symptoms first');
            return;
        }

        // Show loading state
        const diagnosisContent = document.getElementById('diagnosisContent');
        diagnosisContent.innerHTML = '<div class="analysis-loading">🔬 Running comprehensive AI analysis...</div>';

        // Simulate comprehensive analysis
        setTimeout(() => {
            const analysis = this.generateAIAnalysis();
            diagnosisContent.innerHTML = this.formatComprehensiveDiagnosis(analysis);
            this.updateRecommendations(analysis);
            this.showFeedback('Comprehensive analysis complete!');
        }, 2000);
    }

    formatComprehensiveDiagnosis(analysis) {
        return `
            <div class="comprehensive-diagnosis">
                <h4>🧬 Comprehensive AI Analysis</h4>
                
                <div class="analysis-summary">
                    <div class="summary-item">
                        <span class="summary-label">Total Symptoms:</span>
                        <span class="summary-value">${this.symptoms.length}</span>
                    </div>
                    <div class="summary-item">
                        <span class="summary-label">Affected Areas:</span>
                        <span class="summary-value">${new Set(this.symptoms.map(s => s.bodyPartName)).size}</span>
                    </div>
                    <div class="summary-item">
                        <span class="summary-label">Severity Score:</span>
                        <span class="summary-value">${Math.round(analysis.severityScore)}/100</span>
                    </div>
                </div>
                
                <div class="pattern-analysis">
                    <h5>Symptom Patterns:</h5>
                    ${analysis.patterns.map(pattern => `
                        <div class="pattern-item">
                            <strong>${pattern.region}:</strong> ${pattern.severity} severity
                            <div class="pattern-symptoms">${pattern.symptoms.join(', ')}</div>
                        </div>
                    `).join('')}
                </div>
                
                ${this.formatDiagnosis(analysis)}
            </div>
        `;
    }

    clearAllSymptoms() {
        if (confirm('Are you sure you want to clear all symptoms?')) {
            this.symptoms = [];
            this.updateBodyPartVisualization();
            this.updatePartDetails();
            this.updateTimeline();
            document.getElementById('diagnosisContent').innerHTML = '<p>Add symptoms to get AI analysis</p>';
            document.getElementById('recommendationsContent').innerHTML = '<p>Add symptoms for personalized recommendations</p>';
            this.saveSymptoms();
            this.showFeedback('All symptoms cleared');
        }
    }

    exportReport() {
        if (this.symptoms.length === 0) {
            alert('No symptoms to export');
            return;
        }

        const report = this.generateReport();
        const blob = new Blob([report], { type: 'text/plain' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `symptom-report-${new Date().toISOString().split('T')[0]}.txt`;
        a.click();
        window.URL.revokeObjectURL(url);
        
        this.showFeedback('Report exported successfully!');
    }

    generateReport() {
        const analysis = this.generateAIAnalysis();
        
        return `
SYMPTOM ANALYSIS REPORT
======================
Date: ${new Date().toLocaleString()}
Total Symptoms: ${this.symptoms.length}

SYMPTOM DETAILS:
---------------
${this.symptoms.map(s => `
• ${s.bodyPartName}: ${s.description}
  Severity: ${s.severity}
  Duration: ${s.duration}
  Time: ${new Date(s.timestamp).toLocaleString()}
`).join('\n')}

AI ANALYSIS:
------------
Overall Severity: ${this.getSeverityLevel(analysis.severityScore).toUpperCase()} (${Math.round(analysis.severityScore)}/100)
Confidence: ${Math.round(analysis.confidence * 100)}%
Urgency: ${analysis.urgency.toUpperCase()}

Possible Conditions:
${analysis.possibleConditions.map(c => `• ${c.name} (${Math.round(c.probability * 100)}% probability)`).join('\n')}

Recommendations:
${analysis.recommendations.map(r => `• ${r.text}`).join('\n')}

======================
Generated by Medical AI System
        `;
    }

    bookAppointment() {
        // Create symptoms summary for booking
        const symptomsSummary = this.symptoms.map(s => `${s.bodyPartName}: ${s.description}`).join('; ');
        window.location.href = `/ai-booking.html?symptoms=${encodeURIComponent(symptomsSummary)}`;
    }

    callEmergency() {
        if (confirm('Call emergency services (911)?')) {
            window.location.href = 'tel:911';
        }
    }

    showFeedback(message) {
        // Create feedback element
        const feedback = document.createElement('div');
        feedback.className = 'feedback-toast';
        feedback.textContent = message;
        document.body.appendChild(feedback);

        // Remove after 3 seconds
        setTimeout(() => {
            feedback.remove();
        }, 3000);
    }

    saveSymptoms() {
        localStorage.setItem('symptomAnalyzer_data', JSON.stringify(this.symptoms));
    }

    loadSavedSymptoms() {
        const saved = localStorage.getItem('symptomAnalyzer_data');
        if (saved) {
            this.symptoms = JSON.parse(saved);
            this.updateBodyPartVisualization();
            this.updateTimeline();
            if (this.symptoms.length > 0) {
                this.runQuickAnalysis();
            }
        }
    }

    updateUI() {
        // Initialize severity selection
        this.selectSeverity('moderate');
    }
}

// Initialize the symptom analyzer
let symptomAnalyzer;
document.addEventListener('DOMContentLoaded', function() {
    symptomAnalyzer = new SymptomAnalyzer();
});

// Global functions for HTML onclick handlers
window.addSymptom = () => symptomAnalyzer.addSymptom();
window.runFullAnalysis = () => symptomAnalyzer.runFullAnalysis();
window.clearAllSymptoms = () => symptomAnalyzer.clearAllSymptoms();
window.exportReport = () => symptomAnalyzer.exportReport();
window.bookAppointment = () => symptomAnalyzer.bookAppointment();
