(function () {
  const TOKEN_KEY = 'mas_token';
  const TOKEN_LEGACY = 'medbook_token';
  const SERVER_KEY = 'mas_server';
  const SERVER_LEGACY = 'medbook_server';

  function siteOrigin() {
    const p = window.location.protocol;
    const h = window.location.hostname;
    if (p === 'file:' || !h) {
      const custom =
        window.localStorage.getItem(SERVER_KEY) || window.localStorage.getItem(SERVER_LEGACY);
      return (custom || 'http://127.0.0.1:3001').replace(/\/$/, '');
    }
    return window.location.origin;
  }

  function apiUrl(path) {
    const p = path.startsWith('/') ? path : '/' + path;
    return siteOrigin() + '/api' + p;
  }

  window.MedicalAI = {
    siteOrigin,

    to(path, useReplace) {
      const url = siteOrigin() + (path.startsWith('/') ? path : '/' + path);
      if (useReplace) window.location.replace(url);
      else window.location.href = url;
    },

    token() {
      return window.localStorage.getItem(TOKEN_KEY) || window.localStorage.getItem(TOKEN_LEGACY);
    },

    setToken(t) {
      window.localStorage.removeItem(TOKEN_LEGACY);
      if (t) window.localStorage.setItem(TOKEN_KEY, t);
      else window.localStorage.removeItem(TOKEN_KEY);
    },

    logout() {
      window.localStorage.removeItem(TOKEN_KEY);
      window.localStorage.removeItem(TOKEN_LEGACY);
      this.to('/login.html', false);
    },

    async request(path, options = {}) {
      const headers = { ...(options.headers || {}) };
      if (options.body && typeof options.body === 'object' && !(options.body instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(options.body);
      }
      const t = this.token();
      if (t) headers.Authorization = 'Bearer ' + t;

      const url = apiUrl(path);
      let res;
      try {
        res = await fetch(url, { ...options, headers });
      } catch {
        throw new Error(
          'Cannot reach the server. From the project folder run: npm start — then open ' +
            siteOrigin() +
            '/login.html in the browser. Other port: localStorage.setItem("mas_server","http://127.0.0.1:PORT")'
        );
      }
      const text = await res.text();
      let data;
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        data = { error: text || 'Invalid response' };
      }
      if (!res.ok) {
        const err = new Error(data.error || res.statusText);
        err.status = res.status;
        err.data = data;
        throw err;
      }
      return data;
    },

    requireAuth() {
      if (!this.token()) {
        this.to('/login.html', true);
        return false;
      }
      return true;
    },

    // Enhanced session management
    validateSession() {
      const token = this.token();
      if (!token) {
        return false;
      }
      
      try {
        // Decode JWT token to check expiration
        const payload = JSON.parse(atob(token.split('.')[1]));
        const now = Date.now() / 1000;
        
        if (payload.exp && payload.exp < now) {
          console.log('Token expired, logging out...');
          this.logout();
          return false;
        }
        
        return true;
      } catch (error) {
        console.error('Invalid token format:', error);
        this.logout();
        return false;
      }
    },

    // Auto-logout on token expiration
    setupAutoLogout() {
      const token = this.token();
      if (!token) return;
      
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        if (payload.exp) {
          const timeUntilExpiry = (payload.exp * 1000) - Date.now();
          if (timeUntilExpiry > 0) {
            setTimeout(() => {
              console.log('Token expired, auto-logging out...');
              this.logout();
            }, timeUntilExpiry);
          }
        }
      } catch (error) {
        console.error('Error setting up auto-logout:', error);
      }
    },

    // Get user info from token
    getUserInfo() {
      const token = this.token();
      if (!token) return null;
      
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        return {
          id: payload.userId || payload.sub,
          email: payload.email,
          name: payload.name || payload.full_name,
          role: payload.role || 'user'
        };
      } catch (error) {
        console.error('Error getting user info:', error);
        return null;
      }
    },

    /** Body-map storage (new key + legacy read) */
    bodyRegionsKey: 'mas_body_regions',
    bodyRegionsLegacy: 'medbook_body_regions',
  };
})();
