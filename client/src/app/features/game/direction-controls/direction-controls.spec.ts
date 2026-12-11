import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Direction } from '../../../shared/models';
import { DirectionControls } from './direction-controls';

describe('DirectionControls', () => {
  let component: DirectionControls;
  let fixture: ComponentFixture<DirectionControls>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DirectionControls],
    }).compileComponents();

    fixture = TestBed.createComponent(DirectionControls);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should emit direction on D-pad button click', () => {
    const emitted: Direction[] = [];
    component.move.subscribe((dir) => emitted.push(dir));

    const el = fixture.nativeElement as HTMLElement;
    (el.querySelector('.dpad__btn--up') as HTMLButtonElement).click();
    (el.querySelector('.dpad__btn--left') as HTMLButtonElement).click();
    (el.querySelector('.dpad__btn--down') as HTMLButtonElement).click();
    (el.querySelector('.dpad__btn--right') as HTMLButtonElement).click();

    expect(emitted).toEqual([Direction.UP, Direction.LEFT, Direction.DOWN, Direction.RIGHT]);
  });

  it('should emit direction on Arrow and WASD keydown', () => {
    const emitted: Direction[] = [];
    component.move.subscribe((dir) => emitted.push(dir));

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'S' }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));

    expect(emitted).toEqual([Direction.UP, Direction.LEFT, Direction.DOWN, Direction.RIGHT]);
  });

  it('should not emit when disabled', () => {
    const emitted: Direction[] = [];
    component.move.subscribe((dir) => emitted.push(dir));

    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    (el.querySelector('.dpad__btn--up') as HTMLButtonElement).click();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'w' }));

    expect(emitted).toEqual([]);
  });

  it('should ignore modifier shortcuts such as Ctrl+W or Alt+ArrowLeft', () => {
    const emitted: Direction[] = [];
    component.move.subscribe((dir) => emitted.push(dir));

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'w', ctrlKey: true }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', altKey: true }));

    expect(emitted).toEqual([]);
  });
});
