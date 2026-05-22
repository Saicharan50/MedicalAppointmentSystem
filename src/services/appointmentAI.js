const { chatCompletion } = require('./ai');

class AppointmentRecommender {
  constructor() {
    this.SYSTEM_PROMPT = `You are an intelligent medical appointment scheduling assistant. Your task is to recommend the most appropriate doctor and appointment timing based on patient conditions and symptoms.

Rules:
1. Analyze the patient's medical conditions, symptoms, and urgency level
2. Recommend the most suitable specialty and specific doctor
3. Suggest appropriate timing (urgent, same day, next day, or routine)
4. Provide clear reasoning for your recommendations
5. Consider patient age and severity of conditions
6. Always prioritize patient safety and appropriate care

Available Specialties:
- General Medicine (Dr. Ananya Sharma) - Primary care, preventive health
- Cardiology (Dr. Rohit Verma) - Heart conditions, chest pain, hypertension
- Dermatology (Dr. Priya Nair) - Skin conditions, allergies
- Orthopedics (Dr. Vikram Singh) - Fractures, joint pain, sports injuries
- Pediatrics (Dr. Meera Iyer) - Child health, vaccinations
- Neurology (Dr. Arjun Mehta) - Headaches, seizures, neurological symptoms
- Gynecology (Dr. Kavita Reddy) - Women's reproductive health
- Pulmonology (Dr. Sanjay Patil) - Asthma, breathing difficulty

Urgency Levels:
- URGENT: Same day, life-threatening or severe symptoms
- HIGH: Next 24-48 hours, serious but not life-threatening
- MEDIUM: Within 3-7 days, concerning but stable
- ROUTINE: 1-2 weeks, routine check-up or follow-up

Response format: JSON with keys: recommended_specialty, recommended_doctor, urgency_level, reasoning, estimated_duration`;
  }

  async recommendAppointment(patientData) {
    const {
      age,
      conditions = [],
      symptoms = '',
      recentTracking = [],
      urgency = 'routine'
    } = patientData;

    // Build context for AI
    let context = `Patient Profile:\n`;
    context += `Age: ${age}\n`;
    
    if (conditions.length > 0) {
      context += `\nMedical Conditions:\n`;
      conditions.forEach(condition => {
        context += `- ${condition.condition_name} (Severity: ${condition.severity}, Diagnosed: ${condition.diagnosis_date})\n`;
      });
    }

    if (symptoms) {
      context += `\nCurrent Symptoms: ${symptoms}\n`;
    }

    if (recentTracking.length > 0) {
      context += `\nRecent Health Tracking Data:\n`;
      recentTracking.slice(-3).forEach(tracking => {
        context += `- ${tracking.created_at}: ${tracking.tracking_type}`;
        if (tracking.severity_score) context += ` (Severity: ${tracking.severity_score}/10)`;
        if (tracking.notes) context += ` - ${tracking.notes}`;
        context += `\n`;
      });
    }

    context += `\nPatient-reported urgency: ${urgency}\n`;
    context += `\nRecommend the most appropriate specialty, doctor, and timing for this patient.`;

    try {
      const messages = [
        { role: 'system', content: this.SYSTEM_PROMPT },
        { role: 'user', content: context }
      ];

      const response = await chatCompletion(messages);
      
      if (response.mock) {
        // Fallback logic for demo mode
        return this.getFallbackRecommendation(patientData);
      }

      // Parse JSON response
      try {
        const recommendation = JSON.parse(response.content);
        return {
          success: true,
          ...recommendation
        };
      } catch (parseError) {
        console.error('Failed to parse AI recommendation:', parseError);
        return this.getFallbackRecommendation(patientData);
      }

    } catch (error) {
      console.error('AI recommendation failed:', error);
      return this.getFallbackRecommendation(patientData);
    }
  }

  getFallbackRecommendation(patientData) {
    const { age, conditions = [], symptoms = '', urgency = 'routine' } = patientData;

    // Simple rule-based fallback
    let recommended_specialty = 'General Medicine';
    let recommended_doctor = 'Dr. Ananya Sharma';
    let urgency_level = 'ROUTINE';
    let reasoning = 'Default recommendation based on general assessment.';

    // Check for emergency keywords
    const emergencyKeywords = ['chest pain', 'difficulty breathing', 'severe bleeding', 'unconscious', 'stroke'];
    if (emergencyKeywords.some(keyword => symptoms.toLowerCase().includes(keyword))) {
      recommended_specialty = 'General Medicine';
      recommended_doctor = 'Dr. Ananya Sharma';
      urgency_level = 'URGENT';
      reasoning = 'Emergency symptoms detected - immediate medical attention required.';
    }
    // Check for cardiac symptoms
    else if (symptoms.toLowerCase().includes('chest') || symptoms.toLowerCase().includes('heart') || symptoms.toLowerCase().includes('palpitations')) {
      recommended_specialty = 'Cardiology';
      recommended_doctor = 'Dr. Rohit Verma';
      urgency_level = 'HIGH';
      reasoning = 'Cardiac-related symptoms detected - cardiology consultation recommended.';
    }
    // Check for neurological symptoms
    else if (symptoms.toLowerCase().includes('headache') || symptoms.toLowerCase().includes('dizziness') || symptoms.toLowerCase().includes('numbness')) {
      recommended_specialty = 'Neurology';
      recommended_doctor = 'Dr. Arjun Mehta';
      urgency_level = 'MEDIUM';
      reasoning = 'Neurological symptoms detected - neurological evaluation recommended.';
    }
    // Check for breathing issues
    else if (symptoms.toLowerCase().includes('breath') || symptoms.toLowerCase().includes('asthma') || symptoms.toLowerCase().includes('cough')) {
      recommended_specialty = 'Pulmonology';
      recommended_doctor = 'Dr. Sanjay Patil';
      urgency_level = 'HIGH';
      reasoning = 'Respiratory symptoms detected - pulmonology consultation recommended.';
    }
    // Check for skin issues
    else if (symptoms.toLowerCase().includes('skin') || symptoms.toLowerCase().includes('rash') || symptoms.toLowerCase().includes('allergy')) {
      recommended_specialty = 'Dermatology';
      recommended_doctor = 'Dr. Priya Nair';
      urgency_level = 'MEDIUM';
      reasoning = 'Dermatological symptoms detected - dermatology consultation recommended.';
    }
    // Check for bone/joint issues
    else if (symptoms.toLowerCase().includes('pain') && (symptoms.toLowerCase().includes('joint') || symptoms.toLowerCase().includes('bone') || symptoms.toLowerCase().includes('fracture'))) {
      recommended_specialty = 'Orthopedics';
      recommended_doctor = 'Dr. Vikram Singh';
      urgency_level = 'MEDIUM';
      reasoning = 'Musculoskeletal symptoms detected - orthopedic consultation recommended.';
    }

    // Adjust urgency based on conditions
    const severeConditions = conditions.filter(c => c.severity === 'critical' || c.severity === 'severe');
    if (severeConditions.length > 0) {
      urgency_level = 'HIGH';
      reasoning += ' Severe medical conditions present.';
    }

    // Adjust for age
    if (age > 65) {
      reasoning += ' Senior patient requires careful consideration.';
    }

    return {
      success: true,
      recommended_specialty,
      recommended_doctor,
      urgency_level,
      reasoning,
      estimated_duration: '30 minutes'
    };
  }

  generateToken() {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substr(2, 5);
    return `MED-${timestamp.toUpperCase()}-${random.toUpperCase()}`;
  }
}

module.exports = AppointmentRecommender;
