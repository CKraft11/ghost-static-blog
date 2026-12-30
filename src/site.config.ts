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
  postsPerPage: 10,
} as const;
