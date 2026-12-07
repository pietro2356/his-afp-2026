import { TestBed } from '@angular/core/testing';
import { StatoServiziSio } from './stato-servizi-sio';

describe('StatoSio', () => {
  let service: StatoServiziSio;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(StatoServiziSio);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
