import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SmileyPage } from './smiley-page';

describe('Smiley', () => {
  let component: SmileyPage;
  let fixture: ComponentFixture<SmileyPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SmileyPage],
    }).compileComponents();

    fixture = TestBed.createComponent(SmileyPage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
