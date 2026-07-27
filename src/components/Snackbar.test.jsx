import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Snackbar from './Snackbar';

vi.mock('./SolarIcon', () => ({
  default: ({ name }) => <span data-testid={`icon-${name}`} />,
}));

describe('Snackbar', () => {
  it('renders success confirmation tone by default', () => {
    render(<Snackbar message="ذخیره شد." onClose={() => {}} />);
    expect(screen.getByText('موفق')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveClass('cm-snackbar--success');
  });

  it('renders pending process confirmation tone', () => {
    render(
      <Snackbar message="در انتظار تایید ادمین" type="pending" onClose={() => {}} />,
    );
    expect(screen.getByText('در انتظار')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveClass('cm-snackbar--pending');
  });

  it('calls onClose when dismiss is clicked', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Snackbar message="ok" onClose={onClose} />);
    await user.click(screen.getByRole('button', { name: 'بستن' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
