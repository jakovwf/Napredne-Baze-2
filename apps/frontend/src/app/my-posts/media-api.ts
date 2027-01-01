import { HttpClient, HttpEvent } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class MediaApi {
  private readonly http = inject(HttpClient);

  upload(file: File): Observable<HttpEvent<{ id: string }>> {
    const body = new FormData();
    body.append('file', file);
    return this.http.post<{ id: string }>('/api/my/media', body, {
      observe: 'events',
      reportProgress: true,
    });
  }
}
