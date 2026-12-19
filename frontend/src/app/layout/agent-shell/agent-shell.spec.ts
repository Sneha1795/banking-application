import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../../core/services/auth';
import { AgentShell } from './agent-shell';

describe('AgentShell', () => {
  let component: AgentShell;
  let fixture: ComponentFixture<AgentShell>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AgentShell],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: { logout: vi.fn().mockReturnValue(of(void 0)), clearSession: vi.fn() },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AgentShell);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create with all four agent navigation links', () => {
    expect(component).toBeTruthy();
    expect(component.navItems.map((i) => i.link)).toEqual([
      '/agent/users',
      '/agent/applications',
      '/agent/kyc',
      '/agent/tickets',
    ]);
  });
});
