import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { PublicPost, PublicPostsPage, TagCount } from './public-post';

@Injectable({
  providedIn: 'root',
})
export class PublicPostsApi {
  private readonly http = inject(HttpClient);

  list(tag: string | null, before: string | null): Observable<PublicPostsPage> {
    return this.http.get<PublicPostsPage>('/api/posts', {
      params: { ...(tag && { tag }), ...(before && { before }) },
    });
  }

  get(slug: string): Observable<PublicPost> {
    return this.http.get<PublicPost>(`/api/posts/${encodeURIComponent(slug)}`);
  }

  tags(): Observable<TagCount[]> {
    return this.http.get<TagCount[]>('/api/tags');
  }
}
