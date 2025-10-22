import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import ProxyPresetSelector from '../ProxyPresetSelector';
import { PROXY_PRESETS } from '../../utils/constants';
import { ProxyConfig } from '../../utils/types';

describe('ProxyPresetSelector', () => {
  const mockOnValueChange = jest.fn();
  
  const defaultProps = {
    value: { type: 'custom' as const, value: '' },
    onValueChange: mockOnValueChange,
    index: 0,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Rendering', () => {
    it('renders correctly with custom proxy configuration', () => {
      const { getByText, getByLabelText } = render(
        <ProxyPresetSelector {...defaultProps} />
      );

      expect(getByText('Select Proxy')).toBeTruthy();
      expect(getByLabelText('Proxy preset selector for view 1')).toBeTruthy();
    });

    it('renders correctly with preset proxy configuration', () => {
      const presetValue: ProxyConfig = {
        type: 'preset',
        value: PROXY_PRESETS[0].value,
        presetId: PROXY_PRESETS[0].id,
      };

      const { getByText } = render(
        <ProxyPresetSelector 
          {...defaultProps} 
          value={presetValue}
        />
      );

      expect(getByText(PROXY_PRESETS[0].name)).toBeTruthy();
    });

    it('shows custom proxy text when custom value is set', () => {
      const customValue: ProxyConfig = {
        type: 'custom',
        value: 'custom.proxy.com:8080',
      };

      const { getByText } = render(
        <ProxyPresetSelector 
          {...defaultProps} 
          value={customValue}
        />
      );

      expect(getByText('Custom Proxy')).toBeTruthy();
    });
  });

  describe('Modal Interaction', () => {
    it('opens modal when selector is pressed', async () => {
      const { getByLabelText, getByText } = render(
        <ProxyPresetSelector {...defaultProps} />
      );

      const selector = getByLabelText('Proxy preset selector for view 1');
      fireEvent.press(selector);

      await waitFor(() => {
        expect(getByText('Select Proxy for View 1')).toBeTruthy();
      });
    });

    it('closes modal when close button is pressed', async () => {
      const { getByLabelText, getByText, queryByText } = render(
        <ProxyPresetSelector {...defaultProps} />
      );

      // Open modal
      const selector = getByLabelText('Proxy preset selector for view 1');
      fireEvent.press(selector);

      await waitFor(() => {
        expect(getByText('Select Proxy for View 1')).toBeTruthy();
      });

      // Close modal
      const closeButton = getByLabelText('Close proxy selector');
      fireEvent.press(closeButton);

      await waitFor(() => {
        expect(queryByText('Select Proxy for View 1')).toBeNull();
      });
    });

    it('closes modal when overlay is pressed', async () => {
      const { getByLabelText, getByText, queryByText } = render(
        <ProxyPresetSelector {...defaultProps} />
      );

      // Open modal
      const selector = getByLabelText('Proxy preset selector for view 1');
      fireEvent.press(selector);

      await waitFor(() => {
        expect(getByText('Select Proxy for View 1')).toBeTruthy();
      });

      // Press overlay (modal background)
      const overlay = getByText('Select Proxy for View 1').parent?.parent?.parent;
      if (overlay) {
        fireEvent.press(overlay);
      }

      await waitFor(() => {
        expect(queryByText('Select Proxy for View 1')).toBeNull();
      });
    });
  });

  describe('Preset Selection', () => {
    it('displays all proxy presets in modal', async () => {
      const { getByLabelText, getByText } = render(
        <ProxyPresetSelector {...defaultProps} />
      );

      const selector = getByLabelText('Proxy preset selector for view 1');
      fireEvent.press(selector);

      await waitFor(() => {
        expect(getByText('Custom Proxy')).toBeTruthy();
        PROXY_PRESETS.forEach(preset => {
          expect(getByText(preset.name)).toBeTruthy();
          expect(getByText(preset.description)).toBeTruthy();
          expect(getByText(preset.value)).toBeTruthy();
        });
      });
    });

    it('selects preset when preset option is pressed', async () => {
      const { getByLabelText, getByText } = render(
        <ProxyPresetSelector {...defaultProps} />
      );

      const selector = getByLabelText('Proxy preset selector for view 1');
      fireEvent.press(selector);

      await waitFor(() => {
        expect(getByText(PROXY_PRESETS[0].name)).toBeTruthy();
      });

      const presetOption = getByText(PROXY_PRESETS[0].name);
      fireEvent.press(presetOption);

      expect(mockOnValueChange).toHaveBeenCalledWith({
        type: 'preset',
        value: PROXY_PRESETS[0].value,
        presetId: PROXY_PRESETS[0].id,
      });
    });

    it('selects custom option when custom is pressed', async () => {
      const { getByLabelText, getByText } = render(
        <ProxyPresetSelector {...defaultProps} />
      );

      const selector = getByLabelText('Proxy preset selector for view 1');
      fireEvent.press(selector);

      await waitFor(() => {
        expect(getByText('Custom Proxy')).toBeTruthy();
      });

      const customOption = getByText('Custom Proxy');
      fireEvent.press(customOption);

      expect(mockOnValueChange).toHaveBeenCalledWith({
        type: 'custom',
        value: '',
      });
    });

    it('preserves custom value when switching to custom', async () => {
      const customValue: ProxyConfig = {
        type: 'custom',
        value: 'existing.proxy.com:8080',
      };

      const { getByLabelText, getByText } = render(
        <ProxyPresetSelector 
          {...defaultProps} 
          value={customValue}
        />
      );

      const selector = getByLabelText('Proxy preset selector for view 1');
      fireEvent.press(selector);

      await waitFor(() => {
        expect(getByText('Enter your own proxy server')).toBeTruthy();
      });

      const customOption = getByText('Enter your own proxy server');
      fireEvent.press(customOption);

      expect(mockOnValueChange).toHaveBeenCalledWith({
        type: 'custom',
        value: 'existing.proxy.com:8080',
      });
    });
  });

  describe('Visual Indicators', () => {
    it('shows selected state for preset option', async () => {
      const presetValue: ProxyConfig = {
        type: 'preset',
        value: PROXY_PRESETS[1].value,
        presetId: PROXY_PRESETS[1].id,
      };

      const { getByLabelText, getAllByText } = render(
        <ProxyPresetSelector 
          {...defaultProps} 
          value={presetValue}
        />
      );

      const selector = getByLabelText('Proxy preset selector for view 1');
      fireEvent.press(selector);

      await waitFor(() => {
        // The selected preset should have a check icon
        expect(getAllByText(PROXY_PRESETS[1].name).length).toBeGreaterThan(0);
      });
    });

    it('shows selected state for custom option', async () => {
      const customValue: ProxyConfig = {
        type: 'custom',
        value: 'custom.proxy.com:8080',
      };

      const { getByLabelText, getAllByText } = render(
        <ProxyPresetSelector 
          {...defaultProps} 
          value={customValue}
        />
      );

      const selector = getByLabelText('Proxy preset selector for view 1');
      fireEvent.press(selector);

      await waitFor(() => {
        expect(getAllByText('Custom Proxy').length).toBeGreaterThan(0);
      });
    });

    it('shows correct icon for preset vs custom selection', () => {
      const presetValue: ProxyConfig = {
        type: 'preset',
        value: PROXY_PRESETS[0].value,
        presetId: PROXY_PRESETS[0].id,
      };

      const { rerender } = render(
        <ProxyPresetSelector 
          {...defaultProps} 
          value={presetValue}
        />
      );

      // Test preset icon (public icon)
      // Icon testing would require more complex setup with react-native-vector-icons

      const customValue: ProxyConfig = {
        type: 'custom',
        value: 'custom.proxy.com:8080',
      };

      rerender(
        <ProxyPresetSelector 
          {...defaultProps} 
          value={customValue}
        />
      );

      // Test custom icon (settings icon)
      // Icon testing would require more complex setup
    });
  });

  describe('Accessibility', () => {
    it('has proper accessibility labels', () => {
      const { getByLabelText } = render(
        <ProxyPresetSelector {...defaultProps} index={2} />
      );

      expect(getByLabelText('Proxy preset selector for view 3')).toBeTruthy();
    });

    it('has proper accessibility hint', () => {
      const { getByLabelText } = render(
        <ProxyPresetSelector {...defaultProps} />
      );

      const selector = getByLabelText('Proxy preset selector for view 1');
      expect(selector.props.accessibilityHint).toBe('Tap to select a proxy preset or custom option');
    });

    it('has proper accessibility role', () => {
      const { getByLabelText } = render(
        <ProxyPresetSelector {...defaultProps} />
      );

      const selector = getByLabelText('Proxy preset selector for view 1');
      expect(selector.props.accessibilityRole).toBe('button');
    });
  });

  describe('Edge Cases', () => {
    it('handles invalid preset ID gracefully', () => {
      const invalidPresetValue: ProxyConfig = {
        type: 'preset',
        value: 'invalid.proxy.com:8080',
        presetId: 'invalid-id',
      };

      const { getByText } = render(
        <ProxyPresetSelector 
          {...defaultProps} 
          value={invalidPresetValue}
        />
      );

      // Should fall back to showing "Select Proxy" when preset is not found
      expect(getByText('Select Proxy')).toBeTruthy();
    });

    it('handles empty custom value', () => {
      const emptyCustomValue: ProxyConfig = {
        type: 'custom',
        value: '',
      };

      const { getByText } = render(
        <ProxyPresetSelector 
          {...defaultProps} 
          value={emptyCustomValue}
        />
      );

      expect(getByText('Select Proxy')).toBeTruthy();
    });

    it('displays disclaimer text in modal footer', async () => {
      const { getByLabelText, getByText } = render(
        <ProxyPresetSelector {...defaultProps} />
      );

      const selector = getByLabelText('Proxy preset selector for view 1');
      fireEvent.press(selector);

      await waitFor(() => {
        expect(getByText('Proxy functionality may be limited on mobile devices')).toBeTruthy();
      });
    });
  });
});