// Site-wide settings that Ghost doesn't store.
// Everything else (title, description, logo, navigation, accent color, posts, pages,
// work experience) is edited in Ghost admin.

export const SITE = {
  url: 'https://cadenkraft.com',
  author: 'Caden Kraft',
  googleAnalyticsId: 'G-3Z51SVJ5W4',
  social: [
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/cadenkraft', icon: 'linkedin' },
    { label: 'GitHub', href: 'https://github.com/CKraft11', icon: 'github' },
    { label: 'Twitter', href: 'https://twitter.com/CKraft_11', icon: 'twitter' },
  ],
  postsPerPage: 100,
} as const;

// GitHub discussion (CKraft11/ghost-blog) holding each post's comments, by post slug.
// giscus normally finds it by searching GitHub, and starts a new empty one whenever that
// search comes back blank, which hides the old comments. A number here can't drift.
// Posts not listed still use the search; add them once their discussion exists.
export const DISCUSSIONS: Record<string, number> = {
  'solar-car-hv-bus-bar-distribution': 1,
  'the-ntpixie-a-wifi-connected-nixie-tube-clock': 2,
  'designing-a-coreless-axial-flux-motor-part-1': 3,
  'solar-car-gps-tracker': 4,
  'creating-a-3d-printed-brushless-motor': 5,
  'designing-solar-car-steering-wheel': 6,
  'creating-a-ghost-blog-with-free-webhosting': 7,
  'creating-a-single-part-tool-less': 8,
  'scara-robotic-arm': 10,
  'ironless-cycloidal-planetary-actuator': 11,
  '3d-printed-dual-cycloidal-actuator': 12, // 9 is an older, empty duplicate
};

// One pastel per topic (Ghost tag slug). A project takes the color of its most specific topic.
// Text on these is always dark, so keep them light. New topics take a spare one.
export const TOPIC_COLORS: Record<string, string> = {
  motors: '#f9c9bf',
  build: '#f8e5a4',
  coding: '#c0d7f8',
  'solar-car': '#c3e6c9',
  robotics: '#dccdf5',
  '3dprinting': '#b9e6e8',
  tutorial: '#f8cce0',
};
export const SPARE_COLORS = ['#fad6b1', '#dfe9ae', '#d9dde3'];
