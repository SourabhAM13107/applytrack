
import "./brand-footer.css";

function BrandFooter() {
  return (
    <footer className="brand-footer">
      <div className="brand-footer-main">

        {/* Brand introduction */}
        <div className="brand-footer-about">
          <div className="brand-footer-logo">
            <span>Apply</span>
            <span>Track</span>
            <span className="brand-footer-dot">.</span>
          </div>

          <h2>Your career journey, organised.</h2>

          <p>
            Discover opportunities, manage applications, and stay ahead
            of every placement milestone — all in one workspace.
          </p>
        </div>

        {/* Platform links */}
        <div className="brand-footer-links">
          <h3>Explore ApplyTrack</h3>
          <a href="/about">About the platform</a>
          <a href="/dashboard">Student workspace</a>
          <a href="/drives">Explore opportunities</a>
        </div>

        {/* Social media */}
        <div className="brand-footer-social">
          <h3>Connect with us</h3>

          <div className="brand-social-icons">

            {/* Instagram */}
            <a
              href="#"
              aria-label="Instagram"
              title="Instagram coming soon"
              className="brand-social-placeholder"
            >
              <svg viewBox="0 0 24 24" width="21" height="21"
                fill="none" stroke="currentColor"
                strokeWidth="1.8" strokeLinecap="round"
                strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.5" cy="6.5" r="1" fill="currentColor"
                  stroke="none" />
              </svg>
            </a>

            {/* LinkedIn */}
            <a
              href="#"
              aria-label="LinkedIn"
              title="LinkedIn coming soon"
              className="brand-social-placeholder"
            >
              <svg viewBox="0 0 24 24" width="21" height="21"
                fill="currentColor">
                <path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.13 1.44-2.13 2.94v5.67H9.38V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.37 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM7.15 20.45H3.59V9h3.56v11.45ZM22.23 0H1.77C.79 0 0 .77 0 1.72v20.56C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.72V1.72C24 .77 23.2 0 22.22 0Z"/>
              </svg>
            </a>

            {/* GitHub */}
            <a
              href="https://github.com/SourabhAM13107/applytrack"
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub"
              title="View ApplyTrack on GitHub"
            >
              <svg viewBox="0 0 24 24" width="21" height="21"
                fill="currentColor">
                <path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.55.1.76-.24.76-.54v-2.08c-3.1.67-3.75-1.32-3.75-1.32-.5-1.28-1.23-1.62-1.23-1.62-1.01-.69.08-.68.08-.68 1.12.08 1.7 1.15 1.7 1.15.99 1.69 2.6 1.2 3.23.92.1-.72.39-1.2.7-1.48-2.48-.28-5.09-1.24-5.09-5.5 0-1.21.43-2.2 1.15-2.98-.12-.28-.5-1.42.11-2.95 0 0 .94-.3 3.05 1.14a10.6 10.6 0 0 1 5.55 0c2.12-1.44 3.05-1.14 3.05-1.14.61 1.53.23 2.67.11 2.95.72.78 1.15 1.77 1.15 2.98 0 4.27-2.61 5.21-5.1 5.49.4.35.75 1.02.75 2.06v3.06c0 .3.2.65.76.54A11.1 11.1 0 0 0 12 .9Z"/>
              </svg>
            </a>

          </div>

          <p>Built for the NIT Warangal community.</p>
        </div>

      </div>

      {/* Footer bottom */}
      <div className="brand-footer-bottom">
        <span>
          © {new Date().getFullYear()} ApplyTrack
        </span>

        <span>
          Discover. Apply. Track. Achieve.
        </span>
      </div>
    </footer>
  );
}

export default BrandFooter;
