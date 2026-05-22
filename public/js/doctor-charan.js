/**
 * Doctor Portal — Premium Logic & Monitoring
 */

let currentDoctorId = 1;

document.addEventListener('DOMContentLoaded', async () => {
    if (!MedicalAI.requireAuth()) return;
    
    // Display logged in user info to prevent session confusion
    const user = MedicalAI.getUserInfo();
    const nameEl = document.querySelector('.profile-name');
    const roleEl = document.querySelector('.profile-role');
    if (user && nameEl) nameEl.textContent = user.name || 'User Profile';
    if (user && roleEl) roleEl.textContent = (user.role || 'PATIENT').toUpperCase();

    // Default to appointments tab
    switchTab('appointments');
    
    // Initial Load
    await loadInitialData();
    startEmergencyMonitor();
    
    // Refresh loop for appointments
    setInterval(loadTodayAppointments, 30000); // 30s
});


function updateDoctorProfile(user) {
    const nameEl = document.getElementById('doctor-name');
    const roleEl = document.getElementById('doctor-role');
    const hospEl = document.getElementById('doctor-hosp');
    
    if (nameEl && user) nameEl.textContent = user.name.startsWith('Dr.') ? user.name : `Dr. ${user.name}`;
    
    // Optional: Load full doctor profile from server for hospital/specialty
    loadDoctorMeta();
}

async function loadDoctorMeta() {
    try {
        const me = await MedicalAI.request('/me');
        if (me.specialty) document.getElementById('doctor-role').textContent = me.specialty;
        if (me.hospital) document.getElementById('doctor-hosp').textContent = me.hospital;
        currentDoctorId = me.id;
    } catch(e) { console.warn('Meta load error:', e); }
}

async function loadInitialData() {
    await loadTodayAppointments();
    await loadPatientsIntoSelects();
    await loadCertifiedConditions();
}

/**
 * Tab Switching
 */
function switchTab(event, tabName) {
    if (typeof event === 'string') {
        tabName = event;
        event = null;
    }
    
    // Buttons
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    if (event && event.currentTarget) {
        event.currentTarget.classList.add('active');
    }
    
    // Content
    document.querySelectorAll('.tab-content').forEach(tab => tab.style.display = 'none');
    const target = document.getElementById(`${tabName}-tab`);
    if (target) target.style.display = 'block';
    
    if (tabName === 'patients') loadCertifiedConditions();
}

/**
 * 🚨 Real-time SOS Monitoring
 */
let emergencyAlarmInterval = null;
let audioEnabled = false;

function enableAlarmAudio() {
    audioEnabled = true;
    const btn = document.getElementById('enable-audio-btn');
    if (btn) btn.style.display = 'none';
    // Play a silent beep to unlock audio context
    playEmergencyBeep(true);
}

async function startEmergencyMonitor() {
    const monitor = document.getElementById('emergency-monitor');
    const list = document.getElementById('emergency-list');
    
    // Create/Show Enable Audio button if not enabled
    if (!audioEnabled) {
        monitor.classList.add('active');
        list.innerHTML = `
            <div style="text-align: center; padding: 20px;">
                <p style="color: #fff; margin-bottom: 15px;">🚨 <b>Browser notice:</b> Click below to enable the emergency alarm sound.</p>
                <button id="enable-audio-btn" class="btn btn-primary" onclick="enableAlarmAudio()">Enable Audio Alerts</button>
            </div>
        `;
    }

    async function checkEmergencies() {
        try {
            const emergencies = await MedicalAI.request('/doctor/emergencies');
            if (emergencies && emergencies.length > 0) {
                // Update stats
                const emergencyCountEl = document.getElementById('stat-emergencies');
                if (emergencyCountEl) {
                    emergencyCountEl.textContent = emergencies.length;
                    emergencyCountEl.style.color = '#ff4757';
                }

                // Start persistent alarm if not already ringing AND audio enabled
                if (audioEnabled && !emergencyAlarmInterval) {
                    playEmergencyBeep();
                    emergencyAlarmInterval = setInterval(playEmergencyBeep, 4000);
                }
                
                monitor.classList.add('active');
                list.innerHTML = emergencies.map(em => `
                    <div class="emergency-alert-card">
                        <div style="flex: 1;">
                            <span style="color: #ff4757; font-weight: 800; font-size: 0.8rem; display: flex; align-items: center; gap: 5px;">
                                <span class="alarm-pulse">🚨</span> PRIORITY CASE
                            </span>
                            <h4 style="margin: 5px 0; color: #fff;">${em.patient_name} (${em.age}y, ${em.blood_group})</h4>
                            <p style="font-size: 0.85rem; color: #94a3b8; margin: 0;">${em.notes.split('\n')[0]}</p>
                        </div>
                        <div style="display: flex; gap: 10px;">
                            <button class="btn btn-primary btn-sm" onclick="acknowledgeSOS(${em.id})">Acknowledge & Stop Alarm</button>
                            <a href="tel:${em.patient_phone}" class="btn btn-secondary btn-sm" style="text-decoration: none;">📞 Call Now</a>
                        </div>
                    </div>
                `).join('');
            } else {
                // Stop alarm if no emergencies
                if (emergencyAlarmInterval) {
                    clearInterval(emergencyAlarmInterval);
                    emergencyAlarmInterval = null;
                }
                if (audioEnabled) {
                    monitor.classList.remove('active');
                    list.innerHTML = '';
                }
                const emergencyCountEl = document.getElementById('stat-emergencies');
                if (emergencyCountEl) {
                    emergencyCountEl.textContent = '0';
                    emergencyCountEl.style.color = 'inherit';
                }
            }
        } catch(e) { console.error('Monitor error:', e); }
    }
    
    // Only start polling if we haven't already
    // Continuous alarm loop while emergencies exist
    if (!window._emergencyTimer) {
        checkEmergencies();
        window._emergencyTimer = setInterval(async () => {
            const list = document.getElementById('emergency-list');
            if (list && list.querySelector('.emergency-card')) {
                playEmergencyBeep(); // Keep beeping if cards exist
            }
            await checkEmergencies();
        }, 5000); 
    }
}

function playEmergencyBeep(isSilent = false) {
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        
        function beep(freq, duration, delay) {
            setTimeout(() => {
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                
                osc.type = 'sawtooth';
                osc.frequency.value = freq;
                gain.gain.setValueAtTime(isSilent ? 0 : 0.3, audioCtx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration / 1000);
                
                osc.start();
                osc.stop(audioCtx.currentTime + duration / 1000);
            }, delay);
        }

        beep(987.77, 400, 0);   
        beep(987.77, 400, 500); 
    } catch(e) { console.warn('Audio alert failed:', e); }
}

async function acknowledgeSOS(id) {
    try {
        // Acknowledge by updating status or adding a note
        await MedicalAI.request(`/appointments/confirm`, {
            method: 'POST',
            body: { appointmentId: id }
        });
        alert('Emergency acknowledged. Patient and Guardian notified.');
    } catch(e) { alert('Failed to acknowledge: ' + e.message); }
}

async function acceptAppointment(id) {
    try {
        await MedicalAI.request(`/appointments/confirm`, {
            method: 'POST',
            body: { appointmentId: id }
        });
        // Success feedback with "Notified" message
        showNotification('✅ SUCCESS', 'Appointment Accepted - Patient and Guardian Notified via SMS!');
        loadTodayAppointments();
    } catch(e) { 
        showNotification('❌ ERROR', 'Failed to accept: ' + e.message); 
    }
}

function showNotification(title, message) {
    const toast = document.createElement('div');
    toast.style.cssText = `
        position: fixed; top: 20px; right: 20px; 
        background: #1a1f2e; border: 1px solid #00d4ff; color: white;
        padding: 15px 25px; border-radius: 12px; z-index: 9999;
        box-shadow: 0 10px 30px rgba(0,0,0,0.5); animation: slideIn 0.3s ease-out;
    `;
    toast.innerHTML = `<strong>${title}</strong><div style="font-size: 0.9rem; margin-top: 5px;">${message}</div>`;
    document.body.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transition = '0.5s';
        setTimeout(() => toast.remove(), 500);
    }, 4000);
}

/**
 * Load Today's Appointments
 */
async function loadTodayAppointments() {
    const list = document.getElementById('appointments-list');
    const statApp = document.getElementById('stat-appointments');
    
    try {
        const apps = await MedicalAI.request(`/doctor/appointments`);
        window.currentAppointments = apps;
        
        if (statApp) statApp.textContent = apps.length;
        
        if (!apps || apps.length === 0) {
            list.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 40px; color: #94a3b8;">
                    <div style="font-size: 3rem; margin-bottom: 10px;">☕</div>
                    <h3>No appointments found</h3>
                    <p>Sample appointments will appear here.</p>
                </div>
            `;
            return;
        }
        
        list.innerHTML = apps.map(app => `
            <div class="action-card" style="background: rgba(20, 25, 41, 0.4); padding: 20px; border-radius: 16px; border: 1px solid rgba(255,255,255,0.05);">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 15px;">
                    <div>
                        <h4 style="margin: 0; font-size: 1.1rem;">${app.patient_name}</h4>
                        <span style="font-size: 0.8rem; color: #94a3b8;">${app.patient_email}</span>
                    </div>
                    <span class="appointment-status ${app.status}" style="font-size: 0.7rem;">${app.status.toUpperCase()}</span>
                </div>
                <div style="font-size: 0.9rem; color: #fff; margin-bottom: 10px;">
                    ⏰ <strong>${new Date(app.slot_at).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</strong>
                </div>
                <p style="font-size: 0.85rem; color: #94a3b8; line-height: 1.4;">
                    ${app.notes || 'Routine checkup'}
                </p>
                <div style="display: flex; flex-wrap: wrap; gap: 10px; margin-top: 15px;">
                    ${['scheduled', 'priority'].includes(app.status) ? `<button class="btn btn-primary btn-sm" onclick="acceptAppointment(${app.id})">Accept</button>` : ''}
                    <button class="btn btn-secondary btn-sm" onclick="showPatientInfo(${app.id})">View Profile</button>
                    <button class="btn btn-ghost btn-sm" onclick="prepPrescription(${app.id}, '${app.patient_name}')">Issue Rx</button>
                    <button class="btn btn-ghost btn-sm" onclick="rescheduleApp(${app.id})">Reschedule</button>
                </div>
            </div>
        `).join('');
    } catch(e) {
        console.error('App load error:', e);
    }
}

async function showPatientInfo(appId) {
    const app = window.currentAppointments.find(a => a.id == appId);
    if (!app) return;
    
    // Show modal loading state
    document.getElementById('modal-patient-name').textContent = app.patient_name;
    document.getElementById('patient-info-content').innerHTML = '<p>Loading clinical history...</p>';
    document.getElementById('patient-info-modal').style.display = 'block';
    document.getElementById('modal-overlay').style.display = 'block';

    const userId = app.user_id || 1; 
    let historyHtml = '<p>No previous treatments recorded.</p>';
    
    try {
        const history = await MedicalAI.request(`/doctor/patient/${userId}/history`);
        if (history && history.length > 0) {
            historyHtml = history.map(h => `
                <div style="border-bottom: 1px solid rgba(255,255,255,0.05); padding: 10px 0;">
                    <div style="display: flex; justify-content: space-between; font-size: 0.8rem;">
                        <span style="color: #00d4ff;">📅 ${new Date(h.date).toLocaleDateString()}</span>
                        <span style="color: #94a3b8;">👨‍⚕️ ${h.doctor_name}</span>
                    </div>
                    <div style="font-weight: bold; margin: 5px 0;">Diagnosis: ${h.diagnosis}</div>
                    <div style="font-size: 0.85rem; color: #94a3b8;">Rx: ${h.instructions.substring(0, 100)}...</div>
                </div>
            `).join('');
        }
    } catch(e) { console.warn('History load fail:', e); }

    document.getElementById('patient-info-content').innerHTML = `
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
            <div class="stat-mini">
                <small>Basic Info</small>
                <div>Age: ${app.patient_age || 'N/A'}</div>
                <div>Blood: ${app.blood_group || 'N/A'}</div>
                <div>Phone: ${app.patient_phone || 'N/A'}</div>
            </div>
            <div class="stat-mini">
                <small>Vitals</small>
                <div>Height: ${app.height_cm || 'N/A'} cm</div>
                <div>Weight: ${app.weight_kg || 'N/A'} kg</div>
                <div>BMI: ${app.height_cm && app.weight_kg ? (app.weight_kg / ((app.height_cm/100)**2)).toFixed(1) : 'N/A'}</div>
            </div>
            <div class="stat-mini" style="grid-column: 1/-1;">
                <small>Past Treatments & Timeline</small>
                <div style="max-height: 200px; overflow-y: auto; margin-top: 10px;">
                    ${historyHtml}
                </div>
            </div>
            <div class="stat-mini" style="grid-column: 1/-1;">
                <small>Clinical Context</small>
                <div style="color: #ff4757;">⚠️ Allergies: ${app.allergies || 'None reported'}</div>
                <div style="color: #00d4ff;">📋 Conditions: ${app.medical_conditions || 'None reported'}</div>
            </div>
            <div class="stat-mini" style="grid-column: 1/-1;">
                <small>Emergency Contact (Guardian)</small>
                <div>Name: ${app.guardian_name || 'N/A'}</div>
                <div>Phone: ${app.guardian_phone || 'N/A'}</div>
            </div>
        </div>
    `;
    
    document.getElementById('patient-info-modal').style.display = 'block';
    document.getElementById('modal-overlay').style.display = 'block';
}

async function loadPatientsIntoSelects() {
    try {
        const patients = await MedicalAI.request('/doctor/patients');
        const statPat = document.getElementById('stat-patients');
        if (statPat) statPat.textContent = patients.length;
        
        const certifySelect = document.getElementById('certify-patient-select');
        const trackSelect = document.getElementById('tracking-patient-select');
        
        const opts = patients.map(p => `<option value="${p.id}">${p.full_name} (${p.email})</option>`).join('');
        const placeholder = '<option value="">Select a patient...</option>';
        
        if (certifySelect) certifySelect.innerHTML = placeholder + opts;
        if (trackSelect) trackSelect.innerHTML = placeholder + opts;
        
        // Also populate prescription dropdown
        const rxSelect = document.getElementById('prescription-appointment');
        const apps = await MedicalAI.request(`/doctor/appointments`);
        if (rxSelect) {
            rxSelect.innerHTML = placeholder + apps.map(a => `<option value="${a.id}">${a.patient_name} - ${new Date(a.slot_at).toLocaleTimeString()}</option>`).join('');
        }
    } catch(e) { console.warn('Patients load error:', e); }
}

function prepPrescription(appId, pName) {
    document.getElementById('prescription-appointment').value = appId;
    switchTab({ currentTarget: document.querySelector('[onclick*="prescribe"]') }, 'prescribe');
}

/**
 * Handle Prescription Submission
 */
document.getElementById('prescription-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.innerHTML = 'Sending...';
    
    const medicines = [];
    document.querySelectorAll('.medicine-item').forEach(item => {
        medicines.push({
            name: item.querySelector('.medicine-name').value,
            dosage: item.querySelector('.medicine-dosage').value,
            form: item.querySelector('.medicine-form').value,
            frequency: item.querySelector('.medicine-frequency').value,
            timing: item.querySelector('.medicine-timing').value,
            route: item.querySelector('.medicine-route').value,
            instructions: item.querySelector('.medicine-instructions').value
        });
    });

    const data = {
        appointmentId: document.getElementById('prescription-appointment').value || null,
        userId: document.getElementById('prescription-patient-id').value || null,
        diagnosis: document.getElementById('diagnosis').value,
        conditionSeverity: document.getElementById('condition-severity').value,
        medicines,
        instructions: document.getElementById('instructions').value,
        isCriticalMedication: document.getElementById('critical-medication').checked,
        requiresSeniorMonitoring: document.getElementById('senior-monitoring').checked
    };

    try {
        await MedicalAI.request('/doctor/prescriptions', {
            method: 'POST',
            body: data
        });
        alert('Prescription issued successfully! Guardian notified.');
        e.target.reset();
        switchTab({ currentTarget: document.querySelector('[onclick*="appointments"]') }, 'appointments');
    } catch(err) {
        alert('Error: ' + err.message);
    } finally {
        btn.disabled = false;
        btn.innerHTML = 'Finalize & Ship to Pharmacy';
    }
});

/**
 * Handle Certification
 */
document.getElementById('certify-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = {
        user_id: document.getElementById('certify-patient-select').value,
        doctor_id: currentDoctorId,
        condition_name: document.getElementById('condition-name').value,
        severity: document.getElementById('severity').value,
        diagnosis_date: document.getElementById('diagnosis-date').value,
        notes: document.getElementById('notes').value
    };

    try {
        await MedicalAI.request('/doctor/certify-condition', { method: 'POST', body: data });
        alert('Medical condition certified.');
        e.target.reset();
    } catch(err) { alert('Error: ' + err.message); }
});

async function loadCertifiedConditions() {
    const list = document.getElementById('patients-list');
    try {
        const conditions = await MedicalAI.request(`/doctor/certified-conditions/${currentDoctorId}`);
        if (!conditions || conditions.length === 0) {
            list.innerHTML = '<p style="color: #94a3b8;">No certified patients yet.</p>';
            return;
        }
        list.innerHTML = conditions.map(c => `
            <div class="action-card" style="background: rgba(255,255,255,0.02);">
                <h4>${c.patient_name}</h4>
                <p><strong>${c.condition_name}</strong> - <span class="severity ${c.severity}">${c.severity.toUpperCase()}</span></p>
                <p style="font-size: 0.8rem; color: #94a3b8;">Since ${new Date(c.diagnosis_date).toLocaleDateString()}</p>
                <button class="btn btn-ghost btn-sm" onclick="viewTracking(${c.user_id}, ${c.id})">View Tracking</button>
            </div>
        `).join('');
    } catch(e) { console.error(e); }
}

function viewTracking(uId, cId) {
    document.getElementById('tracking-patient-select').value = uId;
    switchTab({ currentTarget: document.querySelector('[onclick*="tracking"]') }, 'tracking');
    loadPatientTracking();
}

async function loadPatientTracking() {
    const uId = document.getElementById('tracking-patient-select').value;
    const container = document.getElementById('tracking-data');
    if (!uId) return;

    try {
        // Find a condition ID for this user by looking at certified conditions
        const conditions = await MedicalAI.request(`/doctor/certified-conditions/${currentDoctorId}`);
        const cond = conditions.find(c => c.user_id == uId);
        
        if (!cond) {
            container.innerHTML = '<p>No certification record found for this patient under your care.</p>';
            return;
        }

        const stats = await MedicalAI.request(`/doctor/patient-tracking/${uId}/${cond.id}`);
        if (!stats || stats.length === 0) {
            container.innerHTML = '<p>No vitals tracking recorded for this period.</p>';
            return;
        }

        container.innerHTML = `
            <h4>${cond.patient_name} - Health Data</h4>
            <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 15px; margin-top: 15px;">
                ${stats.map(s => `
                    <div style="background: rgba(255,255,255,0.05); padding: 15px; border-radius: 12px;">
                        <span style="font-size: 0.7rem; color: #94a3b8;">${new Date(s.created_at).toLocaleDateString()}</span>
                        <div style="font-size: 1.1rem; font-weight: 700;">${s.heart_rate || '--'} BPM</div>
                        <div style="font-size: 0.8rem;">BP: ${s.blood_pressure || '--'}</div>
                        <div style="font-size: 0.8rem; color: #2ecc71;">Sugar Adherence: ${s.medication_adherence || 'N/A'}</div>
                    </div>
                `).join('')}
            </div>
        `;
    } catch(e) { console.error(e); }
}

function addMedicine() {
    const list = document.getElementById('medicines-list');
    const div = document.createElement('div');
    div.className = 'medicine-item';
    div.innerHTML = `
        <div class="form-grid">
            <input type="text" class="medicine-name" placeholder="Name" required>
            <input type="text" class="medicine-dosage" placeholder="Dosage (500mg)">
        </div>
        <div class="form-grid" style="margin-top: 10px;">
            <select class="medicine-frequency" required>
                <option value="once daily">Once daily</option>
                <option value="twice daily">Twice daily</option>
                <option value="three times daily">3 Times daily</option>
            </select>
            <input type="text" class="medicine-route" placeholder="Route (Oral)">
        </div>
        <div class="form-grid" style="margin-top: 10px;">
             <input type="text" class="medicine-form" placeholder="Form (Tablet)">
             <input type="text" class="medicine-timing" placeholder="Timing (Food)">
        </div>
        <textarea class="medicine-instructions" placeholder="Instructions" style="margin-top: 10px; width:100%; height: 50px;"></textarea>
    `;
    list.appendChild(div);
}

// Initial Add
addMedicine();
