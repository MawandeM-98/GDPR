import { Component, OnInit, PLATFORM_ID, inject } from '@angular/core';
import { DatePipe, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  ConsentCategory,
  ConsentRecord,
  ConsentService,
  ConsentSummary,
} from '../../services/consent.service';

@Component({
  selector: 'app-consent-page',
  standalone: true,
  imports: [FormsModule, DatePipe],
  templateUrl: './consent.html',
  styleUrl: './consent.css',
})
export class ConsentPageComponent implements OnInit {
  private service = inject(ConsentService);
  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  categories: { key: ConsentCategory; label: string }[] = [
    { key: 'marketing', label: 'Marketing' },
    { key: 'cookies', label: 'Cookies' },
    { key: 'analytics', label: 'Analytics' },
    { key: 'third_party', label: 'Third-party' },
  ];

  private labels: Record<ConsentCategory, string> = {
    marketing: 'Marketing',
    cookies: 'Cookies',
    analytics: 'Analytics',
    third_party: 'Third-party',
  };

  summary: ConsentSummary | null = null;
  records: ConsentRecord[] = [];

  categoryFilter = '';
  grantedFilter = '';
  loading = false;
  errorMessage = '';

  showForm = false;
  saving = false;
  formError = '';
  newConsent: { subjectEmail: string; category: ConsentCategory; granted: boolean } = {
    subjectEmail: '',
    category: 'marketing',
    granted: true,
  };

  ngOnInit(): void {
    if (!this.isBrowser) return;
    this.loadAll();
  }

  loadAll(): void {
    this.loadSummary();
    this.loadRecords();
  }

  loadSummary(): void {
    this.service.getSummary().subscribe({
      next: (summary) => (this.summary = summary),
      error: () => this.showLoadError(),
    });
  }

  loadRecords(): void {
    this.loading = true;
    this.service.getConsents(this.categoryFilter, this.grantedFilter).subscribe({
      next: (records) => {
        this.records = records;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.showLoadError();
      },
    });
  }

  private showLoadError(): void {
    this.errorMessage =
      "Couldn't load consent data. Check that the API is running on http://localhost:3000.";
  }

  onCategoryFilter(value: string): void {
    this.categoryFilter = value;
    this.loadRecords();
  }

  onGrantedFilter(value: string): void {
    this.grantedFilter = value;
    this.loadRecords();
  }

  toggle(record: ConsentRecord): void {
    this.save({
      subjectEmail: record.subjectEmail,
      category: record.category,
      granted: !record.granted,
    });
  }

  create(): void {
    this.formError = '';

    if (!this.newConsent.subjectEmail.trim()) {
      this.formError = 'Email is required.';
      return;
    }

    this.saving = true;
    this.service.saveConsent(this.newConsent).subscribe({
      next: () => {
        this.saving = false;
        this.showForm = false;
        this.newConsent = { subjectEmail: '', category: 'marketing', granted: true };
        this.loadAll();
      },
      error: (err) => {
        this.saving = false;
        this.formError = err?.error?.message ?? "Couldn't save the consent record.";
      },
    });
  }

  private save(body: { subjectEmail: string; category: ConsentCategory; granted: boolean }): void {
    this.errorMessage = '';
    this.service.saveConsent(body).subscribe({
      next: () => this.loadAll(),
      error: () => {
        this.errorMessage = "Couldn't update that consent record. Please try again.";
      },
    });
  }

  categoryLabel(category: ConsentCategory): string {
    return this.labels[category];
  }

  grantedCount(category: ConsentCategory): number {
    return this.summary?.[category]?.granted ?? 0;
  }

  withdrawnCount(category: ConsentCategory): number {
    return this.summary?.[category]?.withdrawn ?? 0;
  }

  percent(category: ConsentCategory): number {
    const granted = this.grantedCount(category);
    const total = granted + this.withdrawnCount(category);
    return total === 0 ? 0 : Math.round((granted / total) * 100);
  }
}