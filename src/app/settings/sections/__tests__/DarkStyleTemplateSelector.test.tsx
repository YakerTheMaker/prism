/**
 * @jest-environment jsdom
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { DarkStyleTemplateSelector } from '../DarkStyleTemplateSelector';
import { DARK_STYLE_TEMPLATE_STORAGE_KEY } from '@/lib/themes/darkStyleTemplates';

describe('DarkStyleTemplateSelector', () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.darkTemplate;
  });

  it('defaults to expressive and applies a browser-saved choice', async () => {
    localStorage.setItem(DARK_STYLE_TEMPLATE_STORAGE_KEY, 'oled');
    render(<DarkStyleTemplateSelector />);

    await waitFor(() => {
      expect(document.documentElement.dataset.darkTemplate).toBe('oled');
    });
    expect(screen.getByRole('button', { name: /True OLED Midnight/ }).getAttribute('aria-pressed')).toBe('true');
  });

  it('switches the root style and persists the selection for this browser', async () => {
    render(<DarkStyleTemplateSelector />);
    const choice = screen.getByRole('button', { name: /Warm Nightstand/ });

    fireEvent.click(choice);

    expect(document.documentElement.dataset.darkTemplate).toBe('warm');
    expect(localStorage.getItem(DARK_STYLE_TEMPLATE_STORAGE_KEY)).toBe('warm');
    expect(choice.getAttribute('aria-pressed')).toBe('true');
  });
});
