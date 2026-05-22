// Health Tracking JavaScript
document.addEventListener('DOMContentLoaded', function() {
    if (!MedicalAI.requireAuth()) return;
    
    loadDashboard();
    loadConditions();
    loadFollowups();
    loadMedications();
    
    // Form submission
    document.getElementById('tracking-form').addEventListener('submit', addTrackingEntry);
    
    // Tracking type change
    document.getElementById('tracking-type').addEventListener('change', showTrackingFields);
    
    // History condition change
    document.getElementById('history-condition-select').addEventListener('change', loadTrackingHistory);
});

function showTab(tabName) {
    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Show selected tab
    document.getElementById(`${tabName}-tab`).classList.add('active');
    event.target.classList.add('active');
    
    // Load data for specific tabs
    if (tabName === 'followups') {
        loadFollowups();
    } else if (tabName === 'history') {
        loadHistoryConditions();
    } else if (tabName === 'medications') {
        loadMedications();
    }
}

// Load medications and treatment progress
async function loadMedications() {
    try {
        // Load today's medications
        const todayMeds = await MedicalAI.request('/health/today-medications');
        
        // Load treatment progress
        const progress = await MedicalAI.request('/health/treatment-progress');
        
        // Load adherence stats
        const adherence = await MedicalAI.request('/health/adherence-stats');
        
        // Display today's medications
        displayTodayMedications(todayMeds);
        
        // Display treatment progress
        displayTreatmentProgress(progress);
        
        // Display adherence stats
        displayAdherenceStats(adherence);
        
    } catch (error) {
        console.error('Error loading medications:', error);
        document.getElementById('today-medications').innerHTML = '<p>Error loading medications</p>';
    }
}

// Display today's medications
function displayTodayMedications(medications) {
    const container = document.getElementById('today-medications');
    
    if (!medications.length) {
        container.innerHTML = '<p>No medications scheduled for today</p>';
        return;
    }
    
    container.innerHTML = medications.map(med => {
        const prescriptionData = med.prescriptionData || {};
        const isCritical = prescriptionData.isCriticalMedication || isCriticalMedication(med.name);
        const isSenior = prescriptionData.requiresSeniorMonitoring || false;
        
        return `
            <div class="medication-card ${med.taken ? 'taken' : 'pending'} ${isCritical ? 'critical' : ''} ${isSenior ? 'senior' : ''}">
                <div class="medication-header">
                    <div class="medication-info">
                        <h4>${med.name} ${isCritical ? '⚠️' : ''} ${isSenior ? '👴' : ''}</h4>
                        <span class="medication-time">${med.time}</span>
                        <span class="medication-condition">${med.condition}</span>
                    </div>
                    <div class="medication-status">
                        ${med.taken ? 
                            '<span class="status taken">✅ Taken</span>' : 
                            `<button class="btn btn-sm btn-primary" onclick="markMedicationTaken(${med.id})">Mark as Taken</button>`
                        }
                    </div>
                </div>
                <div class="medication-details">
                    <p><strong>Dosage:</strong> ${med.dosage}</p>
                    <p><strong>Form:</strong> ${med.form || 'Tablet'}</p>
                    <p><strong>Frequency:</strong> ${med.frequency}</p>
                    ${med.timing ? `<p><strong>Timing:</strong> ${med.timing}</p>` : ''}
                    ${med.route ? `<p><strong>Route:</strong> ${med.route}</p>` : ''}
                    ${med.instructions ? `<p><strong>Instructions:</strong> ${med.instructions}</p>` : ''}
                    ${prescriptionData.sideEffects ? `
                        <p><strong>Side Effects:</strong> ${prescriptionData.sideEffects}</p>
                    ` : ''}
                    ${prescriptionData.precautions ? `
                        <p><strong>Precautions:</strong> ${prescriptionData.precautions}</p>
                    ` : ''}
                    ${isCritical ? '<div class="critical-warning">⚠️ Critical medication - Guardian monitoring active</div>' : ''}
                    ${isSenior ? '<div class="senior-info">👴 Senior patient monitoring active</div>' : ''}
                </div>
            </div>
        `;
    }).join('');
}

// Display treatment progress for all conditions
function displayTreatmentProgress(progress) {
    const container = document.getElementById('treatment-progress');
    
    if (!progress.length) {
        container.innerHTML = '<p>No active treatments</p>';
        return;
    }
    
    container.innerHTML = progress.map(treatment => {
        const percentage = Math.round((treatment.days_completed / treatment.total_days) * 100);
        const remainingDays = treatment.total_days - treatment.days_completed;
        
        return `
            <div class="treatment-card">
                <div class="treatment-header">
                    <h4>${treatment.condition}</h4>
                    <span class="treatment-days">Day ${treatment.days_completed} of ${treatment.total_days}</span>
                </div>
                <div class="treatment-progress-bar">
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${percentage}%"></div>
                    </div>
                    <span class="progress-percentage">${percentage}%</span>
                </div>
                <div class="treatment-details">
                    <p><strong>Medication:</strong> ${treatment.medication}</p>
                    <p><strong>Started:</strong> ${new Date(treatment.start_date).toLocaleDateString()}</p>
                    <p><strong>Remaining:</strong> ${remainingDays} days</p>
                    <p><strong>End Date:</strong> ${new Date(treatment.end_date).toLocaleDateString()}</p>
                </div>
                ${remainingDays <= 7 ? '<div class="treatment-warning">⚠️ Treatment ending soon - Schedule follow-up</div>' : ''}
                ${percentage < 75 ? '<div class="adherence-warning">⚠️ Low adherence - Please improve medication compliance</div>' : ''}
            </div>
        `;
    }).join('');
}

// Helper function to identify critical medications
function isCriticalMedication(medicationName) {
    const criticalMeds = [
        'insulin', 'warfarin', 'digoxin', 'lithium', 'methotrexate',
        'isoniazid', 'rifampin', 'anticoagulant', 'anti-epileptic',
        'chemotherapy', 'immunosuppressant', 'steroid'
    ];
    
    return criticalMeds.some(critical => 
        medicationName.toLowerCase().includes(critical.toLowerCase())
    );
}

// Display adherence statistics
function displayAdherenceStats(stats) {
    document.getElementById('week-adherence').textContent = `${stats.week}%`;
    document.getElementById('month-adherence').textContent = `${stats.month}%`;
    document.getElementById('total-adherence').textContent = `${stats.total}%`;
    
    // Add color coding based on adherence percentage
    const getColor = (percentage) => {
        if (percentage >= 90) return 'excellent';
        if (percentage >= 75) return 'good';
        if (percentage >= 60) return 'warning';
        return 'danger';
    };
    
    document.getElementById('week-adherence').className = `adherence-percentage ${getColor(stats.week)}`;
    document.getElementById('month-adherence').className = `adherence-percentage ${getColor(stats.month)}`;
    document.getElementById('total-adherence').className = `adherence-percentage ${getColor(stats.total)}`;
}

// Mark medication as taken
async function markMedicationTaken(medicationId) {
    try {
        const result = await MedicalAI.request('/health/mark-medication-taken', {
            method: 'POST',
            body: { medicationId }
        });
        
        if (result.success) {
            // Reload medications to update UI
            loadMedications();
            
            // Show success message
            showNotification('Medication marked as taken!', 'success');
        } else {
            throw new Error(result.error || 'Failed to mark medication');
        }
        
    } catch (error) {
        console.error('Error marking medication:', error);
        showNotification('Failed to mark medication', 'error');
    }
}

// Mark all medications as taken
async function markAllMedicationsTaken() {
    try {
        const result = await MedicalAI.request('/health/mark-all-medications-taken', {
            method: 'POST'
        });
        
        if (result.success) {
            loadMedications();
            showNotification('All medications marked as taken!', 'success');
        } else {
            throw new Error(result.error || 'Failed to mark medications');
        }
        
    } catch (error) {
        console.error('Error marking all medications:', error);
        showNotification('Failed to mark medications', 'error');
    }
}

// Report missed dose
async function reportMissedDose() {
    const reason = prompt('Why was the dose missed? (optional)');
    
    try {
        const result = await MedicalAI.request('/health/report-missed-dose', {
            method: 'POST',
            body: { reason }
        });
        
        if (result.success) {
            loadMedications();
            showNotification('Missed dose reported', 'warning');
        } else {
            throw new Error(result.error || 'Failed to report missed dose');
        }
        
    } catch (error) {
        console.error('Error reporting missed dose:', error);
        showNotification('Failed to report missed dose', 'error');
    }
}

// View medication schedule
function viewMedicationSchedule() {
    // This would open a modal or navigate to a schedule page
    alert('Medication schedule feature coming soon!');
}

// Show notification
function showNotification(message, type) {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    // Add to page
    document.body.appendChild(notification);
    
    // Remove after 3 seconds
    setTimeout(() => {
        notification.remove();
    }, 3000);
}

async function loadDashboard() {
    try {
        const data = await MedicalAI.request('/health/dashboard');
        
        document.getElementById('active-conditions-count').textContent = data.activeConditions;
        document.getElementById('pending-followups-count').textContent = data.pendingFollowups;
        document.getElementById('last-checkin').textContent = data.lastCheckin || 'Never';
        
    } catch (error) {
        console.error('Error loading dashboard:', error);
    }
}

async function loadConditions() {
    try {
        const conditions = await MedicalAI.request('/health/conditions');
        
        // Update conditions list
        const container = document.getElementById('conditions-list');
        
        if (conditions.length === 0) {
            container.innerHTML = '<p>No certified conditions found. A doctor needs to certify your condition first.</p>';
            return;
        }
        
        container.innerHTML = conditions.map(condition => `
            <div class="card">
                <h3>${condition.condition_name}</h3>
                <p><strong>Diagnosed by:</strong> Dr. ${condition.doctor_name} (${condition.specialty})</p>
                <p><strong>Severity:</strong> <span class="severity ${condition.severity}">${condition.severity}</span></p>
                <p><strong>Diagnosed:</strong> ${new Date(condition.diagnosis_date).toLocaleDateString()}</p>
                <p><strong>Certified:</strong> ${new Date(condition.certified_at).toLocaleDateString()}</p>
                ${condition.notes ? `<p><strong>Notes:</strong> ${condition.notes}</p>` : ''}
                <div class="card-actions">
                    <button onclick="viewConditionHistory(${condition.id})" class="btn btn-secondary">View History</button>
                    <button onclick="addTrackingForCondition(${condition.id})" class="btn btn-primary">Add Entry</button>
                </div>
            </div>
        `).join('');
        
        // Update condition select dropdowns
        updateConditionSelects(conditions);
        
    } catch (error) {
        console.error('Error loading conditions:', error);
        document.getElementById('conditions-list').innerHTML = '<p>Error loading conditions</p>';
    }
}

function updateConditionSelects(conditions) {
    const selects = ['condition-select', 'history-condition-select'];
    
    selects.forEach(selectId => {
        const select = document.getElementById(selectId);
        const currentValue = select.value;
        
        select.innerHTML = selectId === 'history-condition-select' 
            ? '<option value="">All conditions...</option>'
            : '<option value="">Select a condition...</option>';
        
        conditions.forEach(condition => {
            const option = document.createElement('option');
            option.value = condition.id;
            option.textContent = `${condition.condition_name} (${condition.severity})`;
            select.appendChild(option);
        });
        
        select.value = currentValue;
    });
}

function showTrackingFields() {
    const trackingType = document.getElementById('tracking-type').value;
    
    // Hide all field groups
    document.querySelectorAll('.tracking-fields').forEach(group => {
        group.classList.add('hidden');
    });
    
    // Show relevant fields
    const fieldsMap = {
        'symptoms': 'symptoms-fields',
        'vitals': 'vitals-fields',
        'medication': 'medication-fields'
    };
    
    if (fieldsMap[trackingType]) {
        document.getElementById(fieldsMap[trackingType]).classList.remove('hidden');
    }
}

async function addTrackingEntry(e) {
    e.preventDefault();
    
    const formData = {
        condition_id: parseInt(document.getElementById('condition-select').value),
        tracking_type: document.getElementById('tracking-type').value,
        notes: document.getElementById('tracking-notes').value || null,
        requires_follow_up: document.getElementById('requires-follow-up').checked
    };
    
    // Add type-specific fields
    if (formData.tracking_type === 'symptoms') {
        formData.severity_score = parseInt(document.getElementById('severity-score').value) || null;
    } else if (formData.tracking_type === 'vitals') {
        formData.temperature = parseFloat(document.getElementById('temperature').value) || null;
        formData.heart_rate = parseInt(document.getElementById('heart-rate').value) || null;
        formData.blood_pressure = document.getElementById('blood-pressure').value || null;
        formData.weight = parseFloat(document.getElementById('weight').value) || null;
    } else if (formData.tracking_type === 'medication') {
        formData.medication_adherence = document.getElementById('medication-adherence').value || null;
    }
    
    try {
        const result = await MedicalAI.request('/health/tracking', {
            method: 'POST',
            body: formData
        });
        
        if (result) {
            alert('Health tracking entry added successfully!');
            document.getElementById('tracking-form').reset();
            showTrackingFields(); // Hide fields again
            loadDashboard(); // Update dashboard
        } else {
            alert('Error: ' + result.error);
        }
    } catch (error) {
        console.error('Error adding tracking entry:', error);
        alert('Error adding tracking entry');
    }
}

async function loadFollowups() {
    try {
        const followups = await MedicalAI.request('/health/followups');
        
        const container = document.getElementById('followups-list');
        
        if (followups.length === 0) {
            container.innerHTML = '<p>No follow-ups required</p>';
            return;
        }
        
        container.innerHTML = followups.map(followup => `
            <div class="card ${followup.follow_up_completed ? 'completed' : 'pending'}">
                <h3>${followup.condition_name}</h3>
                <p><strong>Doctor:</strong> Dr. ${followup.doctor_name}</p>
                <p><strong>Date:</strong> ${new Date(followup.created_at).toLocaleString()}</p>
                <p><strong>Type:</strong> ${followup.tracking_type}</p>
                ${followup.severity_score ? `<p><strong>Severity:</strong> ${followup.severity_score}/10</p>` : ''}
                ${followup.notes ? `<p><strong>Notes:</strong> ${followup.notes}</p>` : ''}
                <div class="card-actions">
                    ${!followup.follow_up_completed ? 
                        `<button onclick="completeFollowup(${followup.id})" class="btn btn-success">Mark Complete</button>` :
                        '<span class="completed-badge">Completed</span>'
                    }
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading followups:', error);
    }
}

async function completeFollowup(trackingId) {
    try {
        const result = await MedicalAI.request(`/health/followups/${trackingId}/complete`, {
            method: 'PUT'
        });
        
        if (result.success) {
            alert('Follow-up marked as completed');
            loadFollowups();
            loadDashboard();
        } else {
            const error = await response.json();
            alert('Error: ' + error.error);
        }
    } catch (error) {
        console.error('Error completing followup:', error);
        alert('Error marking follow-up as complete');
    }
}

async function loadHistoryConditions() {
    // This is already loaded by loadConditions()
    const select = document.getElementById('history-condition-select');
    if (select.options.length <= 1) {
        loadConditions();
    }
}

async function loadTrackingHistory() {
    const conditionId = document.getElementById('history-condition-select').value;
    
    if (!conditionId) {
        document.getElementById('history-list').innerHTML = '<p>Select a condition to view history</p>';
        return;
    }
    
    try {
        const tracking = await MedicalAI.request(`/health/tracking/${conditionId}`);
        
        const container = document.getElementById('history-list');
        
        if (tracking.length === 0) {
            container.innerHTML = '<p>No tracking history for this condition</p>';
            return;
        }
        
        container.innerHTML = `
            <h3>Tracking History</h3>
            <div class="tracking-list">
                ${tracking.map(entry => `
                    <div class="tracking-entry">
                        <div class="tracking-header">
                            <strong>${new Date(entry.created_at).toLocaleString()}</strong>
                            <span class="tracking-type">${entry.tracking_type}</span>
                        </div>
                        ${entry.severity_score ? `<p><strong>Severity Score:</strong> ${entry.severity_score}/10</p>` : ''}
                        ${entry.temperature ? `<p><strong>Temperature:</strong> ${entry.temperature}°C</p>` : ''}
                        ${entry.blood_pressure ? `<p><strong>Blood Pressure:</strong> ${entry.blood_pressure}</p>` : ''}
                        ${entry.heart_rate ? `<p><strong>Heart Rate:</strong> ${entry.heart_rate} BPM</p>` : ''}
                        ${entry.weight ? `<p><strong>Weight:</strong> ${entry.weight} kg</p>` : ''}
                        ${entry.medication_adherence ? `<p><strong>Medication:</strong> ${entry.medication_adherence}</p>` : ''}
                        ${entry.notes ? `<p><strong>Notes:</strong> ${entry.notes}</p>` : ''}
                        ${entry.requires_follow_up ? `
                            <p><strong>Follow-up Required:</strong> 
                                <span class="${entry.follow_up_completed ? 'completed' : 'pending'}">
                                    ${entry.follow_up_completed ? 'Completed' : 'Pending'}
                                </span>
                            </p>
                        ` : ''}
                    </div>
                `).join('')}
            </div>
        `;
    } catch (error) {
        console.error('Error loading tracking history:', error);
    }
}

function viewConditionHistory(conditionId) {
    showTab('history');
    document.getElementById('history-condition-select').value = conditionId;
    loadTrackingHistory();
}

function addTrackingForCondition(conditionId) {
    showTab('tracking');
    document.getElementById('condition-select').value = conditionId;
}
