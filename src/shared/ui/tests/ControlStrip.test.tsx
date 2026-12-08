import { render, screen, within } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';

import { ControlStrip, PRIMARY_H, STRIP_GAP, STRIP_H } from '@/shared/ui';

const flat = (id: string) => StyleSheet.flatten(screen.getByTestId(id).props.style);

describe('GIVEN the shared control strip (#196)', () => {
  describe('WHEN a player gives it controls and a main action', () => {
    it('THEN it is 168 tall, controls on top and the action as its bottom 52', async () => {
      await render(
        <ControlStrip action={<Text>Lock in</Text>}>
          <Text>slider</Text>
        </ControlStrip>,
      );
      expect(STRIP_H).toBe(168);
      expect(flat('control-strip').minHeight).toBe(STRIP_H);
      expect(
        within(screen.getByTestId('control-strip-controls')).getByText('slider'),
      ).toBeOnTheScreen();
      expect(
        within(screen.getByTestId('control-strip-action')).getByText('Lock in'),
      ).toBeOnTheScreen();
      expect(flat('control-strip-action').minHeight).toBe(PRIMARY_H);
    });
  });
  describe('WHEN a player has no main action', () => {
    it('THEN its controls take the whole strip', async () => {
      await render(
        <ControlStrip testID="s">
          <Text>bank</Text>
        </ControlStrip>,
      );
      expect(screen.queryByTestId('s-action')).toBeNull();
      expect(flat('s-controls').flexGrow).toBe(1);
      expect(flat('s-controls').flex).toBeUndefined(); // flex: 1 let tall controls spill over the board
      expect(flat('s').minHeight).toBe(STRIP_H);
    });
  });
  describe('WHEN a player puts several rows in it (keys, tools, a message)', () => {
    it('THEN the rows are spaced apart, not flush', async () => {
      await render(
        <ControlStrip testID="s">
          <Text>keys</Text>
          <Text>tools</Text>
          <Text>message</Text>
        </ControlStrip>,
      );
      expect(STRIP_GAP).toBe(10);
      expect(flat('s-controls').gap).toBe(STRIP_GAP);
    });
  });
});
