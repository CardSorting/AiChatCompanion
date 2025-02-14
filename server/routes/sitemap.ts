import { Router } from 'express';
import { SitemapGenerator } from '../utils/sitemap-generator';
import { storage } from '../storage';

const router = Router();
const siteUrl = process.env.VITE_SITE_URL || 'https://aicharacterchat.com';
const sitemapGenerator = new SitemapGenerator(siteUrl);

// Cache the sitemap for 1 hour
let sitemapCache: { data: Buffer; timestamp: number } | null = null;
const CACHE_DURATION = 60 * 60 * 1000; // 1 hour

router.get('/sitemap.xml', async (req, res) => {
  try {
    // Check cache
    if (sitemapCache && Date.now() - sitemapCache.timestamp < CACHE_DURATION) {
      res.header('Content-Type', 'application/xml');
      res.header('Content-Encoding', 'gzip');
      res.header('Cache-Control', 'public, max-age=3600');
      return res.send(sitemapCache.data);
    }

    // Get all characters to include in sitemap
    const characters = await storage.getCharacters();
    sitemapGenerator.addCharacterRoutes(characters);

    // Generate new sitemap
    const sitemap = await sitemapGenerator.generateSitemap();

    // Update cache
    sitemapCache = {
      data: sitemap,
      timestamp: Date.now(),
    };

    res.header('Content-Type', 'application/xml');
    res.header('Content-Encoding', 'gzip');
    res.header('Cache-Control', 'public, max-age=3600');
    res.send(sitemap);
  } catch (error) {
    console.error('Error generating sitemap:', error);
    res.status(500).send('Error generating sitemap');
  }
});

export default router;