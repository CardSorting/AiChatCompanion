import { Helmet } from "react-helmet";

interface BreadcrumbItem {
  name: string;
  item: string;
}

interface PageSEOProps {
  title: string;
  description: string;
  image?: string;
  type?: 'website' | 'article' | 'profile' | 'character';
  schema?: Record<string, any>;
  canonicalPath?: string;
  keywords?: string[];
  author?: string;
  publishedTime?: string;
  modifiedTime?: string;
  breadcrumbs?: BreadcrumbItem[];
  noindex?: boolean;
  nofollow?: boolean;
}

export function PageSEO({
  title,
  description,
  image = "/generated-icon.png",
  type = "website",
  schema,
  canonicalPath,
  keywords,
  author,
  publishedTime,
  modifiedTime,
  breadcrumbs,
  noindex = false,
  nofollow = false,
}: PageSEOProps) {
  const siteUrl = import.meta.env.VITE_SITE_URL || window.location.origin;
  const fullUrl = `${siteUrl}${canonicalPath || window.location.pathname}`;

  // Generate breadcrumb schema if provided
  const breadcrumbSchema = breadcrumbs && {
    "@type": "BreadcrumbList",
    "itemListElement": breadcrumbs.map((item, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "name": item.name,
      "item": `${siteUrl}${item.item}`
    }))
  };

  // Generate default WebSite schema
  const websiteSchema = {
    "@type": "WebSite",
    "name": "AI Character Chat",
    "description": "Experience dynamic conversations with AI characters",
    "url": siteUrl,
    "potentialAction": {
      "@type": "SearchAction",
      "target": `${siteUrl}/search?q={search_term_string}`,
      "query-input": "required name=search_term_string"
    }
  };

  // Combine schemas
  const combinedSchema = {
    "@context": "https://schema.org",
    "@graph": [
      websiteSchema,
      breadcrumbSchema,
      schema
    ].filter(Boolean)
  };

  return (
    <Helmet>
      {/* Basic Meta Tags */}
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={fullUrl} />
      {keywords && <meta name="keywords" content={keywords.join(", ")} />}
      {author && <meta name="author" content={author} />}

      {/* Robots Meta */}
      <meta 
        name="robots" 
        content={`${noindex ? 'noindex' : 'index'}, ${nofollow ? 'nofollow' : 'follow'}`} 
      />

      {/* Open Graph */}
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content={type} />
      <meta property="og:url" content={fullUrl} />
      <meta property="og:image" content={`${siteUrl}${image}`} />
      {publishedTime && <meta property="article:published_time" content={publishedTime} />}
      {modifiedTime && <meta property="article:modified_time" content={modifiedTime} />}
      {author && <meta property="article:author" content={author} />}

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={`${siteUrl}${image}`} />

      {/* Additional SEO Meta Tags */}
      <meta name="format-detection" content="telephone=no" />
      <meta name="theme-color" content="#000000" />
      <meta name="mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-status-bar-style" content="black" />

      {/* Schema.org JSON-LD */}
      <script type="application/ld+json">
        {JSON.stringify(combinedSchema)}
      </script>
    </Helmet>
  );
}

// Schema generator helpers
export const generateCharacterSchema = (character: {
  name: string;
  description: string;
  image?: string;
  dateCreated?: string;
}) => ({
  "@type": "Character",
  "name": character.name,
  "description": character.description,
  "image": character.image,
  "dateCreated": character.dateCreated
});

export const generateArticleSchema = (article: {
  headline: string;
  description: string;
  author: string;
  publishedTime: string;
  modifiedTime?: string;
  image?: string;
}) => ({
  "@type": "Article",
  "headline": article.headline,
  "description": article.description,
  "author": {
    "@type": "Person",
    "name": article.author
  },
  "datePublished": article.publishedTime,
  "dateModified": article.modifiedTime || article.publishedTime,
  "image": article.image
});