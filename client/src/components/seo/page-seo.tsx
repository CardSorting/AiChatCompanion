import { Helmet } from "react-helmet";

interface PageSEOProps {
  title: string;
  description: string;
  image?: string;
  type?: 'website' | 'article' | 'profile';
  schema?: Record<string, any>;
  canonicalPath?: string;
}

export function PageSEO({
  title,
  description,
  image = "/generated-icon.png",
  type = "website",
  schema,
  canonicalPath,
}: PageSEOProps) {
  const siteUrl = import.meta.env.VITE_SITE_URL || window.location.origin;
  const fullUrl = `${siteUrl}${canonicalPath || window.location.pathname}`;
  
  return (
    <Helmet>
      {/* Basic Meta Tags */}
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={fullUrl} />

      {/* Open Graph */}
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content={type} />
      <meta property="og:url" content={fullUrl} />
      <meta property="og:image" content={`${siteUrl}${image}`} />

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={`${siteUrl}${image}`} />

      {/* Schema.org JSON-LD */}
      {schema && (
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            ...schema,
          })}
        </script>
      )}
    </Helmet>
  );
}
