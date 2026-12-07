/**
 * Curated sample of Indian startups (and founders) I would want to work at.
 *
 * Selection rule: product/engineering-led companies founded or headquartered in India,
 * spread across dev tools, fintech, AI, HR/career-tech, deep tech, mobility and consumer.
 *
 * Provenance: company facts and founder names come from public information (company
 * websites, press coverage). Founder background fields are intentionally sparse —
 * filled only where widely reported; otherwise left empty rather than guessed.
 * Funding amounts are deliberately NOT stored (they change often and are easy to get
 * wrong); `fundingInfo` is a coarse, checkable descriptor only.
 *
 * `npm run verify:data` re-checks every record against the live web (website
 * reachable, MX records, founder name present on the company's own pages) and stamps
 * `lastVerifiedAt`. Nothing here is marked verified until that script has run.
 */
export interface SeedFounder {
  name: string;
  designation: string;
  education?: string[];
  previousCompanies?: string[];
  expertise?: string[];
}
export interface SeedStartup {
  name: string;
  website: string;
  description: string;
  industry: string;
  tags: string[];
  techKeywords: string[];
  headquarters: string;
  foundedYear: number;
  stage: 'Bootstrapped' | 'Early stage' | 'Growth' | 'Late stage' | 'Public' | 'Acquired';
  sizeRange: string;
  fundingInfo: string;
  founders: SeedFounder[];
}

export const STARTUPS: SeedStartup[] = [
  // ── Fintech ──
  {
    name: 'Zerodha', website: 'https://zerodha.com',
    description: 'Discount stockbroker and investment platform (Kite, Coin, Console) serving retail investors in India.',
    industry: 'Fintech', tags: ['fintech', 'stock broking', 'investing', 'b2c'],
    techKeywords: ['python', 'go', 'postgresql', 'open source', 'trading systems', 'react'],
    headquarters: 'Bengaluru', foundedYear: 2010, stage: 'Bootstrapped', sizeRange: '1000+',
    fundingInfo: 'Bootstrapped (no external VC funding)',
    founders: [
      { name: 'Nithin Kamath', designation: 'Founder & CEO', expertise: ['trading', 'fintech'] },
      { name: 'Nikhil Kamath', designation: 'Co-founder', expertise: ['trading', 'investing'] },
    ],
  },
  {
    name: 'Razorpay', website: 'https://razorpay.com',
    description: 'Payments and banking platform for businesses: payment gateway, payouts, payroll and business banking.',
    industry: 'Fintech', tags: ['fintech', 'payments', 'b2b', 'saas', 'y combinator'],
    techKeywords: ['go', 'php', 'react', 'kubernetes', 'payments', 'apis', 'distributed systems'],
    headquarters: 'Bengaluru', foundedYear: 2014, stage: 'Late stage', sizeRange: '1000+',
    fundingInfo: 'Venture-funded (Y Combinator alumnus)',
    founders: [
      { name: 'Harshil Mathur', designation: 'Co-founder & CEO', education: ['IIT Roorkee'], expertise: ['payments', 'product'] },
      { name: 'Shashank Kumar', designation: 'Co-founder & MD', education: ['IIT Roorkee'], expertise: ['payments', 'engineering'] },
    ],
  },
  {
    name: 'CRED', website: 'https://cred.club',
    description: 'Members-only platform that rewards creditworthy individuals for paying credit card bills, with payments and commerce products.',
    industry: 'Fintech', tags: ['fintech', 'consumer', 'payments', 'b2c', 'design'],
    techKeywords: ['kotlin', 'swift', 'react native', 'java', 'design systems', 'mobile'],
    headquarters: 'Bengaluru', foundedYear: 2018, stage: 'Late stage', sizeRange: '500-1000',
    fundingInfo: 'Venture-funded',
    founders: [
      { name: 'Kunal Shah', designation: 'Founder & CEO', education: ['Wilson College, Mumbai'], previousCompanies: ['FreeCharge'], expertise: ['consumer fintech', 'product'] },
    ],
  },
  {
    name: 'Groww', website: 'https://groww.in',
    description: 'Investing app for stocks, mutual funds, F&O and more, built for first-time retail investors.',
    industry: 'Fintech', tags: ['fintech', 'investing', 'mutual funds', 'b2c'],
    techKeywords: ['java', 'kotlin', 'react', 'microservices', 'data engineering', 'mobile'],
    headquarters: 'Bengaluru', foundedYear: 2016, stage: 'Public', sizeRange: '1000+',
    fundingInfo: 'Listed on Indian stock exchanges (Billionbrains Garage Ventures)',
    founders: [
      { name: 'Lalit Keshre', designation: 'Co-founder & CEO', previousCompanies: ['Flipkart'] },
      { name: 'Harsh Jain', designation: 'Co-founder & COO', previousCompanies: ['Flipkart'] },
      { name: 'Ishan Bansal', designation: 'Co-founder', previousCompanies: ['Flipkart'] },
      { name: 'Neeraj Singh', designation: 'Co-founder & CTO', previousCompanies: ['Flipkart'] },
    ],
  },
  {
    name: 'Juspay', website: 'https://juspay.in',
    description: 'Payment orchestration and UPI infrastructure (HyperSDK, Express Checkout) for large merchants and banks.',
    industry: 'Fintech', tags: ['fintech', 'payments', 'upi', 'b2b', 'infrastructure'],
    techKeywords: ['haskell', 'purescript', 'rust', 'functional programming', 'payments', 'sdk'],
    headquarters: 'Bengaluru', foundedYear: 2012, stage: 'Late stage', sizeRange: '1000+',
    fundingInfo: 'Venture-funded',
    founders: [
      { name: 'Vimal Kumar', designation: 'Founder & CEO', previousCompanies: ['Amazon'], expertise: ['payments', 'functional programming'] },
      { name: 'Sheetal Lalwani', designation: 'Co-founder & COO' },
    ],
  },
  {
    name: 'smallcase', website: 'https://www.smallcase.com',
    description: 'Platform for theme-based model portfolios of stocks and ETFs, plus investing infrastructure for brokers and wealth managers.',
    industry: 'Fintech', tags: ['fintech', 'investing', 'wealthtech', 'b2b2c'],
    techKeywords: ['node.js', 'react', 'mongodb', 'aws', 'apis'],
    headquarters: 'Bengaluru', foundedYear: 2015, stage: 'Growth', sizeRange: '200-500',
    fundingInfo: 'Venture-funded',
    founders: [
      { name: 'Vasanth Kamath', designation: 'Co-founder & CEO', education: ['IIT Kharagpur'] },
      { name: 'Anugrah Shrivastava', designation: 'Co-founder', education: ['IIT Kharagpur'] },
      { name: 'Rohan Gupta', designation: 'Co-founder', education: ['IIT Kharagpur'] },
    ],
  },
  {
    name: 'Cashfree Payments', website: 'https://www.cashfree.com',
    description: 'Payments and API banking company: payment gateway, payouts, verification and cross-border collections.',
    industry: 'Fintech', tags: ['fintech', 'payments', 'b2b', 'apis'],
    techKeywords: ['java', 'go', 'react', 'apis', 'payments'],
    headquarters: 'Bengaluru', foundedYear: 2015, stage: 'Growth', sizeRange: '500-1000',
    fundingInfo: 'Venture-funded',
    founders: [
      { name: 'Akash Sinha', designation: 'Co-founder & CEO' },
      { name: 'Reeju Datta', designation: 'Co-founder' },
    ],
  },
  {
    name: 'Jar', website: 'https://www.myjar.app',
    description: 'Savings app that lets users save small amounts daily into digital gold.',
    industry: 'Fintech', tags: ['fintech', 'savings', 'consumer', 'b2c'],
    techKeywords: ['kotlin', 'android', 'node.js', 'growth', 'mobile'],
    headquarters: 'Bengaluru', foundedYear: 2021, stage: 'Growth', sizeRange: '200-500',
    fundingInfo: 'Venture-funded',
    founders: [
      { name: 'Misbah Ashraf', designation: 'Co-founder & CEO' },
      { name: 'Nishchay AG', designation: 'Co-founder' },
    ],
  },
  {
    name: 'FamPay', website: 'https://famapp.in',
    description: 'Payments app and card built for teenagers and young adults in India.',
    industry: 'Fintech', tags: ['fintech', 'payments', 'gen z', 'consumer', 'y combinator'],
    techKeywords: ['kotlin', 'swift', 'react native', 'payments', 'mobile'],
    headquarters: 'Bengaluru', foundedYear: 2019, stage: 'Growth', sizeRange: '100-200',
    fundingInfo: 'Venture-funded (Y Combinator alumnus)',
    founders: [
      { name: 'Sambhav Jain', designation: 'Co-founder & CEO', education: ['IIT Roorkee'] },
      { name: 'Kush Taneja', designation: 'Co-founder & CTO', education: ['IIT Roorkee'] },
    ],
  },
  {
    name: 'Plum', website: 'https://www.plumhq.com',
    description: 'Employee health insurance and benefits platform for startups and SMEs.',
    industry: 'Insurtech', tags: ['insurtech', 'hr benefits', 'b2b', 'saas', 'health'],
    techKeywords: ['node.js', 'react', 'typescript', 'aws'],
    headquarters: 'Bengaluru', foundedYear: 2019, stage: 'Growth', sizeRange: '200-500',
    fundingInfo: 'Venture-funded',
    founders: [
      { name: 'Abhishek Poddar', designation: 'Co-founder & CEO' },
      { name: 'Saurabh Arora', designation: 'Co-founder' },
    ],
  },

  // ── Developer tools & SaaS ──
  {
    name: 'Postman', website: 'https://www.postman.com',
    description: 'API platform used by developers to design, build, test and collaborate on APIs. Founded in Bengaluru.',
    industry: 'Developer Tools', tags: ['developer tools', 'apis', 'saas', 'b2b', 'collaboration'],
    techKeywords: ['javascript', 'node.js', 'electron', 'react', 'apis', 'testing', 'typescript'],
    headquarters: 'San Francisco & Bengaluru', foundedYear: 2014, stage: 'Late stage', sizeRange: '500-1000',
    fundingInfo: 'Venture-funded',
    founders: [
      { name: 'Abhinav Asthana', designation: 'Co-founder & CEO', education: ['BITS Pilani'], previousCompanies: ['Yahoo'], expertise: ['apis', 'developer tools'] },
      { name: 'Ankit Sobti', designation: 'Co-founder & CTO', education: ['BITS Pilani'], previousCompanies: ['Yahoo'], expertise: ['engineering'] },
      { name: 'Abhijit Kane', designation: 'Co-founder', education: ['BITS Pilani'], expertise: ['engineering'] },
    ],
  },
  {
    name: 'BrowserStack', website: 'https://www.browserstack.com',
    description: 'Cloud testing platform to test websites and mobile apps on real browsers and devices.',
    industry: 'Developer Tools', tags: ['developer tools', 'testing', 'saas', 'b2b', 'qa'],
    techKeywords: ['ruby', 'node.js', 'react', 'selenium', 'appium', 'testing', 'infrastructure'],
    headquarters: 'Mumbai & Dublin', foundedYear: 2011, stage: 'Late stage', sizeRange: '1000+',
    fundingInfo: 'Venture-funded (bootstrapped for its first years)',
    founders: [
      { name: 'Ritesh Arora', designation: 'Co-founder & CEO', education: ['IIT Bombay'], expertise: ['testing', 'saas'] },
      { name: 'Nakul Aggarwal', designation: 'Co-founder & CTO', education: ['IIT Bombay'], expertise: ['engineering', 'infrastructure'] },
    ],
  },
  {
    name: 'Hasura', website: 'https://hasura.io',
    description: 'Data access platform that generates instant GraphQL and REST APIs over databases.',
    industry: 'Developer Tools', tags: ['developer tools', 'graphql', 'open source', 'apis', 'b2b'],
    techKeywords: ['haskell', 'graphql', 'postgresql', 'rust', 'typescript', 'open source'],
    headquarters: 'Bengaluru & San Francisco', foundedYear: 2017, stage: 'Growth', sizeRange: '200-500',
    fundingInfo: 'Venture-funded',
    founders: [
      { name: 'Tanmai Gopal', designation: 'Co-founder & CEO', education: ['IIT Madras'], expertise: ['graphql', 'developer tools'] },
      { name: 'Rajoshi Ghosh', designation: 'Co-founder' },
    ],
  },
  {
    name: 'LambdaTest', website: 'https://www.lambdatest.com',
    description: 'AI-native test orchestration and cross-browser testing cloud for web and mobile apps.',
    industry: 'Developer Tools', tags: ['developer tools', 'testing', 'saas', 'b2b', 'ai'],
    techKeywords: ['go', 'node.js', 'react', 'selenium', 'playwright', 'kubernetes', 'testing'],
    headquarters: 'Noida & San Francisco', foundedYear: 2017, stage: 'Growth', sizeRange: '500-1000',
    fundingInfo: 'Venture-funded',
    founders: [
      { name: 'Asad Khan', designation: 'Co-founder & CEO' },
      { name: 'Jay Singh', designation: 'Co-founder' },
    ],
  },
  {
    name: 'Chargebee', website: 'https://www.chargebee.com',
    description: 'Subscription billing and revenue management platform for SaaS and subscription businesses.',
    industry: 'SaaS', tags: ['saas', 'billing', 'b2b', 'fintech'],
    techKeywords: ['java', 'react', 'aws', 'payments', 'microservices'],
    headquarters: 'Chennai & San Francisco', foundedYear: 2011, stage: 'Late stage', sizeRange: '1000+',
    fundingInfo: 'Venture-funded',
    founders: [
      { name: 'Krish Subramanian', designation: 'Co-founder & CEO' },
      { name: 'Rajaraman Santhanam', designation: 'Co-founder' },
      { name: 'Saranyan Vigraham', designation: 'Co-founder' },
      { name: 'Thiyagarajan T', designation: 'Co-founder' },
    ],
  },
  {
    name: 'Freshworks', website: 'https://www.freshworks.com',
    description: 'Customer and employee service software (Freshdesk, Freshservice, Freshsales). Founded in Chennai; Nasdaq-listed.',
    industry: 'SaaS', tags: ['saas', 'crm', 'customer support', 'b2b'],
    techKeywords: ['ruby on rails', 'java', 'react', 'ember', 'aws', 'ai'],
    headquarters: 'San Mateo & Chennai', foundedYear: 2010, stage: 'Public', sizeRange: '1000+',
    fundingInfo: 'Listed on Nasdaq (FRSH)',
    founders: [
      { name: 'Girish Mathrubootham', designation: 'Founder', previousCompanies: ['Zoho'], expertise: ['saas', 'product'] },
      { name: 'Shan Krishnasamy', designation: 'Co-founder', previousCompanies: ['Zoho'] },
    ],
  },
  {
    name: 'Rocketlane', website: 'https://www.rocketlane.com',
    description: 'Customer onboarding and professional services automation platform for B2B teams.',
    industry: 'SaaS', tags: ['saas', 'b2b', 'project management', 'customer onboarding'],
    techKeywords: ['react', 'typescript', 'java', 'aws'],
    headquarters: 'Chennai', foundedYear: 2020, stage: 'Growth', sizeRange: '100-200',
    fundingInfo: 'Venture-funded',
    founders: [
      { name: 'Srikrishnan Ganesan', designation: 'Co-founder & CEO', previousCompanies: ['Freshworks'], expertise: ['saas', 'product'] },
    ],
  },
  {
    name: 'CleverTap', website: 'https://clevertap.com',
    description: 'Customer engagement and retention platform: segmentation, analytics and omnichannel campaigns.',
    industry: 'SaaS', tags: ['saas', 'martech', 'analytics', 'b2b'],
    techKeywords: ['java', 'react', 'big data', 'analytics', 'aws'],
    headquarters: 'Mumbai & San Francisco', foundedYear: 2013, stage: 'Late stage', sizeRange: '500-1000',
    fundingInfo: 'Venture-funded',
    founders: [
      { name: 'Sunil Thomas', designation: 'Co-founder' },
      { name: 'Anand Jain', designation: 'Co-founder' },
      { name: 'Suresh Kondamudi', designation: 'Co-founder' },
    ],
  },

  // ── AI ──
  {
    name: 'Sarvam AI', website: 'https://www.sarvam.ai',
    description: 'Full-stack generative AI company building foundation models and voice/text AI for Indian languages.',
    industry: 'Artificial Intelligence', tags: ['ai', 'llm', 'generative ai', 'indic languages', 'b2b'],
    techKeywords: ['python', 'pytorch', 'llm', 'nlp', 'speech', 'machine learning', 'gpu'],
    headquarters: 'Bengaluru', foundedYear: 2023, stage: 'Growth', sizeRange: '100-200',
    fundingInfo: 'Venture-funded',
    founders: [
      { name: 'Vivek Raghavan', designation: 'Co-founder', previousCompanies: ['UIDAI (Aadhaar)'], expertise: ['ai', 'digital public infrastructure'] },
      { name: 'Pratyush Kumar', designation: 'Co-founder', previousCompanies: ['IIT Madras', 'AI4Bharat'], expertise: ['machine learning', 'nlp'] },
    ],
  },
  {
    name: 'Krutrim', website: 'https://www.olakrutrim.com',
    description: 'AI company building Indian-language LLMs, AI cloud infrastructure and AI applications.',
    industry: 'Artificial Intelligence', tags: ['ai', 'llm', 'cloud', 'indic languages'],
    techKeywords: ['python', 'pytorch', 'llm', 'gpu', 'cloud infrastructure', 'machine learning'],
    headquarters: 'Bengaluru', foundedYear: 2023, stage: 'Growth', sizeRange: '500-1000',
    fundingInfo: 'Venture-funded',
    founders: [
      { name: 'Bhavish Aggarwal', designation: 'Founder', education: ['IIT Bombay'], previousCompanies: ['Microsoft Research', 'Ola'], expertise: ['ai', 'mobility'] },
    ],
  },
  {
    name: 'Qure.ai', website: 'https://www.qure.ai',
    description: 'AI for medical imaging: automated interpretation of chest X-rays, CT scans and more, used in 90+ countries.',
    industry: 'Healthtech', tags: ['healthtech', 'ai', 'medical imaging', 'b2b'],
    techKeywords: ['python', 'deep learning', 'computer vision', 'pytorch', 'machine learning'],
    headquarters: 'Mumbai', foundedYear: 2016, stage: 'Growth', sizeRange: '200-500',
    fundingInfo: 'Venture-funded',
    founders: [
      { name: 'Prashant Warier', designation: 'Co-founder & CEO', previousCompanies: ['Fractal Analytics'], expertise: ['ai', 'healthcare'] },
    ],
  },
  {
    name: 'Leena AI', website: 'https://leena.ai',
    description: 'Agentic AI for employee support: autonomous agents that resolve HR and IT queries.',
    industry: 'HR Tech', tags: ['hr tech', 'ai', 'saas', 'b2b', 'y combinator'],
    techKeywords: ['python', 'nlp', 'llm', 'node.js', 'react', 'machine learning'],
    headquarters: 'Gurugram & New York', foundedYear: 2018, stage: 'Growth', sizeRange: '200-500',
    fundingInfo: 'Venture-funded (Y Combinator alumnus)',
    founders: [
      { name: 'Adit Jain', designation: 'Co-founder & CEO', education: ['IIT Delhi'] },
      { name: 'Mayank Goyal', designation: 'Co-founder', education: ['IIT Delhi'] },
      { name: 'Anand Prakash', designation: 'Co-founder', education: ['IIT Delhi'] },
    ],
  },

  // ── HR, careers & education ──
  {
    name: 'Darwinbox', website: 'https://darwinbox.com',
    description: 'Cloud HR platform (HCM) covering hiring, payroll, performance and employee experience for large enterprises.',
    industry: 'HR Tech', tags: ['hr tech', 'saas', 'b2b', 'enterprise'],
    techKeywords: ['php', 'react', 'mongodb', 'mobile', 'enterprise saas'],
    headquarters: 'Hyderabad', foundedYear: 2015, stage: 'Late stage', sizeRange: '1000+',
    fundingInfo: 'Venture-funded',
    founders: [
      { name: 'Chaitanya Peddi', designation: 'Co-founder' },
      { name: 'Jayant Paleti', designation: 'Co-founder' },
      { name: 'Rohit Chennamaneni', designation: 'Co-founder' },
    ],
  },
  {
    name: 'apna', website: 'https://apna.co',
    description: 'Jobs and professional networking platform for India\'s workforce, connecting job seekers with employers.',
    industry: 'HR Tech', tags: ['hr tech', 'jobs', 'careers', 'hiring', 'consumer', 'marketplace'],
    techKeywords: ['python', 'react', 'android', 'machine learning', 'search', 'recommendation systems'],
    headquarters: 'Bengaluru', foundedYear: 2019, stage: 'Late stage', sizeRange: '500-1000',
    fundingInfo: 'Venture-funded',
    founders: [
      { name: 'Nirmit Parikh', designation: 'Founder & CEO', previousCompanies: ['Apple'], expertise: ['jobs', 'consumer'] },
    ],
  },
  {
    name: 'Scaler', website: 'https://www.scaler.com',
    description: 'Upskilling platform for software engineers and data scientists; also runs InterviewBit.',
    industry: 'Edtech', tags: ['edtech', 'careers', 'upskilling', 'b2c'],
    techKeywords: ['ruby on rails', 'react', 'node.js', 'data science', 'dsa'],
    headquarters: 'Bengaluru', foundedYear: 2015, stage: 'Late stage', sizeRange: '1000+',
    fundingInfo: 'Venture-funded',
    founders: [
      { name: 'Abhimanyu Saxena', designation: 'Co-founder', education: ['IIIT Hyderabad'], expertise: ['engineering', 'education'] },
      { name: 'Anshuman Singh', designation: 'Co-founder', education: ['IIIT Hyderabad'], previousCompanies: ['Facebook'], expertise: ['engineering', 'education'] },
    ],
  },
  {
    name: 'Unstop', website: 'https://unstop.com',
    description: 'Platform for students and early professionals to find competitions, hackathons, internships and jobs (formerly Dare2Compete).',
    industry: 'HR Tech', tags: ['hr tech', 'careers', 'campus hiring', 'students', 'community'],
    techKeywords: ['php', 'angular', 'node.js', 'mysql'],
    headquarters: 'Noida', foundedYear: 2017, stage: 'Growth', sizeRange: '100-200',
    fundingInfo: 'Venture-funded',
    founders: [
      { name: 'Ankit Aggarwal', designation: 'Founder & CEO' },
    ],
  },
  {
    name: 'PhysicsWallah', website: 'https://www.pw.live',
    description: 'Affordable test-prep and education platform (JEE, NEET, UPSC and more) with online and offline centres.',
    industry: 'Edtech', tags: ['edtech', 'test prep', 'b2c', 'video'],
    techKeywords: ['node.js', 'react', 'video streaming', 'android', 'aws'],
    headquarters: 'Noida', foundedYear: 2020, stage: 'Public', sizeRange: '1000+',
    fundingInfo: 'Listed on Indian stock exchanges',
    founders: [
      { name: 'Alakh Pandey', designation: 'Founder', expertise: ['education', 'content'] },
      { name: 'Prateek Maheshwari', designation: 'Co-founder' },
    ],
  },
  {
    name: 'Unacademy', website: 'https://unacademy.com',
    description: 'Online learning platform for competitive exam preparation with live classes and educators.',
    industry: 'Edtech', tags: ['edtech', 'test prep', 'b2c', 'live video'],
    techKeywords: ['python', 'django', 'react', 'video streaming', 'mobile'],
    headquarters: 'Bengaluru', foundedYear: 2015, stage: 'Late stage', sizeRange: '1000+',
    fundingInfo: 'Venture-funded',
    founders: [
      { name: 'Gaurav Munjal', designation: 'Co-founder & CEO', expertise: ['product', 'consumer'] },
      { name: 'Roman Saini', designation: 'Co-founder', education: ['AIIMS Delhi'], expertise: ['education'] },
      { name: 'Hemesh Singh', designation: 'Co-founder & CTO', expertise: ['engineering'] },
    ],
  },

  // ── Consumer, commerce & mobility ──
  {
    name: 'Zepto', website: 'https://www.zeptonow.com',
    description: 'Quick-commerce app delivering groceries and essentials in minutes from dark stores.',
    industry: 'Quick Commerce', tags: ['quick commerce', 'consumer', 'logistics', 'b2c', 'y combinator'],
    techKeywords: ['kotlin', 'swift', 'java', 'go', 'data science', 'logistics', 'supply chain'],
    headquarters: 'Mumbai', foundedYear: 2021, stage: 'Late stage', sizeRange: '1000+',
    fundingInfo: 'Venture-funded (Y Combinator alumnus)',
    founders: [
      { name: 'Aadit Palicha', designation: 'Co-founder & CEO', education: ['Stanford University (dropped out)'], expertise: ['operations', 'consumer'] },
      { name: 'Kaivalya Vohra', designation: 'Co-founder', education: ['Stanford University (dropped out)'], expertise: ['engineering', 'product'] },
    ],
  },
  {
    name: 'Swiggy', website: 'https://www.swiggy.com',
    description: 'Food delivery and quick-commerce (Instamart) platform operating across hundreds of Indian cities.',
    industry: 'Consumer Internet', tags: ['food delivery', 'quick commerce', 'consumer', 'logistics', 'b2c'],
    techKeywords: ['java', 'go', 'react', 'kotlin', 'data science', 'logistics', 'machine learning'],
    headquarters: 'Bengaluru', foundedYear: 2014, stage: 'Public', sizeRange: '1000+',
    fundingInfo: 'Listed on Indian stock exchanges',
    founders: [
      { name: 'Sriharsha Majety', designation: 'Co-founder & CEO', education: ['BITS Pilani', 'IIM Calcutta'] },
      { name: 'Nandan Reddy', designation: 'Co-founder' },
    ],
  },
  {
    name: 'Meesho', website: 'https://www.meesho.com',
    description: 'E-commerce marketplace focused on affordable products for value-conscious shoppers and small sellers.',
    industry: 'E-commerce', tags: ['e-commerce', 'marketplace', 'consumer', 'small business', 'y combinator'],
    techKeywords: ['java', 'python', 'react', 'machine learning', 'recommendation systems', 'data engineering'],
    headquarters: 'Bengaluru', foundedYear: 2015, stage: 'Late stage', sizeRange: '1000+',
    fundingInfo: 'Venture-funded (Y Combinator alumnus)',
    founders: [
      { name: 'Vidit Aatrey', designation: 'Co-founder & CEO', education: ['IIT Delhi'], previousCompanies: ['ITC'] },
      { name: 'Sanjeev Barnwal', designation: 'Co-founder & CTO', education: ['IIT Delhi'], expertise: ['engineering'] },
    ],
  },
  {
    name: 'Urban Company', website: 'https://www.urbancompany.com',
    description: 'Marketplace for at-home services: cleaning, repairs, beauty and wellness by trained professionals.',
    industry: 'Consumer Internet', tags: ['marketplace', 'home services', 'consumer', 'gig economy'],
    techKeywords: ['node.js', 'react', 'react native', 'mongodb', 'data science'],
    headquarters: 'Gurugram', foundedYear: 2014, stage: 'Public', sizeRange: '1000+',
    fundingInfo: 'Listed on Indian stock exchanges',
    founders: [
      { name: 'Abhiraj Singh Bhal', designation: 'Co-founder & CEO', previousCompanies: ['BCG'] },
      { name: 'Varun Khaitan', designation: 'Co-founder', previousCompanies: ['BCG'] },
      { name: 'Raghav Chandra', designation: 'Co-founder & CTO', previousCompanies: ['Twitter'], expertise: ['engineering'] },
    ],
  },
  {
    name: 'Rapido', website: 'https://www.rapido.bike',
    description: 'Ride-hailing platform for bike taxis, autos and cabs across Indian cities.',
    industry: 'Mobility', tags: ['mobility', 'ride hailing', 'consumer', 'marketplace'],
    techKeywords: ['java', 'go', 'kotlin', 'maps', 'data science', 'mobile'],
    headquarters: 'Bengaluru', foundedYear: 2015, stage: 'Late stage', sizeRange: '1000+',
    fundingInfo: 'Venture-funded',
    founders: [
      { name: 'Aravind Sanka', designation: 'Co-founder' },
      { name: 'Pavan Guntupalli', designation: 'Co-founder' },
      { name: 'Rishikesh SR', designation: 'Co-founder' },
    ],
  },
  {
    name: 'Ather Energy', website: 'https://www.atherenergy.com',
    description: 'Electric two-wheeler maker with in-house vehicle software, battery tech and a fast-charging grid.',
    industry: 'Electric Vehicles', tags: ['ev', 'hardware', 'climate', 'consumer', 'iot'],
    techKeywords: ['embedded systems', 'android', 'iot', 'battery', 'firmware', 'python'],
    headquarters: 'Bengaluru', foundedYear: 2013, stage: 'Public', sizeRange: '1000+',
    fundingInfo: 'Listed on Indian stock exchanges',
    founders: [
      { name: 'Tarun Mehta', designation: 'Co-founder & CEO', education: ['IIT Madras'], expertise: ['hardware', 'ev'] },
      { name: 'Swapnil Jain', designation: 'Co-founder & CTO', education: ['IIT Madras'], expertise: ['hardware', 'engineering'] },
    ],
  },
  {
    name: 'Ultrahuman', website: 'https://www.ultrahuman.com',
    description: 'Health wearables company (Ultrahuman Ring, glucose monitoring) for metabolic and sleep health.',
    industry: 'Healthtech', tags: ['healthtech', 'wearables', 'hardware', 'consumer'],
    techKeywords: ['embedded systems', 'swift', 'kotlin', 'data science', 'bluetooth', 'hardware'],
    headquarters: 'Bengaluru', foundedYear: 2019, stage: 'Growth', sizeRange: '200-500',
    fundingInfo: 'Venture-funded',
    founders: [
      { name: 'Mohit Kumar', designation: 'Co-founder & CEO' },
      { name: 'Vatsal Singhal', designation: 'Co-founder & CTO' },
    ],
  },
  {
    name: 'Pocket FM', website: 'https://www.pocketfm.com',
    description: 'Audio series platform producing serialized audio stories in multiple languages.',
    industry: 'Media & Entertainment', tags: ['audio', 'content', 'consumer', 'creator economy'],
    techKeywords: ['python', 'react', 'kotlin', 'machine learning', 'generative ai', 'recommendation systems'],
    headquarters: 'Bengaluru', foundedYear: 2018, stage: 'Late stage', sizeRange: '500-1000',
    fundingInfo: 'Venture-funded',
    founders: [
      { name: 'Rohan Nayak', designation: 'Co-founder & CEO' },
      { name: 'Prateek Dixit', designation: 'Co-founder' },
      { name: 'Nishanth KS', designation: 'Co-founder' },
    ],
  },
  {
    name: 'Khatabook', website: 'https://khatabook.com',
    description: 'Digital ledger and business management apps for small merchants in India.',
    industry: 'Fintech', tags: ['fintech', 'smb', 'small business', 'consumer'],
    techKeywords: ['kotlin', 'android', 'go', 'react', 'data engineering'],
    headquarters: 'Bengaluru', foundedYear: 2019, stage: 'Growth', sizeRange: '200-500',
    fundingInfo: 'Venture-funded',
    founders: [
      { name: 'Ravish Naresh', designation: 'Co-founder & CEO' },
      { name: 'Vaibhav Kalpe', designation: 'Co-founder' },
      { name: 'Jaideep Poonia', designation: 'Co-founder' },
      { name: 'Dhanesh Kumar', designation: 'Co-founder' },
      { name: 'Ashish Sonone', designation: 'Co-founder' },
    ],
  },
  {
    name: 'Dukaan', website: 'https://mydukaan.io',
    description: 'Platform for small businesses and D2C brands to set up online stores and sell directly.',
    industry: 'E-commerce', tags: ['e-commerce', 'saas', 'smb', 'd2c'],
    techKeywords: ['python', 'django', 'react', 'node.js', 'ai'],
    headquarters: 'Bengaluru', foundedYear: 2020, stage: 'Early stage', sizeRange: '10-50',
    fundingInfo: 'Venture-funded',
    founders: [
      { name: 'Suumit Shah', designation: 'Co-founder & CEO' },
      { name: 'Subhash Choudhary', designation: 'Co-founder & CTO', expertise: ['engineering'] },
    ],
  },
  {
    name: 'Licious', website: 'https://www.licious.in',
    description: 'D2C brand for fresh meat and seafood with its own supply chain and delivery.',
    industry: 'D2C', tags: ['d2c', 'food', 'consumer', 'supply chain'],
    techKeywords: ['java', 'react', 'supply chain', 'data science', 'mobile'],
    headquarters: 'Bengaluru', foundedYear: 2015, stage: 'Late stage', sizeRange: '1000+',
    fundingInfo: 'Venture-funded',
    founders: [
      { name: 'Vivek Gupta', designation: 'Co-founder' },
      { name: 'Abhay Hanjura', designation: 'Co-founder' },
    ],
  },
  {
    name: 'Cars24', website: 'https://www.cars24.com',
    description: 'Platform to buy, sell and finance used cars, operating in India and international markets.',
    industry: 'Automotive', tags: ['automotive', 'marketplace', 'consumer', 'fintech'],
    techKeywords: ['java', 'node.js', 'react', 'data science', 'pricing'],
    headquarters: 'Gurugram', foundedYear: 2015, stage: 'Late stage', sizeRange: '1000+',
    fundingInfo: 'Venture-funded',
    founders: [
      { name: 'Vikram Chopra', designation: 'Co-founder & CEO' },
      { name: 'Mehul Agrawal', designation: 'Co-founder' },
      { name: 'Gajendra Jangid', designation: 'Co-founder' },
      { name: 'Ruchit Agarwal', designation: 'Co-founder' },
    ],
  },
  {
    name: 'Rebel Foods', website: 'https://www.rebelfoods.com',
    description: 'Internet restaurant company running cloud-kitchen brands such as Faasos, Behrouz Biryani and Oven Story.',
    industry: 'Foodtech', tags: ['foodtech', 'cloud kitchens', 'consumer', 'operations'],
    techKeywords: ['node.js', 'react', 'data science', 'operations research'],
    headquarters: 'Mumbai', foundedYear: 2011, stage: 'Late stage', sizeRange: '1000+',
    fundingInfo: 'Venture-funded',
    founders: [
      { name: 'Jaydeep Barman', designation: 'Co-founder & CEO' },
      { name: 'Kallol Banerjee', designation: 'Co-founder' },
    ],
  },
  {
    name: 'Zetwerk', website: 'https://www.zetwerk.com',
    description: 'Manufacturing network and B2B marketplace for precision parts, electronics and capital goods.',
    industry: 'Manufacturing', tags: ['manufacturing', 'b2b', 'marketplace', 'supply chain'],
    techKeywords: ['node.js', 'react', 'supply chain', 'erp', 'data engineering'],
    headquarters: 'Bengaluru', foundedYear: 2018, stage: 'Late stage', sizeRange: '1000+',
    fundingInfo: 'Venture-funded',
    founders: [
      { name: 'Amrit Acharya', designation: 'Co-founder & CEO' },
      { name: 'Srinath Ramakrishnan', designation: 'Co-founder' },
    ],
  },

  // ── Deep tech & space ──
  {
    name: 'Skyroot Aerospace', website: 'https://skyroot.in',
    description: 'Private space launch company building the Vikram series of rockets; launched India\'s first private rocket, Vikram-S.',
    industry: 'Spacetech', tags: ['spacetech', 'deep tech', 'hardware', 'aerospace'],
    techKeywords: ['aerospace', 'propulsion', 'embedded systems', 'simulation', 'c++'],
    headquarters: 'Hyderabad', foundedYear: 2018, stage: 'Growth', sizeRange: '200-500',
    fundingInfo: 'Venture-funded',
    founders: [
      { name: 'Pawan Kumar Chandana', designation: 'Co-founder & CEO', previousCompanies: ['ISRO'], expertise: ['aerospace'] },
      { name: 'Naga Bharath Daka', designation: 'Co-founder & COO', previousCompanies: ['ISRO'], expertise: ['aerospace'] },
    ],
  },
  {
    name: 'Agnikul Cosmos', website: 'https://agnikul.in',
    description: 'Space launch startup incubated at IIT Madras, building small launch vehicles with 3D-printed engines.',
    industry: 'Spacetech', tags: ['spacetech', 'deep tech', 'hardware', 'aerospace', '3d printing'],
    techKeywords: ['aerospace', 'propulsion', '3d printing', 'embedded systems', 'c++'],
    headquarters: 'Chennai', foundedYear: 2017, stage: 'Growth', sizeRange: '100-200',
    fundingInfo: 'Venture-funded',
    founders: [
      { name: 'Srinath Ravichandran', designation: 'Co-founder & CEO', expertise: ['aerospace'] },
      { name: 'Moin SPM', designation: 'Co-founder & COO', expertise: ['aerospace'] },
    ],
  },
  {
    name: 'Pixxel', website: 'https://www.pixxel.space',
    description: 'Builds hyperspectral imaging satellites and an analysis platform for Earth observation.',
    industry: 'Spacetech', tags: ['spacetech', 'earth observation', 'deep tech', 'climate', 'b2b'],
    techKeywords: ['python', 'remote sensing', 'machine learning', 'satellites', 'geospatial'],
    headquarters: 'Bengaluru', foundedYear: 2019, stage: 'Growth', sizeRange: '100-200',
    fundingInfo: 'Venture-funded',
    founders: [
      { name: 'Awais Ahmed', designation: 'Co-founder & CEO', education: ['BITS Pilani'] },
      { name: 'Kshitij Khandelwal', designation: 'Co-founder & CTO', education: ['BITS Pilani'] },
    ],
  },
];
