import { SitemapStream, streamToPromise } from 'sitemap';
import { createGzip } from 'zlib';
import type { Character } from '@shared/schema';

interface Route {
  url: string;
  priority: number;
  changefreq: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
}

export class SitemapGenerator {
  private baseUrl: string;
  private routes: Route[];

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
    this.routes = [
      { url: '/', priority: 1.0, changefreq: 'daily' },
      { url: '/characters', priority: 0.9, changefreq: 'hourly' },
      { url: '/chat', priority: 0.8, changefreq: 'always' },
      { url: '/about', priority: 0.5, changefreq: 'monthly' },
      { url: '/auth', priority: 0.3, changefreq: 'monthly' },
    ];
  }

  addCharacterRoutes(characters: Character[]) {
    const characterRoutes = characters.map(character => ({
      url: `/characters/${character.id}`,
      priority: 0.8,
      changefreq: 'daily' as const,
    }));
    this.routes.push(...characterRoutes);
  }

  async generateSitemap() {
    const smStream = new SitemapStream({ hostname: this.baseUrl });
    const pipeline = smStream.pipe(createGzip());

    this.routes.forEach(route => {
      smStream.write({
        url: route.url,
        changefreq: route.changefreq,
        priority: route.priority,
      });
    });

    smStream.end();
    const data = await streamToPromise(pipeline);
    return data;
  }
}
