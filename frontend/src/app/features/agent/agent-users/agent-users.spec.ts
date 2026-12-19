import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AgentUserSummary, AgentUsersService } from '../../../core/services/agent-users';
import { AgentUsers } from './agent-users';

describe('AgentUsers', () => {
  let component: AgentUsers;
  let fixture: ComponentFixture<AgentUsers>;
  let agentUsersServiceMock: {
    getUsers: ReturnType<typeof vi.fn>;
    updateUserStatus: ReturnType<typeof vi.fn>;
  };

  const sampleUsers: AgentUserSummary[] = [
    {
      userId: 2,
      email: 'john@example.com',
      firstName: 'John',
      lastName: 'Doe',
      phone: '9876543210',
      role: 'Customer',
      isActive: true,
      createdAt: '2026-12-18T10:00:00Z',
      applicationsCount: 2,
      kycDocumentsCount: 1,
      verifiedKycCount: 1,
    },
  ];

  beforeEach(async () => {
    agentUsersServiceMock = {
      getUsers: vi.fn().mockReturnValue(of(sampleUsers)),
      updateUserStatus: vi.fn().mockReturnValue(
        of({
          message: 'Customer account deactivated successfully.',
          userId: 2,
          isActive: false,
        }),
      ),
    };

    await TestBed.configureTestingModule({
      imports: [AgentUsers],
      providers: [
        { provide: AgentUsersService, useValue: agentUsersServiceMock },
        { provide: MatSnackBar, useValue: { open: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AgentUsers);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('loads customer summaries and toggles active status', () => {
    expect(component.customerCount).toBe(1);
    expect(component.activeCustomerCount).toBe(1);

    component.toggleUserStatus(sampleUsers[0]);

    expect(agentUsersServiceMock.updateUserStatus).toHaveBeenCalledWith(2, false);
    expect(component.users[0].isActive).toBe(false);
    expect(component.activeCustomerCount).toBe(0);
  });
});
