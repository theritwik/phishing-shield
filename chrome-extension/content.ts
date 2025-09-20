/**
 * Phishing Shield Banner - Content Script
 * Detects phishing in email content and displays protective banner
 */

interface ScanResult {
  level: 'safe' | 'suspicious' | 'dangerous';
  reasons: string[];
}

interface BannerConfig {
  safe: { color: '#10b981', bg: '#d1fae5', text: '#065f46' };
  suspicious: { color: '#f59e0b', bg: '#fef3c7', text: '#92400e' };
  dangerous: { color: '#ef4444', bg: '#fecaca', text: '#991b1b' };
}

class PhishingShieldBanner {
  private banner: HTMLElement | null = null;
  private detailsPanel: HTMLElement | null = null;
  private isDetailsOpen = false;
  private observer: MutationObserver | null = null;
  private currentEmailContent: string = '';

  private readonly BANNER_ID = 'phishing-shield-banner';
  private readonly API_BASE = 'http://localhost:8080';
  
  private readonly bannerConfig: BannerConfig = {
    safe: { color: '#10b981', bg: '#d1fae5', text: '#065f46' },
    suspicious: { color: '#f59e0b', bg: '#fef3c7', text: '#92400e' },
    dangerous: { color: '#ef4444', bg: '#fecaca', text: '#991b1b' }
  };

  constructor() {
    this.init();
  }

  private init(): void {
    // Wait for DOM to be ready
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.setupContentMonitoring());
    } else {
      this.setupContentMonitoring();
    }

    // Handle SPA navigation cleanup
    this.setupNavigationCleanup();
  }

  private setupContentMonitoring(): void {
    // Initial scan
    this.scanCurrentEmail();

    // Monitor for changes in email content
    this.observer = new MutationObserver((mutations) => {
      let shouldRescan = false;
      
      mutations.forEach((mutation) => {
        // Check if email content changed
        if (mutation.type === 'childList' || mutation.type === 'characterData') {
          const target = mutation.target as Element;
          if (target && (
            target.matches('[data-email-subject], [data-email-body]') ||
            target.closest('[data-email-subject], [data-email-body]')
          )) {
            shouldRescan = true;
          }
        }
      });

      if (shouldRescan) {
        this.debounce(() => this.scanCurrentEmail(), 500)();
      }
    });

    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }

  private setupNavigationCleanup(): void {
    // Listen for navigation changes (SPA)
    window.addEventListener('popstate', () => this.cleanup());
    
    // Also monitor for URL changes via pushState/replaceState
    const originalPushState = history.pushState;
    const originalReplaceState = history.replaceState;
    const self = this;
    
    history.pushState = function(data: any, unused: string, url?: string | URL | null) {
      originalPushState.call(history, data, unused, url);
      setTimeout(() => self.cleanup(), 100);
    };
    
    history.replaceState = function(data: any, unused: string, url?: string | URL | null) {
      originalReplaceState.call(history, data, unused, url);
      setTimeout(() => self.cleanup(), 100);
    };
  }

  private async scanCurrentEmail(): Promise<void> {
    const emailContent = this.extractEmailContent();
    
    // Skip if no content or content hasn't changed
    if (!emailContent || emailContent === this.currentEmailContent) {
      return;
    }
    
    this.currentEmailContent = emailContent;

    try {
      const scanResult = await this.performScan(emailContent);
      this.displayBanner(scanResult);
    } catch (error) {
      console.error('Phishing Shield: Scan failed', error);
      // Show minimal safe banner on error
      this.displayBanner({ level: 'safe', reasons: ['Scan unavailable - proceed with caution'] });
    }
  }

  private extractEmailContent(): string {
    // Get subject from data attribute selector
    const subjectElement = document.querySelector('[data-email-subject]');
    const bodyElement = document.querySelector('[data-email-body]');
    
    const subject = subjectElement?.textContent?.trim() || '';
    const body = bodyElement?.textContent?.trim() || '';
    
    return `${subject}\n\n${body}`.trim();
  }

  private async performScan(content: string): Promise<ScanResult> {
    const response = await fetch(`${this.API_BASE}/scan`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ content })
    });

    if (!response.ok) {
      throw new Error(`Scan API failed: ${response.status}`);
    }

    return await response.json();
  }

  private displayBanner(result: ScanResult): void {
    // Remove existing banner
    this.removeBanner();

    // Create banner
    this.banner = this.createBanner(result);
    
    // Insert at top of page without layout shift
    this.insertBannerSafely();
  }

  private createBanner(result: ScanResult): HTMLElement {
    const config = this.bannerConfig[result.level];
    
    const banner = document.createElement('div');
    banner.id = this.BANNER_ID;
    banner.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      z-index: 2147483647;
      background: ${config.bg};
      border-bottom: 2px solid ${config.color};
      padding: 12px 16px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 14px;
      line-height: 1.4;
      color: ${config.text};
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
      transition: all 0.3s ease;
    `;

    // Main content
    const content = document.createElement('div');
    content.style.cssText = 'display: flex; align-items: center; justify-content: space-between; max-width: 1200px; margin: 0 auto;';

    // Status and message
    const statusSection = document.createElement('div');
    statusSection.style.cssText = 'display: flex; align-items: center; gap: 12px;';

    const icon = this.createStatusIcon(result.level);
    const message = document.createElement('span');
    message.style.fontWeight = '600';
    message.textContent = this.getStatusMessage(result.level);

    statusSection.appendChild(icon);
    statusSection.appendChild(message);

    // Action buttons
    const actions = document.createElement('div');
    actions.style.cssText = 'display: flex; align-items: center; gap: 8px;';

    // "Why?" button
    const whyButton = this.createButton('Why?', () => this.toggleDetails());
    
    // "Open links safely" button (only for suspicious/dangerous)
    if (result.level !== 'safe') {
      const safeLinksButton = this.createButton('Open links in sandbox', () => this.enableSafeLinks());
      safeLinksButton.style.backgroundColor = config.color;
      safeLinksButton.style.color = 'white';
      actions.appendChild(safeLinksButton);
    }

    actions.appendChild(whyButton);

    content.appendChild(statusSection);
    content.appendChild(actions);
    banner.appendChild(content);

    // Details panel
    this.detailsPanel = this.createDetailsPanel(result);
    banner.appendChild(this.detailsPanel);

    return banner;
  }

  private createStatusIcon(level: string): HTMLElement {
    const icon = document.createElement('div');
    icon.style.cssText = `
      width: 20px;
      height: 20px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: bold;
      font-size: 12px;
      color: white;
    `;

    switch (level) {
      case 'safe':
        icon.style.backgroundColor = '#10b981';
        icon.textContent = '✓';
        break;
      case 'suspicious':
        icon.style.backgroundColor = '#f59e0b';
        icon.textContent = '⚠';
        break;
      case 'dangerous':
        icon.style.backgroundColor = '#ef4444';
        icon.textContent = '⚠';
        break;
    }

    return icon;
  }

  private getStatusMessage(level: string): string {
    switch (level) {
      case 'safe':
        return 'This email appears safe';
      case 'suspicious':
        return 'This email has suspicious characteristics';
      case 'dangerous':
        return 'Warning: This email may be a phishing attempt';
      default:
        return 'Email security status unknown';
    }
  }

  private createButton(text: string, onClick: () => void): HTMLElement {
    const button = document.createElement('button');
    button.textContent = text;
    button.style.cssText = `
      padding: 6px 12px;
      border: 1px solid currentColor;
      border-radius: 4px;
      background: transparent;
      color: inherit;
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s ease;
    `;

    button.addEventListener('click', onClick);
    button.addEventListener('mouseenter', () => {
      button.style.backgroundColor = 'rgba(0,0,0,0.1)';
    });
    button.addEventListener('mouseleave', () => {
      button.style.backgroundColor = 'transparent';
    });

    return button;
  }

  private createDetailsPanel(result: ScanResult): HTMLElement {
    const panel = document.createElement('div');
    panel.style.cssText = `
      max-height: 0;
      overflow: hidden;
      transition: max-height 0.3s ease;
      border-top: 1px solid rgba(0,0,0,0.1);
      margin-top: 12px;
    `;

    const content = document.createElement('div');
    content.style.cssText = 'padding: 12px 0;';

    const title = document.createElement('h4');
    title.style.cssText = 'margin: 0 0 8px 0; font-size: 14px; font-weight: 600;';
    title.textContent = 'Detection Details:';

    const reasonsList = document.createElement('ul');
    reasonsList.style.cssText = 'margin: 0; padding-left: 20px; font-size: 13px;';

    result.reasons.forEach(reason => {
      const item = document.createElement('li');
      item.style.marginBottom = '4px';
      item.textContent = reason;
      reasonsList.appendChild(item);
    });

    content.appendChild(title);
    content.appendChild(reasonsList);
    panel.appendChild(content);

    return panel;
  }

  private toggleDetails(): void {
    if (!this.detailsPanel) return;

    this.isDetailsOpen = !this.isDetailsOpen;
    
    if (this.isDetailsOpen) {
      this.detailsPanel.style.maxHeight = this.detailsPanel.scrollHeight + 'px';
    } else {
      this.detailsPanel.style.maxHeight = '0';
    }
  }

  private enableSafeLinks(): void {
    const links = document.querySelectorAll('[data-email-body] a[href]');
    
    links.forEach(link => {
      const anchor = link as HTMLAnchorElement;
      const originalUrl = anchor.href;
      
      // Skip if already processed
      if (originalUrl.includes('/safe-open?url=')) return;
      
      // Create safe URL
      const safeUrl = `${this.API_BASE}/safe-open?url=${encodeURIComponent(originalUrl)}`;
      
      // Update link
      anchor.href = safeUrl;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      
      // Add visual indication
      anchor.style.border = '1px solid #f59e0b';
      anchor.style.borderRadius = '2px';
      anchor.style.padding = '1px 3px';
      anchor.title = 'Link will open in secure sandbox';
    });

    // Show confirmation
    this.showNotification('Links secured! They will now open in a safe sandbox environment.');
  }

  private showNotification(message: string): void {
    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed;
      top: 80px;
      right: 16px;
      z-index: 2147483648;
      background: #10b981;
      color: white;
      padding: 12px 16px;
      border-radius: 6px;
      font-size: 14px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.2);
      animation: slideIn 0.3s ease;
    `;

    notification.textContent = message;
    document.body.appendChild(notification);

    // Auto-remove after 3 seconds
    setTimeout(() => {
      if (notification.parentNode) {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
      }
    }, 3000);
  }

  private insertBannerSafely(): void {
    if (!this.banner) return;

    // Add padding to body to prevent content shift
    const bannerHeight = '60px'; // Estimated banner height
    document.body.style.paddingTop = bannerHeight;
    
    // Insert banner
    document.body.insertBefore(this.banner, document.body.firstChild);

    // Adjust padding after banner is rendered
    requestAnimationFrame(() => {
      if (this.banner) {
        const actualHeight = this.banner.offsetHeight + 'px';
        document.body.style.paddingTop = actualHeight;
      }
    });
  }

  private removeBanner(): void {
    if (this.banner) {
      this.banner.remove();
      this.banner = null;
      this.detailsPanel = null;
      this.isDetailsOpen = false;
      
      // Remove body padding
      document.body.style.paddingTop = '';
    }
  }

  private cleanup(): void {
    this.removeBanner();
    
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    
    this.currentEmailContent = '';
  }

  private debounce(func: Function, wait: number): Function {
    let timeout: NodeJS.Timeout;
    return function executedFunction(...args: any[]) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
  @keyframes slideIn {
    from { transform: translateX(100%); opacity: 0; }
    to { transform: translateX(0); opacity: 1; }
  }
  
  @keyframes slideOut {
    from { transform: translateX(0); opacity: 1; }
    to { transform: translateX(100%); opacity: 0; }
  }
`;
document.head.appendChild(style);

// Initialize the banner system
new PhishingShieldBanner();