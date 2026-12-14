import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from '../config/api';

export type ConsentCategory = 'marketing' | 'cookies' | 'analytics' | 'third_party';

export interface ConsentRecord {
  _id: string;
  subjectEmail: string;
  category: ConsentCategory;
  granted: boolean;
  recordedAt: string;
}

export type ConsentSummary = Record<ConsentCategory, { granted: number; withdrawn: number }>;

export interface SaveConsent {
  subjectEmail: string;
  category: ConsentCategory;
  granted: boolean;
}

@Injectable({ providedIn: 'root' })
export class ConsentService {
  private http = inject(HttpClient);

  getConsents(category?: string, granted?: string): Observable<ConsentRecord[]> {
    let params = new HttpParams();
    if (category) params = params.set('category', category);
    if (granted) params = params.set('granted', granted);
    return this.http.get<ConsentRecord[]>(`${API_URL}/consents`, { params });
  }

  getSummary(): Observable<ConsentSummary> {
    return this.http.get<ConsentSummary>(`${API_URL}/consents/summary`);
  }

  saveConsent(body: SaveConsent): Observable<ConsentRecord> {
    return this.http.post<ConsentRecord>(`${API_URL}/consents`, body);
  }
}