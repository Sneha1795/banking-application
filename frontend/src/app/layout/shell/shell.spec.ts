import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { AuthService } from '../../core/services/auth';
import { NotificationsService } from '../../core/services/notifications';
import { Shell } from './shell';

describe('Shell', () => {
  let component: Shell;
  let fixture: ComponentFixture<Shell>;
  let hasUnreadSignal: ReturnType<typeof signal<boolean>>;

  beforeEach(async () => {
    hasUnreadSignal = signal(false);

    await TestBed.configureTestingModule({
      imports: [Shell],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { getUserId: () => 1 } },
        {
          provide: NotificationsService,
          useValue: {
            hasUnread: hasUnreadSignal,
            refreshUnreadStatus: vi.fn(),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Shell);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the blue dot only when there are unread notifications', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.unread-dot')).toBeNull();

    hasUnreadSignal.set(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.unread-dot')).not.toBeNull();
  });
});
