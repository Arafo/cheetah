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
  headline: 'iOS Software Developer',
  location: 'Zaragoza, Spain',
  motto: 'Fail. Clean. Run.',

  bio: [
    'iOS developer and site reliability engineer at adidas, where I work on mobile applications used by millions of people.',
    'Computer Science graduate from the University of Zaragoza. I came to mobile through graphics — ray tracers, photon mappers and a 3D racing game — and that background still shapes how I think about performance and correctness.',
    'Outside of iOS I care about rendering, game development, and making things that are pleasant to use.',
  ],

  // Dates are pending: LinkedIn blocks automated reads (HTTP 999), so these are
  // ordered but undated. Adding a `start`/`end` here is all that is required —
  // the Résumé layout already reserves the line.
  roles: [
    {
      title: 'iOS Software Developer',
      company: 'adidas',
      location: 'Zaragoza, Spain',
      end: 'present',
      summary:
        'Building and maintaining iOS applications, with a parallel site reliability remit covering the health of mobile services.',
      highlights: [
        'Ship features across the adidas iOS app, from implementation through release.',
        'Site reliability work on mobile services: monitoring, incident response, and reducing recurring failure modes.',
        'Improve application performance and reliability, and the practices around both.',
      ],
    },
    {
      title: 'iOS Junior Software Developer',
      company: 'adidas',
      location: 'Zaragoza, Spain',
      summary:
        'Moved from supported work to owning features end to end, with a growing focus on code quality and review.',
      highlights: [
        'Delivered features independently across the iOS codebase.',
        'Established habits around testing and code review that carried into the senior role.',
      ],
    },
    {
      title: 'Mobile Trainee',
      company: 'adidas',
      location: 'Zaragoza, Spain',
      summary: 'Structured training across the mobile stack while contributing to production work.',
      highlights: [
        'Worked within the iOS codebase alongside the mobile team.',
        'Learned the release process and the operational side of shipping mobile software.',
      ],
    },
    {
      title: 'Mobile Intern — IT Young Talent Program',
      company: 'adidas',
      location: 'Zaragoza, Spain',
      summary: "Entry into adidas through the company's IT Young Talent Program.",
      highlights: [
        'Introduction to iOS development in a large production codebase.',
        'First exposure to working in a fast-moving product team.',
      ],
    },
  ],

  education: [
    {
      qualification: "Bachelor's degree, Computer Science",
      institution: 'University of Zaragoza',
    },
    {
      qualification: 'Primary and secondary education',
      institution: 'Colegio San Gabriel',
    },
  ],

  skills: [
    { name: 'Platforms', items: ['iOS', 'macOS', 'Swift', 'Objective-C', 'SwiftUI', 'UIKit'] },
    { name: 'Reliability', items: ['Site reliability engineering', 'Monitoring', 'Incident response', 'Performance profiling'] },
    { name: 'Graphics', items: ['Ray tracing', 'Photon mapping', 'OpenGL', 'Unity', 'Real-time rendering'] },
    { name: 'Practice', items: ['Testing', 'Code review', 'Continuous integration', 'Technical documentation'] },
  ],

  // Split so the literal address never appears in the shipped bundle.
  email: { user: 'rafa.marcen', domain: 'gmail.com' },

  links: [
    { label: 'GitHub', href: 'https://github.com/arafo', handle: 'arafo' },
    { label: 'LinkedIn', href: 'https://linkedin.com/in/rafamarcen', handle: 'rafamarcen' },
    { label: 'YouTube', href: 'https://www.youtube.com/user/rafazgz93', handle: 'rafazgz93' },
  ],

  pdfPath: 'rafa-marcen-cv.pdf',
};
