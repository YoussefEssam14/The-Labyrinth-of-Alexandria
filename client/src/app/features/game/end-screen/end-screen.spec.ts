import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EndScreen } from './end-screen';

describe('EndScreen', () => {
  let fixture: ComponentFixture<EndScreen>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [EndScreen] }).compileComponents();

    fixture = TestBed.createComponent(EndScreen);
    fixture.componentRef.setInput('status', 'WON');
    fixture.componentRef.setInput('score', 1234);
    fixture.componentRef.setInput('mazeName', 'Alexandria');
    fixture.componentRef.setInput('stats', { gems: 5, turns: 40, lives: 2, time: '02:07' });
    fixture.detectChanges();
  });

  it('shows the elapsed time with the transparent stopwatch icon', () => {
    const el = fixture.nativeElement as HTMLElement;
    const timeStat = [...el.querySelectorAll('.stat')].find((stat) =>
      stat.querySelector('dt')?.textContent?.includes('Time'),
    );

    expect(timeStat).toBeTruthy();
    expect(timeStat!.querySelector('dd')?.textContent?.trim()).toBe('02:07');
    expect(timeStat!.querySelector('img')?.getAttribute('src')).toBe(
      'assets/pharaonic/ui/stopwatch.png',
    );
  });
});
