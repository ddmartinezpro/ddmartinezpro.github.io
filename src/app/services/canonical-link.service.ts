import { DOCUMENT, Injectable, inject } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';

/** Public origin of the site. Canonical links always point here, whichever host served the page. */
export const SITE_URL = 'https://razamy-s-portfolio.ddmartinezpro.workers.dev';

/**
 * Keeps `<link rel="canonical">` in sync with the current route. Every route is served by the same index.html, so a
 * static canonical would mark the demos as duplicates of the home page. Query strings (`?lang=en`) and fragments
 * (`#projects`) are left out, so those variants count as the same page.
 */
@Injectable({
  providedIn: 'root',
})
export class CanonicalLinkService {
  private readonly document = inject(DOCUMENT);

  constructor() {
    inject(Router).events.subscribe((event) => {
      if (event instanceof NavigationEnd) {
        this.setCanonical(event.urlAfterRedirects);
      }
    });
  }

  private setCanonical(url: string): void {
    const path = url.split(/[?#]/)[0] || '/';
    let link = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.document.createElement('link');
      link.rel = 'canonical';
      this.document.head.appendChild(link);
    }
    link.href = `${SITE_URL}${path}`;
  }
}
