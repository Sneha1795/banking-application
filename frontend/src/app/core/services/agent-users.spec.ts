import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AgentUserSummary, AgentUsersService } from './agent-users';

describe('AgentUsersService', () => {
  let service: AgentUsersService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(AgentUsersService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('loads users with optional role and search query params', () => {
    const items: AgentUserSummary[] = [];
    let response: AgentUserSummary[] | undefined;

    service.getUsers('Customer', 'john').subscribe((result) => {
      response = result;
    });

    const request = httpTestingController.expectOne(
      'http://localhost:5092/api/Users?role=Customer&search=john',
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);
    request.flush(items);

    expect(response).toEqual(items);
  });

  it('updates a customer active status', () => {
    let response: unknown;

    service.updateUserStatus(7, false).subscribe((result) => {
      response = result;
    });

    const request = httpTestingController.expectOne(
      'http://localhost:5092/api/Users/7/status',
    );
    expect(request.request.method).toBe('PUT');
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.body).toEqual({ isActive: false });
    request.flush({
      message: 'Customer account deactivated successfully.',
      userId: 7,
      isActive: false,
    });

    expect(response).toEqual(
      expect.objectContaining({ userId: 7, isActive: false }),
    );
  });
});
