import { fireEvent, render, screen } from '@testing-library/react-native';
import { Pressable, StyleSheet } from 'react-native';

import { MOTION } from '@/shared/motion';
import { noteReduced } from '@/shared/motion/timing';

import { Press } from '../Press';
import { CLEAR_HELD, deeper, PRESS_SCALE, PRESSED, pressable, pressedLook } from '../pressed';

afterEach(() => noteReduced(false));

describe('GIVEN the shared timings (#195)', () => {
  it('THEN a press is 150 ms, an entrance 220 and the finish 320', () => {
    expect(MOTION).toEqual({ press: 150, enter: 220, finish: 320 });
  });
});

describe('GIVEN a fill to deepen (#195)', () => {
  describe('WHEN it is a house colour', () => {
    it('THEN it takes the picked shade: marigold, white, the greens', () => {
      expect(deeper('#FFD54A')).toBe('#F2C531');
      expect(deeper('#ffffff')).toBe('#ECEBE6');
      expect(deeper('#0E7A4B')).toBe('#0B6A41');
      expect(deeper('#1B1E29')).toBe('#262A38');
    });
  });
  describe('WHEN it is another colour', () => {
    it('THEN a light one goes 6% darker and a dark one 10% lighter', () => {
      expect(deeper('#C8C8C8')).toBe('#BCBCBC');
      expect(deeper('#000000')).toBe('#1A1A1A');
      expect(deeper('#abc')).toBe(deeper('#AABBCC'));
    });
  });
  describe('WHEN it is clear or not a colour', () => {
    it('THEN it takes the soft held tint', () => {
      expect(deeper(undefined)).toBe(CLEAR_HELD);
      expect(deeper('transparent')).toBe(CLEAR_HELD);
    });
  });
});

describe('GIVEN a button’s style from pressable()', () => {
  const base = { borderWidth: 1.5, backgroundColor: '#FFFFFF' };
  describe('WHEN it is not held', () => {
    it('THEN it is just its own style', () => {
      expect(pressable(base)({ pressed: false })).toBe(base);
    });
  });
  describe('WHEN a finger is on it', () => {
    it('THEN its fill goes one shade deeper and it shrinks to 97%', () => {
      expect(StyleSheet.flatten(pressable(base)({ pressed: true }))).toEqual({
        borderWidth: 1.5,
        backgroundColor: '#ECEBE6',
        transform: [{ scale: PRESS_SCALE }],
      });
      expect(PRESS_SCALE).toBe(0.97);
      expect(PRESSED).toEqual({ transform: [{ scale: 0.97 }] });
    });
    it('THEN a caller’s own held look replaces the shade, and the shrink stays', () => {
      const own = pressable(base, { backgroundColor: '#eee' })({ pressed: true });
      expect(StyleSheet.flatten(own)).toEqual({
        borderWidth: 1.5,
        backgroundColor: '#eee',
        transform: [{ scale: PRESS_SCALE }],
      });
    });
    it('THEN null means no pressed look at all (a locked control)', () => {
      expect(pressable(base, null)({ pressed: true })).toBe(base);
    });
  });
  describe('WHEN motion is reduced', () => {
    it('THEN it keeps the shade but doesn’t shrink', () => {
      noteReduced(true);
      expect(StyleSheet.flatten(pressedLook(base))).toEqual({ backgroundColor: '#ECEBE6' });
    });
  });
  describe('WHEN it is on a real Pressable', () => {
    it('THEN the unpressed button renders its own style', async () => {
      await render(<Pressable testID="b" style={pressable(base)} />);
      expect(StyleSheet.flatten(screen.getByTestId('b').props.style)).toEqual(base);
    });
  });
});

describe('GIVEN a Press button (the eased press)', () => {
  const style = { minHeight: 52, backgroundColor: '#FFD54A' };
  describe('WHEN a finger goes down and comes up', () => {
    it('THEN it takes the deeper fill while held and its own fill after, and still presses', async () => {
      const onPress = jest.fn();
      await render(<Press testID="p" style={style} onPress={onPress} />);
      const p = screen.getByTestId('p');
      await fireEvent(p, 'pressIn', { nativeEvent: {} });
      expect(StyleSheet.flatten(screen.getByTestId('p').props.style).backgroundColor).toBe(
        '#F2C531',
      );
      await fireEvent(screen.getByTestId('p'), 'pressOut', { nativeEvent: {} });
      expect(StyleSheet.flatten(screen.getByTestId('p').props.style).backgroundColor).toBe(
        '#FFD54A',
      );
      await fireEvent.press(screen.getByTestId('p'));
      expect(onPress).toHaveBeenCalledTimes(1);
    });
    it('THEN a held colour it is given wins over the computed shade', async () => {
      await render(<Press testID="p" style={style} heldColor="#123456" />);
      await fireEvent(screen.getByTestId('p'), 'pressIn', { nativeEvent: {} });
      expect(StyleSheet.flatten(screen.getByTestId('p').props.style).backgroundColor).toBe(
        '#123456',
      );
    });
  });
});
