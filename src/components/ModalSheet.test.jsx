import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ModalSheet from './ModalSheet';
import ModalCloseButton from './ModalCloseButton';

describe('ModalSheet', () => {
  it('closes when backdrop is clicked', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <ModalSheet onClose={onClose}>
        <p>محتوا</p>
      </ModalSheet>,
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('presentation'));
    expect(onClose).toHaveBeenCalled();
  });
});

describe('ModalCloseButton', () => {
  it('invokes onClick', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<ModalCloseButton onClick={onClick} />);
    await user.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalled();
  });
});
