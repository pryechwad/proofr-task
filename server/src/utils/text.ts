/** Text utilities shared by the resume parser, matching engine and email generator. */

const STOPWORDS = new Set(
  `a an and are as at be by for from has have i in is it its of on or our that the their this to was we were will with you your
  using used use built building build across into more most over per via also than then they them who what which while within
  company platform india indian based team teams work working worked new years year including`.split(/\s+/),
);

/** Canonical skill names → aliases. Used to normalise free-text skills on both sides. */
export const SKILL_ALIASES: Record<string, string[]> = {
  javascript: ['js', 'javascript', 'es6', 'ecmascript'],
  typescript: ['ts', 'typescript'],
  python: ['python', 'python3'],
  java: ['java', 'spring', 'spring boot', 'springboot'],
  go: ['go', 'golang'],
  rust: ['rust'],
  'c++': ['c++', 'cpp'],
  c: ['c'],
  kotlin: ['kotlin'],
  swift: ['swift', 'swiftui'],
  php: ['php', 'laravel'],
  ruby: ['ruby'],
  'ruby on rails': ['ruby on rails', 'rails', 'ror'],
  haskell: ['haskell'],
  react: ['react', 'react.js', 'reactjs'],
  'react native': ['react native', 'react-native'],
  angular: ['angular', 'angularjs'],
  vue: ['vue', 'vue.js', 'vuejs'],
  'next.js': ['next.js', 'nextjs', 'next'],
  'node.js': ['node', 'node.js', 'nodejs', 'express', 'express.js', 'expressjs'],
  django: ['django'],
  flask: ['flask', 'fastapi'],
  graphql: ['graphql'],
  apis: ['rest', 'rest api', 'rest apis', 'restful', 'api', 'apis', 'api design'],
  postgresql: ['postgres', 'postgresql', 'psql'],
  mysql: ['mysql', 'sql'],
  mongodb: ['mongo', 'mongodb'],
  redis: ['redis'],
  aws: ['aws', 'amazon web services', 'ec2', 's3', 'lambda'],
  gcp: ['gcp', 'google cloud'],
  kubernetes: ['kubernetes', 'k8s'],
  'machine learning': ['machine learning', 'ml', 'scikit-learn', 'sklearn', 'xgboost'],
  'deep learning': ['deep learning', 'neural networks', 'cnn', 'rnn', 'transformers'],
  pytorch: ['pytorch', 'torch'],
  tensorflow: ['tensorflow', 'keras'],
  nlp: ['nlp', 'natural language processing'],
  llm: ['llm', 'llms', 'large language models', 'gpt', 'langchain', 'rag'],
  'generative ai': ['generative ai', 'genai', 'gen ai'],
  'computer vision': ['computer vision', 'opencv', 'image processing'],
  'data science': ['data science', 'pandas', 'numpy', 'statistics', 'data analysis', 'data analytics'],
  'data engineering': ['data engineering', 'spark', 'airflow', 'kafka', 'etl', 'data pipelines'],
  analytics: ['analytics', 'power bi', 'tableau', 'excel', 'looker'],
  android: ['android', 'android development'],
  mobile: ['mobile', 'ios', 'mobile development', 'flutter'],
  'embedded systems': ['embedded', 'embedded systems', 'arduino', 'raspberry pi', 'microcontrollers', 'firmware'],
  iot: ['iot', 'internet of things'],
  testing: ['testing', 'qa', 'jest', 'cypress', 'unit testing', 'test automation'],
  selenium: ['selenium'],
  playwright: ['playwright'],
  'distributed systems': ['distributed systems', 'microservices', 'system design'],
  microservices: ['microservices'],
  'open source': ['open source', 'open-source', 'oss'],
  'design systems': ['design systems', 'figma', 'ui design', 'ux design', 'ui/ux', 'product design'],
  product: ['product management', 'product manager', 'product strategy', 'roadmapping'],
  growth: ['growth', 'growth marketing', 'seo', 'performance marketing', 'marketing'],
  sales: ['sales', 'business development', 'bd', 'partnerships'],
  operations: ['operations', 'ops', 'supply chain management'],
  'supply chain': ['supply chain', 'logistics'],
  payments: ['payments', 'upi', 'payment gateway'],
  aerospace: ['aerospace', 'aeronautics', 'propulsion', 'cfd', 'ansys'],
  'remote sensing': ['remote sensing', 'gis', 'geospatial'],
  docker: ['docker', 'containers'],
  linux: ['linux', 'bash', 'shell scripting'],
  git: ['git', 'github'],
  'tailwind css': ['tailwind', 'tailwind css', 'tailwindcss'],
  html: ['html', 'html5'],
  css: ['css', 'css3', 'sass', 'scss'],
  dsa: ['dsa', 'data structures', 'algorithms', 'competitive programming'],
};

const aliasIndex = new Map<string, string>();
for (const [canon, aliases] of Object.entries(SKILL_ALIASES)) {
  aliasIndex.set(canon, canon);
  for (const a of aliases) aliasIndex.set(a, canon);
}

/** Lowercase, collapse whitespace, strip punctuation that never matters for skills. */
export const clean = (s: string) =>
  s
    .toLowerCase()
    .replace(/[()[\]{}"'`]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Normalise one skill phrase to its canonical form (or the cleaned phrase if unknown). */
export function normalizeSkill(raw: string): string {
  const c = clean(raw).replace(/[.;:,]+$/, '');
  return aliasIndex.get(c) ?? c;
}

/** Find every known skill mentioned anywhere in a block of text. */
export function extractKnownSkills(text: string): string[] {
  const t = ` ${clean(text).replace(/[,/|•·;:]/g, ' ')} `;
  const found = new Set<string>();
  for (const alias of aliasIndex.keys()) {
    if (alias.length <= 1) continue; // "c" is too ambiguous inside prose
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(?<![a-z0-9+#])${escaped}(?![a-z0-9+#])`, 'i');
    if (re.test(t)) found.add(aliasIndex.get(alias)!);
  }
  return [...found];
}

export function tokenize(text: string): string[] {
  return clean(text)
    .replace(/[^a-z0-9+#.\s-]/g, ' ')
    .split(/[\s-]+/)
    .map((w) => w.replace(/^\.+|\.+$/g, ''))
    .filter((w) => w.length > 1 && !STOPWORDS.has(w) && !/^\d+$/.test(w));
}

/** Small TF-IDF model over a fixed corpus (the startup documents). */
export class TfIdf {
  private idf = new Map<string, number>();
  constructor(corpus: string[][]) {
    const df = new Map<string, number>();
    for (const doc of corpus) for (const term of new Set(doc)) df.set(term, (df.get(term) ?? 0) + 1);
    const n = corpus.length || 1;
    for (const [term, d] of df) this.idf.set(term, Math.log((1 + n) / (1 + d)) + 1);
  }
  vector(tokens: string[]): Map<string, number> {
    const tf = new Map<string, number>();
    for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
    const v = new Map<string, number>();
    for (const [t, f] of tf) v.set(t, (f / tokens.length) * (this.idf.get(t) ?? Math.log(2) + 1));
    return v;
  }
  static cosine(a: Map<string, number>, b: Map<string, number>): number {
    let dot = 0;
    let na = 0;
    let nb = 0;
    for (const [, x] of a) na += x * x;
    for (const [, y] of b) nb += y * y;
    for (const [t, x] of a) {
      const y = b.get(t);
      if (y) dot += x * y;
    }
    return na && nb ? dot / Math.sqrt(na * nb) : 0;
  }
  /** Terms shared by both vectors, highest combined weight first. */
  static sharedTerms(a: Map<string, number>, b: Map<string, number>, k = 5): string[] {
    return [...a.entries()]
      .filter(([t]) => b.has(t))
      .sort((x, y) => y[1] * b.get(y[0])! - x[1] * b.get(x[0])!)
      .slice(0, k)
      .map(([t]) => t);
  }
}

/** Loose institution/company comparison: "IIT Bombay" ~ "Indian Institute of Technology Bombay". */
export function canonicalOrg(name: string): string {
  let s = clean(name)
    .replace(/\(.*?\)/g, '')
    .replace(/indian institute of technology,?/g, 'iit')
    .replace(/indian institute of management,?/g, 'iim')
    .replace(/international institute of information technology,?/g, 'iiit')
    .replace(/national institute of technology,?/g, 'nit')
    .replace(/birla institute of technology (and|&) science,?/g, 'bits')
    .replace(/\b(pvt|private|ltd|limited|inc|llc|technologies|technology|labs|india)\b\.?/g, '')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (s === 'bombay iit') s = 'iit bombay';
  return s;
}

export function sameOrg(a: string, b: string): boolean {
  const x = canonicalOrg(a);
  const y = canonicalOrg(b);
  if (!x || !y) return false;
  if (x === y) return true;
  // containment only for multi-word names to avoid "iit" matching every IIT
  const short = x.length < y.length ? x : y;
  const long = x.length < y.length ? y : x;
  return short.split(' ').length >= 2 && long.includes(short);
}

export const uniq = <T>(xs: T[]) => [...new Set(xs)];
export const slugify = (s: string) =>
  clean(s)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export function domainOf(url: string): string {
  try {
    const u = new URL(url.startsWith('http') ? url : `https://${url}`);
    return u.hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return clean(url).replace(/^www\./, '');
  }
}
