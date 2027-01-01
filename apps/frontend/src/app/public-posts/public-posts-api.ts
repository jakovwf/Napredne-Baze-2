import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  PublicPost,
  PublicPostCard,
  PublicPostsPage,
  ReactionState,
  SearchResult,
  TagCount,
} from './public-post';

export const SEARCH_PAGE_SIZE = 10;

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

  search(q: string, page: number): Observable<SearchResult> {
    return this.http.get<SearchResult>('/api/search', {
      params: { q, page, limit: SEARCH_PAGE_SIZE },
    });
  }

  related(slug: string): Observable<PublicPostCard[]> {
    return this.http.get<PublicPostCard[]>(`/api/posts/${encodeURIComponent(slug)}/related`);
  }

  react(slug: string, emoji: string, add: boolean): Observable<ReactionState> {
    const url = `/api/posts/${encodeURIComponent(slug)}/reactions/${encodeURIComponent(emoji)}`;
    return add ? this.http.put<ReactionState>(url, null) : this.http.delete<ReactionState>(url);
  }

  tags(): Observable<TagCount[]> {
    return this.http.get<TagCount[]>('/api/tags');
  }
}
