import React from 'react';
import styled from 'styled-components';

// The demo is keyboard-driven, TV-remote style. This floating pad makes that
// discoverable and gives click/touch users the same controls: each button
// dispatches the keydown event the app's real handlers listen for on window.
const press = (key) => () => {
  window.dispatchEvent(new KeyboardEvent('keydown', { key }));
};

const Wrap = styled.div`
  position: fixed;
  right: 1.5em;
  bottom: 1.5em;
  z-index: 2;
  display: grid;
  grid-template-columns: repeat(3, 2.6em);
  grid-template-rows: repeat(3, 2.6em);
  gap: 0.3em;
  user-select: none;
`;

const Key = styled.button`
  grid-area: ${({ $area }) => $area};
  border: 0.15em solid rgba(255, 255, 255, 0.3);
  background: rgba(255, 255, 255, 0.1);
  color: white;
  border-radius: 0.5em;
  font-size: 1.1em;
  cursor: pointer;
  touch-action: manipulation;
  transition: 0.2s;

  &:active {
    background: rgba(255, 255, 255, 0.35);
    border-color: rgba(255, 255, 255, 0.8);
  }
`;

const KeyPad = () => (
  <Wrap aria-label="Arrow key controls">
    <Key $area="1 / 2" onClick={press('ArrowUp')} aria-label="Arrow Up">
      ▲
    </Key>
    <Key $area="2 / 1" onClick={press('ArrowLeft')} aria-label="Arrow Left">
      ◀
    </Key>
    <Key $area="2 / 3" onClick={press('ArrowRight')} aria-label="Arrow Right">
      ▶
    </Key>
    <Key $area="3 / 2" onClick={press('ArrowDown')} aria-label="Arrow Down">
      ▼
    </Key>
  </Wrap>
);

export default KeyPad;
