import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of } from 'rxjs';
import { vi } from 'vitest';
import {
  AgentApplicationSummary,
  ApplicationsService,
} from '../../../core/services/applications';
import { AgentApplications } from './agent-applications';

describe('AgentApplications', () => {
  let component: AgentApplications;
  let fixture: ComponentFixture<AgentApplications>;
  let applicationsServiceMock: {
    getAllApplications: ReturnType<typeof vi.fn>;
    updateApplicationStatus: ReturnType<typeof vi.fn>;
  };

  const sampleApps: AgentApplicationSummary[] = [
    {
      applicationId: 10,
      applicationNumber: 'APP1001',
      userId: 2,
      customerEmail: 'john@example.com',
      productId: 1,
      productName: 'Savings Account',
      status: 'In Review',
      remarks: null,
      submittedAt: '2026-12-19T08:00:00Z',
      updatedAt: null,
    },
  ];

  beforeEach(async () => {
    applicationsServiceMock = {
      getAllApplications: vi.fn().mockReturnValue(of(sampleApps)),
      updateApplicationStatus: vi.fn().mockReturnValue(
        of({
          message: 'Application updated to Approved successfully.',
          applicationId: 10,
          applicationNumber: 'APP1001',
          status: 'Approved',
        }),
      ),
    };

    await TestBed.configureTestingModule({
      imports: [AgentApplications],
      providers: [
        { provide: ApplicationsService, useValue: applicationsServiceMock },
        { provide: MatSnackBar, useValue: { open: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AgentApplications);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('loads all applications and approves an application with remarks', () => {
    expect(component.applications.length).toBe(1);

    component.remarksById[10] = 'KYC verified';
    component.updateStatus(sampleApps[0], 'Approved');

    expect(applicationsServiceMock.updateApplicationStatus).toHaveBeenCalledWith(
      10,
      'Approved',
      'KYC verified',
    );
    expect(component.applications[0].status).toBe('Approved');
    expect(component.applications[0].remarks).toBe('KYC verified');
  });
});
