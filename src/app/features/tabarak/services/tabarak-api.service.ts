import { HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { type Observable } from 'rxjs';
import type { PaginatedListPayload } from '../../../core/models/api.types';
import type { TabarakListFilter, TabarakReport, TabarakRequestBody, TabarakRow } from '../../../core/models/tabarak.model';
import { ApiClientService } from '../../../core/services/api-client.service';

@Injectable({ providedIn: 'root' })
export class TabarakApiService {
  private readonly api = inject(ApiClientService);

  private filterParams(filter: TabarakListFilter, params = new HttpParams()): HttpParams {
    if (filter.q?.trim()) params = params.set('q', filter.q.trim());
    if (filter.origin) params = params.set('origin', filter.origin);
    if (filter.timeSlot) params = params.set('timeSlot', filter.timeSlot);
    if (filter.from) params = params.set('from', filter.from);
    if (filter.to) params = params.set('to', filter.to);
    return params;
  }

  list(filter: TabarakListFilter, page = 1, limit = 20): Observable<PaginatedListPayload<TabarakRow>> {
    const params = this.filterParams(filter, new HttpParams().set('page', String(page)).set('limit', String(limit)));
    return this.api.getPaginatedList<TabarakRow>('tabarak', params);
  }

  report(filter: TabarakListFilter): Observable<TabarakReport> {
    return this.api.get<TabarakReport>('tabarak/report', this.filterParams(filter));
  }

  create(body: TabarakRequestBody): Observable<TabarakRow> {
    return this.api.post<TabarakRow>('tabarak', body);
  }

  update(id: string, body: Partial<TabarakRequestBody>): Observable<TabarakRow> {
    return this.api.patch<TabarakRow>(`tabarak/${id}`, body);
  }

  delete(id: string): Observable<void> {
    return this.api.delete<void>(`tabarak/${id}`);
  }
}
