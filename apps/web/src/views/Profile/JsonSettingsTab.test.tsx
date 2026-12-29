// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import { describe, expect, it, vi } from 'vite-plus/test';
import { DEFAULT_USER_RESPONSE } from 'shared/constants';
import { createLightTheme } from 'shared/theme/themes';
import JsonSettingsTab from './JsonSettingsTab';

vi.mock('react-i18next', () => ({
    useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock('state/api/usersAPI', () => ({
    useUpdateUserMetadata: () => ({ mutateAsync: vi.fn() }),
}));

const renderEditor = () => {
    render(
        <ThemeProvider theme={createLightTheme()}>
            <JsonSettingsTab userData={DEFAULT_USER_RESPONSE.user} />
        </ThemeProvider>
    );
    return screen.getByRole<HTMLTextAreaElement>('textbox');
};

describe('JSON settings editor', () => {
    it('leaves Shift+Tab to the browser without replacing selected text', () => {
        const editor = renderEditor();
        const original = editor.value;
        editor.select();

        expect(fireEvent.keyDown(editor, { key: 'Tab', shiftKey: true })).toBe(
            true
        );
        expect(editor.value).toBe(original);
    });

    it('lets Tab move forward after Escape and still indents on plain Tab', () => {
        const editor = renderEditor();
        const original = editor.value;
        editor.setSelectionRange(0, 0);

        fireEvent.keyDown(editor, { key: 'Escape' });
        expect(fireEvent.keyDown(editor, { key: 'Tab' })).toBe(true);
        expect(editor.value).toBe(original);

        expect(fireEvent.keyDown(editor, { key: 'Tab' })).toBe(false);
        expect(editor.value).toBe('    ' + original);
    });

    it('clears an unused Escape when focus leaves the editor', () => {
        const editor = renderEditor();
        editor.focus();
        fireEvent.keyDown(editor, { key: 'Escape' });
        editor.blur();
        editor.focus();

        expect(fireEvent.keyDown(editor, { key: 'Tab' })).toBe(false);
    });

    it('validates the result when Tab replaces selected JSON', () => {
        const editor = renderEditor();
        editor.select();
        fireEvent.keyDown(editor, { key: 'Tab' });
        expect(editor.value).toBe('    ');
        expect(editor.getAttribute('aria-invalid')).toBe('true');
    });

    it('links the keyboard hint and only describes errors while invalid', () => {
        const editor = renderEditor();
        const name = 'profile.jsonSettingsTitle';
        const hint = 'profile.jsonSettingsDescription';
        expect(screen.getByRole('textbox', { name, description: hint })).toBe(
            editor
        );
        expect(editor.getAttribute('aria-invalid')).toBe('false');

        fireEvent.change(editor, { target: { value: '[]' } });
        expect(editor.getAttribute('aria-invalid')).toBe('true');
        expect(
            screen.getByRole('textbox', {
                name,
                description: hint + ' Root value must be an object',
            })
        ).toBe(editor);

        fireEvent.change(editor, { target: { value: '{}' } });
        expect(editor.getAttribute('aria-invalid')).toBe('false');
        expect(screen.getByRole('textbox', { name, description: hint })).toBe(
            editor
        );
    });
});
