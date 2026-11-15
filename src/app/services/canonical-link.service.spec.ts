import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { CanonicalLinkService, SITE_URL } from './canonical-link.service';

@Component({ template: '' })
class EmptyPageComponent {}

describe('CanonicalLinkService', () => {
  const canonicalHref = () => document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', component: EmptyPageComponent },
          { path: 'demos/cv-generator', component: EmptyPageComponent },
          { path: '**', redirectTo: '' },
        ]),
      ],
    });
    TestBed.inject(CanonicalLinkService);
  });

  afterEach(() => {
    document.head.querySelector('link[rel="canonical"]')?.remove();
  });

  it('points the home page at the site root', async () => {
    await TestBed.inject(Router).navigateByUrl('/');
    expect(canonicalHref()).toBe(`${SITE_URL}/`);
  });

  it('drops the query string and the fragment', async () => {
    await TestBed.inject(Router).navigateByUrl('/demos/cv-generator?lang=en#top');
    expect(canonicalHref()).toBe(`${SITE_URL}/demos/cv-generator`);
  });

  it('uses the redirect target for unknown paths and keeps a single link', async () => {
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/demos/cv-generator');
    await router.navigateByUrl('/no-such-page');
    expect(canonicalHref()).toBe(`${SITE_URL}/`);
    expect(document.head.querySelectorAll('link[rel="canonical"]').length).toBe(1);
  });
});
