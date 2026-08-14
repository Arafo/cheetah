import type { EmailParts } from './format';

export interface Role {
  title: string;
  company: string;
  location?: string;
  /** "YYYY-MM". Omitted where the date is not yet known — see the spec's open items. */
  start?: string;
  end?: string | 'present';
  summary: string;
  highlights: string[];
}

export interface Education {
  qualification: string;
  institution: string;
  start?: string;
  end?: string;
}

export interface SkillGroup {
  name: string;
  items: string[];
}

export interface ContactLink {
  label: string;
  href: string;
  handle: string;
}

export interface CV {
  name: string;
  shortName: string;
  headline: string;
  location: string;
  motto: string;
  bio: string[];
  roles: Role[];
  education: Education[];
  skills: SkillGroup[];
  email: EmailParts;
  links: ContactLink[];
  pdfPath: string;
}

export const cv: CV = {
  name: 'Rafael Marcén',
  shortName: 'Rafa Marcén',
  headline: 'Senior iOS Software Engineer',
  location: 'Zaragoza, Spain',
  motto: 'Fail. Clean. Run.',

  bio: [
    'Senior iOS engineer and tech lead at adidas, on an app used by millions of people every day. I joined as an intern in 2017 and have worked on it ever since — features first, then the platform underneath them.',
    'Computer Science graduate from the University of Zaragoza. I came to mobile through graphics — ray tracers, photon mappers and a 3D racing game — and that background still shapes how I think about performance and correctness.',
    'Outside of iOS I care about rendering, augmented reality, game development, and making things that are pleasant to use. I write about Swift at arbyswift.com.',
  ],

  // Dates come from the LinkedIn profile export, which is the one record that
  // covers the whole run. The printed CV splits 2021–2024 into two internal
  // levels (Software Engineer, then Software Engineer II from Oct 2022);
  // LinkedIn carries one title per external step, and that is what is used here.
  roles: [
    {
      title: 'Senior iOS Software Engineer',
      company: 'adidas',
      location: 'Zaragoza, Spain',
      start: '2024-01',
      end: 'present',
      summary:
        'Tech lead for the adidas iOS app — responsible for where the codebase goes and for the engineers building it.',
      highlights: [
        'Lead the checkout experience on iOS, working across design, backend and product to make the flow shorter and steadier.',
        'Broke the monolith into modules, so a team can build and test its own area without waiting on the whole app.',
        'Cut build times through dependency management, caching and parallelised pipelines — faster feedback for everyone on the app.',
      ],
    },
    {
      title: 'iOS Software Engineer',
      company: 'adidas',
      location: 'Zaragoza, Spain',
      start: '2021-09',
      end: '2024-01',
      summary:
        "Started adidas' first mobile platform team, building the tooling and the design system the product teams work on top of.",
      highlights: [
        'Built and maintained a shared iOS design system used across the feature teams.',
        'Owned iOS CI/CD — pipelines, release automation and developer tooling (Bitrise, AWS, Ruby, Python, Go, TypeScript).',
        "Delivered checkout and payments features that cut across several teams' boundaries.",
      ],
    },
    {
      title: 'iOS Software Developer / SRE',
      company: 'adidas',
      location: 'Zaragoza, Spain',
      start: '2020-02',
      end: '2021-09',
      summary:
        'Feature work on an app with more than two million daily active users, with a site reliability remit for its health.',
      highlights: [
        'Held the app above 99% crash-free users while shipping into it continuously.',
        'Led the checkout team technically: setting goals, tracking progress, and keeping business and engineering talking to each other.',
        'Migrated dependency management to a decentralised solution and halved build times (Swift, Jenkins, Bitrise, AWS).',
      ],
    },
    {
      title: 'iOS Junior Software Developer',
      company: 'adidas',
      location: 'Zaragoza, Spain',
      start: '2018-06',
      end: '2020-02',
      summary:
        'Owning features end to end across the app, and its first augmented reality work.',
      highlights: [
        'Led augmented reality development in the adidas app, on ARKit while it was still new.',
        'Refactored the checkout and the shopping bag — the two flows the whole app funnels into.',
      ],
    },
    {
      title: 'Mobile Trainee',
      company: 'adidas',
      location: 'Zaragoza, Spain',
      start: '2018-02',
      end: '2018-06',
      summary: 'Designing and building iOS screens and the business logic behind them.',
      highlights: [
        'Shipped the shopping bag and the wishlist (Swift, Realm).',
        'Helped take the app into new markets, China among them.',
      ],
    },
    {
      title: 'Mobile Intern — IT Young Talent Program',
      company: 'adidas',
      location: 'Zaragoza, Spain',
      start: '2017-05',
      end: '2018-02',
      summary: "Entry into adidas through the company's IT Young Talent Program.",
      highlights: [
        'Built iOS screens and middleware modules with the UX and backend teams (Swift, Objective-C).',
        'First exposure to a large production codebase and the release process around it.',
      ],
    },
    {
      title: 'Software Developer',
      company: 'Ingenia Sistemas Avanzados para el Transporte',
      location: 'Zaragoza, Spain',
      start: '2016-06',
      end: '2016-09',
      summary: 'Summer placement during the degree, working across the web and back-end stack.',
      highlights: ['C#, Java, HTML5/JavaScript and MySQL.'],
    },
  ],

  education: [
    {
      qualification: "Bachelor's degree, Computer Science — emphasis in computer graphics",
      institution: 'University of Zaragoza',
      start: '2011',
      end: '2017',
    },
    {
      qualification: 'Primary and secondary education',
      institution: 'Colegio San Gabriel',
      start: '1999',
      end: '2011',
    },
  ],

  skills: [
    { name: 'Platforms', items: ['iOS', 'macOS', 'Swift', 'Objective-C', 'SwiftUI', 'UIKit', 'ARKit'] },
    { name: 'Reliability', items: ['Site reliability engineering', 'CI/CD', 'Bitrise', 'Jenkins', 'AWS', 'Monitoring', 'Incident response', 'Performance profiling'] },
    { name: 'Also', items: ['Ruby', 'Python', 'Go', 'TypeScript', 'C++', 'C#', 'Java'] },
    { name: 'Graphics', items: ['Ray tracing', 'Photon mapping', 'OpenGL', 'Unity', 'Real-time rendering'] },
    { name: 'Practice', items: ['Modularisation', 'Design systems', 'Testing', 'Code review', 'Technical leadership'] },
  ],

  // Split so the literal address never appears in the shipped bundle.
  email: { user: 'rafa.marcen', domain: 'gmail.com' },

  links: [
    { label: 'GitHub', href: 'https://github.com/arafo', handle: 'arafo' },
    { label: 'LinkedIn', href: 'https://linkedin.com/in/rafamarcen', handle: 'rafamarcen' },
    { label: 'Blog', href: 'https://arbyswift.com/', handle: 'arbyswift.com' },
    { label: 'YouTube', href: 'https://www.youtube.com/user/rafazgz93', handle: 'rafazgz93' },
  ],

  pdfPath: 'rafa-marcen-cv.pdf',
};
