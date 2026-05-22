// Test booking system
async function testBookingSystem() {
    console.log('🧪 Testing AI Booking System...\n');
    
    try {
        // Test 1: Get doctors
        console.log('1. Testing doctors endpoint...');
        const doctorsResponse = await fetch('http://localhost:3001/api/aiBooking/doctors');
        const doctorsData = await doctorsResponse.json();
        console.log('✅ Doctors:', doctorsData.success ? 'Loaded' : 'Failed');
        
        if (doctorsData.success && doctorsData.doctors.length > 0) {
            const doctor = doctorsData.doctors[0];
            console.log(`   First doctor: Dr. ${doctor.name}`);
            
            // Test 2: Get slots
            console.log('\n2. Testing slots endpoint...');
            const today = new Date().toISOString().split('T')[0];
            const slotsResponse = await fetch(`http://localhost:3001/api/aiBooking/slots/${doctor.id}?date=${today}`);
            const slotsData = await slotsResponse.json();
            console.log('✅ Slots:', slotsData.success ? 'Loaded' : 'Failed');
            console.log(`   Available slots: ${slotsData.slots.filter(s => s.available).length}`);
            
            // Test 3: Test booking
            if (slotsData.slots.some(s => s.available)) {
                console.log('\n3. Testing booking endpoint...');
                const availableSlot = slotsData.slots.find(s => s.available);
                
                const bookResponse = await fetch('http://localhost:3001/api/aiBooking/book', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        doctorId: doctor.id,
                        slotTime: availableSlot.time,
                        symptoms: 'Test symptoms',
                        urgency: 'routine'
                    })
                });
                
                const bookData = await bookResponse.json();
                console.log('✅ Booking:', bookData.success ? 'Success' : 'Failed');
                if (bookData.success) {
                    console.log(`   Appointment ID: ${bookData.appointment_id}`);
                    console.log(`   Token: ${bookData.token_id}`);
                }
            }
        }
        
        console.log('\n🎉 Booking system test completed!');
        
    } catch (error) {
        console.error('❌ Test failed:', error);
    }
}

// Run the test
testBookingSystem();
