import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { PostStatus } from '@blog/shared';
import { Observable } from 'rxjs';
import { PostSummary } from './post-summary';

const URL = '/api/my/posts';

@Injectable({
  providedIn: 'root',
})
export class PostsApi {
  private readonly http = inject(HttpClient);

  list(status: PostStatus | null): Observable<PostSummary[]> {
    return this.http.get<PostSummary[]>(URL, { params: status ? { status } : {} });
  }

  create(title: string): Observable<PostSummary> {
    return this.http.post<PostSummary>(URL, { title });
  }

  publish(id: string, version: number): Observable<PostSummary> {
    return this.http.post<PostSummary>(`${URL}/${id}/publish`, { version });
  }

  unpublish(id: string): Observable<PostSummary> {
    return this.http.post<PostSummary>(`${URL}/${id}/unpublish`, {});
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${URL}/${id}`);
  }
}
