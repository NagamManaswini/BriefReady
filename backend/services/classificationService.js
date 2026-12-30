/**
 * Classification rules and context-aware extractors for the
 * BriefReady rule-based NLP requirement analysis engine.
 *
 * Design principle:
 * - Only extract facts directly supported by the client's text.
 * - Always preserve exact verbatim substrings from the original text as evidence.
 * - Evaluate context before flagging a word as vague or unclear.
 */

const NUMBER_WORDS = {
  one: 1,
  single: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  fifteen: 15,
  twenty: 20,
};

const MONTHS_PATTERN =
  '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';

/**
 * Project type detection rules (ordered from most specific to most general).
 */
const PROJECT_TYPE_RULES = [
  { type: 'E-commerce Website', category: 'web', pattern: /\be[\s-]?commerce\s+(?:website|site|store|platform|web\s+app)\b/i },
  { type: 'E-commerce Platform', category: 'web', pattern: /\b(?:e[\s-]?commerce|online\s+(?:store|shop|marketplace))\b/i },
  { type: 'Student Management System', category: 'system', pattern: /\bstudent\s+management\s+system\b/i },
  { type: 'Learning Management System', category: 'system', pattern: /\blearning\s+management\s+system|\blms\b/i },
  { type: 'Hospital Management System', category: 'system', pattern: /\bhospital\s+management\s+system\b/i },
  { type: 'Inventory Management System', category: 'system', pattern: /\binventory\s+(?:management\s+)?system\b/i },
  { type: 'Content Management System', category: 'web', pattern: /\bcontent\s+management\s+system|\bcms\b/i },
  { type: 'CRM System', category: 'system', pattern: /\b(?:crm|customer\s+relationship\s+management)\s*(?:system|platform|tool)?\b/i },
  { type: 'HR Management System', category: 'system', pattern: /\b(?:hr|human\s+resource)\s+management\s+system|\bhrms\b/i },
  { type: 'Booking Platform', category: 'web', pattern: /\b(?:booking|reservation|appointment)\s+(?:website|system|platform|app|portal)\b/i },
  { type: 'Admin Dashboard', category: 'system', pattern: /\b(?:admin\s+)?dashboard\b/i },
  { type: 'Management System', category: 'system', pattern: /\bmanagement\s+system\b/i },
  { type: 'Portfolio Website', category: 'web', pattern: /\bportfolio\s+(?:website|site|page)?\b/i },
  { type: 'Landing Page', category: 'web', pattern: /\blanding\s+page\b/i },
  { type: 'Blog Website', category: 'web', pattern: /\bblog\s*(?:website|site|platform)?\b/i },
  { type: 'Mobile Application', category: 'app', pattern: /\b(?:mobile|android|ios)\s+(?:app|application)\b/i },
  { type: 'Web Application', category: 'web', pattern: /\bweb\s+(?:app|application|portal)\b/i },
  { type: 'Backend API', category: 'api', pattern: /\b(?:rest\s+)?api(?:\s+service|\s+backend)?\b/i },
  { type: 'Website', category: 'web', pattern: /\b(?:website|web\s*site|site)\b/i },
  { type: 'Software System', category: 'system', pattern: /\b(?:software|platform|portal|system|application|app)\b/i },
];

/**
 * Confirmed feature / deliverable rules.
 * `deliverableTask` describes the actionable checklist item to generate.
 * `kind` distinguishes functional features from structural/meta requirements.
 */
const FEATURE_RULES = [
  // Product & E-commerce
  {
    key: 'product_details',
    label: 'Product details',
    deliverableTask: 'Create product details section',
    kind: 'functional',
    pattern: /\bproduct\s+(?:details?|descriptions?|info(?:rmation)?|pages?|catalog(?:ue)?|listings?)\b/i,
    tags: ['products', 'visual'],
  },
  {
    key: 'product_search',
    label: 'Product search',
    deliverableTask: 'Implement product search functionality',
    kind: 'functional',
    pattern: /\bproduct\s+search(?:\s+and\s+filter(?:ing|s)?)?\b/i,
    tags: ['products', 'search'],
  },
  {
    key: 'product_filter',
    label: 'Product filtering',
    deliverableTask: 'Implement product filtering and sorting',
    kind: 'functional',
    pattern: /\b(?:product\s+)?filter(?:s|ing)?\s*(?:and\s+sort(?:ing)?)?\b/i,
    tags: ['products'],
  },
  {
    key: 'shopping_cart',
    label: 'Shopping cart',
    deliverableTask: 'Build shopping cart functionality',
    kind: 'functional',
    pattern: /\b(?:shopping\s+)?cart\b/i,
    tags: ['ecommerce', 'products'],
  },
  {
    key: 'checkout',
    label: 'Checkout flow',
    deliverableTask: 'Build checkout flow',
    kind: 'functional',
    pattern: /\bcheckout(?:\s+(?:flow|process|page))?\b/i,
    tags: ['ecommerce', 'payments'],
  },
  {
    key: 'payment_integration',
    label: 'Payment integration',
    deliverableTask: 'Integrate payment gateway',
    kind: 'functional',
    pattern: /\bpayment\s+(?:integration|gateway|processing|system|methods?|options?)\b/i,
    tags: ['payments', 'ecommerce'],
  },
  {
    key: 'order_tracking',
    label: 'Order tracking',
    deliverableTask: 'Implement order management and tracking',
    kind: 'functional',
    pattern: /\border\s+(?:tracking|management|history|status)\b/i,
    tags: ['ecommerce'],
  },
  {
    key: 'wishlist',
    label: 'Wishlist',
    deliverableTask: 'Add wishlist feature',
    kind: 'functional',
    pattern: /\bwish\s?list\b/i,
    tags: ['ecommerce', 'products'],
  },
  {
    key: 'reviews_ratings',
    label: 'Reviews and ratings',
    deliverableTask: 'Build customer reviews and ratings section',
    kind: 'functional',
    pattern: /\b(?:product\s+|customer\s+|user\s+)?reviews?(?:\s+and\s+ratings?)?|\bratings?\b/i,
    tags: ['products'],
  },
  {
    key: 'inventory_tracking',
    label: 'Inventory tracking',
    deliverableTask: 'Implement inventory tracking module',
    kind: 'functional',
    pattern: /\binventory\s+(?:tracking|management|control)\b/i,
    tags: ['inventory'],
  },

  // Standard Website Pages & Communication
  {
    key: 'contact_page',
    label: 'Contact page',
    deliverableTask: 'Create contact page',
    kind: 'functional',
    pattern: /\bcontact\s+(?:us\s+)?page\b/i,
    tags: ['pages', 'content'],
  },
  {
    key: 'contact_form',
    label: 'Contact form',
    deliverableTask: 'Build contact form with submission handling',
    kind: 'functional',
    pattern: /\bcontact\s+(?:us\s+)?form\b|\binquiry\s+form\b/i,
    tags: ['forms'],
  },
  {
    key: 'home_page',
    label: 'Home page',
    deliverableTask: 'Create home page',
    kind: 'functional',
    pattern: /\b(?:home\s*page|landing\s+page)\b/i,
    tags: ['pages', 'visual', 'content'],
  },
  {
    key: 'about_page',
    label: 'About page',
    deliverableTask: 'Create about page',
    kind: 'functional',
    pattern: /\babout\s+(?:us\s+)?page\b/i,
    tags: ['pages', 'content'],
  },
  {
    key: 'services_page',
    label: 'Services page',
    deliverableTask: 'Create services page',
    kind: 'functional',
    pattern: /\bservices?\s+(?:page|section|list(?:ing)?)\b/i,
    tags: ['pages', 'content'],
  },
  {
    key: 'faq_page',
    label: 'FAQ section',
    deliverableTask: 'Create FAQ page or section',
    kind: 'functional',
    pattern: /\bfaq\s*(?:page|section)?|frequently\s+asked\s+questions\b/i,
    tags: ['pages', 'content'],
  },
  {
    key: 'pricing_page',
    label: 'Pricing page',
    deliverableTask: 'Create pricing page',
    kind: 'functional',
    pattern: /\bpricing\s+(?:page|section|table|plans?)\b/i,
    tags: ['pages'],
  },
  {
    key: 'blog_section',
    label: 'Blog section',
    deliverableTask: 'Build blog section',
    kind: 'functional',
    pattern: /\bblog\s+(?:page|section|posts?|module)\b/i,
    tags: ['content'],
  },
  {
    key: 'gallery',
    label: 'Image gallery',
    deliverableTask: 'Create image gallery',
    kind: 'functional',
    pattern: /\b(?:photo\s+|image\s+)?gallery\b/i,
    tags: ['visual'],
  },
  {
    key: 'testimonials',
    label: 'Testimonials section',
    deliverableTask: 'Create testimonials section',
    kind: 'functional',
    pattern: /\btestimonials?(?:\s+section|\s+page)?\b/i,
    tags: ['content'],
  },
  {
    key: 'newsletter',
    label: 'Newsletter subscription',
    deliverableTask: 'Add newsletter subscription form',
    kind: 'functional',
    pattern: /\bnewsletter(?:\s+(?:signup|sign-up|subscription|form))?\b/i,
    tags: ['forms'],
  },
  {
    key: 'live_chat',
    label: 'Live chat support',
    deliverableTask: 'Integrate live chat support',
    kind: 'functional',
    pattern: /\b(?:live\s+)?chat(?:\s+support|\s+feature|\s+widget)?\b/i,
    tags: ['communication'],
  },
  {
    key: 'notifications',
    label: 'Notifications',
    deliverableTask: 'Implement notification system',
    kind: 'functional',
    pattern: /\b(?:email|sms|push|in-app)?\s*notifications?\b/i,
    tags: ['communication'],
  },

  // User Accounts & Access
  {
    key: 'user_login',
    label: 'User login',
    deliverableTask: 'Implement user login and authentication',
    kind: 'functional',
    pattern: /\b(?:user\s+)?(?:login|log[\s-]?in|sign[\s-]?in|authentication)\b/i,
    tags: ['auth'],
  },
  {
    key: 'user_registration',
    label: 'User registration',
    deliverableTask: 'Implement user registration',
    kind: 'functional',
    pattern: /\b(?:user\s+)?(?:registration|sign[\s-]?up|account\s+creation)\b/i,
    tags: ['auth'],
    excludeWhenMatched: ['student_registration'],
  },
  {
    key: 'user_profiles',
    label: 'User profiles',
    deliverableTask: 'Build user profile management',
    kind: 'functional',
    pattern: /\buser\s+profiles?|profile\s+management\b/i,
    tags: ['auth'],
  },
  {
    key: 'role_based_access',
    label: 'Role-based access control',
    deliverableTask: 'Configure role-based access control',
    kind: 'functional',
    pattern: /\b(?:role[\s-]?based\s+access|rbac|user\s+roles?|permissions?\s+management)\b/i,
    tags: ['auth', 'security'],
  },
  {
    key: 'admin_panel',
    label: 'Admin panel',
    deliverableTask: 'Build admin panel',
    kind: 'functional',
    pattern: /\badmin\s+(?:panel|portal|dashboard|interface|area)\b/i,
    tags: ['admin'],
  },

  // Education / Management Systems
  {
    key: 'student_registration',
    label: 'Student registration',
    deliverableTask: 'Build student registration module',
    kind: 'functional',
    pattern: /\bstudent\s+(?:registration|enrollment|enrolment|onboarding|admission)\b/i,
    tags: ['education', 'students'],
  },
  {
    key: 'attendance_tracking',
    label: 'Attendance tracking',
    deliverableTask: 'Build attendance tracking module',
    kind: 'functional',
    pattern: /\battendance\s+(?:tracking|management|records?|system|module|marking)\b/i,
    tags: ['education', 'students'],
  },
  {
    key: 'grade_management',
    label: 'Grade management',
    deliverableTask: 'Implement grade and marks management module',
    kind: 'functional',
    pattern: /\b(?:grade|marks?|score|result)\s+(?:tracking|management|recording|system|sheet)\b/i,
    tags: ['education'],
  },
  {
    key: 'course_management',
    label: 'Course management',
    deliverableTask: 'Build course management module',
    kind: 'functional',
    pattern: /\bcourse\s+(?:management|catalog(?:ue)?|enrollment|scheduling)\b/i,
    tags: ['education'],
  },
  {
    key: 'timetable',
    label: 'Timetable scheduling',
    deliverableTask: 'Build timetable and schedule module',
    kind: 'functional',
    pattern: /\b(?:time\s?table|class\s+schedule|scheduling\s+module)\b/i,
    tags: ['education'],
  },
  {
    key: 'fee_management',
    label: 'Fee management',
    deliverableTask: 'Build fee management module',
    kind: 'functional',
    pattern: /\bfee\s+(?:management|tracking|payment|collection)\b/i,
    tags: ['education', 'payments'],
  },

  // General Application Capabilities
  {
    key: 'search_general',
    label: 'Search functionality',
    deliverableTask: 'Implement search functionality',
    kind: 'functional',
    pattern: /\bsearch(?:\s+(?:bar|feature|functionality|module))?\b/i,
    tags: ['search'],
    excludeWhenMatched: ['product_search'],
  },
  {
    key: 'analytics_reporting',
    label: 'Analytics and reporting',
    deliverableTask: 'Build analytics and reporting module',
    kind: 'functional',
    pattern: /\b(?:analytics|reports?|reporting(?:\s+dashboard|\s+module)?)\b/i,
    tags: ['reporting'],
  },
  {
    key: 'booking_feature',
    label: 'Booking functionality',
    deliverableTask: 'Implement booking and reservation flow',
    kind: 'functional',
    pattern: /\b(?:online\s+)?(?:booking|appointment\s+scheduling|reservation)(?:\s+(?:feature|system|flow|module))?\b/i,
    tags: ['booking'],
  },
  {
    key: 'file_upload',
    label: 'File upload',
    deliverableTask: 'Implement file upload handling',
    kind: 'functional',
    pattern: /\b(?:file|document|image)\s+uploads?\b/i,
    tags: ['files'],
  },
  {
    key: 'multi_language',
    label: 'Multi-language support',
    deliverableTask: 'Configure multi-language support',
    kind: 'functional',
    pattern: /\b(?:multi[\s-]?language|multilingual|i18n|localization|localisation)\b/i,
    tags: ['localization'],
  },
  {
    key: 'social_integration',
    label: 'Social media integration',
    deliverableTask: 'Integrate social media links or sharing',
    kind: 'functional',
    pattern: /\bsocial\s+media\s+(?:integration|links|sharing|feeds?)\b/i,
    tags: ['integrations'],
  },
  {
    key: 'map_integration',
    label: 'Map integration',
    deliverableTask: 'Integrate interactive map',
    kind: 'functional',
    pattern: /\b(?:google\s+)?maps?\s+(?:integration|embed|view)\b/i,
    tags: ['integrations'],
  },
  {
    key: 'data_export',
    label: 'Data export',
    deliverableTask: 'Implement data export (CSV/PDF)',
    kind: 'functional',
    pattern: /\b(?:csv|pdf|excel|data)\s+export|\bexport\s+(?:to\s+)?(?:csv|pdf|excel|reports?)\b/i,
    tags: ['reporting'],
  },
];

/**
 * Context-aware vague/unclear expression dictionary.
 * Each rule provides both:
 * - Unclear requirement metadata (text, evidence, reason)
 * - Vague term metadata (phrase, explanation, suggestion)
 * - Question metadata (relatedField, priority, question)
 */
const VAGUE_TERM_RULES = [
  {
    key: 'modern',
    label: 'Modern',
    pattern: /\bmodern\b/i,
    reason: 'The visual design style has not been defined.',
    explanation: '"Modern" is subjective and can mean minimalist, bold, editorial, glassmorphism, or corporate styles.',
    suggestion: 'Share 2–3 reference websites, preferred color palette, typography, or layout preferences.',
    relatedField: 'Design style',
    priority: 'high',
    question: 'What visual design style do you prefer (for example, minimalist, corporate, or bold), and do you have reference websites?',
    contextCheck: (_match, text) => !/\b(?:minimalist|brutalist|editorial|glassmorphism|material\s+design|flat\s+design)\b/i.test(text) || !/\b(?:color|palette|brand\s+guidelines|figma|mockup|wireframe)\b/i.test(text),
  },
  {
    key: 'quickly',
    label: 'Quickly',
    pattern: /\b(?:quickly|fast\s+delivery|as\s+soon\s+as\s+possible|asap|urgent(?:ly)?|right\s+away|shortly|in\s+no\s+time|soon)\b/i,
    reason: 'No exact deadline or target launch date has been specified.',
    explanation: 'Urgency terms do not define a measurable schedule, milestone plan, or delivery date.',
    suggestion: 'Specify an exact target delivery date or timeframe (e.g., within 4 weeks or by a specific date).',
    relatedField: 'Exact deadline',
    priority: 'high',
    question: 'What is the exact target deadline or launch date for the project?',
    contextCheck: (_match, _text, facts) => !facts.timeline,
  },
  {
    key: 'user_friendly',
    label: 'User-friendly',
    pattern: /\b(?:user[\s-]?friendly|easy\s+to\s+use|intuitive|simple\s+to\s+use|seamless)\b/i,
    reason: 'Specific usability expectations or target user familiarity levels are not defined.',
    explanation: 'What feels intuitive depends on the users, workflows, device mix, and accessibility requirements.',
    suggestion: 'Describe target user skill level, key workflows to simplify, and any accessibility standards (e.g., WCAG 2.1 AA).',
    relatedField: 'Usability requirements',
    priority: 'medium',
    question: 'What specific usability flows, device types, or accessibility standards should be prioritized for your users?',
    contextCheck: (_match, text) => !/\bwcag\b/i.test(text),
  },
  {
    key: 'professional',
    label: 'Professional',
    pattern: /\bprofessional(?:\s+look(?:ing)?)?\b/i,
    reason: 'Brand tone, visual identity, and quality standards are not specified.',
    explanation: '"Professional" varies across industries and brands (e.g., formal enterprise vs. clean startup).',
    suggestion: 'Provide existing brand guidelines, logo, colors, or examples of websites that match the desired tone.',
    relatedField: 'Design style',
    priority: 'high',
    question: 'Do you have brand guidelines, a logo, or reference designs that reflect the professional look you expect?',
    contextCheck: (_match, text) => !/\bbrand\s+guidelines|style\s+guide|figma\b/i.test(text),
  },
  {
    key: 'attractive',
    label: 'Attractive',
    pattern: /\b(?:attractive|appealing|eye[\s-]?catching|stunning|sleek|beautiful|nice[\s-]?looking|good[\s-]?looking)\b/i,
    reason: 'Aesthetic expectations are subjective without visual references.',
    explanation: 'Visual appeal cannot be objectively verified or implemented consistently without concrete design direction.',
    suggestion: 'Define the desired visual theme, imagery style, and reference links or wireframes.',
    relatedField: 'Design style',
    priority: 'high',
    question: 'What visual style, color scheme, or reference examples represent the look you want?',
    contextCheck: (_match, text) => !/\b(?:figma|mockup|wireframe|brand\s+guidelines)\b/i.test(text),
  },
  {
    key: 'advanced',
    label: 'Advanced',
    pattern: /\badvanced\b/i,
    reason: 'The specific advanced features or technical capabilities are not listed.',
    explanation: '"Advanced" is open-ended and can significantly change scope, architecture, and effort.',
    suggestion: 'List the exact capabilities expected (e.g., analytics, automation, multi-role workflows, or API integrations).',
    relatedField: 'Feature scope',
    priority: 'high',
    question: 'Which specific advanced features or capabilities are required in the initial release?',
    contextCheck: () => true,
  },
  {
    key: 'secure',
    label: 'Secure',
    pattern: /\b(?:secure|high\s+security|top[\s-]?notch\s+security|very\s+safe)\b/i,
    reason: 'Specific security controls or compliance requirements have not been defined.',
    explanation: 'Security spans authentication, encryption, permissions, data privacy, backups, and compliance standards.',
    suggestion: 'Specify required controls (e.g., HTTPS, hashed passwords, RBAC, MFA, OWASP checks, GDPR, or PCI-DSS).',
    relatedField: 'Security requirements',
    priority: 'high',
    question: 'What specific security measures or compliance standards (such as HTTPS, RBAC, 2FA, GDPR, or PCI-DSS) are required?',
    contextCheck: (_match, text) =>
      !/\b(?:https|ssl|tls|oauth|jwt|rbac|mfa|2fa|pci[\s-]?dss|gdpr|hipaa|aes[\s-]?256|owasp)\b/i.test(text),
  },
  {
    key: 'fast_performance',
    label: 'Fast performance',
    pattern: /\b(?:fast|high[\s-]?performance|blazing\s+fast|super\s+fast|lightweight|optimized)\b/i,
    reason: 'No measurable performance targets or expected load benchmarks are stated.',
    explanation: 'Performance requirements should be measurable to guide architecture and testing.',
    suggestion: 'Define measurable targets such as page load under 2 seconds, Lighthouse score, or concurrent user count.',
    relatedField: 'Performance targets',
    priority: 'medium',
    question: 'Do you have specific performance targets (for example, page load time, Lighthouse score, or expected concurrent users)?',
    contextCheck: (match, text) => {
      // Avoid flagging "fast delivery" (already handled by `quickly`) or explicit metrics
      const lowerContext = text.slice(Math.max(0, match.index - 10), Math.min(text.length, match.index + match[0].length + 25)).toLowerCase();
      if (/fast\s+(?:delivery|turnaround|launch)/.test(lowerContext)) return false;
      return !/\b(?:\d+\s*(?:ms|sec|seconds?)|lighthouse|core\s+web\s+vitals)\b/i.test(text);
    },
  },
  {
    key: 'scalable',
    label: 'Scalable',
    pattern: /\b(?:scalable|future[\s-]?proof|handle\s+(?:lots\s+of|many|heavy)\s+(?:users|traffic))\b/i,
    reason: 'Expected user volume, traffic growth, and data scale are not quantified.',
    explanation: 'Scalability architecture differs greatly between hundreds of users and millions of users.',
    suggestion: 'Provide estimated initial and peak user counts, traffic expectations, and data volume growth.',
    relatedField: 'Scalability expectations',
    priority: 'medium',
    question: 'What expected number of users, transactions, or traffic volume should the system support at launch and after growth?',
    contextCheck: (_match, text) => !/\b\d[\d,]*\s*(?:k|m)?\s*(?:users?|visitors?|requests?|students?|customers?)\b/i.test(text),
  },
  {
    key: 'responsive',
    label: 'Responsive',
    pattern: /\b(?:responsive|mobile[\s-]?friendly|works?\s+on\s+all\s+devices)\b/i,
    reason: 'Supported devices, browsers, and screen breakpoints are not specified.',
    explanation: 'Confirming exact target devices and browser versions prevents layout and QA surprises.',
    suggestion: 'Specify priority devices (mobile, tablet, desktop) and supported browser versions.',
    relatedField: 'Device and browser support',
    priority: 'low',
    question: 'Which devices, screen sizes, and browsers must be officially supported?',
    contextCheck: (_match, text) => !/\b(?:chrome|safari|firefox|edge)\b/i.test(text),
  },
  {
    key: 'clean_ui',
    label: 'Clean design',
    pattern: /\bclean\s+(?:ui|ux|design|layout|interface|look|website|site|style)\b/i,
    reason: 'Design cleanliness is subjective without visual direction or layout references.',
    explanation: 'Different stakeholders interpret "clean" differently in terms of whitespace, density, and imagery.',
    suggestion: 'Provide layout examples, wireframes, or preferred design guidelines.',
    relatedField: 'Design style',
    priority: 'medium',
    question: 'Can you share examples of layouts or websites that match the clean design you envision?',
    contextCheck: () => true,
  },
  {
    key: 'affordable',
    label: 'Affordable budget',
    pattern: /\b(?:affordable|cheap|low[\s-]?cost|budget[\s-]?friendly|reasonable\s+(?:budget|cost|price))\b/i,
    reason: 'No concrete budget figure or range has been provided.',
    explanation: 'Relative cost terms do not define financial constraints for technology, design, or scope decisions.',
    suggestion: 'Share an estimated budget range or maximum spend for the project.',
    relatedField: 'Budget',
    priority: 'high',
    question: 'What is the target budget range for this project?',
    contextCheck: (_match, _text, facts) => !facts.budget,
  },
  {
    key: 'vague_quantity',
    label: 'Unspecified quantity',
    pattern: /\b(?:few|several|some|many|multiple|various)\s+(?:pages?|screens?|features?|modules?|sections?|integrations?)\b/i,
    reason: 'The exact count or list of items has not been specified.',
    explanation: 'Unbounded quantity terms prevent accurate estimation and scope agreement.',
    suggestion: 'List the exact number and names of the required pages, features, or modules.',
    relatedField: 'Number of pages',
    priority: 'high',
    question: 'Could you list the exact pages, modules, or features needed in scope?',
    contextCheck: (_match, _text, facts) => !facts.pageCount,
  },
  {
    key: 'open_ended',
    label: 'Open-ended scope',
    pattern: /\b(?:etc\.?|and\s+more|and\s+so\s+on|similar\s+features)\b/i,
    reason: 'Scope is left open-ended with unenumerated items.',
    explanation: 'Phrases like "etc." or "and more" hide additional deliverables that could expand effort.',
    suggestion: 'Replace open-ended endings with a complete, bounded list of required features.',
    relatedField: 'Feature scope',
    priority: 'high',
    question: 'What additional features are expected beyond the ones explicitly listed?',
    contextCheck: () => true,
  },
  {
    key: 'seo_friendly',
    label: 'SEO-friendly',
    pattern: /\bseo[\s-]?(?:friendly|ready|optimized|optimised)\b/i,
    reason: 'Specific SEO deliverables and targets are not defined.',
    explanation: 'SEO can range from basic meta tags to structured data, sitemaps, SSR, and keyword content work.',
    suggestion: 'Clarify whether you need technical SEO only (meta tags, sitemap, schema) or ongoing content/keyword strategy.',
    relatedField: 'SEO requirements',
    priority: 'low',
    question: 'What level of SEO support do you need (for example, meta tags and sitemap, structured data, or content optimization)?',
    contextCheck: () => true,
  },
  {
    key: 'flexible_dynamic',
    label: 'Flexible / dynamic',
    pattern: /\b(?:flexible|dynamic|smart|intelligent|all[\s-]?in[\s-]?one|complete\s+solution|high[\s-]?quality|best[\s-]?in[\s-]?class|world[\s-]?class)\b/i,
    reason: 'The desired behavior or quality benchmark is not concretely defined.',
    explanation: 'Broad descriptors do not translate into testable acceptance criteria.',
    suggestion: 'Describe the concrete rules, workflows, or measurable standards expected.',
    relatedField: 'Acceptance criteria',
    priority: 'medium',
    question: 'What concrete behaviors or measurable standards define success for this requirement?',
    contextCheck: () => true,
  },
  {
    key: 'simple_scope',
    label: 'Simple',
    pattern: /\b(?:simple|basic|minimal)\s+(?:website|site|app|system|page|portal|design|ui|dashboard)\b/i,
    reason: 'The boundary of what counts as minimal or basic is not stated.',
    explanation: 'Stakeholders often disagree on which features belong in a "simple" or "basic" first version.',
    suggestion: 'List the exact must-have features for version 1 and any items explicitly out of scope.',
    relatedField: 'Feature scope',
    priority: 'medium',
    question: 'Which features are strictly must-have for the initial version, and what can be deferred?',
    contextCheck: () => true,
  },
];

/**
 * Helper to parse a numeric or word-based number string.
 */
const parseCount = (token) => {
  const lower = token.toLowerCase();
  if (/^\d+$/.test(lower)) return parseInt(lower, 10);
  return NUMBER_WORDS[lower] || null;
};

/**
 * Capitalize first letter of a string.
 */
const capitalize = (str) => {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
};

/**
 * Detect primary project type and category.
 */
const detectProjectType = (text) => {
  for (const rule of PROJECT_TYPE_RULES) {
    const match = text.match(rule.pattern);
    if (match) {
      return {
        type: rule.type,
        category: rule.category,
        evidence: match[0],
      };
    }
  }
  return {
    type: 'Software Project',
    category: 'system',
    evidence: '',
  };
};

/**
 * Extract explicit page / screen count.
 */
const extractPageCount = (text) => {
  const wordList = Object.keys(NUMBER_WORDS).join('|');
  const patterns = [
    new RegExp(`\\b(\\d+|${wordList})[\\s-]+(pages?|screens?|views?)\\b`, 'i'),
    new RegExp(`\\b(?:up\\s+to|around|about|at\\s+least|between\\s+\\d+\\s+and)\\s+(\\d+|${wordList})\\s+(pages?|screens?)\\b`, 'i'),
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      const count = parseCount(match[1]);
      if (count !== null) {
        const unit = match[2].toLowerCase().startsWith('screen')
          ? count === 1 ? 'screen' : 'screens'
          : match[2].toLowerCase().startsWith('view')
            ? count === 1 ? 'view' : 'views'
            : count === 1 ? 'page' : 'pages';
        return {
          count,
          unit,
          value: `${count} ${unit}`,
          evidence: match[0],
          index: match.index,
        };
      }
    }
  }

  return null;
};

/**
 * Extract explicit delivery deadline or timeline.
 */
const extractTimeline = (text) => {
  const patterns = [
    // e.g., "by February 15", "before March 1, 2026", "on 15 February"
    new RegExp(
      `\\b(?:by|before|on|deadline(?:\\s+is)?|deliver(?:\\s+it)?\\s+by|launch\\s+by|due\\s+by)\\s+(${MONTHS_PATTERN}\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s*\\d{4})?|\\d{1,2}(?:st|nd|rd|th)?\\s+${MONTHS_PATTERN}(?:,?\\s*\\d{4})?)\\b`,
      'i'
    ),
    // Standalone month + day (e.g., "February 15, 2026")
    new RegExp(`\\b(${MONTHS_PATTERN}\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s*\\d{4})?|\\d{1,2}(?:st|nd|rd|th)?\\s+${MONTHS_PATTERN}(?:,?\\s*\\d{4})?)\\b`, 'i'),
    // ISO date or numeric date
    /\b(\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}[/-]\d{2,4})\b/,
    // Explicit duration e.g., "within 6 weeks", "in 2 months", "in 10 days"
    /\b(?:in|within|over|next)\s+(\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve)\s+(days?|weeks?|months?|years?)\b/i,
    // Quarter e.g., "Q2 2026", "by Q3"
    /\b(?:by\s+)?(Q[1-4](?:\s+\d{4})?)\b/i,
    // Month + year e.g., "by June 2026"
    new RegExp(`\\b(?:by|before|in)\\s+(${MONTHS_PATTERN}\\s+\\d{4})\\b`, 'i'),
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      const value = (match[1] || match[0]).trim();
      return {
        value,
        evidence: match[0].trim(),
        index: match.index,
      };
    }
  }

  return null;
};

/**
 * Extract explicit budget mention.
 */
const extractBudget = (text) => {
  const patterns = [
    /\b(?:budget(?:\s+is|\s+of)?|up\s+to|under|around)\s+((?:[$£€₹]\s?\d[\d,]*(?:\.\d+)?(?:\s*[kKmM])?)|(?:\d[\d,]*(?:\.\d+)?\s*(?:k|K|USD|INR|EUR|GBP|dollars?|rupees?)))\b/i,
    /([$£€₹]\s?\d[\d,]*(?:\.\d+)?(?:\s*[kKmM])?)/,
    /\b(\d[\d,]*(?:\.\d+)?\s*(?:USD|INR|EUR|GBP|dollars?|rupees?))\b/i,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      return {
        value: match[1].trim(),
        evidence: match[0].trim(),
        index: match.index,
      };
    }
  }

  return null;
};

/**
 * Extract explicitly stated target audience / users.
 */
const extractTargetAudience = (text) => {
  const patterns = [
    /\b(?:target\s+(?:audience|users?)|intended\s+for|designed\s+for|built\s+for|aimed\s+at|used\s+by)\s+(?:the\s+)?([a-z0-9\s,&/-]{3,60}?)(?=\s+(?:with|by|in|that|who|to|and\s+deliver|on|before)\b|[.,;!?]|$)/i,
    /\bfor\s+(small\s+businesses?|startups?|students?|teachers?|parents?|patients?|doctors?|customers?|consumers?|b2b\s+clients?|b2c\s+customers?|enterprise\s+teams?|employees?|staff|administrators?|admins?|freelancers?|travelers?|shoppers?|restaurants?|schools?|colleges?|universities?|hospitals?|clinics?|real\s+estate\s+agents?)\b/i,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match && match[1]) {
      const cleaned = match[1].trim();
      // Reject accidental matches against project deliverables
      if (/^(?:product|contact|login|payment|website|page|fast|quick|modern)/i.test(cleaned)) {
        continue;
      }
      return {
        value: capitalize(cleaned),
        evidence: match[0].trim(),
      };
    }
  }

  return null;
};

/**
 * Extract explicit content ownership statements.
 */
const extractContentOwnership = (text) => {
  const patterns = [
    /\b(?:we|i|client|our\s+team)\s+will\s+(?:provide|supply|share|send)\s+(?:the\s+|all\s+)?(?:written\s+)?(?:content|copy|text|descriptions?|product\s+data)\b/i,
    /\b(?:content|copy(?:writing)?|text)\s+(?:will\s+be\s+)?(?:provided|supplied)\s+by\s+(?:the\s+)?(?:client|us|me)\b/i,
    /\b(?:copywriting|content\s+writing|content\s+creation)\s+(?:is\s+)?(?:included|required|needed)\b/i,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      return {
        value: match[0].trim(),
        evidence: match[0].trim(),
      };
    }
  }

  return null;
};

/**
 * Extract explicit image / media ownership statements.
 */
const extractImageOwnership = (text) => {
  const patterns = [
    /\b(?:we|i|client|our\s+team)\s+will\s+(?:provide|supply|share|send)\s+(?:the\s+|all\s+)?(?:product\s+)?(?:images?|photos?|photography|visuals?|assets?|logos?|media)\b/i,
    /\b(?:images?|photos?|photography|assets?|logos?|media)\s+(?:will\s+be\s+)?(?:provided|supplied)\s+by\s+(?:the\s+)?(?:client|us|me)\b/i,
    /\b(?:use\s+)?(?:stock\s+(?:images?|photos?)|custom\s+photography|royalty[\s-]?free\s+images?)\b/i,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      return {
        value: match[0].trim(),
        evidence: match[0].trim(),
      };
    }
  }

  return null;
};

/**
 * Extract explicit acceptance criteria / measurable success targets.
 */
const extractAcceptanceCriteria = (text) => {
  const criteria = [];
  const patterns = [
    /\bacceptance\s+criteria(?:\s*:\s*|\s+is\s+|\s+are\s+)([^.;\n]+)/i,
    /\b(?:must|should)\s+(?:achieve|meet|pass|maintain)\s+([^.;\n]*(?:wcag|lighthouse|uptime|load\s+time|sla|seconds?|ms|percent|%)[^.;\n]*)/i,
    /\b(load\s+time\s+(?:under|below|less\s+than)\s+\d+(?:\.\d+)?\s*(?:s|sec|seconds?|ms))/i,
    /\b(\d{2}(?:\.\d+)?%\s+uptime)\b/i,
    /\b(wcag\s+\d(?:\.\d)?\s*(?:a|aa|aaa)?)\b/i,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match && match[1]) {
      const value = match[1].trim();
      if (!criteria.includes(value)) {
        criteria.push(value);
      }
    }
  }

  return criteria;
};

/**
 * Extract explicitly mentioned payment gateway / currency / authentication details.
 */
const extractSpecificDetails = (text) => ({
  hasPaymentGateway: /\b(?:stripe|paypal|razorpay|square|braintree|payu|phonepe|gpay|upi|credit\s+cards?|debit\s+cards?)\b/i.test(text),
  hasAuthMethod: /\b(?:oauth|sso|google\s+login|social\s+login|jwt|email\s+and\s+password|otp|mfa|2fa|two[\s-]?factor|magic\s+link)\b/i.test(text),
  hasUserRoles: /\b(?:roles?|admin\s+and\s+user|teachers?\s+and\s+students?|staff\s+and\s+admin|permissions?|rbac)\b/i.test(text),
  hasHosting: /\b(?:aws|azure|gcp|google\s+cloud|vercel|netlify|heroku|render|digitalocean|self[\s-]?hosted|on[\s-]?premise|cpanel|shared\s+hosting)\b/i.test(text),
  technologies: Array.from(
    new Set(
      (
        text.match(
          /\b(?:React|Vue|Angular|Next\.js|Node\.js|Express|MongoDB|PostgreSQL|MySQL|SQLite|Firebase|Django|Flask|Laravel|PHP|WordPress|Shopify|WooCommerce|Bootstrap|Tailwind(?:\s+CSS)?|Flutter|React\s+Native)\b/gi
        ) || []
      ).map((item) => item.trim())
    )
  ),
});

/**
 * Extract confirmed features from the original text using rule-based patterns.
 * Preserves verbatim evidence substrings and orders them by position in the request.
 */
const extractConfirmedFeatures = (text) => {
  const matchedEntries = [];

  for (const rule of FEATURE_RULES) {
    const match = text.match(rule.pattern);
    if (match) {
      matchedEntries.push({
        rule,
        evidence: match[0].trim(),
        index: match.index,
      });
    }
  }

  const matchedKeys = new Set(matchedEntries.map((entry) => entry.rule.key));

  // Filter out lower-specificity overlapping matches
  const filtered = matchedEntries.filter((entry) => {
    if (!entry.rule.excludeWhenMatched) return true;
    return !entry.rule.excludeWhenMatched.some((key) => matchedKeys.has(key));
  });

  // Sort by appearance in original text
  filtered.sort((a, b) => a.index - b.index);

  return filtered.map((entry) => ({
    key: entry.rule.key,
    text: entry.rule.label,
    evidence: entry.evidence,
    status: 'confirmed',
    kind: entry.rule.kind,
    deliverableTask: entry.rule.deliverableTask,
    tags: entry.rule.tags || [],
  }));
};

/**
 * Identify context-aware vague terms and unclear requirements.
 */
const extractVagueAndUnclear = (text, facts) => {
  const unclear = [];
  const vagueTerms = [];
  const seenUnclearKeys = new Set();
  const seenPhrases = new Set();

  for (const rule of VAGUE_TERM_RULES) {
    const match = text.match(rule.pattern);
    if (!match) continue;

    // Context check prevents flagging words when concrete specifications accompany them
    if (rule.contextCheck && !rule.contextCheck(match, text, facts)) {
      continue;
    }

    const evidence = match[0].trim();
    const normalizedPhrase = evidence.toLowerCase();

    if (!seenPhrases.has(normalizedPhrase)) {
      seenPhrases.add(normalizedPhrase);
      vagueTerms.push({
        phrase: evidence,
        explanation: rule.explanation,
        suggestion: rule.suggestion,
      });
    }

    if (!seenUnclearKeys.has(rule.key)) {
      seenUnclearKeys.add(rule.key);
      unclear.push({
        text: rule.label,
        evidence,
        reason: rule.reason,
        status: 'unclear',
        _meta: {
          relatedField: rule.relatedField,
          priority: rule.priority,
          question: rule.question,
        },
      });
    }
  }

  return { unclear, vagueTerms };
};

/**
 * Determine genuinely missing project details based on extracted facts.
 */
const identifyMissingRequirements = (facts, confirmedFeatures) => {
  const missing = [];
  const tags = new Set(confirmedFeatures.flatMap((item) => item.tags || []));
  const featureKeys = new Set(confirmedFeatures.map((item) => item.key));

  // 1. Page / Screen / Module count
  if (!facts.pageCount) {
    const fieldLabel =
      facts.projectType.category === 'web'
        ? 'Number of pages'
        : facts.projectType.category === 'app'
          ? 'Number of screens'
          : 'Number of modules';

    missing.push({
      field: fieldLabel,
      status: 'missing',
      value: 'To be confirmed',
      _meta: {
        priority: 'high',
        question:
          facts.projectType.category === 'web'
            ? `How many pages should the ${facts.projectType.type.toLowerCase()} contain?`
            : facts.projectType.category === 'app'
              ? 'How many screens should the application include?'
              : `Which modules or screens should the ${facts.projectType.type.toLowerCase()} include?`,
      },
    });
  }

  // 2. Exact deadline
  if (!facts.timeline) {
    missing.push({
      field: 'Exact deadline',
      status: 'missing',
      value: 'To be confirmed',
      _meta: {
        priority: 'high',
        question: 'What is the exact target deadline or launch date for the project?',
      },
    });
  }

  // 3. Budget
  if (!facts.budget) {
    missing.push({
      field: 'Budget',
      status: 'missing',
      value: 'To be confirmed',
      _meta: {
        priority: 'high',
        question: 'What is the approved budget or budget range for this project?',
      },
    });
  }

  // 4. Target audience
  if (!facts.targetAudience) {
    missing.push({
      field: 'Target audience',
      status: 'missing',
      value: 'To be confirmed',
      _meta: {
        priority: 'medium',
        question: `Who are the primary users or target audience for this ${facts.projectType.type.toLowerCase()}?`,
      },
    });
  }

  // 5. Content ownership (relevant for websites, content pages, e-commerce)
  const needsContent =
    facts.projectType.category === 'web' || tags.has('content') || tags.has('pages');
  if (needsContent && !facts.contentOwnership) {
    missing.push({
      field: 'Content ownership',
      status: 'missing',
      value: 'To be confirmed',
      _meta: {
        priority: 'medium',
        question: tags.has('products')
          ? 'Who will provide the written content and product descriptions?'
          : 'Who will provide the written content and copy for the pages?',
      },
    });
  }

  // 6. Image ownership (relevant for websites, products, visual pages)
  const needsImages =
    facts.projectType.category === 'web' || tags.has('visual') || tags.has('products');
  if (needsImages && !facts.imageOwnership) {
    missing.push({
      field: 'Image ownership',
      status: 'missing',
      value: 'To be confirmed',
      _meta: {
        priority: 'medium',
        question: tags.has('products')
          ? 'Who will provide the product images and brand visuals?'
          : 'Who will provide the images, logos, and other visual assets?',
      },
    });
  }

  // 7. Acceptance criteria
  if (facts.acceptanceCriteria.length === 0) {
    missing.push({
      field: 'Acceptance criteria',
      status: 'missing',
      value: 'To be confirmed',
      _meta: {
        priority: 'medium',
        question: 'What acceptance criteria will be used to review and approve the completed project?',
      },
    });
  }

  // 8. Conditional domain-specific missing requirements triggered by confirmed features
  if (featureKeys.has('payment_integration') && !facts.details.hasPaymentGateway) {
    missing.push({
      field: 'Payment gateway and currency',
      status: 'missing',
      value: 'To be confirmed',
      _meta: {
        priority: 'high',
        question: 'Which payment gateway (e.g., Stripe, Razorpay, PayPal) and currencies should be supported?',
      },
    });
  }

  if (
    (featureKeys.has('user_login') || featureKeys.has('user_registration')) &&
    !facts.details.hasAuthMethod
  ) {
    missing.push({
      field: 'Authentication method',
      status: 'missing',
      value: 'To be confirmed',
      _meta: {
        priority: 'medium',
        question: 'Which authentication method should be used (e.g., email/password, social login, OTP, or SSO)?',
      },
    });
  }

  if (
    (facts.projectType.category === 'system' || featureKeys.has('admin_panel')) &&
    !facts.details.hasUserRoles
  ) {
    missing.push({
      field: 'User roles and permissions',
      status: 'missing',
      value: 'To be confirmed',
      _meta: {
        priority: 'high',
        question: 'What user roles and permission levels are required (for example, admin, staff, or standard user)?',
      },
    });
  }

  if (tags.has('students') && !/\b(?:fields?|details?|id|roll\s+number|email|phone|department|class|batch)\b/i.test(facts.rawText)) {
    missing.push({
      field: 'Student data fields',
      status: 'missing',
      value: 'To be confirmed',
      _meta: {
        priority: 'medium',
        question: 'Which specific student fields need to be captured during registration (e.g., name, ID, class/batch, contact details)?',
      },
    });
  }

  if (!facts.details.hasHosting) {
    missing.push({
      field: 'Hosting and deployment',
      status: 'missing',
      value: 'To be confirmed',
      _meta: {
        priority: 'low',
        question: 'Do you already have a preferred hosting platform or domain, or should deployment recommendations be included?',
      },
    });
  }

  return missing;
};

module.exports = {
  PROJECT_TYPE_RULES,
  FEATURE_RULES,
  VAGUE_TERM_RULES,
  capitalize,
  detectProjectType,
  extractPageCount,
  extractTimeline,
  extractBudget,
  extractTargetAudience,
  extractContentOwnership,
  extractImageOwnership,
  extractAcceptanceCriteria,
  extractSpecificDetails,
  extractConfirmedFeatures,
  extractVagueAndUnclear,
  identifyMissingRequirements,
};
