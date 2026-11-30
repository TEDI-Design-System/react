import { Meta, StoryFn, StoryObj } from '@storybook/react-vite';
import React from 'react';

import { FileUploadFile } from '../../../helpers';
import Button from '../../buttons/button/button';
import { Col, Row } from '../../layout/grid';
import { VerticalSpacing } from '../../layout/vertical-spacing';
import { Tag } from '../../tags/tag/tag';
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
    label: 'Label',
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

const sizesArray: Array<'default' | 'small'> = ['default', 'small'];

const TemplateSizes: StoryFn<FileUploadProps> = (args) => {
  return (
    <div className="example-list">
      {sizesArray.map((size, key) => (
        <Row
          key={key}
          alignItems="center"
          className={`${key === sizesArray.length - 1 ? '' : 'border-bottom'} padding-14-16`}
        >
          <Col xs={12} sm={2}>
            <Tag color="secondary">{size.charAt(0).toUpperCase() + size.slice(1)}</Tag>
          </Col>
          <Col xs={12} sm={10}>
            <FileUpload {...args} size={size} id={`file-upload-${key}`} />
          </Col>
        </Row>
      ))}
    </div>
  );
};

export const Default: Story = {
  args: {
    id: 'file-upload',
  },
};

export const Size: Story = {
  render: TemplateSizes,
};

export const WithHint: Story = {
  name: 'With hint',
  args: {
    id: 'file-upload-hint',
    accept: '.jpg,.png,.pdf',
    maxSize: 10 * 1024 ** 2,
    showRestrictions: false,
    hint: 'JPG, PNG, PDF suuruses 10MB',
  },
};

export const SingleFile: Story = {
  name: 'Single file',
  args: {
    id: 'file-upload-single',
    defaultFiles: [{ id: '1', name: 'taotlus_scan_lk_2.pdf' }],
  },
};

export const Multiple: Story = {
  args: {
    id: 'file-upload-multiple',
    multiple: true,
    error: 'Failiformaat ei vasta nõuetele',
    defaultFiles: [...TAGS, { id: '5', name: 'taotlus_scan_lk_1.pdf', isValid: false }],
  },
};

export const ReadOnly: Story = {
  name: 'Read only',
  args: {
    id: 'file-upload-read-only',
    multiple: true,
    readOnly: true,
    defaultFiles: ['1', '2', '3', '4'].map((id) => ({ id, name: 'taotlus_scan_lk_1.pdf' })),
  },
};

const stateRows: Array<{ label: string; props?: Partial<FileUploadProps> }> = [
  { label: 'Default' },
  { label: 'Error', props: { error: 'Feedback text' } },
  { label: 'Success', props: { success: 'Feedback text' } },
  { label: 'Disabled', props: { disabled: true } },
];

export const States: Story = {
  render: (args) => (
    <div className="example-list">
      {stateRows.map(({ label, props }, index) => (
        <Row
          key={label}
          alignItems="center"
          className={`${index === stateRows.length - 1 ? '' : 'border-bottom'} padding-14-16`}
        >
          <Col xs={12} sm={2}>
            <Tag color="secondary">{label}</Tag>
          </Col>
          <Col xs={12} sm={10}>
            <FileUpload {...args} id={`file-upload-state-${label}`} {...props} />
          </Col>
        </Row>
      ))}
    </div>
  ),
};

/**
 * `accept` and `maxSize` are summarised in the field's hint, and `hint` adds guidance of your own
 * after them. Turn `showRestrictions` off when the same information is shown elsewhere.
 */
export const WithRestrictions: Story = {
  name: 'With restrictions',
  render: (args) => (
    <VerticalSpacing size={1}>
      <FileUpload {...args} id="file-upload-hint-own" accept=".jpg,.png,.pdf" maxSize={1024 ** 2} />
      <FileUpload
        {...args}
        id="file-upload-hint-extra"
        accept=".jpg,.png,.pdf"
        maxSize={1024 ** 2}
        hint="Lisa allkirjastatud avalduse koopia."
      />
      <FileUpload
        {...args}
        id="file-upload-hint-replaced"
        accept=".jpg,.png,.pdf"
        maxSize={1024 ** 2}
        showRestrictions={false}
        hint="JPG, PNG, PDF suurusega kuni 1 MB."
      />
    </VerticalSpacing>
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
 * Pass `files` and `onChange` when the parent changes the list itself — after a successful upload,
 * say.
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
