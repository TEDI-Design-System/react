import { Controls, Description, Primary, Stories, Subtitle, Title } from '@storybook/addon-docs/blocks';
import { Preview, StoryContext } from '@storybook/react-vite';

import { freezeDateInChromatic } from './fixed-date';
import StorybookDecorator, { hasOwnStorybookDecorator } from './storybook-decorator';

import '../src/tedi/styles/index.scss';
import '../src/community/styles/index.scss';
import '../node_modules/@tedi-design-system/core/icons/_all.scss';
import '../node_modules/@tedi-design-system/core/tedi-storybook-styles.scss';

import { PrintingProvider } from '../src/tedi/providers/printing-provider';
import { ThemeProvider } from '../src/tedi/providers/theme-provider/theme-provider';
import { useEffect, useState } from 'react';

freezeDateInChromatic();

export const globalTypes = {
  theme: {
    name: 'Theme',
    description: 'TEDI theme',
    defaultValue: 'default',
    toolbar: {
      icon: 'paintbrush',
      items: [
        { value: 'default', title: 'Light mode (default)' },
        { value: 'dark', title: 'Dark mode' },
      ],
      showName: true,
    },
  },
};

type StoryTheme = 'default' | 'dark';

// A story shown in a frame inside another story page (docs `inline: false`, a framed story) has no toolbar of its
// own, so it follows the theme of the page around it.
const outerThemeRoot = ((): HTMLElement | null => {
  try {
    const outer = window.parent === window ? null : window.parent.document;

    return outer?.getElementById('storybook-root') ? outer.documentElement : null;
  } catch {
    return null;
  }
})();

const readTheme = (root: HTMLElement | null): StoryTheme | undefined => {
  if (!root) return undefined;
  if (root.classList.contains('tedi-theme--dark')) return 'dark';
  return root.classList.contains('tedi-theme--default') ? 'default' : undefined;
};

export const decorators: Preview['decorators'] = [
  (Story: React.ComponentType, context: StoryContext) => {
    const [outerTheme, setOuterTheme] = useState(() => readTheme(outerThemeRoot));
    const theme = outerTheme ?? ((context.globals.theme || 'default') as StoryTheme);

    useEffect(() => {
      if (!outerThemeRoot) return;

      const observer = new MutationObserver(() => setOuterTheme(readTheme(outerThemeRoot)));

      observer.observe(outerThemeRoot, { attributes: true, attributeFilter: ['class'] });
      return () => observer.disconnect();
    }, []);

    useEffect(() => {
      // The dark surface itself is applied via CSS in preview-head.html, keyed
      // off this class — that beats the backgrounds addon on direct story URLs.
      document.documentElement.classList.remove('tedi-theme--default', 'tedi-theme--dark');
      document.documentElement.classList.add(`tedi-theme--${theme}`);
    }, [theme]);

    return (
      <ThemeProvider theme={theme}>
        <PrintingProvider>
          {hasOwnStorybookDecorator(context.title) ? (
            <Story />
          ) : (
            <StorybookDecorator>
              <Story />
            </StorybookDecorator>
          )}
        </PrintingProvider>
      </ThemeProvider>
    );
  },
];

const preview: Preview = {
  tags: ['autodocs'],
  initialGlobals: {
    backgrounds: { value: 'default' },
  },
  parameters: {
    viewMode: 'docs',
    a11y: {
      test: 'error',
      // axe leaves target-size (WCAG 2.2, 2.5.8) off by default. Set via options.rules, not
      // config.rules, so stories that override config.rules don't drop it. To turn it off in a
      // story, use options.rules too: config.rules can't override it.
      options: {
        rules: { 'target-size': { enabled: true } },
      },
    },
    backgrounds: {
      options: {
        default: { name: 'Default', value: 'var(--general-surface-primary)' },
        inverted: { name: 'Inverted', value: 'var(--general-surface-inverted-primary)' },
        brand: { name: 'Brand', value: 'var(--general-surface-brand-primary)' },
      },
    },
    docs: {
      codePanel: true,
      toc: true,
      page: () => (
        <>
          <Title />
          <Subtitle />
          <Description />
          <Primary />
          <Description of="story" />
          <Controls />
          <Stories includePrimary={false} />
        </>
      ),
    },
    status: {
      statuses: {
        devComponent: {
          background: '#D2D3D8',
          color: '#000',
          description: 'This component is dev only and not found in Figma',
        },
        breakpointSupport: {
          background: '#308653',
          color: '#ffffff',
          description: 'This component has breakpoint support',
        },
        internalComponent: {
          background: '#fff',
          color: '#000',
          description: 'This component is only used to build other components and not being exported from library',
        },
        ExistsInTediReady: {
          background: '#005aa3',
          color: '#fff',
          description: 'This component has been migrated to TEDI-Ready',
        },
        partiallyTediReady: {
          background: '#9bbb5f',
          color: '#fff',
          description:
            'This component lacks some TEDI-Ready functionality, e.g it may rely on another component that has not yet been developed',
        },
        deprecated: {
          background: '#b00020',
          color: '#fff',
          description:
            'This component is deprecated and will be removed in a future release. Migrate to its replacement.',
        },
        mobileViewDifference: {
          background: '#99BDDA',
          color: '#000',
          description:
            'This component has a different layout on mobile. Use the mobile breakpoint or resize the browser window to review the mobile design.',
        },
      },
    },
  },
};

export default preview;
