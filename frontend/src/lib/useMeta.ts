import { useEffect } from 'react';

export const SITE_URL = 'https://hamazalo-enterprise-okujfk779-francis-f200.vercel.app';
export const SITE_NAME = 'Hamazalo Enterprise';

interface BreadcrumbItem {
  name: string;
  /** path relative to root, e.g. "/features" */
  path: string;
}

interface MetaOptions {
  title: string;
  description: string;
  /** canonical path, e.g. "/" or "/features" — defaults to "/" */
  path?: string;
  /** OG image URL — defaults to og-image.png */
  image?: string;
  /**
   * Set true on private/app pages so they are excluded from search engines.
   * Adds <meta name="robots" content="noindex, nofollow">.
   */
  noIndex?: boolean;
  /**
   * Optional breadcrumb trail for JSON-LD BreadcrumbList schema.
   * The site root is prepended automatically — just pass the trail after it.
   * e.g. [{ name: 'Features', path: '/#features' }]
   */
  breadcrumbs?: BreadcrumbItem[];
}

function setMeta(selector: string, attr: string, value: string) {
  let el = document.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    // Parse selector like meta[name="description"] → set name="description"
    const match = selector.match(/\[([a-z:]+)="([^"]+)"\]/);
    if (match) el.setAttribute(match[1], match[2]);
    document.head.appendChild(el);
  }
  el.setAttribute(attr, value);
}

function setLink(rel: string, href: string) {
  let el = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.rel = rel;
    document.head.appendChild(el);
  }
  el.href = href;
}

function setJsonLd(id: string, data: object) {
  let el = document.querySelector<HTMLScriptElement>(`script[type="application/ld+json"][data-id="${id}"]`);
  if (!el) {
    el = document.createElement('script');
    el.type = 'application/ld+json';
    el.setAttribute('data-id', id);
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(data);
}

function removeJsonLd(id: string) {
  document.querySelector(`script[type="application/ld+json"][data-id="${id}"]`)?.remove();
}

/**
 * Sets <title>, meta description, robots, canonical, Open Graph, Twitter Card,
 * and optional BreadcrumbList JSON-LD on every page that calls it.
 * No external dependency — works with plain React.
 */
export function useMeta({
  title,
  description,
  path = '/',
  image,
  noIndex = false,
  breadcrumbs,
}: MetaOptions) {
  useEffect(() => {
    const fullTitle = `${title} | ${SITE_NAME}`;
    const canonical = `${SITE_URL}${path}`;
    const ogImage = image ?? `${SITE_URL}/og-image.png`;

    // <title>
    document.title = fullTitle;

    // Robots
    setMeta('meta[name="robots"]', 'content', noIndex ? 'noindex, nofollow' : 'index, follow');

    // Standard meta
    setMeta('meta[name="description"]', 'content', description);

    // Canonical
    setLink('canonical', canonical);

    // Open Graph
    setMeta('meta[property="og:title"]', 'content', fullTitle);
    setMeta('meta[property="og:description"]', 'content', description);
    setMeta('meta[property="og:url"]', 'content', canonical);
    setMeta('meta[property="og:type"]', 'content', 'website');
    setMeta('meta[property="og:image"]', 'content', ogImage);
    setMeta('meta[property="og:site_name"]', 'content', SITE_NAME);

    // Twitter Card
    setMeta('meta[name="twitter:card"]', 'content', 'summary_large_image');
    setMeta('meta[name="twitter:title"]', 'content', fullTitle);
    setMeta('meta[name="twitter:description"]', 'content', description);
    setMeta('meta[name="twitter:image"]', 'content', ogImage);

    // BreadcrumbList JSON-LD
    if (breadcrumbs && breadcrumbs.length > 0) {
      const items = [
        { name: SITE_NAME, path: '/' },
        ...breadcrumbs,
      ].map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        item: `${SITE_URL}${item.path}`,
      }));

      setJsonLd('breadcrumb', {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: items,
      });
    } else {
      removeJsonLd('breadcrumb');
    }
  }, [title, description, path, image, noIndex, breadcrumbs]);
}
