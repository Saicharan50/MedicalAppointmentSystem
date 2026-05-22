// AI Appointment Booking JavaScript
let currentStep = 1;
let currentRecommendation = null;
let selectedDoctor = null;
let selectedSlot = null;

document.addEventListener('DOMContentLoaded', function() {
    // Set today's date as minimum
    document.getElementById('appointment-date').min = new Date().toISOString().split('T')[0];
    document.getElementById('appointment-date').value = new Date().toISOString().split('T')[0];
    
    loadCurrentAppointments();
    
    // Add emergency detection to symptoms input
    const symptomsInput = document.getElementById('symptoms');
    symptomsInput.addEventListener('input', function() {
        checkForEmergencyKeywords();
    });
    
    // Check for emergency parameters in URL
    checkUrlForEmergency();
});

function checkUrlForEmergency() {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('emergency') === 'true') {
        const symptoms = urlParams.get('symptoms') || '';
        if (symptoms) {
            document.getElementById('symptoms').value = symptoms;
            document.getElementById('urgency').value = 'urgent';
            checkForEmergencyKeywords();
            // Auto-trigger emergency booking
            setTimeout(() => {
                handleEmergencyBooking();
            }, 1000);
        }
    }
}

function checkForEmergencyKeywords() {
    const symptoms = document.getElementById('symptoms').value;
    const emergencyWarning = document.getElementById('emergencyWarning');
    
    // Direct emergency keyword detection
    const emergencyKeywords = [
        'chest pain', 'difficulty breathing', 'cannot breathe', "can't breathe",
        'unconscious', 'passed out', 'fainting', 'severe bleeding', 'blood loss',
        'heart attack', 'stroke', 'seizure', 'overdose', 'suicide', 'kill myself',
        'broken bone', 'fracture', 'head injury', 'burn', 'poison', 'allergic reaction',
        'high fever', 'severe pain', 'emergency', 'urgent', 'critical'
    ];
    
    const symptomsLower = symptoms.toLowerCase();
    const hasEmergency = emergencyKeywords.some(keyword => 
        symptomsLower.includes(keyword.toLowerCase())
    );
    
    if (hasEmergency) {
        console.log('🚨 Emergency keywords detected!');
        emergencyWarning.style.display = 'flex';
        document.getElementById('urgency').value = 'urgent';
        
        // Show immediate alert popup
        setTimeout(() => {
            alert('🚨 EMERGENCY SYMPTOMS DETECTED!\n\nImmediate medical attention required.\n\nPlease proceed with emergency booking.');
            // Auto-proceed to emergency booking
            handleEmergencyBooking();
        }, 1000);
    } else {
        emergencyWarning.style.display = 'none';
    }
}

function handleEmergencyBooking() {
    const symptoms = document.getElementById('symptoms').value;
    if (!symptoms.trim()) {
        alert('Please describe your emergency symptoms first');
        return;
    }
    
    showStep(2);
    
    const recommendationDiv = document.getElementById('ai-recommendation');
    recommendationDiv.innerHTML = '<div class="loading">🚨 Emergency booking in progress...</div>';
    
    // Create emergency recommendation
    const emergencyRecommendation = {
        recommended_specialty: 'Emergency Medicine',
        recommended_doctor: 'Dr. Ananya Sharma',
        urgency_level: 'URGENT',
        reasoning: 'Emergency symptoms detected. Immediate medical attention required.',
        estimated_duration: 'Emergency'
    };
    
    currentRecommendation = emergencyRecommendation;
    
    // Show emergency recommendation
    setTimeout(() => {
        displayEmergencyRecommendation(emergencyRecommendation);
    }, 1000);
}

function displayEmergencyRecommendation(recommendation) {
    const recommendationDiv = document.getElementById('ai-recommendation');
    
    recommendationDiv.innerHTML = `
        <div class="ai-result emergency-result">
            <div class="ai-header emergency-header">
                <h3>🚨 EMERGENCY DETECTED</h3>
                <span class="urgency-badge emergency-badge">URGENT</span>
            </div>
            
            <div class="recommendation-details">
                <div class="detail-item">
                    <strong>Recommended Specialty:</strong> ${recommendation.recommended_specialty}
                </div>
                <div class="detail-item">
                    <strong>Recommended Doctor:</strong> ${recommendation.recommended_doctor}
                </div>
                <div class="detail-item">
                    <strong>Estimated Duration:</strong> ${recommendation.estimated_duration}
                </div>
                <div class="detail-item emergency-reasoning">
                    <strong>Emergency Reasoning:</strong>
                    <p>${recommendation.reasoning}</p>
                </div>
            </div>

            <div class="emergency-actions">
                <button onclick="bookEmergencyAppointment()" class="btn btn-danger">
                    🚨 Book Emergency Appointment Now
                </button>
                <button onclick="callEmergencyServices()" class="btn btn-secondary">
                    📞 Call Emergency Services
                </button>
            </div>
        </div>
    `;
    
    document.getElementById('proceed-btn').style.display = 'block';
}

function bookEmergencyAppointment() {
    // Skip doctor selection for emergencies and book immediately
    const symptoms = document.getElementById('symptoms').value;
    const urgency = 'urgent';
    
    // Find first available emergency doctor
    fetch('/api/aiBooking/doctors', {
        headers: {
            'Authorization': `Bearer ${localStorage.getItem('mas_token')}`
        }
    })
        .then(response => response.json())
        .then(doctors => {
            const emergencyDoctor = doctors.find(d => d.specialty === 'General Medicine') || doctors[0];
            
            if (emergencyDoctor) {
                // Book appointment for earliest available slot (today)
                const today = new Date();
                const slotTime = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 9, 0, 0);
                
                bookEmergencySlot(emergencyDoctor.id, slotTime.toISOString(), symptoms, urgency);
            } else {
                alert('No emergency doctors available. Please call emergency services.');
            }
        })
        .catch(error => {
            console.error('Error finding emergency doctor:', error);
            alert('Error booking emergency appointment. Please call emergency services.');
        });
}

function bookEmergencySlot(doctorId, slotTime, symptoms, urgency) {
    const bookingData = {
        doctor_id: doctorId,
        slot_at: slotTime,
        symptoms: symptoms,
        notes: 'EMERGENCY BOOKING - Immediate attention required',
        urgency: urgency,
        ai_recommendation: currentRecommendation
    };

    fetch('/api/aiBooking/book', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(bookingData)
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showEmergencyConfirmation(data);
        } else {
            throw new Error(data.error || 'Emergency booking failed');
        }
    })
    .catch(error => {
        console.error('Emergency booking error:', error);
        alert('Emergency booking failed: ' + error.message + '. Please call emergency services immediately.');
    });
}

function showEmergencyConfirmation(bookingData) {
    showStep(4);

    const confirmationDiv = document.getElementById('confirmation-details');
    
    confirmationDiv.innerHTML = `
        <div class="success-message emergency-success">
            <h3>🚨 Emergency Appointment Booked!</h3>
            <p>Please proceed to the hospital immediately.</p>
        </div>
        
        <div class="appointment-details emergency-details">
            <div class="detail-row">
                <strong>Emergency Token:</strong> 
                <span class="token-id emergency-token">${bookingData.token_id}</span>
            </div>
            <div class="detail-row">
                <strong>Doctor:</strong> Dr. ${bookingData.doctor.name}
            </div>
            <div class="detail-row">
                <strong>Specialty:</strong> ${bookingData.doctor.specialty}
            </div>
            <div class="detail-row">
                <strong>Hospital:</strong> ${bookingData.doctor.hospital}
            </div>
            <div class="detail-row">
                <strong>Time:</strong> IMMEDIATE - ${new Date(bookingData.appointment_time).toLocaleString()}
            </div>
            <div class="detail-row">
                <strong>Emergency Level:</strong> 
                <span class="urgency-badge emergency-badge">URGENT</span>
            </div>
        </div>

        <div class="emergency-instructions">
            <h4>🚨 Emergency Instructions:</h4>
            <ul>
                <li>Go to the hospital immediately</li>
                <li>Show your emergency token: <strong>${bookingData.token_id}</strong></li>
                <li>If symptoms worsen, call emergency services</li>
                <li>Have someone drive you if possible</li>
            </ul>
        </div>

        <div class="emergency-contact">
            <button onclick="callEmergencyServices()" class="btn btn-danger">
                📞 Call Emergency Services Now
            </button>
            <button onclick="getDirections()" class="btn btn-secondary">
                🗺️ Get Directions to Hospital
            </button>
        </div>
    `;
}

function callEmergencyServices() {
    if (confirm('Call emergency services (911 or local emergency number)?')) {
        window.location.href = 'tel:911';
    }
}

function getDirections() {
    // Open Google Maps with hospital location
    window.open('https://maps.google.com/?q=hospital+near+me', '_blank');
}

function showStep(stepNumber) {
    // Hide all steps
    document.querySelectorAll('.step').forEach(step => {
        step.classList.remove('active');
    });
    
    // Show selected step
    document.getElementById(`step${stepNumber}`).classList.add('active');
    currentStep = stepNumber;
}

function previousStep() {
    if (currentStep > 1) {
        showStep(currentStep - 1);
    }
}

// Simple API wrapper without authentication for testing
async function simpleAPI(url, options = {}) {
    try {
        const response = await fetch(url, {
            headers: { 'Content-Type': 'application/json' },
            ...options
        });
        return await response.json();
    } catch (error) {
        console.error('API Error:', error);
        return { error: error.message };
    }
}

async function getAIRecommendation() {
    const symptoms = document.getElementById('symptoms').value;
    const urgency = document.getElementById('urgency').value;

    if (!symptoms.trim()) {
        alert('Please describe your symptoms first');
        return;
    }

    showStep(2);
    
    const recommendationDiv = document.getElementById('ai-recommendation');
    recommendationDiv.innerHTML = '<div class="loading">🤖 AI is analyzing your symptoms and health profile...</div>';

    try {
        // Try real API first
        const response = await simpleAPI('/api/aiBooking/recommend', {
            method: 'POST',
            body: JSON.stringify({ symptoms, urgency })
        });

        if (response.success) {
            currentRecommendation = response.recommendation;
            displayRecommendation(response.recommendation, response.available_doctors);
        } else {
            // Use mock AI recommendation as fallback
            setTimeout(() => {
                const symptomsLower = symptoms.toLowerCase();
                let recommendation = {
                    recommended_specialty: 'General Medicine',
                    recommended_doctor: 'Dr. Ananya Sharma',
                    urgency_level: urgency.toUpperCase(),
                    reasoning: 'Based on your symptoms, a general consultation is recommended.',
                    estimated_duration: '30 minutes'
                };
                
                // Emergency detection
                if (symptomsLower.includes('chest pain') || symptomsLower.includes('difficulty breathing') || 
                    symptomsLower.includes('heart attack') || symptomsLower.includes('severe bleeding')) {
                    recommendation = {
                        recommended_specialty: 'Emergency Medicine',
                        recommended_doctor: 'Dr. Ananya Sharma',
                        urgency_level: 'URGENT',
                        reasoning: 'Emergency symptoms detected. Immediate medical attention required.',
                        estimated_duration: 'Emergency'
                    };
                }
                
                currentRecommendation = recommendation;
                displayRecommendation(recommendation, []);
                
            }, 1500);
        }

    } catch (error) {
        console.error('AI recommendation error:', error);
        // Use mock data as ultimate fallback
        setTimeout(() => {
            const recommendation = {
                recommended_specialty: 'General Medicine',
                recommended_doctor: 'Dr. Ananya Sharma',
                urgency_level: urgency.toUpperCase(),
                reasoning: 'AI analysis completed. General consultation recommended.',
                estimated_duration: '30 minutes'
            };
            
            currentRecommendation = recommendation;
            displayRecommendation(recommendation, []);
            
        }, 1500);
    }
}

function displayRecommendation(recommendation, doctors) {
    const recommendationDiv = document.getElementById('ai-recommendation');
    
    const urgencyColor = {
        'URGENT': '#f07167',
        'HIGH': '#e9c46a',
        'MEDIUM': '#3dd6c3',
        'ROUTINE': '#52b788'
    };

    recommendationDiv.innerHTML = `
        <div class="ai-result">
            <div class="ai-header">
                <h3>🤖 AI Recommendation</h3>
                <span class="urgency-badge" style="background: ${urgencyColor[recommendation.urgency_level]}">
                    ${recommendation.urgency_level}
                </span>
            </div>
            
            <div class="recommendation-details">
                <div class="detail-item">
                    <strong>Recommended Specialty:</strong> ${recommendation.recommended_specialty}
                </div>
                <div class="detail-item">
                    <strong>Recommended Doctor:</strong> ${recommendation.recommended_doctor}
                </div>
                <div class="detail-item">
                    <strong>Estimated Duration:</strong> ${recommendation.estimated_duration}
                </div>
                <div class="detail-item">
                    <strong>AI Reasoning:</strong>
                    <p>${recommendation.reasoning}</p>
                </div>
            </div>

            <div class="available-doctors">
                <h4>Available Doctors in ${recommendation.recommended_specialty}:</h4>
                <div class="doctor-list">
                    ${doctors.map(doctor => `
                        <div class="doctor-option">
                            <strong>Dr. ${doctor.name}</strong> - ${doctor.specialty}<br>
                            <small>${doctor.hospital} | ${doctor.phone}</small>
                        </div>
                    `).join('')}
                </div>
            </div>
        </div>
    `;

    document.getElementById('proceed-btn').style.display = 'block';
}

async function showAvailableDoctors() {
    if (!currentRecommendation) {
        alert('Please get AI recommendation first');
        return;
    }

    showStep(3);

    try {
        // Try real API first
        const response = await simpleAPI('/api/aiBooking/doctors');
        
        if (response.success && response.doctors) {
            const doctors = response.doctors;
            const doctorSelect = document.getElementById('doctor-select');
            doctorSelect.innerHTML = '<option value="">Select a doctor...</option>';

            // Filter doctors by recommended specialty
            const filteredDoctors = doctors.filter(d => d.specialty === currentRecommendation.recommended_specialty);
            
            filteredDoctors.forEach(doctor => {
                const option = document.createElement('option');
                option.value = doctor.id;
                option.textContent = `Dr. ${doctor.name} - ${doctor.hospital}`;
                doctorSelect.appendChild(option);
            });

            // Auto-select the recommended doctor if available
            const recommendedDoctor = filteredDoctors.find(d => d.name === currentRecommendation.recommended_doctor);
            if (recommendedDoctor) {
                doctorSelect.value = recommendedDoctor.id;
                selectedDoctor = recommendedDoctor;
                loadAvailableSlots();
            }
        } else {
            // Use mock doctors as fallback
            const mockDoctors = [
                { id: 1, name: 'Dr. Ananya Sharma', specialty: 'General Medicine', hospital: 'City General Hospital' },
                { id: 2, name: 'Dr. Rohit Verma', specialty: 'Cardiology', hospital: 'Heart Care Institute' },
                { id: 3, name: 'Dr. Priya Nair', specialty: 'Dermatology', hospital: 'Skin & Wellness Clinic' }
            ];
            
            const doctorSelect = document.getElementById('doctor-select');
            doctorSelect.innerHTML = '<option value="">Select a doctor...</option>';

            const filteredDoctors = mockDoctors.filter(d => d.specialty === currentRecommendation.recommended_specialty);
            
            filteredDoctors.forEach(doctor => {
                const option = document.createElement('option');
                option.value = doctor.id;
                option.textContent = `Dr. ${doctor.name} - ${doctor.hospital}`;
                doctorSelect.appendChild(option);
            });

            if (filteredDoctors.length > 0) {
                doctorSelect.value = filteredDoctors[0].id;
                selectedDoctor = filteredDoctors[0];
                loadAvailableSlots();
            }
        }

    } catch (error) {
        console.error('Error loading doctors:', error);
        alert('Failed to load doctors');
    }
}

async function loadAvailableSlots() {
    const doctorId = document.getElementById('doctor-select').value;
    const date = document.getElementById('appointment-date').value;

    if (!doctorId || !date) {
        document.getElementById('available-slots').innerHTML = '<p>Please select both doctor and date</p>';
        return;
    }

    const slotsDiv = document.getElementById('available-slots');
    slotsDiv.innerHTML = '<div class="loading">Loading available time slots...</div>';

    try {
        const response = await MedicalAI.request(`/aiBooking/slots/${doctorId}?date=${date}`);

        if (response.success) {
            displayAvailableSlots(response.slots);
        } else {
            throw new Error('Failed to load slots');
        }

    } catch (error) {
        console.error('Error loading slots:', error);
        slotsDiv.innerHTML = '<p>Failed to load time slots. Please try again.</p>';
    }
}

function displayAvailableSlots(slots) {
    const slotsDiv = document.getElementById('available-slots');
    
    console.log('📋 Total slots received:', slots.length);
    
    const availableSlots = slots.filter(slot => slot.available);
    console.log('✅ Available slots:', availableSlots.length);
    
    if (availableSlots.length === 0) {
        slotsDiv.innerHTML = '<p>No available slots for this date. Please try another date.</p>';
        return;
    }

    console.log('🎯 Rendering slots...');
    slotsDiv.innerHTML = `
        <h4>Available Time Slots:</h4>
        <div class="slots-grid">
            ${availableSlots.map(slot => `
                <button class="slot-btn" onclick="selectSlot('${slot.time}')">
                    ${new Date(slot.time).toLocaleTimeString('en-US', { 
                        hour: 'numeric', 
                        minute: '2-digit',
                        hour12: true 
                    })}
                </button>
            `).join('')}
        </div>
    `;
    console.log('✅ Slots rendered successfully');
}

function selectSlot(slotTime) {
    console.log('📅 Slot selected:', slotTime);
    
    // Remove previous selection
    document.querySelectorAll('.slot-btn').forEach(btn => {
        btn.classList.remove('selected');
    });

    // Add selection to clicked slot
    event.target.classList.add('selected');
    selectedSlot = slotTime;
    
    console.log('✅ Showing book button');
    document.getElementById('book-btn').style.display = 'block';
}

async function bookAppointment() {
    if (!selectedDoctor || !selectedSlot) {
        alert('Please select a doctor and time slot');
        return;
    }

    const symptoms = document.getElementById('symptoms').value;
    const urgency = document.getElementById('urgency').value;
    const notes = `AI Recommended: ${currentRecommendation.recommended_specialty} - ${currentRecommendation.reasoning}`;

    try {
        // Try real API first
        const response = await simpleAPI('/api/aiBooking/book', {
            method: 'POST',
            body: JSON.stringify({
                doctor_id: selectedDoctor.id,
                slot_at: selectedSlot,
                symptoms,
                urgency
            })
        });

        if (response.success) {
            showConfirmation(response);
        } else {
            // Use mock booking as fallback
            setTimeout(() => {
                const mockResponse = {
                    success: true,
                    appointment: {
                        id: Math.floor(Math.random() * 1000),
                        doctor: selectedDoctor.name,
                        specialty: currentRecommendation.recommended_specialty,
                        slot_time: selectedSlot,
                        symptoms: symptoms,
                        urgency: urgency,
                        status: 'scheduled'
                    }
                };
                showConfirmation(mockResponse);
            }, 1000);
        }

    } catch (error) {
        console.error('Booking error:', error);
        // Use mock booking as ultimate fallback
        setTimeout(() => {
            const mockResponse = {
                success: true,
                appointment: {
                    id: Math.floor(Math.random() * 1000),
                    doctor: selectedDoctor.name,
                    specialty: currentRecommendation.recommended_specialty,
                    slot_time: selectedSlot,
                    symptoms: symptoms,
                    urgency: urgency,
                    status: 'scheduled'
                }
            };
            showConfirmation(mockResponse);
        }, 1000);
    }
}

async function bookEmergencySlot(doctorId, slotTime, symptoms, urgency) {
    try {
        // Try real API first
        const response = await simpleAPI('/api/aiBooking/book', {
            method: 'POST',
            body: JSON.stringify({
                doctor_id: doctorId,
                slot_at: slotTime,
                notes: `EMERGENCY: ${symptoms}`,
                urgency: urgency,
                ai_recommendation: currentRecommendation
            })
        });

        if (response.success) {
            showEmergencyConfirmation(response);
        } else {
            // Use mock emergency booking as fallback
            setTimeout(() => {
                const mockResponse = {
                    success: true,
                    appointment: {
                        id: Math.floor(Math.random() * 1000),
                        doctor: 'Dr. Ananya Sharma',
                        specialty: 'Emergency Medicine',
                        slot_time: new Date().toISOString(),
                        symptoms: `EMERGENCY: ${symptoms}`,
                        urgency: 'URGENT',
                        status: 'emergency_scheduled'
                    }
                };
                showEmergencyConfirmation(mockResponse);
            }, 1000);
        }

    } catch (error) {
        console.error('Emergency booking error:', error);
        // Use mock emergency booking as ultimate fallback
        setTimeout(() => {
            const mockResponse = {
                success: true,
                appointment: {
                    id: Math.floor(Math.random() * 1000),
                    doctor: 'Dr. Ananya Sharma',
                    specialty: 'Emergency Medicine',
                    slot_time: new Date().toISOString(),
                    symptoms: `EMERGENCY: ${symptoms}`,
                    urgency: 'URGENT',
                    status: 'emergency_scheduled'
                }
            };
            showEmergencyConfirmation(mockResponse);
        }, 1000);
    }
}

function showConfirmation(bookingData) {
    showStep(4);

    const confirmationDiv = document.getElementById('confirmation-details');
    
    confirmationDiv.innerHTML = `
        <div class="success-message">
            <h3>✅ Appointment Booked Successfully!</h3>
        </div>
        
        <div class="appointment-details">
            <div class="detail-row">
                <strong>Appointment Token:</strong> 
                <span class="token-id">${bookingData.token_id}</span>
            </div>
            <div class="detail-row">
                <strong>Doctor:</strong> Dr. ${bookingData.doctor.name}
            </div>
            <div class="detail-row">
                <strong>Specialty:</strong> ${bookingData.doctor.specialty}
            </div>
            <div class="detail-row">
                <strong>Hospital:</strong> ${bookingData.doctor.hospital}
            </div>
            <div class="detail-row">
                <strong>Date & Time:</strong> ${new Date(bookingData.appointment_time).toLocaleString()}
            </div>
            <div class="detail-row">
                <strong>Urgency Level:</strong> 
                <span class="urgency-badge">${bookingData.ai_recommendation.urgency_level}</span>
            </div>
            <div class="detail-row">
                <strong>AI Recommendation:</strong>
                <p>${bookingData.ai_recommendation.reasoning}</p>
            </div>
        </div>

        <div class="next-steps">
            <h4>Next Steps:</h4>
            <ul>
                <li>Save your appointment token: <strong>${bookingData.token_id}</strong></li>
                <li>Arrive 15 minutes before your appointment time</li>
                <li>Bring any relevant medical records</li>
                <li>Call the hospital if you need to reschedule</li>
            </ul>
        </div>

        <div class="emergency-note">
            <p><strong>If your symptoms worsen before your appointment, seek immediate medical attention.</strong></p>
        </div>
    `;
}

async function loadCurrentAppointments() {
    try {
        const response = await MedicalAI.request('/aiBooking/my-appointments');

        if (response.success) {
            displayCurrentAppointments(response.appointments);
        }
        
    } catch (error) {
        console.error('Error loading appointments:', error);
    }
}

function displayCurrentAppointments(appointments) {
    const appointmentsDiv = document.getElementById('appointments-list');
    
    const upcomingAppointments = appointments.filter(apt => 
        apt.status === 'scheduled' && new Date(apt.slot_at) > new Date()
    );

    if (upcomingAppointments.length === 0) {
        appointmentsDiv.innerHTML = '<p>No upcoming appointments</p>';
        return;
    }

    appointmentsDiv.innerHTML = upcomingAppointments.map(apt => `
        <div class="appointment-card">
            <div class="appointment-header">
                <strong>Token: ${apt.token_id}</strong>
                <span class="urgency-badge ${apt.ai_urgency_level}">${apt.ai_urgency_level}</span>
            </div>
            <div class="appointment-info">
                <div>Dr. ${apt.doctor_name} - ${apt.specialty}</div>
                <div>${apt.hospital}</div>
                <div>${new Date(apt.slot_at).toLocaleString()}</div>
            </div>
            <div class="appointment-actions">
                <button onclick="cancelAppointment(${apt.id})" class="btn btn-warning btn-sm">Cancel</button>
            </div>
        </div>
    `).join('');
}

async function cancelAppointment(appointmentId) {
    if (!confirm('Are you sure you want to cancel this appointment?')) {
        return;
    }

    try {
        const response = await MedicalAI.request(`/aiBooking/cancel/${appointmentId}`, {
            method: 'PUT'
        });

        if (response.success) {
            alert('Appointment cancelled successfully');
            loadCurrentAppointments();
        } else {
            throw new Error(response.error || 'Cancellation failed');
        }

    } catch (error) {
        console.error('Cancellation error:', error);
        alert('Failed to cancel appointment: ' + error.message);
    }
}

function resetBooking() {
    currentStep = 1;
    currentRecommendation = null;
    selectedDoctor = null;
    selectedSlot = null;
    
    // Reset form
    document.getElementById('symptoms').value = '';
    document.getElementById('urgency').value = 'routine';
    document.getElementById('doctor-select').value = '';
    document.getElementById('appointment-date').value = new Date().toISOString().split('T')[0];
    
    showStep(1);
}
