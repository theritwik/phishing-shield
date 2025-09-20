'use client';

import { useState } from 'react';

interface Email {
  id: string;
  from: string;
  subject: string;
  body: string;
  timestamp: string;
  isPhishing: boolean;
  category: 'legitimate' | 'suspicious' | 'phishing';
}

const sampleEmails: Email[] = [
  // Legitimate emails
  {
    id: '1',
    from: 'notifications@github.com',
    subject: 'Your GitHub security alert',
    body: `Hi there,

We noticed a new sign-in to your GitHub account from a new device.

Device: Chrome on Windows
Location: New York, USA
Time: September 20, 2025 at 2:30 PM EST

If this was you, you can safely ignore this email. If you don't recognize this activity, please secure your account immediately by visiting your security settings.

Best regards,
The GitHub Team`,
    timestamp: '2025-09-20T14:30:00Z',
    isPhishing: false,
    category: 'legitimate'
  },
  {
    id: '2',
    from: 'team@slack.com',
    subject: 'Weekly summary for your workspace',
    body: `Hello,

Here's your weekly activity summary for the Development workspace:

• 47 messages sent this week
• 3 new channels created
• 12 files shared

Stay productive and keep collaborating!

The Slack Team`,
    timestamp: '2025-09-20T09:15:00Z',
    isPhishing: false,
    category: 'legitimate'
  },
  // Suspicious emails
  {
    id: '3',
    from: 'security@paypaI.com',
    subject: 'Urgent: Verify your account within 24 hours',
    body: `Dear Valued Customer,

We have detected unusual activity on your PayPal account. For your security, we have temporarily limited access to your account.

To restore full access, please verify your information immediately:

Click here to verify: https://paypal-security-center.com/verify

This link will expire in 24 hours. Failure to verify may result in permanent account suspension.

Thank you for your prompt attention.
PayPal Security Team`,
    timestamp: '2025-09-20T11:45:00Z',
    isPhishing: true,
    category: 'suspicious'
  },
  {
    id: '4',
    from: 'noreply@amazom.com',
    subject: 'Your order has been cancelled - Action required',
    body: `Hello,

Your recent order (#AMZ-7742891) has been cancelled due to payment issues.

Order Details:
- iPhone 15 Pro Max
- Amount: $1,199.00

To reactivate your order and prevent cancellation, please update your payment method:

Update Payment: https://amazon-billing-update.net/payment

Please act quickly as this offer expires soon.

Amazon Customer Service`,
    timestamp: '2025-09-20T13:20:00Z',
    isPhishing: true,
    category: 'suspicious'
  },
  // High-risk phishing emails
  {
    id: '5',
    from: 'admin@microsft.com',
    subject: 'URGENT: Your Microsoft account will be deleted',
    body: `SECURITY ALERT

Your Microsoft account will be permanently deleted in 2 hours due to suspicious activity.

IMMEDIATE ACTION REQUIRED:

1. Click this link: https://microsoft-account-recovery.online/emergency
2. Enter your login credentials
3. Verify your identity with phone number
4. Update security settings

⚠️ WARNING: Failure to complete these steps will result in:
- Permanent account deletion
- Loss of all data and files
- Unable to recover your account

Act now to save your account!

Microsoft Security Team
DO NOT REPLY TO THIS EMAIL`,
    timestamp: '2025-09-20T15:10:00Z',
    isPhishing: true,
    category: 'phishing'
  },
  {
    id: '6',
    from: 'urgent@bankofamerica.security',
    subject: 'Fraudulent transaction detected - Verify immediately',
    body: `FRAUD ALERT

We have detected a fraudulent transaction on your Bank of America account:

Transaction Details:
- Amount: $2,847.99
- Merchant: Unknown Online Retailer
- Location: Nigeria
- Time: Today at 3:05 PM

If you did not authorize this transaction, click here immediately:
https://bankofamerica-fraud-prevention.co/block-transaction

🚨 URGENT: You have only 1 hour to dispute this charge. After this time, the transaction will be processed and cannot be reversed.

Your account security is our priority.

Bank of America Fraud Department
1-800-FRAUD (This is an automated message)`,
    timestamp: '2025-09-20T15:05:00Z',
    isPhishing: true,
    category: 'phishing'
  }
];

export default function DemoMailboxPage() {
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(null);

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'legitimate':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'suspicious':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'phishing':
        return 'text-red-600 bg-red-50 border-red-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const formatDate = (timestamp: string) => {
    return new Date(timestamp).toLocaleString();
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <h1 className="text-2xl font-bold text-gray-900">Demo Mailbox</h1>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-500">
                Chrome Extension Demo Environment
              </span>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <span className="text-sm text-gray-600">Extension Ready</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Email List */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow">
              <div className="p-4 border-b">
                <h2 className="text-lg font-semibold text-gray-900">Inbox</h2>
                <p className="text-sm text-gray-500">{sampleEmails.length} messages</p>
              </div>
              <div className="divide-y divide-gray-200">
                {sampleEmails.map((email) => (
                  <div
                    key={email.id}
                    className={`p-4 hover:bg-gray-50 cursor-pointer transition-colors ${
                      selectedEmail?.id === email.id ? 'bg-blue-50 border-r-2 border-blue-500' : ''
                    }`}
                    onClick={() => setSelectedEmail(email)}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-sm font-medium text-gray-900 truncate">
                        {email.from}
                      </span>
                      <span className="text-xs text-gray-500">
                        {formatDate(email.timestamp)}
                      </span>
                    </div>
                    <h3 className="text-sm font-medium text-gray-800 mb-1 truncate">
                      {email.subject}
                    </h3>
                    <p className="text-xs text-gray-600 line-clamp-2">
                      {email.body.substring(0, 80)}...
                    </p>
                    <div className="mt-2 flex justify-between items-center">
                      <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full border ${getCategoryColor(email.category)}`}>
                        {email.category}
                      </span>
                      {email.isPhishing && (
                        <span className="text-xs text-red-500">⚠️ Test Phishing</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Email Content */}
          <div className="lg:col-span-2">
            {selectedEmail ? (
              <div className="bg-white rounded-lg shadow">
                <div className="p-6 border-b">
                  <div className="flex justify-between items-start mb-4">
                    {/* Subject with data attribute for extension */}
                    <h1 
                      className="text-xl font-semibold text-gray-900"
                      data-email-subject
                    >
                      {selectedEmail.subject}
                    </h1>
                    <span className={`inline-flex px-3 py-1 text-sm font-medium rounded-full border ${getCategoryColor(selectedEmail.category)}`}>
                      {selectedEmail.category}
                    </span>
                  </div>
                  
                  <div className="flex justify-between items-center text-sm text-gray-600">
                    <div>
                      <span className="font-medium">From:</span> {selectedEmail.from}
                    </div>
                    <div>
                      <span className="font-medium">Date:</span> {formatDate(selectedEmail.timestamp)}
                    </div>
                  </div>
                </div>

                {/* Email body with data attribute for extension */}
                <div className="p-6">
                  <div 
                    className="prose max-w-none text-gray-800 whitespace-pre-line"
                    data-email-body
                  >
                    {selectedEmail.body}
                  </div>

                  {/* Warning notice for demo */}
                  {selectedEmail.isPhishing && (
                    <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                      <div className="flex items-center gap-2">
                        <span className="text-red-500">⚠️</span>
                        <span className="text-sm font-medium text-red-800">
                          Demo Notice: This is a simulated phishing email for testing purposes
                        </span>
                      </div>
                      <p className="text-sm text-red-700 mt-1">
                        The Chrome extension should detect and flag this content with appropriate warnings.
                      </p>
                    </div>
                  )}
                </div>

                {/* Action buttons */}
                <div className="px-6 py-4 bg-gray-50 border-t rounded-b-lg">
                  <div className="flex justify-between items-center">
                    <div className="flex gap-2">
                      <button className="px-4 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 transition-colors">
                        Reply
                      </button>
                      <button className="px-4 py-2 bg-gray-600 text-white text-sm rounded-md hover:bg-gray-700 transition-colors">
                        Forward
                      </button>
                      <button className="px-4 py-2 border border-gray-300 text-gray-700 text-sm rounded-md hover:bg-gray-50 transition-colors">
                        Archive
                      </button>
                    </div>
                    <button className="px-4 py-2 border border-red-300 text-red-700 text-sm rounded-md hover:bg-red-50 transition-colors">
                      Report Spam
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow flex items-center justify-center h-96">
                <div className="text-center">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 002 2v10a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Select an email</h3>
                  <p className="text-gray-500">Choose an email from the list to view its content and test the Chrome extension.</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Extension Instructions */}
        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-blue-900 mb-3">Chrome Extension Testing</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-medium text-blue-800 mb-2">How to test:</h4>
              <ol className="text-sm text-blue-700 space-y-1 list-decimal list-inside">
                <li>Install the Phishing Shield Banner extension</li>
                <li>Select any email from the list above</li>
                <li>The extension will automatically scan the content</li>
                <li>Look for the security banner at the top of the page</li>
              </ol>
            </div>
            <div>
              <h4 className="font-medium text-blue-800 mb-2">Expected behavior:</h4>
              <ul className="text-sm text-blue-700 space-y-1 list-disc list-inside">
                <li><span className="text-green-600">Green banner</span> for legitimate emails</li>
                <li><span className="text-yellow-600">Yellow banner</span> for suspicious content</li>
                <li><span className="text-red-600">Red banner</span> for phishing attempts</li>
                <li>Click "Why?" to see detection details</li>
                <li>Use "Open links in sandbox" for safety</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}