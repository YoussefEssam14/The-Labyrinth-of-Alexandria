import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AudioService } from '../../../core/audio/audio.service';
import { GameEventBusService } from '../../../core/events/game-event-bus.service';
import { GameHud } from './game-hud';

describe('GameHud', () => {
  let component: GameHud;
  let fixture: ComponentFixture<GameHud>;
  let eventBus: GameEventBusService;
  let audio: AudioService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GameHud],
    }).compileComponents();

    fixture = TestBed.createComponent(GameHud);
    component = fixture.componentInstance;
    eventBus = TestBed.inject(GameEventBusService);
    audio = TestBed.inject(AudioService);

    fixture.componentRef.setInput('lives', 3);
    fixture.componentRef.setInput('gems', 2);
    fixture.componentRef.setInput('turns', 7);
    fixture.componentRef.setInput('level', 'MEDIUM');
    fixture.componentRef.setInput('bearing', 90);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create and display HUD values', () => {
    expect(component).toBeTruthy();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('2');
    expect(el.textContent).toContain('7');
    expect(el.textContent).toContain('MEDIUM');
    expect(el.querySelectorAll('.hud__heart--filled').length).toBe(3);
  });

  it('should toggle music and sfx via AudioService', () => {
    const musicSpy = vi.spyOn(audio, 'toggleMusic');
    const sfxSpy = vi.spyOn(audio, 'toggleSfx');
    const el = fixture.nativeElement as HTMLElement;

    (el.querySelector('.hud__sound-btn') as HTMLButtonElement).click();
    (el.querySelector('.hud__sfx-btn') as HTMLButtonElement).click();

    expect(musicSpy).toHaveBeenCalledTimes(1);
    expect(sfxSpy).toHaveBeenCalledTimes(1);
  });

  it('should react to LIFE_LOST and GEM_COLLECTED events', () => {
    const playSpy = vi.spyOn(audio, 'playSfx');

    eventBus.publishMany([
      { type: 'LIFE_LOST', gameId: 'g1', turn: 8, data: {} },
      { type: 'GEM_COLLECTED', gameId: 'g1', turn: 8, data: {} },
    ]);

    expect(playSpy).toHaveBeenCalledWith('life-loss');
    expect(playSpy).toHaveBeenCalledWith('gem-collect');
  });
});
