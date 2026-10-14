export interface Project {
  id: string;
  name: string;
  description: string;
  href: string;
  /** What `href` leads to. Most are repositories, so it defaults to "Source". */
  linkLabel?: string;
  tech: string[];
  /** A shipped product and the graphics work read strongest, so they sort first. */
  featured: boolean;
}

export const projects: Project[] = [
  {
    id: 'lap-times',
    name: 'Lap Times',
    description:
      'A native iOS motorsport timing and analytics app, designed and shipped solo: SwiftUI architecture, data handling, UI/UX and App Store delivery. Backed by a Swift/Vapor server that processes live Formula 1 SignalR data and streams updates to iOS via Server-Sent Events, instrumented with OpenTelemetry, with Free/Pro upgrade experiences.',
    href: 'https://apps.apple.com/app/lap-times/id6757886837',
    linkLabel: 'App Store',
    tech: ['Swift', 'SwiftUI', 'Vapor', 'SSE', 'OpenTelemetry'],
    featured: true,
  },
  {
    id: 'photon-mapping',
    name: 'Photon Mapping',
    description:
      'A functional photon mapper implementing the technique as described by Henrik Wann Jensen in his original papers. Handles global illumination, caustics and colour bleeding.',
    href: 'https://github.com/Arafo/PhotonMapping',
    tech: ['C++', 'Global illumination', 'Rendering'],
    featured: true,
  },
  {
    id: 'ray-tracer',
    name: 'Ray Tracer',
    description:
      'A ray tracer supporting Phong lighting, Monte Carlo indirect lighting, reflections, refractions, textures and 3D model loading.',
    href: 'https://github.com/Arafo/RayTracer',
    tech: ['C++', 'Monte Carlo', 'Rendering'],
    featured: true,
  },
  {
    id: 'syncopia',
    name: 'Syncopia',
    description:
      'A 3D racing game built in Unity, the final year project for a Computer Science degree at the University of Zaragoza.',
    href: 'http://arafo.github.io/Syncopia',
    tech: ['Unity', 'C#', '3D'],
    featured: false,
  },
  {
    id: 'card-flip',
    name: 'Card Flip',
    description: 'My first commercial game. Ongoing.',
    href: 'https://github.com/arafo/Card-Flip',
    tech: ['Games', 'Mobile'],
    featured: false,
  },
  {
    id: 'dynablaster',
    name: 'DynaBlaster',
    description:
      'A 2D and 3D clone of the Amiga classic Dyna Blaster, built with Java and OpenGL.',
    href: 'https://github.com/valarion/Videjuegos1415G5',
    tech: ['Java', 'OpenGL', 'Games'],
    featured: false,
  },
  {
    id: 'steam-idle',
    name: 'Steam Idle',
    description: 'An application that automates trading card drops on the Steam platform.',
    href: 'https://github.com/Arafo/Steam-Idle',
    tech: ['Automation', 'Desktop'],
    featured: false,
  },
];

/** Featured first, original order preserved within each group. */
export function sortedProjects(list: Project[] = projects): Project[] {
  return [...list].sort((a, b) => Number(b.featured) - Number(a.featured));
}
