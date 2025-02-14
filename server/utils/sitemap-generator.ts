import { SitemapStream, streamToPromise } from 'sitemap';
import { createGzip } from 'zlib';
import type { Character } from '@shared/schema';

interface Route {
  url: string;
  priority: number;
  changefreq: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
  lastmod?: Date;
}

export class SitemapGenerator {
  private baseUrl: string;
  private routes: Route[];

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
    this.routes = [
      { 
        url: '/', 
        priority: 1.0, 
        changefreq: 'daily',
        lastmod: new Date()
      },
      { 
        url: '/characters', 
        priority: 0.9, 
        changefreq: 'hourly',
        lastmod: new Date()
      },
      { 
        url: '/chat', 
        priority: 0.8, 
        changefreq: 'always',
        lastmod: new Date()
      },
      { 
        url: '/about', 
        priority: 0.5, 
        changefreq: 'monthly',
        lastmod: new Date()
      },
      { 
        url: '/auth', 
        priority: 0.3, 
        changefreq: 'monthly',
        lastmod: new Date()
      },
    ];
  }

  addCharacterRoutes(characters: Character[]) {
    const characterRoutes = characters.map(character => ({
      url: `/characters/${encodeURIComponent(character.characterName.toLowerCase())}`,
      priority: 0.8,
      changefreq: 'daily' as const,
      lastmod: character.createdAt,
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
        lastmod: route.lastmod?.toISOString(),
      });
    });

    smStream.end();
    const data = await streamToPromise(pipeline);
    return data;
  }
}