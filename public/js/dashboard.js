// Dashboard JavaScript - Consolidated & Premium
document.addEventListener('DOMContentLoaded', function() {
    if (!MedicalAI.token()) {
        window.location.href = '/login.html';
        return;
    }
    initializeDashboard();
});

async function initializeDashboard() {
    try {
        await loadDashboardData();
        loadPrescriptions();
        setInterval(refreshDashboard, 5 * 60 * 1000); // Refresh every 5 mins
    } catch (error) {
        console.error('Initialization error:', error);
    }
}

async function loadDashboardData() {
    const loadElement = document.getElementById('appointmentsList');
    const guardianNameElement = document.getElementById('guardianName');
    const guardianPhoneElement = document.getElementById('guardianPhone');
    
    // 1. Load User Info
    try {
        const me = await MedicalAI.request('/me');
        if (me.full_name) {
            const uName = document.getElementById('userName');
            if (uName) uName.textContent = me.full_name;
            ['navUserName', 'dropdownUserName'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.textContent = me.full_name;
            });
        }
        if (guardianNameElement) guardianNameElement.textContent = me.guardian_name || 'Not set';
        if (guardianPhoneElement) guardianPhoneElement.textContent = me.guardian_phone || 'Not set';
        updateBMIDisplay(me);
    } catch (e) {
        console.error('User info load error:', e);
    }

    // 2. Load Appointments
    try {
        const apps = await MedicalAI.request('/appointments');
        const appointments = Array.isArray(apps) ? apps : [];
        const now = Date.now();
        const oneHourBuffer = 3600000;
        
        console.log('Daily Appointments fetched:', appointments);
        const upcomingApps = appointments.filter(app => {
            if (!app.slot_at) return false;
            // Handle MySQL date format or already stringified ISO
            const dateStr = String(app.slot_at).replace(' ', 'T');
            const appointmentTime = new Date(dateStr).getTime();
            
            if (isNaN(appointmentTime)) {
                console.warn('Invalid date for appointment:', app);
                return false;
            }
            
            const status = (app.status || '').toLowerCase();
            const isUpcoming = (appointmentTime + 3600000) > now; 
            const hasValidStatus = ['scheduled', 'priority', 'confirmed', 'booked'].includes(status);
            
            return isUpcoming && hasValidStatus;
        });

        if (document.getElementById('upcomingAppointments')) {
            document.getElementById('upcomingAppointments').textContent = upcomingApps.length;
        }

        // Updated count logic: Show active appointments only
        if (document.getElementById('totalAppointments')) {
            document.getElementById('totalAppointments').textContent = upcomingApps.length;
        }

        finalizeHealthScore(appointments.length);
        
        // Debug: Log if empty but data exists
        if (appointments.length > 0 && upcomingApps.length === 0) {
            console.log('Appointments found but all filtered out or invalid dates:', appointments);
        }

        displayAppointments(upcomingApps, loadElement);
    } catch (e) {
        console.error('Appointments load error:', e);
        if (loadElement) {
            loadElement.innerHTML = `
                <div class="error-state">
                    <div class="error-icon">⚠️</div>
                    <h3>Unable to load appointments</h3>
                    <p>Check database or refresh</p>
                </div>
            `;
        }
    }

    // 3. Load Health Score
    try {
        const healthData = await MedicalAI.request('/health/dashboard');
        const healthScore = healthData ? (healthData.health_score || 85) : 85;
        if (document.getElementById('healthScore')) {
            document.getElementById('healthScore').textContent = healthScore;
        }
    } catch (e) {
        console.error('Health score load error:', e);
    }
}

function updateBMIDisplay(me) {
    const bmiValueEl = document.getElementById('bmiValue');
    const bmiStatusEl = document.getElementById('bmiStatus');
    const heightEl = document.getElementById('dispHeight');
    const weightEl = document.getElementById('dispWeight');

    if (me.height_cm && me.weight_kg) {
        const heightM = me.height_cm / 100;
        const bmi = (me.weight_kg / (heightM * heightM)).toFixed(1);
        
        if (bmiValueEl) bmiValueEl.textContent = bmi;
        if (heightEl) heightEl.textContent = me.height_cm + ' cm';
        if (weightEl) weightEl.textContent = me.weight_kg + ' kg';
        
        if (bmiStatusEl) {
            if (bmi < 18.5) {
                bmiStatusEl.textContent = 'Underweight';
                bmiStatusEl.className = 'health-status moderate';
            } else if (bmi < 25) {
                bmiStatusEl.textContent = 'Healthy';
                bmiStatusEl.className = 'health-status good';
            } else if (bmi < 30) {
                bmiStatusEl.textContent = 'Overweight';
                bmiStatusEl.className = 'health-status moderate';
            } else {
                bmiStatusEl.textContent = 'Obese';
                bmiStatusEl.className = 'health-status needs-attention';
            }
        }
        bmiStatusEl.style.cursor = 'pointer';
    }

    // Update Health Score
    updateHealthScore(me);
}

function updateHealthScore(me) {
    const healthScoreEl = document.getElementById('healthScore');
    if (!healthScoreEl) return;

    let score = 0;
    // Points for profile completeness
    if (me.full_name) score += 20;
    if (me.height_cm && me.weight_kg) score += 30;
    if (me.guardian_name && me.guardian_phone) score += 20;
    
    healthScoreEl.textContent = score;
}

function finalizeHealthScore(appointmentCount) {
    const healthScoreEl = document.getElementById('healthScore');
    if (!healthScoreEl) return;
    
    let baseScore = parseInt(healthScoreEl.textContent) || 0;
    if (isNaN(baseScore)) baseScore = 0;
    
    // Add up to 30 points for health engagement
    const engagementScore = Math.min(30, appointmentCount * 10);
    const finalScore = baseScore + engagementScore;
    
    healthScoreEl.textContent = finalScore;
    
    // Color coding
    if (finalScore > 80) healthScoreEl.style.color = '#2ecc71';
    else if (finalScore > 50) healthScoreEl.style.color = '#f1c40f';
    else healthScoreEl.style.color = '#e74c3c';
}

function displayAppointments(upcomingApps, container) {
    if (!container) return;
    
    if (!upcomingApps.length) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">📅</div>
                <h3>No upcoming appointments</h3>
                <p>Book your first AI-powered appointment to get started</p>
                <button class="btn btn-primary" onclick="window.location.href='/ai-booking.html'">
                    Book Appointment
                </button>
            </div>
        `;
        return;
    }
    
    container.innerHTML = upcomingApps
        .map((app, index) => `
            <div class="appointment-card" style="animation-delay: ${index * 0.1}s">
                <div class="appointment-header">
                    <div class="appointment-info">
                        <h4>Dr. ${app.doctor_name || 'General Physician'}</h4>
                        <span class="appointment-specialty">${app.specialty || 'Medical Consultation'}</span>
                    </div>
                    <div class="appointment-status ${app.status}">
                        ${app.status === 'priority' ? '🚨 PRIORITY' : (app.status || 'Scheduled')}
                    </div>
                </div>
                <div class="appointment-details">
                    <div class="appointment-detail">
                        <span class="detail-icon">🏥</span>
                        <span>${app.hospital || 'Medical Center'}</span>
                    </div>
                    <div class="appointment-detail">
                        <span class="detail-icon">📅</span>
                        <span>${new Date(app.slot_at).toLocaleDateString()}</span>
                    </div>
                    <div class="appointment-detail">
                        <span class="detail-icon">⏰</span>
                        <span>${new Date(app.slot_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                    </div>
                </div>
                ${app.notes ? `<div class="appointment-notes">${app.notes}</div>` : ''}
                <div class="appointment-actions" style="margin-top: 15px; display: flex !important; gap: 10px;">
                    <a href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(app.hospital || 'Hospital')}" 
                       target="_blank" 
                       class="btn directions-btn" 
                       style="background: #00d4ff !important; color: #141929 !important; font-size: 0.85rem !important; padding: 8px 16px !important; border-radius: 8px !important; display: flex !important; align-items: center !important; gap: 8px !important; text-decoration: none !important; font-weight: 700 !important; box-shadow: 0 4px 15px rgba(0, 212, 255, 0.3) !important;">
                        <span>📍 Get Directions</span>
                    </a>
                </div>
            </div>
        `)
        .join('');
}

async function loadPrescriptions() {
    const prescriptionsList = document.getElementById('prescriptions-list');
    if (!prescriptionsList) return;

    try {
        const prescriptions = await MedicalAI.request('/prescriptions');
        
        if (!prescriptions || !prescriptions.length) {
            prescriptionsList.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">💊</div>
                    <h3>No prescriptions yet</h3>
                    <p>Your prescriptions will appear here after your appointments</p>
                </div>
            `;
            return;
        }
        
        const recentPrescriptions = (Array.isArray(prescriptions) ? prescriptions : []).slice(0, 3);
        
        prescriptionsList.innerHTML = recentPrescriptions.map(prescription => `
            <div class="prescription-card">
                <div class="prescription-header">
                    <div class="prescription-info">
                        <h4>Dr. ${prescription.doctor_name}</h4>
                        <span class="prescription-date">${new Date(prescription.prescription_date).toLocaleDateString()}</span>
                    </div>
                    <div class="prescription-status active">Active</div>
                </div>
                <div class="prescription-details">
                    <div class="prescription-diagnosis">
                        <strong>Diagnosis:</strong> ${prescription.diagnosis}
                    </div>
                    <div class="prescription-medicines">
                        <strong>Medicines:</strong>
                        <ul>
                            ${JSON.parse(prescription.medicines).map(med => `
                                <li>${med.name} - ${med.dosage}, ${med.frequency}</li>
                            `).join('')}
                        </ul>
                    </div>
                </div>
            </div>
        `).join('');
        
    } catch (error) {
        console.error('Prescriptions load error:', error);
        prescriptionsList.innerHTML = '<p class="error-text">Unable to load prescriptions</p>';
    }
}

function generateReport() {
    alert("Generating your personalized Health Analytics Report...");
    window.print();
}

async function handleGlobalEmergency() {
    const symptomInput = prompt("🚨 EMERGENCY PROTOCOL\n\nPlease briefly state the main symptom (e.g., chest pain, breathing difficulty) or leave blank for general emergency:");
    
    if (symptomInput === null) return; // User cancelled

    const btn = document.getElementById('emergencyBtn');
    if (btn) {
        btn.style.pointerEvents = 'none';
        btn.innerHTML = '⌛';
    }

    // Get Geolocation
    let locationData = { symptoms: symptomInput };
    if ("geolocation" in navigator) {
        try {
            const position = await new Promise((resolve, reject) => {
                navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000 });
            });
            locationData.latitude = position.coords.latitude;
            locationData.longitude = position.coords.longitude;
        } catch (geoErr) {
            console.warn("Geolocation failed:", geoErr.message);
        }
    }

    try {
        const res = await MedicalAI.request('/emergency', { 
            method: 'POST',
            body: locationData
        });
        
        const modal = document.createElement('div');
        modal.className = 'emergency-activation-overlay';
        modal.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0,0,0,0.9); backdrop-filter: blur(15px);
            display: flex; align-items: center; justify-content: center;
            z-index: 99999; color: white; text-align: center; padding: 20px;
        `;
        modal.innerHTML = `
            <div style="max-width: 600px; animation: scaleIn 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);">
                <div style="font-size: 5rem; margin-bottom: 20px; animation: pulse 1s infinite;">🚑</div>
                <h2 style="font-size: 2.5rem; color: #ff4757; margin-bottom: 10px; font-weight: 800;">EMERGENCY PROTOCOL ACTIVE</h2>
                <div style="background: rgba(255, 255, 255, 0.1); padding: 20px; border-radius: 15px; margin-bottom: 25px;">
                    <p style="font-size: 1.2rem; line-height: 1.6; margin-bottom: 15px;">
                        ${res.message}<br>
                        <strong>Patient Profile Shared:</strong> Age ${res.vitals?.age || 'N/A'}, Blood ${res.vitals?.blood || 'N/A'}.
                    </p>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; text-align: left;">
                        <div style="padding: 10px; background: rgba(0,0,0,0.3); border-radius: 8px;">
                            <small style="color: #636e72;">DEPARTMENT ALERTED</small><br>
                            <strong style="color: #ff4757;">${res.specialty || "Emergency"}</strong>
                        </div>
                        <div style="padding: 10px; background: rgba(0,0,0,0.3); border-radius: 8px;">
                            <small style="color: #636e72;">PHYSICIAN ASSIGNED</small><br>
                            <strong>Dr. ${res.doctor || "Medical Team"}</strong>
                        </div>
                    </div>
                </div>
                <div style="display: flex; gap: 15px; justify-content: center;">
                    <button onclick="window.open('https://www.google.com/maps/search/' + encodeURIComponent('${res.hospital || "Hospital"}'), '_blank')" style="padding: 15px 35px; background: linear-gradient(135deg, #2ecc71, #27ae60); border: none; border-radius: 12px; color: white; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 10px;">
                        <span>OPEN MAPS</span> 🌐
                    </button>
                    <button onclick="location.reload()" style="padding: 15px 35px; background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.2); border-radius: 12px; color: white; font-weight: 700; cursor: pointer;">
                        DASHBOARD
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);

        // Auto-open maps after 3 seconds
        setTimeout(() => {
            const hospitalQuery = encodeURIComponent(res.hospital || "Hospital");
            window.open('https://www.google.com/maps/search/' + hospitalQuery, '_blank');
        }, 3000);

    } catch (err) {
        alert("Emergency Alert Failed: " + err.message);
        if (btn) {
            btn.style.pointerEvents = 'all';
            btn.innerHTML = '🚨';
        }
    }
}

function refreshDashboard() {
    loadDashboardData();
    loadPrescriptions();
}

function showVitalsModal() {
    document.getElementById('vitals-modal').style.display = 'block';
}

async function submitVitals() {
    const weight = document.getElementById('update-weight').value;
    const height = document.getElementById('update-height').value;
    
    if (!weight || !height) {
        alert("Please enter both weight and height.");
        return;
    }

    try {
        await MedicalAI.request('/update-vitals', {
            method: 'POST',
            body: { weight_kg: weight, height_cm: height }
        });
        document.getElementById('vitals-modal').style.display = 'none';
        alert("Vitals updated successfully! BMI recalculated.");
        loadDashboardData();
    } catch (e) {
        alert("Failed to update vitals: " + e.message);
    }
}
