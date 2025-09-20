// Phishing Detection Lexicons
// Curated word lists for identifying phishing intent patterns

export interface PhishingLexicon {
  urgencyTerms: string[];
  scareTerms: string[];
  credentialHarvestTerms: string[];
  brandSpoofTerms: string[];
  socialEngineeringTerms: string[];
  financialTerms: string[];
}

export const PHISHING_LEXICON: PhishingLexicon = {
  // Urgency and time-pressure tactics
  urgencyTerms: [
    'urgent', 'immediately', 'asap', 'expires', 'deadline', 'limited time',
    'act now', 'hurry', 'quick', 'rush', 'instant', 'expire', 'expiring',
    'final notice', 'last chance', 'time sensitive', 'act fast', 'dont delay',
    'critical', 'emergency', 'alert', 'warning', 'notice', 'action required',
    'respond now', 'within 24 hours', 'today only', 'limited offer'
  ],

  // Scare tactics and threats
  scareTerms: [
    'suspend', 'suspended', 'close', 'closed', 'terminate', 'terminated',
    'block', 'blocked', 'freeze', 'frozen', 'lock', 'locked', 'disable',
    'disabled', 'cancel', 'cancelled', 'deactivate', 'deactivated',
    'violation', 'breach', 'compromised', 'unauthorized', 'illegal',
    'fraud', 'fraudulent', 'suspicious', 'security', 'threat', 'risk',
    'penalty', 'fine', 'legal action', 'lawsuit', 'court', 'police',
    'investigation', 'criminal', 'arrest', 'prosecution', 'consequences'
  ],

  // Credential harvesting keywords
  credentialHarvestTerms: [
    'verify', 'confirm', 'update', 'validate', 'authenticate', 'login',
    'password', 'username', 'credentials', 'account', 'profile', 'identity',
    'personal information', 'social security', 'ssn', 'credit card',
    'bank account', 'routing number', 'pin', 'security code', 'cvv',
    'two factor', '2fa', 'authentication', 'verification code', 'otp',
    'reset password', 'change password', 'security question', 'recovery',
    'backup codes', 'phone number', 'address', 'date of birth', 'mothers maiden'
  ],

  // Brand spoofing terms (major brands commonly spoofed)
  brandSpoofTerms: [
    'paypal', 'amazon', 'apple', 'microsoft', 'google', 'facebook', 'netflix',
    'ebay', 'wells fargo', 'chase', 'bank of america', 'citibank', 'usaa',
    'american express', 'visa', 'mastercard', 'discover', 'capital one',
    'irs', 'social security', 'medicare', 'ups', 'fedex', 'dhl', 'usps',
    'twitter', 'instagram', 'linkedin', 'dropbox', 'adobe', 'norton',
    'mcafee', 'geek squad', 'costco', 'walmart', 'target', 'best buy',
    'steam', 'blizzard', 'epic games', 'coinbase', 'binance', 'robinhood'
  ],

  // Social engineering tactics
  socialEngineeringTerms: [
    'congratulations', 'winner', 'selected', 'chosen', 'lucky', 'prize',
    'reward', 'gift', 'bonus', 'cash back', 'refund', 'claim', 'collect',
    'free', 'no cost', 'complimentary', 'exclusive', 'special offer',
    'limited edition', 'vip', 'premium', 'guaranteed', 'risk free',
    'easy money', 'work from home', 'make money', 'investment opportunity',
    'inheritance', 'lottery', 'sweepstakes', 'promotion', 'discount'
  ],

  // Financial and money-related terms
  financialTerms: [
    'money', 'cash', 'payment', 'transaction', 'transfer', 'wire', 'deposit',
    'withdrawal', 'balance', 'funds', 'account', 'statement', 'invoice',
    'bill', 'charge', 'fee', 'tax', 'refund', 'credit', 'debit', 'loan',
    'mortgage', 'insurance', 'investment', 'bitcoin', 'cryptocurrency',
    'wallet', 'bank', 'financial', 'economic', 'fiscal', 'monetary'
  ]
};

// Common misspellings and character substitutions used in phishing
export const COMMON_SPOOFING_PATTERNS = {
  characterSubstitutions: new Map([
    ['o', ['0', 'ο', 'о']], // zero, greek omicron, cyrillic o
    ['a', ['@', 'а', 'à']], // at sign, cyrillic a, accented a
    ['e', ['3', 'е', 'é']], // number 3, cyrillic e, accented e
    ['i', ['1', '!', 'і']], // number 1, exclamation, cyrillic i
    ['l', ['1', 'І', '|']], // number 1, cyrillic I, pipe
    ['n', ['ո', 'п']], // armenian n, cyrillic n
    ['p', ['р']], // cyrillic p
    ['c', ['с']], // cyrillic c
    ['x', ['х']], // cyrillic x
    ['y', ['у']], // cyrillic y
    ['h', ['һ']], // cyrillic h
  ]),

  // Common domain spoofing patterns
  domainPatterns: [
    // Character omission
    /amaozn|amozon|amazom/i, // amazon
    /payapl|paypla|paypl/i, // paypal
    /microosft|microsft|micorsoft/i, // microsoft
    /gogole|gogle|googel/i, // google
    
    // Character insertion
    /amazoon|amazonn|paaypal|paypaal/i,
    
    // Character substitution
    /arnaz0n|amaz0n|paypa1|g00gle|micr0s0ft/i,
    
    // Homograph attacks (look-alike characters)
    /аmazon|аpple|раypal|gοοgle|microsοft/i
  ]
};

// High-frequency English words for spell checking baseline
export const COMMON_ENGLISH_WORDS = new Set([
  'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i', 'it', 'for',
  'not', 'on', 'with', 'as', 'you', 'do', 'at', 'this', 'but', 'his', 'by',
  'from', 'they', 'she', 'her', 'been', 'than', 'or', 'an', 'would', 'there',
  'their', 'what', 'so', 'up', 'out', 'if', 'about', 'who', 'get', 'which',
  'go', 'me', 'when', 'make', 'can', 'like', 'time', 'no', 'just', 'him',
  'know', 'take', 'people', 'into', 'year', 'your', 'good', 'some', 'could',
  'them', 'see', 'other', 'than', 'then', 'now', 'look', 'only', 'come',
  'its', 'over', 'think', 'also', 'back', 'after', 'use', 'two', 'how',
  'our', 'work', 'first', 'well', 'way', 'even', 'new', 'want', 'because',
  'any', 'these', 'give', 'day', 'most', 'us', 'is', 'water', 'long', 'very',
  'after', 'word', 'great', 'where', 'help', 'through', 'much', 'before',
  'line', 'right', 'too', 'means', 'old', 'any', 'same', 'tell', 'boy',
  'follow', 'came', 'want', 'show', 'also', 'around', 'farm', 'three',
  'small', 'set', 'put', 'end', 'why', 'again', 'turn', 'here', 'off',
  'went', 'old', 'number', 'great', 'tell', 'men', 'say', 'small', 'every',
  'found', 'still', 'between', 'name', 'should', 'home', 'big', 'give',
  'air', 'line', 'set', 'own', 'under', 'read', 'last', 'never', 'us',
  'left', 'end', 'along', 'while', 'might', 'next', 'sound', 'below',
  'saw', 'something', 'thought', 'both', 'few', 'those', 'always', 'show',
  'large', 'often', 'together', 'asked', 'house', 'world', 'going', 'want',
  'school', 'important', 'until', 'form', 'food', 'keep', 'children', 'feet',
  'land', 'side', 'without', 'boy', 'once', 'animal', 'life', 'enough',
  'took', 'sometimes', 'four', 'head', 'above', 'kind', 'began', 'almost',
  'live', 'page', 'got', 'earth', 'need', 'far', 'hand', 'high', 'year',
  'mother', 'light', 'country', 'father', 'let', 'night', 'picture', 'being',
  'study', 'second', 'soon', 'story', 'since', 'white', 'ever', 'paper',
  'hard', 'near', 'sentence', 'better', 'best', 'across', 'during', 'today',
  'however', 'sure', 'knew', 'its', 'try', 'told', 'young', 'sun', 'thing',
  'whole', 'hear', 'example', 'heard', 'several', 'change', 'answer', 'room',
  'sea', 'against', 'top', 'turned', 'learn', 'point', 'city', 'play',
  'toward', 'five', 'himself', 'usually', 'money', 'seen', 'didnt', 'car',
  'morning', 'im', 'body', 'upon', 'family', 'later', 'turn', 'move',
  'face', 'door', 'cut', 'done', 'group', 'true', 'leave', 'youre', 'idea',
  'account', 'security', 'email', 'password', 'login', 'website', 'service',
  'support', 'customer', 'information', 'please', 'click', 'verify', 'update',
  'confirm', 'access', 'review', 'policy', 'terms', 'privacy', 'contact'
]);

export default PHISHING_LEXICON;