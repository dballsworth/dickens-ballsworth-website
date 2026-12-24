export type Performance = {
  title: string;
  caption: string;
  poster: string;
  id: string;
} & (
  | { provider: 'youtube' }
  | { provider: 'vimeo'; hash?: string }
);

export function videoSource(video: Performance) {
  if (video.provider === 'youtube') {
    return {
      player: `https://www.youtube-nocookie.com/embed/${video.id}`,
      link: `https://www.youtube.com/watch?v=${video.id}`,
      label: 'YouTube',
    };
  }

  // Unlisted videos use a path segment on Vimeo and an h parameter in the player.
  return {
    player: `https://player.vimeo.com/video/${video.id}` + (video.hash ? `?h=${video.hash}` : ''),
    link: `https://vimeo.com/${video.id}` + (video.hash ? `/${video.hash}` : ''),
    label: 'Vimeo',
  };
}

const fullPorchfest: Performance = {
  provider: 'youtube',
  id: 'uQBSBafAaeQ',
  title: 'Media Porchfest 2026',
  caption: 'Media, Pennsylvania',
  poster: '/images/hero-main.jpg',
};

export const porchfestHighlight = {
  provider: 'vimeo',
  id: '1257601916',
  title: fullPorchfest.title,
  caption: '“Digging in the Dirt”',
  poster: fullPorchfest.poster,
  duration: 'PT34S',
  uploadDate: '2026-12-23T09:05:31-05:00',
} as const;

export const shout = {
  provider: 'vimeo',
  id: '1257601886',
  title: '“Shout” live',
  caption: 'From the drum kit to the dance floor',
  poster: '/videos/shout-live.jpg',
  duration: 'PT23S',
  uploadDate: '2026-12-23T09:05:22-05:00',
} as const;

export const underPressure = {
  provider: 'vimeo',
  id: '1257682576',
  title: 'Under Pressure',
  caption: 'Delaware State Parks Summer Concert Series at Killens Pond State Park',
  poster: '/videos/under-pressure.jpg',
  duration: 'PT12S',
  uploadDate: '2026-12-23T15:20:27-05:00',
} as const;

export const firework = {
  provider: 'vimeo',
  id: '1257682575',
  title: 'Firework',
  caption: 'Live at a backyard birthday party with fireworks overhead',
  poster: '/videos/firework-balanced.jpg',
  duration: 'PT23S',
  uploadDate: '2026-12-23T15:20:27-05:00',
} as const;

export const prince: Performance = {
  provider: 'vimeo',
  id: '906416612',
  hash: 'aaec3d8f5c',
  title: 'His Royal Purpleness',
  caption: 'Prince tribute for the Grand Opera House livestream fundraiser in Wilmington, Delaware',
  poster: '/images/gallery/gallery-040.jpg',
};

export const performances = [fullPorchfest, prince];
