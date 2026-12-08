import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ApplicationTracking } from './application-tracking';

describe('ApplicationTracking', () => {
  let component: ApplicationTracking;
  let fixture: ComponentFixture<ApplicationTracking>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ApplicationTracking],
    }).compileComponents();

    fixture = TestBed.createComponent(ApplicationTracking);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
