// Modern Navigation System - Clean & Professional Design
class NavigationManager {
    constructor() {
        this.currentPage = this.getCurrentPage();
        this.emergencyAlarm = null;
        this.init();
    }

    getCurrentPage() {
        const path = window.location.pathname;
        const page = path.split('/').pop().replace('.html', '') || 'index';
        return page;
    }

    checkAuth() {
        const publicPages = ['index', 'login', 'register', 'doctors', ''];
        const isPublic = publicPages.includes(this.currentPage);
        
        if (!isPublic && typeof MedicalAI !== 'undefined' && !MedicalAI.token()) {
            console.log('Access denied. Redirecting to login...');
            window.location.href = '/login.html';
        }
    }

    init() {
        this.checkAuth();
        // Check if navigation already exists
        if (!document.querySelector('.modern-header')) {
            this.createNavigation();
            this.updateActiveState();
            this.addMobileMenu();
        }
        this.addEmergencyDetection();
        this.loadUserData();
    }

    createNavigation() {
        const userInfo = typeof MedicalAI !== 'undefined' ? MedicalAI.getUserInfo() : null;
        const role = userInfo?.role || (localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user'))?.role : 'patient');
        const isDoctor = role === 'doctor';

        const navHTML = `
            <header class="modern-header">
                <div class="nav-wrapper">
                    <nav class="main-navigation">
                        <div class="nav-items">
                            <a href="${isDoctor ? '/doctor.html' : '/dashboard.html'}" class="brand-link nav-link">
                                <div class="logo-container">
                                    <div class="logo-icon">🏥</div>
                                    <div class="logo-text-container">
                                        <span class="logo-text">MedAI</span>
                                        <span class="logo-subtitle">Health System</span>
                                    </div>
                                </div>
                            </a>
                            
                            ${isDoctor ? `
                                <a href="/doctor.html" class="nav-link" data-page="doctor">
                                    <div class="nav-item">
                                        <span class="nav-icon">📅</span>
                                        <span class="nav-label">Appointments</span>
                                    </div>
                                </a>
                                <a href="/doctor.html?tab=patients" class="nav-link" data-page="doctor-patients">
                                    <div class="nav-item">
                                        <span class="nav-icon">👥</span>
                                        <span class="nav-label">My Patients</span>
                                    </div>
                                </a>
                                <a href="/doctor.html?tab=tracking" class="nav-link" data-page="doctor-tracking">
                                    <div class="nav-item">
                                        <span class="nav-icon">📈</span>
                                        <span class="nav-label">Vital Tracking</span>
                                    </div>
                                </a>
                            ` : `
                                <a href="/dashboard.html" class="nav-link" data-page="dashboard">
                                    <div class="nav-item">
                                        <span class="nav-icon">📊</span>
                                        <span class="nav-label">Dashboard</span>
                                    </div>
                                </a>
                                <a href="/symptom-analyzer.html" class="nav-link" data-page="symptom-analyzer">
                                    <div class="nav-item">
                                        <span class="nav-icon">🧬</span>
                                        <span class="nav-label">Symptoms</span>
                                    </div>
                                </a>
                                <a href="/ai-booking.html" class="nav-link" data-page="ai-booking">
                                    <div class="nav-item">
                                        <span class="nav-icon">🤖</span>
                                        <span class="nav-label">AI Booking</span>
                                    </div>
                                </a>
                                <a href="/chat.html" class="nav-link" data-page="chat">
                                    <div class="nav-item">
                                        <span class="nav-icon">💬</span>
                                        <span class="nav-label">Assistant</span>
                                    </div>
                                </a>
                                <a href="/diet-planner.html" class="nav-link" data-page="diet-planner">
                                    <div class="nav-item">
                                        <span class="nav-icon">🥗</span>
                                        <span class="nav-label">Diet & Menu</span>
                                    </div>
                                </a>
                            `}
                        </div>
                    </nav>
                    
                    <div class="nav-actions">
                        <div class="user-section">
                            <button class="user-trigger" onclick="NavigationManager.toggleUserMenu()">
                                <div class="user-avatar">
                                    <span class="user-avatar-icon">${isDoctor ? '👨‍⚕️' : '👤'}</span>
                                </div>
                                <div class="user-info">
                                    <span class="user-name" id="navUserName">User</span>
                                    <span class="user-role" id="navUserRole">${isDoctor ? 'Hospital Doctor' : 'Patient'}</span>
                                </div>
                                <div class="user-dropdown-icon">▼</div>
                            </button>
                            
                            <div class="user-dropdown" id="userDropdown">
                                <div class="dropdown-header">
                                    <div class="dropdown-user-info">
                                        <div class="dropdown-avatar">${isDoctor ? '👨‍⚕️' : '👤'}</div>
                                        <div class="dropdown-details">
                                            <span class="dropdown-name" id="dropdownUserName">User</span>
                                            <span class="dropdown-email" id="dropdownUserRoleDetails">${isDoctor ? 'Doctor Portal' : 'Patient Account'}</span>
                                        </div>
                                    </div>
                                </div>
                                <div class="dropdown-menu">
                                    <a href="${isDoctor ? '/doctor.html' : '/profile.html'}" class="dropdown-item">
                                        <span class="item-icon">👤</span>
                                        <span class="item-text">Profile</span>
                                    </a>
                                    <div class="dropdown-divider"></div>
                                    <button class="dropdown-item logout-item" onclick="NavigationManager.logout()">
                                        <span class="item-icon">🚪</span>
                                        <span class="item-text">Logout</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                        
                        <button class="mobile-menu-toggle" onclick="NavigationManager.toggleMobileMenu()">
                            <div class="hamburger">
                                <span></span>
                                <span></span>
                                <span></span>
                            </div>
                        </button>
                    </div>
                </div>
            </header>

            <!-- Mobile Navigation -->
            <div class="mobile-nav-overlay" id="mobileNavOverlay" onclick="NavigationManager.closeMobileMenu()"></div>
            <div class="mobile-navigation" id="mobileNavigation">
                <div class="mobile-nav-header">
                    <div class="mobile-brand">
                        <div class="mobile-logo">🏥 MedAI</div>
                        <button class="mobile-close" onclick="NavigationManager.closeMobileMenu()">×</button>
                    </div>
                </div>
                <div class="mobile-nav-content">
                    <div class="mobile-nav-sections">
                        <div class="mobile-section">
                            <div class="section-title">Main Menu</div>
                            ${isDoctor ? `
                                <a href="/doctor.html" class="mobile-nav-link" data-page="doctor">
                                    <span class="mobile-nav-icon">📅</span>
                                    <span class="mobile-nav-text">Appointments</span>
                                </a>
                                <a href="/doctor.html?tab=patients" class="mobile-nav-link" data-page="doctor-patients">
                                    <span class="mobile-nav-icon">👥</span>
                                    <span class="mobile-nav-text">My Patients</span>
                                </a>
                                <a href="/doctor.html?tab=tracking" class="mobile-nav-link" data-page="doctor-tracking">
                                    <span class="mobile-nav-icon">📈</span>
                                    <span class="mobile-nav-text">Vital Tracking</span>
                                </a>
                            ` : `
                                <a href="/dashboard.html" class="mobile-nav-link" data-page="dashboard">
                                    <span class="mobile-nav-icon">📊</span>
                                    <span class="mobile-nav-text">Dashboard</span>
                                </a>
                                <a href="/symptom-analyzer.html" class="mobile-nav-link" data-page="symptom-analyzer">
                                    <span class="mobile-nav-icon">🧬</span>
                                    <span class="mobile-nav-text">Symptom Analyzer</span>
                                </a>
                                <a href="/ai-booking.html" class="mobile-nav-link" data-page="ai-booking">
                                    <span class="mobile-nav-icon">🤖</span>
                                    <span class="mobile-nav-text">AI Booking</span>
                                </a>
                                <a href="/chat.html" class="mobile-nav-link" data-page="chat">
                                    <span class="mobile-nav-icon">💬</span>
                                    <span class="mobile-nav-text">AI Assistant</span>
                                </a>
                                <a href="/diet-planner.html" class="mobile-nav-link" data-page="diet-planner">
                                    <span class="mobile-nav-icon">🥗</span>
                                    <span class="mobile-nav-text">Diet & Menu</span>
                                </a>
                            `}
                        </div>
                        
                        <div class="mobile-section">
                            <div class="section-title">Account</div>
                            <a href="${isDoctor ? '/doctor.html' : '/profile.html'}" class="mobile-nav-link" data-page="profile">
                                <span class="mobile-nav-icon">👤</span>
                                <span class="mobile-nav-text">My Profile</span>
                            </a>
                            <button class="mobile-logout-btn" onclick="NavigationManager.logout()" style="margin-top: 20px;">
                                <span class="mobile-logout-icon">🚪</span>
                                <span class="mobile-logout-text">Logout</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>


        `;

        // Insert navigation at the beginning of body
        document.body.insertAdjacentHTML('afterbegin', navHTML);
        
        // Add CSS styles
        this.addNavigationStyles();
    }

    addNavigationStyles() {
        const style = document.createElement('style');
        style.textContent = `
            /* Modern Navigation System */
            * {
                margin: 0;
                padding: 0;
                box-sizing: border-box;
            }

            .modern-header {
                position: fixed;
                top: 0;
                width: 100%;
                background: linear-gradient(135deg, #2c3e50 0%, #34495e 100%);
                color: white;
                border-bottom: 2px solid var(--accent);
                z-index: 1000;
                transition: all 0.3s ease;
                box-shadow: 0 4px 20px rgba(0,0,0,0.15);
            }

            .nav-wrapper {
                max-width: 1200px;
                margin: 0 auto;
                padding: 0 2rem;
                display: flex;
                align-items: center;
                justify-content: center;
                height: 70px;
                position: relative;
            }

            /* Modern Logo - Inline with Navigation */
            .brand-link {
                text-decoration: none;
                color: inherit;
                margin-right: 1rem;
                z-index: 10;
            }

            .brand-link .logo-container {
                display: flex;
                align-items: center;
                gap: 12px;
                padding: 8px 16px;
                border-radius: 12px;
                background: rgba(255, 255, 255, 0.1);
                transition: all 0.3s ease;
            }

            .brand-link:hover .logo-container {
                background: rgba(255, 255, 255, 0.2);
                transform: translateY(-1px);
            }

            .logo-icon {
                font-size: 1.5rem;
                background: linear-gradient(135deg, #3498db, #2ecc71);
                border-radius: 10px;
                padding: 6px;
                display: flex;
                align-items: center;
                justify-content: center;
                box-shadow: 0 4px 15px rgba(52, 152, 219, 0.2);
                transition: all 0.3s ease;
            }

            .logo-icon:hover {
                transform: translateY(-2px);
                box-shadow: 0 6px 20px rgba(52, 152, 219, 0.3);
            }

            .logo-text-container {
                display: flex;
                flex-direction: column;
            }

            .logo-text {
                font-size: 1.4rem;
                font-weight: 800;
                color: white;
                line-height: 1;
            }

            .logo-subtitle {
                font-size: 0.65rem;
                color: rgba(255, 255, 255, 0.8);
                font-weight: 600;
                letter-spacing: 0.5px;
                text-transform: uppercase;
            }

            /* Modern Navigation - Centered */
            .main-navigation {
                display: flex;
                justify-content: center;
                align-items: center;
            }

            .nav-items {
                display: flex;
                align-items: center;
                gap: 8px;
                background: rgba(255, 255, 255, 0.1);
                padding: 8px;
                border-radius: 16px;
            }

            .nav-link {
                text-decoration: none;
                color: white;
            }

            .nav-item {
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 12px 20px;
                border-radius: 12px;
                transition: all 0.3s ease;
                position: relative;
                white-space: nowrap;
            }

            .nav-item:hover {
                background: rgba(255, 255, 255, 0.2);
                transform: translateY(-1px);
            }

            .nav-link.active .nav-item {
                background: rgba(255, 255, 255, 0.3);
                color: white;
                box-shadow: 0 4px 15px rgba(255, 255, 255, 0.2);
            }

            .nav-icon {
                font-size: 1.2rem;
            }

            .nav-label {
                font-weight: 600;
                font-size: 0.9rem;
            }

            /* Modern Actions */
            .nav-actions {
                display: flex;
                align-items: center;
                gap: 16px;
            }

            /* Emergency Button */
            .emergency-section {
                position: relative;
            }

            .emergency-trigger {
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 12px 20px;
                background: linear-gradient(135deg, #e74c3c, #c0392b);
                color: white;
                border: none;
                border-radius: 12px;
                cursor: pointer;
                transition: all 0.3s ease;
                position: relative;
                overflow: hidden;
            }

            .emergency-trigger:hover {
                transform: translateY(-2px);
                box-shadow: 0 6px 20px rgba(231, 76, 60, 0.3);
            }

            .emergency-content {
                display: flex;
                align-items: center;
                gap: 8px;
            }

            .emergency-icon {
                font-size: 1.2rem;
                animation: emergencyPulse 2s infinite;
            }

            @keyframes emergencyPulse {
                0%, 100% { transform: scale(1); }
                50% { transform: scale(1.1); }
            }

            .emergency-label {
                font-weight: 700;
                font-size: 0.9rem;
                text-transform: uppercase;
                letter-spacing: 0.5px;
            }

            .emergency-indicator {
                position: absolute;
                top: 8px;
                right: 8px;
                width: 8px;
                height: 8px;
                background: white;
                border-radius: 50%;
                opacity: 0;
                animation: emergencyBlink 1s infinite;
            }

            .emergency-indicator.active {
                opacity: 1;
            }

            @keyframes emergencyBlink {
                0%, 100% { opacity: 1; }
                50% { opacity: 0.3; }
            }

            /* User Section */
            .user-section {
                position: relative;
            }

            .user-trigger {
                display: flex;
                align-items: center;
                gap: 12px;
                padding: 8px 12px;
                background: rgba(255, 255, 255, 0.1);
                border: 1px solid rgba(255, 255, 255, 0.2);
                border-radius: 12px;
                cursor: pointer;
                transition: all 0.3s ease;
            }

            .user-trigger:hover {
                background: rgba(255, 255, 255, 0.2);
                transform: translateY(-1px);
            }

            .user-avatar {
                width: 40px;
                height: 40px;
                background: linear-gradient(135deg, #3498db, #2ecc71);
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 1.2rem;
            }

            .user-info {
                display: flex;
                flex-direction: column;
                align-items: flex-start;
            }

            .user-name {
                font-weight: 700;
                font-size: 0.9rem;
                color: white;
            }

            .user-role {
                font-size: 0.75rem;
                color: rgba(255, 255, 255, 0.8);
            }

            .user-dropdown-icon {
                font-size: 0.8rem;
                color: rgba(255, 255, 255, 0.8);
                transition: transform 0.3s ease;
            }

            .user-trigger:hover .user-dropdown-icon {
                transform: rotate(180deg);
            }

            /* User Dropdown */
            .user-dropdown {
                position: absolute;
                top: calc(100% + 12px);
                right: 0;
                width: 280px;
                background: white;
                border-radius: 16px;
                box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
                opacity: 0;
                visibility: hidden;
                transform: translateY(-10px);
                transition: all 0.3s ease;
                border: 1px solid rgba(0, 0, 0, 0.1);
            }

            .user-dropdown.show {
                opacity: 1;
                visibility: visible;
                transform: translateY(0);
            }

            .dropdown-header {
                padding: 20px;
                border-bottom: 1px solid rgba(0, 0, 0, 0.1);
            }

            .dropdown-user-info {
                display: flex;
                align-items: center;
                gap: 12px;
            }

            .dropdown-avatar {
                width: 48px;
                height: 48px;
                background: linear-gradient(135deg, #3498db, #2ecc71);
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 1.5rem;
            }

            .dropdown-details {
                display: flex;
                flex-direction: column;
            }

            .dropdown-name {
                font-weight: 700;
                font-size: 1rem;
                color: #2c3e50;
            }

            .dropdown-email {
                font-size: 0.85rem;
                color: #7f8c8d;
            }

            .dropdown-menu {
                padding: 8px;
            }

            .dropdown-item {
                display: flex;
                align-items: center;
                gap: 12px;
                padding: 12px 16px;
                border-radius: 8px;
                text-decoration: none;
                color: #2c3e50;
                transition: all 0.2s ease;
                border: none;
                background: none;
                cursor: pointer;
                width: 100%;
                text-align: left;
            }

            .dropdown-item:hover {
                background: rgba(52, 152, 219, 0.1);
            }

            .logout-item:hover {
                background: rgba(231, 76, 60, 0.1);
                color: #e74c3c;
            }

            .item-icon {
                font-size: 1.1rem;
            }

            .item-text {
                font-weight: 600;
            }

            .dropdown-divider {
                height: 1px;
                background: rgba(0, 0, 0, 0.1);
                margin: 8px 0;
            }

            /* Mobile Menu Toggle */
            .mobile-menu-toggle {
                display: none;
                background: none;
                border: none;
                cursor: pointer;
                padding: 8px;
            }

            .hamburger {
                display: flex;
                flex-direction: column;
                gap: 4px;
                width: 24px;
            }

            .hamburger span {
                width: 100%;
                height: 2px;
                background: white;
                transition: all 0.3s ease;
            }

            /* Mobile Navigation */
            .mobile-nav-overlay {
                display: none;
                position: fixed;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                background: rgba(0, 0, 0, 0.5);
                z-index: 999;
                opacity: 0;
                transition: opacity 0.3s ease;
            }

            .mobile-nav-overlay.show {
                display: block;
                opacity: 1;
            }

            .mobile-navigation {
                position: fixed;
                top: 0;
                right: -100%;
                width: 80%;
                max-width: 400px;
                height: 100%;
                background: white;
                box-shadow: -10px 0 40px rgba(0, 0, 0, 0.1);
                transition: right 0.3s ease;
                z-index: 1001;
                overflow-y: auto;
            }

            .mobile-navigation.show {
                right: 0;
            }

            .mobile-nav-header {
                padding: 20px;
                border-bottom: 1px solid rgba(0, 0, 0, 0.1);
                display: flex;
                justify-content: space-between;
                align-items: center;
            }

            .mobile-logo {
                font-size: 1.5rem;
                font-weight: 800;
                background: linear-gradient(135deg, #2c3e50, #3498db);
                -webkit-background-clip: text;
                -webkit-text-fill-color: transparent;
                background-clip: text;
            }

            .mobile-close {
                background: none;
                border: none;
                font-size: 1.5rem;
                cursor: pointer;
                color: #7f8c8d;
            }

            .mobile-nav-content {
                padding: 20px;
            }

            .mobile-nav-sections {
                display: flex;
                flex-direction: column;
                gap: 24px;
            }

            .mobile-section {
                display: flex;
                flex-direction: column;
                gap: 8px;
            }

            .section-title {
                font-size: 0.85rem;
                font-weight: 700;
                color: #7f8c8d;
                text-transform: uppercase;
                letter-spacing: 1px;
                margin-bottom: 8px;
            }

            .mobile-nav-link {
                display: flex;
                align-items: center;
                gap: 12px;
                padding: 12px 16px;
                border-radius: 8px;
                text-decoration: none;
                color: #2c3e50;
                transition: all 0.2s ease;
            }

            .mobile-nav-link:hover {
                background: rgba(52, 152, 219, 0.1);
            }

            .mobile-nav-link.active {
                background: linear-gradient(135deg, #3498db, #2ecc71);
                color: white;
            }

            .mobile-nav-icon {
                font-size: 1.2rem;
            }

            .mobile-nav-text {
                font-weight: 600;
            }

            .mobile-emergency-btn {
                display: flex;
                align-items: center;
                gap: 12px;
                padding: 16px;
                background: linear-gradient(135deg, #e74c3c, #c0392b);
                color: white;
                border: none;
                border-radius: 12px;
                cursor: pointer;
                font-weight: 700;
                transition: all 0.3s ease;
            }

            .mobile-emergency-btn:hover {
                transform: translateY(-2px);
                box-shadow: 0 6px 20px rgba(231, 76, 60, 0.3);
            }

            .mobile-emergency-icon {
                font-size: 1.3rem;
            }

            .mobile-emergency-text {
                font-size: 1rem;
            }

            .mobile-logout-btn {
                display: flex;
                align-items: center;
                gap: 12px;
                padding: 16px;
                background: rgba(0, 0, 0, 0.05);
                color: #7f8c8d;
                border: none;
                border-radius: 12px;
                cursor: pointer;
                font-weight: 600;
                transition: all 0.3s ease;
            }

            .mobile-logout-btn:hover {
                background: rgba(0, 0, 0, 0.1);
            }

            .mobile-logout-icon {
                font-size: 1.2rem;
            }

            .mobile-logout-text {
                font-size: 1rem;
            }

            /* Emergency Modal */
            .emergency-modal {
                display: none;
                position: fixed;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                z-index: 2000;
                align-items: center;
                justify-content: center;
                padding: 20px;
            }

            .emergency-modal.show {
                display: flex;
            }

            .emergency-modal-backdrop {
                position: absolute;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                background: rgba(0, 0, 0, 0.5);
                backdrop-filter: blur(5px);
            }

            .emergency-modal-content {
                position: relative;
                background: white;
                border-radius: 20px;
                max-width: 600px;
                width: 100%;
                max-height: 90vh;
                overflow-y: auto;
                box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2);
                animation: modalSlideIn 0.3s ease;
            }

            @keyframes modalSlideIn {
                from {
                    opacity: 0;
                    transform: translateY(20px);
                }
                to {
                    opacity: 1;
                    transform: translateY(0);
                }
            }

            .emergency-modal-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 24px;
                border-bottom: 1px solid rgba(0, 0, 0, 0.1);
            }

            .emergency-title {
                display: flex;
                align-items: center;
                gap: 12px;
            }

            .emergency-title-icon {
                font-size: 1.5rem;
            }

            .emergency-title h2 {
                font-size: 1.5rem;
                color: #e74c3c;
                font-weight: 700;
            }

            .emergency-close {
                background: none;
                border: none;
                font-size: 1.5rem;
                cursor: pointer;
                color: #7f8c8d;
                padding: 8px;
                border-radius: 8px;
                transition: all 0.2s ease;
            }

            .emergency-close:hover {
                background: rgba(0, 0, 0, 0.05);
            }

            .emergency-modal-body {
                padding: 24px;
            }

            .emergency-cards {
                display: grid;
                gap: 16px;
            }

            .emergency-card {
                display: flex;
                align-items: center;
                gap: 16px;
                padding: 20px;
                border-radius: 16px;
                border: 1px solid rgba(0, 0, 0, 0.1);
                transition: all 0.3s ease;
            }

            .emergency-card:hover {
                transform: translateY(-2px);
                box-shadow: 0 8px 25px rgba(0, 0, 0, 0.1);
            }

            .emergency-card.primary {
                background: rgba(52, 152, 219, 0.1);
                border-color: rgba(52, 152, 219, 0.2);
            }

            .emergency-card.danger {
                background: rgba(231, 76, 60, 0.1);
                border-color: rgba(231, 76, 60, 0.2);
            }

            .emergency-card.secondary {
                background: rgba(149, 165, 166, 0.1);
                border-color: rgba(149, 165, 166, 0.2);
            }

            .emergency-card-icon {
                font-size: 2rem;
                width: 60px;
                height: 60px;
                display: flex;
                align-items: center;
                justify-content: center;
                border-radius: 12px;
                background: white;
            }

            .emergency-card-content {
                flex: 1;
            }

            .emergency-card-content h3 {
                font-size: 1.1rem;
                font-weight: 700;
                color: #2c3e50;
                margin-bottom: 4px;
            }

            .emergency-card-content p {
                color: #7f8c8d;
                font-size: 0.9rem;
                margin-bottom: 12px;
            }

            .emergency-card-btn {
                padding: 8px 16px;
                border: none;
                border-radius: 8px;
                font-weight: 600;
                cursor: pointer;
                transition: all 0.2s ease;
            }

            .emergency-card.primary .emergency-card-btn {
                background: #3498db;
                color: white;
            }

            .emergency-card.danger .emergency-card-btn {
                background: #e74c3c;
                color: white;
            }

            .emergency-card.secondary .emergency-card-btn {
                background: #95a5a6;
                color: white;
            }

            .emergency-card-btn:hover {
                transform: translateY(-1px);
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
            }

            /* Responsive Design */
            @media (max-width: 1024px) {
                .nav-wrapper {
                    padding: 0 1rem;
                }

                .nav-items {
                    gap: 4px;
                }

                .nav-item {
                    padding: 10px 16px;
                }

                .nav-label {
                    display: none;
                }
            }

            @media (max-width: 768px) {
                .nav-wrapper {
                    padding: 0 1rem;
                    height: 60px;
                }

                .main-navigation {
                    display: none;
                }

                .mobile-menu-toggle {
                    display: block;
                }

                .logo-text {
                    font-size: 1.5rem;
                }

                .logo-subtitle {
                    display: none;
                }

                .user-info {
                    display: none;
                }

                .emergency-label {
                    display: none;
                }

                .emergency-cards {
                    grid-template-columns: 1fr;
                }
            }

            @media (max-width: 480px) {
                .nav-wrapper {
                    padding: 0 0.75rem;
                }

                .mobile-navigation {
                    width: 90%;
                }

                .emergency-modal-content {
                    margin: 10px;
                }
            }
        `;
        document.head.appendChild(style);
    }

    updateActiveState() {
        const navItems = document.querySelectorAll('.nav-link, .mobile-nav-link');
        navItems.forEach(item => {
            const page = item.dataset.page;
            if (page === this.currentPage) {
                item.classList.add('active');
            }
        });
    }

    addMobileMenu() {
        // Mobile menu functionality is handled by onclick attributes
    }

    static toggleMobileMenu() {
        const menu = document.getElementById('mobileNavigation');
        const overlay = document.getElementById('mobileNavOverlay');
        menu.classList.toggle('show');
        overlay.classList.toggle('show');
    }

    static closeMobileMenu() {
        const menu = document.getElementById('mobileNavigation');
        const overlay = document.getElementById('mobileNavOverlay');
        menu.classList.remove('show');
        overlay.classList.remove('show');
    }

    static toggleUserMenu() {
        const dropdown = document.getElementById('userDropdown');
        dropdown.classList.toggle('show');
    }

    static logout() {
        if (typeof MedicalAI !== 'undefined') {
            MedicalAI.logout();
        } else {
            localStorage.clear();
            window.location.href = '/login.html';
        }
    }

    async loadUserData() {
        try {
            if (typeof MedicalAI !== 'undefined') {
                const userInfo = MedicalAI.getUserInfo();
                if (userInfo && userInfo.name) {
                    this.updateUserInfo(userInfo);
                    return;
                }
            }
            
            const user = localStorage.getItem('user');
            if (user) {
                this.updateUserInfo(JSON.parse(user));
            } else {
                this.updateUserInfo({ name: 'User', role: 'patient' });
            }
        } catch (error) {
            console.error('Error loading user data:', error);
            this.updateUserInfo({ name: 'User', role: 'patient' });
        }
    }

    updateUserInfo(data) {
        const name = data.full_name || data.name || data.email || 'User';
        const role = data.role === 'doctor' ? 'Hospital Doctor' : (data.role === 'admin' ? 'System Administrator' : 'Patient');
        
        // Update names
        ['navUserName', 'dropdownUserName', 'userName'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.textContent = name;
        });

        // Update role
        const roleEl = document.getElementById('navUserRole');
        if (roleEl) roleEl.textContent = role;

        const roleDetailsEl = document.getElementById('dropdownUserRoleDetails');
        if (roleDetailsEl) roleDetailsEl.textContent = data.role === 'doctor' ? 'Medical Practitioner' : 'Medical AI Account';
    }

    // Emergency functionality
    static handleEmergency() {
        const modal = document.getElementById('emergencyModal');
        modal.classList.add('show');
        
        // Trigger indicator
        const indicator = document.getElementById('emergencyIndicator');
        indicator.classList.add('active');
        
        // Play alarm sound
        NavigationManager.playAlarmSound();
    }

    static closeEmergencyModal() {
        const modal = document.getElementById('emergencyModal');
        modal.classList.remove('show');
        
        // Stop indicator
        const indicator = document.getElementById('emergencyIndicator');
        indicator.classList.remove('active');
    }

    static playAlarmSound() {
        // Create alarm sound using Web Audio API
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = 800;
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.5);
    }

    static async bookEmergencyAppointment() {
        const symptoms = prompt("🚨 EMERGENCY PROTOCOL\n\nPlease describe the main symptom (e.g. chest pain) for department routing:");
        if (symptoms === null) return;

        NavigationManager.closeEmergencyModal();
        
        const loader = document.createElement('div');
        loader.id = 'emergencyGlobalLoader';
        loader.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0,0,0,0.85); backdrop-filter: blur(10px); z-index: 10000;
            display: flex; flex-direction: column; align-items: center; justify-content: center;
            color: white; font-family: sans-serif;
        `;
        loader.innerHTML = `
            <div style="font-size: 5rem; animation: pulse 1s infinite;">🚑</div>
            <h2 style="margin-top: 20px;">ROUTING TO NEAREST SPECIALIST...</h2>
            <p>Alerting hospital and sharing vitals...</p>
        `;
        document.body.appendChild(loader);

        let locationData = { symptoms };
        if ("geolocation" in navigator) {
            try {
                const position = await new Promise((resolve, reject) => {
                    navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 8000 });
                });
                locationData.latitude = position.coords.latitude;
                locationData.longitude = position.coords.longitude;
            } catch (e) { console.warn("Geo failed:", e); }
        }

        try {
            const res = await MedicalAI.request('/emergency', { 
                method: 'POST',
                body: locationData
            });
            
            loader.innerHTML = `
                <div style="max-width: 500px; text-align: center; padding: 25px; background: #c0392b; border-radius: 20px; box-shadow: 0 0 50px rgba(0,0,0,0.5);">
                    <div style="font-size: 4rem;">🆘</div>
                    <h2 style="font-size: 2rem; margin: 15px 0;">SPECIALIST NOTIFIED!</h2>
                    <p style="font-size: 1.1rem; margin-bottom: 20px;">${res.message}</p>
                    <div style="background: rgba(0,0,0,0.2); padding: 15px; border-radius: 12px; margin-bottom: 20px; text-align: left;">
                        <strong>Department:</strong> ${res.specialty || "Emergency"}<br>
                        <strong>Specialist:</strong> Dr. ${res.doctor || "Medical Team"}<br>
                        <strong>Hospital:</strong> ${res.hospital || "City General"}
                    </div>
                    <button onclick="window.open('https://www.google.com/maps/search/' + encodeURIComponent('${res.hospital || "Hospital"}'), '_blank')" style="padding: 15px 30px; background: #2ecc71; border: none; border-radius: 10px; color: white; font-weight: 700; cursor: pointer; width: 100%; margin-bottom: 10px;">
                        NAVIGATE TO HOSPITAL 🗺️
                    </button>
                    <button onclick="document.getElementById('emergencyGlobalLoader').remove()" style="background: transparent; border: 1px solid rgba(255,255,255,0.3); color: white; padding: 10px 20px; border-radius: 10px; cursor: pointer; width: 100%;">
                        Close
                    </button>
                </div>
            `;
        } catch (err) {
            if (document.getElementById('emergencyGlobalLoader')) {
                document.getElementById('emergencyGlobalLoader').remove();
            }
            alert("Emergency activation failed: " + err.message);
        }
    }

    static callEmergency() {
        NavigationManager.closeEmergencyModal();
        window.location.href = 'tel:911';
    }

    static findHospital() {
        NavigationManager.closeEmergencyModal();
        window.open('https://www.google.com/maps/search/hospitals+near+me', '_blank');
    }

    // Emergency keyword detection
    static detectEmergencyKeywords(text) {
        const emergencyKeywords = [
            'chest pain', 'difficulty breathing', 'cannot breathe', "can't breathe",
            'unconscious', 'passed out', 'fainting', 'severe bleeding', 'blood loss',
            'stroke', 'face drooping', 'slurred speech', 'suicide', 'kill myself',
            'overdose', 'severe allergic', 'anaphylaxis', 'throat closing',
            'heart attack', 'cardiac arrest', 'emergency', 'call 911', 'call ambulance'
        ];
        
        const lowerText = text.toLowerCase();
        return emergencyKeywords.some(keyword => lowerText.includes(keyword));
    }

    addEmergencyDetection() {
        // Add emergency detection to all input fields
        document.addEventListener('input', (e) => {
            const target = e.target;
            if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
                const text = target.value;
                if (NavigationManager.detectEmergencyKeywords(text)) {
                    NavigationManager.showEmergencyWarning();
                }
            }
        });
    }

    static showEmergencyWarning() {
        // Show warning message
        const warning = document.createElement('div');
        warning.className = 'emergency-warning-toast';
        warning.innerHTML = `
            <div class="warning-content">
                <span class="warning-icon">⚠️</span>
                <span class="warning-text">Emergency keywords detected. Consider using the emergency button.</span>
                <button class="warning-close" onclick="this.parentElement.parentElement.remove()">×</button>
            </div>
        `;
        
        // Add styles
        warning.style.cssText = `
            position: fixed;
            top: 80px;
            right: 20px;
            background: linear-gradient(135deg, #e74c3c, #c0392b);
            color: white;
            padding: 16px 20px;
            border-radius: 12px;
            box-shadow: 0 8px 30px rgba(231, 76, 60, 0.3);
            z-index: 2001;
            max-width: 350px;
            animation: slideInRight 0.3s ease;
            border: 1px solid rgba(255, 255, 255, 0.2);
        `;
        
        document.body.appendChild(warning);
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            if (warning.parentElement) {
                warning.remove();
            }
        }, 5000);
    }
}

// Initialize Navigation JavaScript - Enhanced with Authentication
document.addEventListener('DOMContentLoaded', function() {
    // Set up navigation - Wait for DOM to be ready
    setTimeout(() => {
        setupNavigation();
        setupMobileMenu();
        setupUserMenu();
    }, 100);
});

function isLoginPage() {
    return window.location.pathname.includes('login.html') || 
           window.location.pathname.includes('register.html');
}

// Setup functions
function setupNavigation() {
    // Ensure NavigationManager is available and navigation doesn't exist
    if (typeof NavigationManager !== 'undefined' && !document.querySelector('.modern-header')) {
        const navManager = new NavigationManager();
        console.log('Navigation initialized successfully');
    } else if (document.querySelector('.modern-header')) {
        console.log('Navigation already exists');
    } else {
        console.error('NavigationManager not available');
    }
}

function setupMobileMenu() {
    // Mobile menu setup code here
}

function setupUserMenu() {
    // User menu setup code here
}

// Close dropdowns when clicking outside
document.addEventListener('click', function(e) {
    if (!e.target.closest('.user-section')) {
        const dropdown = document.getElementById('userDropdown');
        if (dropdown) {
            dropdown.classList.remove('show');
        }
    }
});

// Make NavigationManager globally available
window.NavigationManager = NavigationManager;
