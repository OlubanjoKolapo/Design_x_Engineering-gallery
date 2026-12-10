// @ts-check
// Better Agents: the single list of entries. The build reads this file and generates everything under agents/.
// To add an entry, see better-agents/ADDING.md.

/**
 * @typedef {'skill' | 'ui-library'} Kind
 * @typedef {'live' | 'soon'} Status
 * @typedef {{ type: 'live' } | { type: 'video', src: string, poster: string } | { type: 'poster', src: string } | { type: 'art', art: string }} Preview
 * @typedef {{
 *   id: string,                 // folder name in better-agents/ and URL segment in agents/
 *   name: string,
 *   kind: Kind,
 *   status: Status,
 *   tagline: string,
 *   description: string,
 *   preview: Preview,           // 'live' = built-in live demo (Life), 'art' = a CSS art poster by name
 *   icon: string,               // inline SVG (24x24, stroke = currentColor)
 *   href: string | null,        // relative to agents/, null for 'soon'
 *   accent: string,             // card spotlight + glow colour
 *   isNew?: boolean,
 *   manifestPath?: string,      // composable entries: relative to better-agents/<id>/. Gives the configurator.
 *   file?: string,              // single-file entries: relative to better-agents/<id>/ (default <ID>.md)
 *   params?: Record<string, string>, // URL param key per manifest group (share links)
 * }} Entry
 */

export const settings = {
  section_name: 'Better Agents',
  section_subtitle: 'Skills & UI libraries for coding agents',
  section_slug: 'agents',           // relative to the site root, so it works on any host or sub-path
  nav_label: 'Agents',
  author_byline: 'Design Engineer',
  author_href: 'https://kolapoe.vercel.app',
  entries_dir: 'better-agents',
  show_coming_soon: true,
  // Absolute origin + path of the deployed site, e.g. 'https://example.com/'. Needed for canonical and og:url.
  // Leave empty until the gallery has a domain: those tags are then omitted.
  site_url: '',
};

/** @type {Entry[]} */
export const entries = [
  {
    id: 'life',
    name: 'Life',
    kind: 'ui-library',
    status: 'live',
    tagline: 'Motion and micro-interactions that make static apps feel alive.',
    description: 'A composable brief for coding agents. Pick a motion feel, a surface, glow, hover and the component packs you need, and get one LIFE.md your agent can follow end to end.',
    preview: { type: 'live' },
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h3.5l2-5 4 10 2.5-6 1.5 1H21"/></svg>',
    href: 'life/',
    accent: '#ff6a4d',
    isNew: true,
    manifestPath: 'manifest.json',
    params: { platform: 'p', feel: 'f', surface: 's', glow: 'g', interaction: 'i', extras: 'x', packs: 'k' },
  },
  {
    id: 'world-class',
    name: 'World Class',
    kind: 'skill',
    status: 'soon',
    tagline: 'Turns any static website into a world-class design site.',
    description: 'A skill that takes a plain marketing site and gives it the type, rhythm, art direction and motion of a studio-built one.',
    preview: { type: 'art', art: 'editorial' },
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/></svg>',
    href: null,
    accent: '#8b7bff',
  },
  {
    id: 'webgl',
    name: 'WebGL',
    kind: 'skill',
    status: 'soon',
    tagline: 'Adds WebGL animation to any site.',
    description: 'A skill that adds shader backgrounds, image distortion and 3D moments to an existing site, with fallbacks and a performance budget.',
    preview: { type: 'art', art: 'mesh' },
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.8 20 7.4v9.2l-8 4.6-8-4.6V7.4z"/><path d="M12 21.2V12m0 0 8-4.6M12 12 4 7.4"/></svg>',
    href: null,
    accent: '#2fb5a3',
  },
];

/** @type {Record<Kind, { label: string, plural: string }>} */
export const kinds = {
  skill: { label: 'Skill', plural: 'Skills' },
  'ui-library': { label: 'UI library', plural: 'UI Libraries' },
};
