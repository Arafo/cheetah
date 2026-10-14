import type { EmailParts } from './format';

export interface Role {
  title: string;
  company: string;
  location?: string;
  /** "YYYY-MM". Omitted where the date is not yet known - see the spec's open items. */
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

export interface Talk {
  title: string;
  venue: string;
  year: string;
  summary: string;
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
  talks: Talk[];
  awards: string[];
  email: EmailParts;
  links: ContactLink[];
  pdfPath: string;
}

export const cv: CV = {
  name: 'Rafael Marcén',
  shortName: 'Rafa Marcén',
  headline: 'Senior iOS / Mobile Platform Engineer',
  location: 'Zaragoza, Spain',
  motto: 'Fail. Clean. Run.',

  bio: [
    'Senior iOS / Mobile Platform Engineer with 9+ years of experience shipping iOS products and building reusable foundations for other developers. iOS technical lead at adidas, focused on Swift architecture, SDK integrations, developer experience and reliable delivery. Strong Swift/SwiftUI background, end-to-end technical ownership and an independently shipped App Store app.',
    'Computer Science graduate from the University of Zaragoza. I came to mobile through graphics (ray tracers, photon mappers, a 3D racing game), and that background still shapes how I think about performance and correctness.',
    'Outside of iOS I care about rendering, augmented reality, game development, and making things that are pleasant to use. I write about Swift at arbyswift.com.',
  ],

  // Content follows the printed CV of Oct 2026, which folds the intern, trainee
  // and junior years into one entry. The dates are the ones the LinkedIn export
  // gave the earlier version of this file; the two agree.
  roles: [
    {
      title: 'Senior iOS Software Engineer',
      company: 'adidas',
      location: 'Zaragoza, Spain',
      start: '2024-01',
      end: 'present',
      summary:
        'Lead iOS architecture and platform initiatives for the adidas app, enabling teams to deliver reliable product features and shared capabilities.',
      highlights: [
        'Design reusable Swift modules and dependency boundaries; led modularization of large shared components to improve API isolation, testability and maintainability.',
        'Own security, analytics and personalization SDK integrations (Keymaker, Tealium, Monetate), including integration decisions, troubleshooting and long-term reliability.',
        'Led the migration from XcodeGen to Tuist, improving dependency management, build caching and developer workflows for faster, more repeatable releases.',
        'Technologies: Swift, SwiftUI, UIKit, SPM, Tuist, Bazel, Ruby, Python, Bitrise, AWS.',
      ],
    },
    {
      title: 'iOS Software Engineer',
      company: 'adidas',
      location: 'Zaragoza, Spain',
      start: '2021-09',
      end: '2024-01',
      summary:
        'Led the creation of the first mobile platform team at adidas, focusing on developer experience, shared foundations and a scalable design system.',
      highlights: [
        'Collaborated across product, platform, checkout and payments teams to deliver features and reusable components used across the app.',
        'Technologies: Swift, Jenkins, AWS, Ruby, Python, Bitrise, TypeScript, Go.',
      ],
    },
    {
      title: 'iOS Software Developer / SRE',
      company: 'adidas',
      location: 'Zaragoza, Spain',
      start: '2020-02',
      end: '2021-09',
      summary:
        'Worked across product development, reliability and developer infrastructure for the adidas iOS ecosystem.',
      highlights: [
        'Migrated dependency management from CocoaPods to Carthage, cutting build times in half.',
        'Migrated the iOS CI/CD ecosystem from Jenkins to Bitrise, improving reliability and maintainability of the delivery pipeline.',
        'Technologies: Swift, Ruby, Python, Carthage, CocoaPods, Jenkins, Bitrise.',
      ],
    },
    {
      title: 'Earlier iOS Roles',
      company: 'adidas',
      location: 'Zaragoza, Spain',
      start: '2017-05',
      end: '2020-02',
      summary:
        'Progressed through Intern, Trainee and Junior Software Developer roles, building product features and shared components in Swift and Objective-C.',
      highlights: [
        'Led Augmented Reality development with ARKit and SceneKit and refactored checkout and shopping-bag components to improve performance and user experience.',
        'Contributed to international expansion, including China, and features such as wishlist and shopping bag.',
      ],
    },
    {
      title: 'Software Developer',
      company: 'Ingenia',
      location: 'Zaragoza, Spain',
      start: '2016-06',
      end: '2016-09',
      summary: 'Summer placement during the degree, working across the web and back-end stack.',
      highlights: ['Technologies: C#, HTML5/JS, MySQL, Java.'],
    },
  ],

  education: [
    {
      qualification: 'B.S. in Computer Science, emphasis in Computer Graphics',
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
    { name: 'Platforms', items: ['iOS', 'macOS', 'Swift', 'Objective-C', 'SwiftUI', 'UIKit', 'ARKit', 'SceneKit'] },
    { name: 'Build', items: ['SPM', 'Tuist', 'Bazel', 'XcodeGen', 'Carthage', 'CocoaPods'] },
    { name: 'Reliability', items: ['Site reliability engineering', 'CI/CD', 'Bitrise', 'Jenkins', 'AWS', 'Monitoring', 'Incident response', 'Performance profiling'] },
    { name: 'Server', items: ['Vapor', 'Server-Sent Events', 'OpenTelemetry'] },
    { name: 'Also', items: ['Ruby', 'Python', 'Go', 'TypeScript', 'C++', 'C#', 'Java'] },
    { name: 'Graphics', items: ['Ray tracing', 'Photon mapping', 'OpenGL', 'Unity', 'Real-time rendering'] },
    { name: 'Practice', items: ['Modularisation', 'Design systems', 'Testing', 'Code review', 'Technical leadership'] },
  ],

  talks: [
    {
      title: 'Managing our Large iOS App',
      venue: 'CocoaHeads',
      year: '2024',
      summary:
        'Co-presented the architecture and build-system challenges of maintaining a large-scale iOS application and the work done to reduce build times and infrastructure costs.',
    },
  ],

  awards: [
    'uCode 2017 (Winner)',
    'uCode 2018 (Mentor & jury member)',
    'adidas Hackathon 2018 (Mentor)',
    'TalenTIC 2018 (Panelist)',
    'adidas DevOps Cup 2019 (Winner)',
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
