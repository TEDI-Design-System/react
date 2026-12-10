import { Meta, StoryObj } from '@storybook/react-vite';
import React from 'react';

import { FileUploadFile } from '../../../helpers';
import Button from '../../buttons/button/button';
import { VerticalSpacing } from '../../layout/vertical-spacing';
import { Select } from '../select/select';
import { MobileFrame, PropertyTable } from './examples/property-table';
import { SelectOnLoad } from './examples/select-on-load';
import FileUpload, { FileUploadProps } from './file-upload';

/**
 * <a href="https://www.figma.com/design/jWiRIXhHRxwVdMSimKX2FF/TEDI-Ready-2.114.107?node-id=9938-87561&m=dev" target="_BLANK">Figma ↗</a><br />
 * <a href="https://www.tedi.ee/1ee8444b7/p/012bbe-file-upload" target="_BLANK">Zeroheight ↗</a>
 */

const meta: Meta<typeof FileUpload> = {
  component: FileUpload,
  title: 'TEDI-Ready/Components/Form/FileUpload',
  args: {
    name: 'file',
    label: 'Dokumendid',
  },
  argTypes: {
    hint: { control: 'text' },
    error: { control: 'text' },
    success: { control: 'text' },
    helper: { control: false },
    validator: {
      control: false,
      table: {
        type: { summary: 'FileUploadValidator', detail: '(file: File) => string | null | undefined' },
      },
    },
  },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/jWiRIXhHRxwVdMSimKX2FF/TEDI-Ready-2.114.107?node-id=9938-87561&m=dev',
    },
    a11y: {
      config: {
        rules: [{ id: 'color-contrast', enabled: false }],
      },
    },
    status: {
      type: 'mobileViewDifference',
    },
  },
};

export default meta;
type Story = StoryObj<typeof FileUpload>;

const TAGS: FileUploadFile[] = [
  { id: '1', name: 'taotlus_scan_lk_1.pdf' },
  { id: '2', name: 'koolitused_erialane.zip' },
  { id: '3', name: 'diplom_2024.pdf' },
  { id: '4', name: 'diplom_ulikool_2020.pdf' },
];

export const Default: Story = {
  args: {
    id: 'file-upload',
    label: 'Manused',
  },
};

export const Size: Story = {
  parameters: {
    docs: {
      source: {
        code: `<FileUpload id="documents" name="documents" label="Dokumendid" />
<FileUpload id="documents-small" name="documents" label="Dokumendid" size="small" />`,
      },
    },
  },
  render: (args) => (
    <PropertyTable
      property="Size"
      rows={[
        { value: 'Default', content: <FileUpload {...args} id="file-upload-size-default" /> },
        { value: 'Small', content: <FileUpload {...args} id="file-upload-size-small" size="small" /> },
      ]}
    />
  ),
};

export const Structure: Story = {
  parameters: {
    docs: {
      source: {
        code: `<FileUpload id="documents" name="documents" label="Dokumendid" />
<FileUpload id="documents-hint" name="documents" label="Dokumendid" hint="JPG, PNG, PDF suuruses 10MB" />`,
      },
    },
  },
  render: (args) => (
    <PropertyTable
      property="Structure"
      rows={[
        { value: 'Default', content: <FileUpload {...args} id="file-upload-structure-default" /> },
        {
          value: 'With hint',
          content: <FileUpload {...args} id="file-upload-structure-hint" hint="JPG, PNG, PDF suuruses 10MB" />,
        },
      ]}
    />
  ),
};

export const ValueType: Story = {
  name: 'Value type',
  parameters: {
    docs: {
      source: {
        code: `// No value
<FileUpload id="documents" name="documents" label="Dokumendid" />

// Single
<FileUpload id="document" name="document" label="Dokumendid" defaultFiles={[{ id: '1', name: 'taotlus_scan_lk_2.pdf' }]} />

// Tags
<FileUpload
  id="documents-tags"
  name="documents"
  label="Dokumendid"
  multiple
  error="Failiformaat ei vasta nõuetele"
  defaultFiles={[
    { id: '1', name: 'taotlus_scan_lk_1.pdf' },
    { id: '2', name: 'koolitused_erialane.zip' },
    { id: '3', name: 'taotlus_scan_lk_1.pdf', isValid: false },
  ]}
/>

// Read-only
<FileUpload
  id="documents-read-only"
  name="documents"
  label="Dokumendid"
  multiple
  readOnly
  defaultFiles={[
    { id: '1', name: 'taotlus_scan_lk_1.pdf' },
    { id: '2', name: 'taotlus_scan_lk_1.pdf' },
  ]}
/>`,
      },
    },
  },
  render: (args) => (
    <PropertyTable
      property="Value type"
      rows={[
        { value: 'No value', content: <FileUpload {...args} id="file-upload-value-none" /> },
        {
          value: 'Single',
          content: (
            <FileUpload
              {...args}
              id="file-upload-value-single"
              defaultFiles={[{ id: '1', name: 'taotlus_scan_lk_2.pdf' }]}
            />
          ),
        },
        {
          value: 'Tags',
          content: (
            <FileUpload
              {...args}
              id="file-upload-value-tags"
              multiple
              error="Failiformaat ei vasta nõuetele"
              defaultFiles={[...TAGS, { id: '5', name: 'taotlus_scan_lk_1.pdf', isValid: false }]}
            />
          ),
        },
        {
          value: 'Read-only',
          content: (
            <FileUpload
              {...args}
              id="file-upload-value-read-only"
              multiple
              readOnly
              defaultFiles={['1', '2', '3', '4'].map((id) => ({ id, name: 'taotlus_scan_lk_1.pdf' }))}
            />
          ),
        },
      ]}
    />
  ),
};

/**
 * Below the `md` breakpoint the field stacks on its own: its buttons move under the files and fill its width.
 */
export const Responsiveness: Story = {
  // The phone frame is snapshotted as its own story, at a phone's width.
  parameters: {
    chromatic: { disableSnapshot: true },
    docs: {
      source: {
        code: `// No prop needed: below the md breakpoint the field stacks on its own.
<FileUpload id="documents" name="documents" label="Dokumendid" multiple />`,
      },
    },
  },
  render: (args) => (
    <PropertyTable
      property="Mode"
      rows={[
        {
          value: 'Desktop',
          content: <FileUpload {...args} id="file-upload-mode-desktop" />,
          width: 'phone',
          desktopOnly: true,
        },
        {
          value: 'Mobile',
          content: (
            <MobileFrame
              storyId="tedi-ready-components-form-fileupload--responsiveness-mobile"
              title="FileUpload on a phone"
            />
          ),
        },
      ]}
    />
  ),
};

/** The Mobile row of Responsiveness, which shows it in a phone-wide frame. */
export const ResponsivenessMobile: Story = {
  name: 'Responsiveness – mobile',
  tags: ['!dev', '!autodocs'],
  parameters: { layout: 'fullscreen', chromatic: { viewports: [360] } },
  render: (args) => (
    <VerticalSpacing size={1}>
      <FileUpload {...args} id="file-upload-mobile-empty" />
      <FileUpload
        {...args}
        id="file-upload-mobile-files"
        multiple
        defaultFiles={['1', '2', '3', '4', '5'].map((id) => ({ id, name: 'taotlus_scan_lk_1.pdf' }))}
      />
    </VerticalSpacing>
  ),
};

const stateRows: Array<{ label: string; props?: Partial<FileUploadProps> }> = [
  { label: 'Default' },
  { label: 'Error', props: { error: 'Failiformaat ei vasta nõuetele' } },
  { label: 'Success', props: { success: 'Fail on üles laaditud' } },
  { label: 'Disabled', props: { disabled: true } },
];

export const States: Story = {
  parameters: {
    docs: {
      source: {
        code: `<FileUpload id="documents" name="documents" label="Dokumendid" />
<FileUpload id="documents-error" name="documents" label="Dokumendid" error="Failiformaat ei vasta nõuetele" />
<FileUpload id="documents-success" name="documents" label="Dokumendid" success="Fail on üles laaditud" />
<FileUpload id="documents-disabled" name="documents" label="Dokumendid" disabled />`,
      },
    },
  },
  render: (args) => (
    <PropertyTable
      property="State"
      rows={stateRows.map(({ label, props }) => ({
        value: label,
        content: <FileUpload {...args} id={`file-upload-state-${label}`} {...props} />,
      }))}
    />
  ),
};

const applicationTypes = [
  { value: 'benefit', label: 'Toetuse taotlus' },
  { value: 'service', label: 'Teenuse taotlus' },
];

export const UsageExample: Story = {
  name: 'Usage example',
  render: () => (
    <VerticalSpacing size={1}>
      <Select id="usage-example-type" label="Taotluse tüüp" options={applicationTypes} />
      <FileUpload id="usage-example-files" name="usage-example-files" label="Dokumendid" multiple />
    </VerticalSpacing>
  ),
};

/**
 * `hint` is guidance of your own, added after the restrictions in the same line.
 * `showRestrictions={false}` hides only the restrictions: `hint` and rejection errors still show.
 */
export const WithRestrictions: Story = {
  name: 'With restrictions',
  parameters: {
    docs: {
      source: {
        code: `<FileUpload id="documents" name="documents" label="Dokumendid" accept=".jpg,.png,.pdf" maxSize={1024 ** 2} />
<FileUpload id="documents" name="documents" label="Dokumendid" accept=".jpg,.png,.pdf" maxSize={1024 ** 2} hint="Lisa allkirjastatud avalduse koopia." />
<FileUpload id="documents" name="documents" label="Dokumendid" accept=".jpg,.png,.pdf" maxSize={1024 ** 2} showRestrictions={false} hint="JPG, PNG, PDF suurusega kuni 1 MB." />`,
      },
    },
  },
  render: (args) => (
    <PropertyTable
      property="Hint"
      rows={[
        {
          value: 'Restrictions',
          content: <FileUpload {...args} id="file-upload-hint-own" accept=".jpg,.png,.pdf" maxSize={1024 ** 2} />,
        },
        {
          value: 'Restrictions + hint',
          content: (
            <FileUpload
              {...args}
              id="file-upload-hint-extra"
              accept=".jpg,.png,.pdf"
              maxSize={1024 ** 2}
              hint="Lisa allkirjastatud avalduse koopia."
            />
          ),
        },
        {
          value: 'showRestrictions: false + hint',
          content: (
            <FileUpload
              {...args}
              id="file-upload-hint-replaced"
              accept=".jpg,.png,.pdf"
              maxSize={1024 ** 2}
              showRestrictions={false}
              hint="JPG, PNG, PDF suurusega kuni 1 MB."
            />
          ),
        },
      ]}
    />
  ),
};

export const Loading: Story = {
  args: {
    id: 'file-upload-loading',
    multiple: true,
    defaultFiles: [
      { id: '1', name: 'report.pdf', isLoading: true },
      { id: '2', name: 'report_1.pdf' },
    ],
  },
};

/**
 * The default: a file that fails `accept`, `maxSize` or `validator` is discarded, and only the
 * error under the field remains.
 */
export const DiscardingRejectedFiles: Story = {
  name: 'Validation: discarding rejected files',
  args: {
    id: 'file-upload-rejected-discarded',
    multiple: true,
    accept: '.pdf,.txt',
    maxSize: 1024,
    defaultFiles: [{ id: '1', name: 'taotlus_scan_lk_2.pdf' }],
  },
  render: (args) => (
    <SelectOnLoad fileNames={['taotlus_scan_lk_1.png']}>
      <FileUpload {...args} />
    </SelectOnLoad>
  ),
};

/**
 * With `keepRejectedFiles` a file that fails `accept`, `maxSize` or `validator` stays in the list
 * marked invalid, so the user can see which file failed and remove it.
 */
export const KeepingRejectedFiles: Story = {
  name: 'Validation: keeping rejected files',
  args: {
    id: 'file-upload-rejected-kept',
    multiple: true,
    accept: '.pdf,.txt',
    maxSize: 1024,
    keepRejectedFiles: true,
    defaultFiles: [{ id: '1', name: 'taotlus_scan_lk_2.pdf' }],
  },
  render: (args) => (
    <SelectOnLoad fileNames={['taotlus_scan_lk_1.png']}>
      <FileUpload {...args} />
    </SelectOnLoad>
  ),
};

/**
 * Describe the validator's rule in `hint`; the field shows it after the allowed types and size.
 * When the story opens, it selects a `.png` with a space in its name, which breaks two rules.
 */
export const WithValidator: Story = {
  name: 'With validator',
  args: {
    id: 'file-upload-validator',
    multiple: true,
    accept: '.pdf,.txt',
    maxSize: 100 * 1024,
    validator: (file) => (file.name.includes(' ') ? 'Failinimes ei tohi olla tühikuid' : null),
    hint: 'Failinimes ei tohi olla tühikuid.',
  },
  render: (args) => (
    <SelectOnLoad fileNames={['taotlus scan lk 1.png']}>
      <FileUpload {...args} />
    </SelectOnLoad>
  ),
};

/**
 * Pass `files` and `onChange` to control the file list from the parent component, for example to
 * clear it after a successful upload.
 */
export const ControlledClearing: Story = {
  name: 'Controlled clearing',
  parameters: { chromatic: { disableSnapshot: true } },
  render: (args) => {
    const [files, setFiles] = React.useState<FileUploadFile[]>([
      { id: '1', name: 'report.pdf' },
      { id: '2', name: 'report_1.pdf' },
      { id: '3', name: 'report_2.pdf' },
    ]);

    return (
      <VerticalSpacing size={1}>
        <FileUpload {...args} files={files} onChange={setFiles} multiple />
        <div>
          <Button onClick={() => setFiles([])}>Clear files</Button>
        </div>
        <pre>{JSON.stringify({ files: files.map((file) => file.name) }, null, 2)}</pre>
      </VerticalSpacing>
    );
  },
  args: {
    id: 'file-upload-controlled',
  },
};
