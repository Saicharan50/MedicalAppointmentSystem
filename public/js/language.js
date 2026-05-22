// Language Translation System
const translations = {
    en: {
        'doctor-portal': 'Doctor Portal',
        'doctor-subtitle': 'Certify Medical Conditions & Monitor Patients',
        'today-appointments': "Today's Appointments",
        'prescribe-medicines': 'Prescribe Medicines',
        'certify-condition': 'Certify Condition',
        'my-patients': 'My Patients',
        'patient-tracking': 'Patient Tracking',
        'loading-appointments': 'Loading today\'s appointments...',
        'no-appointments': 'No appointments scheduled for today.',
        'select-appointment': 'Select completed appointment...',
        'diagnosis': 'Diagnosis',
        'enter-diagnosis': 'Enter detailed diagnosis...',
        'medicines': 'Medicines',
        'add-medicine': 'Add Medicine',
        'medicine-name': 'Medicine Name',
        'dosage': 'Dosage',
        'frequency': 'Frequency',
        'duration': 'Duration',
        'instructions': 'Instructions',
        'issue-prescription': 'Issue Prescription',
        'patient-name': 'Patient Name',
        'condition': 'Condition',
        'severity': 'Severity',
        'mild': 'Mild',
        'moderate': 'Moderate',
        'severe': 'Severe',
        'certify': 'Certify Condition',
        'select-patient': 'Select patient...',
        'tracking-data': 'Patient Tracking Data',
        'add-tracking': 'Add Tracking Data',
        'vitals': 'Vitals',
        'blood-pressure': 'Blood Pressure',
        'heart-rate': 'Heart Rate',
        'temperature': 'Temperature',
        'weight': 'Weight',
        'notes': 'Notes',
        'save-tracking': 'Save Tracking Data'
    },
    te: {
        'doctor-portal': 'వైద్యుల పోర్టల్',
        'doctor-subtitle': 'వైద్య పరిస్థితులను ధృవీకరించండి & రోగులను పర్యవేక్షించండి',
        'today-appointments': 'ఈరోజు అపాయింట్‌మెంట్‌లు',
        'prescribe-medicines': 'మందులు సూచించండి',
        'certify-condition': 'పరిస్థితిని ధృవీకరించండి',
        'my-patients': 'నా రోగులు',
        'patient-tracking': 'రోగి ట్రాకింగ్',
        'loading-appointments': 'ఈరోజు అపాయింట్‌మెంట్‌లు లోడ్ అవుతున్నాయి...',
        'no-appointments': 'ఈరోజు అపాయింట్‌మెంట్‌లు షెడ్యూల్ చేయబడలేదు.',
        'select-appointment': 'పూర్తయిన అపాయింట్‌మెంట్‌ను ఎంచుకోండి...',
        'diagnosis': 'రోగనిర్ధారణ',
        'enter-diagnosis': 'వివరణాత్మక రోగనిర్ధారణ ఎంటర్ చేయండి...',
        'medicines': 'మందులు',
        'add-medicine': 'మందు జోడించండి',
        'medicine-name': 'మందు పేరు',
        'dosage': 'డోసేజ్',
        'frequency': 'ఫ్రీక్వెన్సీ',
        'duration': 'వ్యవధి',
        'instructions': 'సూచనలు',
        'issue-prescription': 'ప్రిస్క్రిప్షన్ జారీ చేయండి',
        'patient-name': 'రోగి పేరు',
        'condition': 'పరిస్థితి',
        'severity': 'తీవ్రత',
        'mild': 'తేలికపాటి',
        'moderate': 'మితమైన',
        'severe': 'తీవ్రమైన',
        'certify': 'పరిస్థితిని ధృవీకరించండి',
        'select-patient': 'రోగిని ఎంచుకోండి...',
        'tracking-data': 'రోగి ట్రాకింగ్ డేటా',
        'add-tracking': 'ట్రాకింగ్ డేటా జోడించండి',
        'vitals': 'ముఖ్యమైన లక్షణాలు',
        'blood-pressure': 'రక్తపోటు',
        'heart-rate': 'గుండె రేటు',
        'temperature': 'ఉష్ణోగ్రత',
        'weight': 'బరువు',
        'notes': 'గమనికలు',
        'save-tracking': 'ట్రాకింగ్ డేటా సేవ్ చేయండి'
    }
};

let currentLanguage = 'en';

function setLanguage(lang) {
    currentLanguage = lang;
    
    // Update button states
    document.querySelectorAll('.lang-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.getElementById(`lang-${lang}`).classList.add('active');
    
    // Update all elements with data-lang attribute
    document.querySelectorAll('[data-lang]').forEach(element => {
        const key = element.getAttribute('data-lang');
        if (translations[lang][key]) {
            element.textContent = translations[lang][key];
        }
    });
    
    // Update placeholders
    document.querySelectorAll('[data-placeholder]').forEach(element => {
        const key = element.getAttribute('data-placeholder');
        if (translations[lang][key]) {
            element.placeholder = translations[lang][key];
        }
    });
    
    // Update labels that don't have data-lang
    updateFormLabels(lang);
}

function updateFormLabels(lang) {
    const labels = {
        'en': {
            diagnosis: 'Diagnosis:',
            medicines: 'Medicines:',
            'medicine-name': 'Medicine Name:',
            dosage: 'Dosage:',
            frequency: 'Frequency:',
            duration: 'Duration:',
            instructions: 'Instructions:',
            'patient-name': 'Patient Name:',
            condition: 'Condition:',
            severity: 'Severity:',
            'blood-pressure': 'Blood Pressure:',
            'heart-rate': 'Heart Rate:',
            temperature: 'Temperature:',
            weight: 'Weight:',
            notes: 'Notes:'
        },
        'te': {
            diagnosis: 'రోగనిర్ధారణ:',
            medicines: 'మందులు:',
            'medicine-name': 'మందు పేరు:',
            dosage: 'డోసేజ్:',
            frequency: 'ఫ్రీక్వెన్సీ:',
            duration: 'వ్యవధి:',
            instructions: 'సూచనలు:',
            'patient-name': 'రోగి పేరు:',
            condition: 'పరిస్థితి:',
            severity: 'తీవ్రత:',
            'blood-pressure': 'రక్తపోటు:',
            'heart-rate': 'గుండె రేటు:',
            temperature: 'ఉష్ణోగ్రత:',
            weight: 'బరువు:',
            notes: 'గమనికలు:'
        }
    };
    
    // Update form labels
    document.querySelectorAll('label').forEach(label => {
        const text = label.textContent.trim().replace(':', '');
        if (labels[lang][text]) {
            label.textContent = labels[lang][text];
        }
    });
}

// Initialize language on page load
document.addEventListener('DOMContentLoaded', function() {
    setLanguage('en');
});
