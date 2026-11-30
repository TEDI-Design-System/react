import { Meta, StoryFn, StoryObj } from '@storybook/react-vite';
import React from 'react';

import { FileUploadFile } from '../../../helpers';
import Button from '../../buttons/button/button';
import { Col, Row } from '../../layout/grid';
import { VerticalSpacing } from '../../layout/vertical-spacing';
import { Tag } from '../../tags/tag/tag';
import { SelectOnLoad } from '../file-upload/examples/select-on-load';
import { FileDropzone, FileDropzoneProps } from './file-dropzone';
import styles from './file-dropzone.module.scss';

/**
 * <a href="https://www.figma.com/design/jWiRIXhHRxwVdMSimKX2FF/TEDI-Ready-2.114.107?m=dev&node-id=12457-128384" target="_BLANK">Figma ↗</a><br />
 * <a href="https://www.tedi.ee/1ee8444b7/p/70876f-file-dropzone" target="_BLANK">Zeroheight ↗</a>
 */

const meta: Meta<typeof FileDropzone> = {
  component: FileDropzone,
  title: 'TEDI-Ready/Components/Form/FileDropzone',
  args: {
    name: 'file-dropzone',
  },
  argTypes: {
    label: { control: 'text' },
    tooltip: { control: 'text' },
    hideLabel: { control: 'radio', options: [false, true, 'keep-space'] },
    instructions: { control: 'text' },
    hint: { control: 'text' },
    error: { control: 'text' },
    success: { control: 'text' },
    helper: { control: false },
    duplicates: { control: 'radio', options: ['skip', 'rename', 'replace'] },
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
      url: 'https://www.figma.com/design/jWiRIXhHRxwVdMSimKX2FF/TEDI-Ready-2.114.107?m=dev&node-id=12457-128384',
    },
  },
};

export default meta;
type Story = StoryObj<typeof FileDropzone>;

const Template: StoryFn<FileDropzoneProps> = (args) => (
  <Row>
    <Col md={6}>
      <FileDropzone {...args} />
    </Col>
  </Row>
);

const MAX_SIZE = 30 * 1024 ** 2;

export const Default: Story = {
  render: Template,
  args: {
    maxSize: MAX_SIZE,
  },
};

/**
 * `label` names the dropzone and is read out before its `instructions`. A `required` dropzone needs
 * a visible label, which carries the asterisk.
 */
export const WithLabel: Story = {
  name: 'With label',
  render: Template,
  args: {
    id: 'file-dropzone-label',
    name: 'file-label',
    label: 'Avalduse failid',
    required: true,
    maxSize: MAX_SIZE,
  },
};

const stateRows: Array<{ id: string; label: string; className?: string; props?: Partial<FileDropzoneProps> }> = [
  { id: 'default', label: 'Default' },
  { id: 'hover', label: 'Hover', className: 'dz-hover' },
  { id: 'active', label: 'Active', className: 'dz-active' },
  { id: 'focus', label: 'Focus', className: 'dz-focus' },
  { id: 'drop-over', label: 'Drop over', className: styles['tedi-file-dropzone--drop-over'] },
  {
    id: 'error',
    label: 'Error',
    props: { error: 'Fail on liiga suur. Valige mõni teine fail või vähendage suurust.' },
  },
  { id: 'disabled', label: 'Disabled', props: { disabled: true } },
];

export const States: Story = {
  render: () => (
    <div className="example-list">
      {stateRows.map(({ id, label, className, props }, index) => (
        <Row key={id} className={`${index === stateRows.length - 1 ? '' : 'border-bottom'} padding-14-16`}>
          <Col lg={2} xs={12} className="flex align-items-center gap-3">
            <Tag color="secondary">{label}</Tag>
          </Col>
          <Col md={6}>
            <FileDropzone id={`state-${id}`} name={`state-${id}`} maxSize={MAX_SIZE} className={className} {...props} />
          </Col>
        </Row>
      ))}
    </div>
  ),
  parameters: {
    pseudo: { hover: '.dz-hover', active: '.dz-active', focusVisible: '.dz-focus' },
  },
};

const flowRows: Array<{ id: string; label: string; examples: Array<Partial<FileDropzoneProps>> }> = [
  { id: 'default', label: 'Default', examples: [{}] },
  { id: 'adding-files', label: 'Adding files', examples: [{ className: styles['tedi-file-dropzone--drop-over'] }] },
  {
    id: 'files-added',
    label: 'Files added',
    examples: [
      {
        defaultFiles: [
          { id: '1', name: 'Kodukülastusakt_Triin.pdf' },
          { id: '2', name: 'Kodukülastusakt_Triin_2.pdf' },
        ],
      },
      {
        defaultFiles: [
          { id: '1', name: 'Kodukülastusakt_Triin.pdf', isValid: false, error: 'Failiformaat ei ole lubatud' },
          { id: '2', name: 'Kodukülastusakt_Triin_2.pdf' },
          { id: '3', name: 'Kodukülastusakt_Triin_3.pdf' },
          { id: '4', name: 'Kodukülastusakt_Triin.png' },
        ],
      },
    ],
  },
];

export const UploadFlow: Story = {
  name: 'Upload flow',
  render: () => (
    <div className="example-list">
      {flowRows.map(({ id, label, examples }, index) => (
        <Row key={id} className={`${index === flowRows.length - 1 ? '' : 'border-bottom'} padding-14-16`}>
          <Col lg={2} xs={12} className="flex align-items-center gap-3">
            <Tag color="secondary">{label}</Tag>
          </Col>
          <Col md={6}>
            <VerticalSpacing size={1}>
              {examples.map((props, exampleIndex) => (
                <FileDropzone
                  key={exampleIndex}
                  id={`flow-${id}-${exampleIndex}`}
                  name={`flow-${id}-${exampleIndex}`}
                  multiple
                  maxSize={MAX_SIZE}
                  {...props}
                />
              ))}
            </VerticalSpacing>
          </Col>
        </Row>
      ))}
    </div>
  ),
};

export const WithHint: Story = {
  name: 'With hint',
  render: Template,
  args: {
    name: 'file',
    accept: '.jpg,.png,.pdf',
    maxSize: 1024 ** 2,
    hint: 'Lisa allkirjastatud avalduse koopia.',
  },
};

export const Multiple: Story = {
  render: Template,
  args: {
    id: 'file-dropzone-multiple',
    name: 'file-multiple',
    multiple: true,
    accept: '.jpg,.png,.pdf',
    maxSize: 1024 ** 2,
    defaultFiles: [{ name: 'report.pdf' }, { name: 'report_1.pdf' }, { name: 'report_2.pdf' }],
  },
};

/**
 * The default: a file that fails `accept`, `maxSize` or `validator` is discarded, and only the
 * error under the dropzone remains.
 */
export const ValidationDiscardingRejectedFiles: Story = {
  name: 'Validation: discarding rejected files',
  args: {
    id: 'file-dropzone-discarding-rejected-files',
    name: 'file-discarding-rejected-files',
    maxSize: 1024 ** 2,
    accept: '.pdf,.txt',
    multiple: true,
    defaultFiles: [
      { id: '1', name: 'Kodukülastusakt_Triin.pdf' },
      { id: '2', name: 'Kodukülastusakt_Triin_2.pdf' },
    ],
  },
  render: (args) => (
    <SelectOnLoad fileNames={['Kodukülastusakt_Triin.png']}>
      <Row>
        <Col md={6}>
          <FileDropzone {...args} />
        </Col>
      </Row>
    </SelectOnLoad>
  ),
};

/**
 * With `keepRejectedFiles` a file that fails `accept`, `maxSize` or `validator` stays in the list
 * with its reason under its row, so the user can see which file failed and remove it.
 */
export const ValidationKeepingRejectedFiles: Story = {
  name: 'Validation: keeping rejected files',
  render: Template,
  args: {
    id: 'file-dropzone-keeping-rejected-files',
    name: 'file-keeping-rejected-files',
    multiple: true,
    accept: '.pdf,.txt',
    keepRejectedFiles: true,
    defaultFiles: [
      { id: '1', name: 'Kodukülastusakt_Triin.pdf' },
      { id: '5', name: 'Kodukülastusakt_Triin_4.pdf', isValid: false, error: 'Fail on liiga suur' },
      { id: '2', name: 'Kodukülastusakt_Triin_2.pdf' },
      { id: '3', name: 'Kodukülastusakt_Triin_3.pdf' },
      { id: '4', name: 'Kodukülastusakt_Triin.png', isValid: false, error: 'Failiformaat ei ole lubatud' },
    ],
  },
};

/**
 * Describe the validator's rule in `hint`; the dropzone shows it after the allowed types and size.
 * When the story opens, it selects a `.png` with a space in its name, which breaks two rules.
 */
export const WithValidator: Story = {
  name: 'With validator',
  args: {
    id: 'file-dropzone-validator',
    name: 'file-validator',
    multiple: true,
    accept: '.pdf,.txt',
    maxSize: 100 * 1024,
    keepRejectedFiles: true,
    validator: (file) => (file.name.includes(' ') ? 'Failinimes ei tohi olla tühikuid' : null),
    hint: 'Failinimes ei tohi olla tühikuid.',
  },
  render: (args) => (
    <SelectOnLoad fileNames={['taotlus scan lk 1.png']}>
      <Row>
        <Col md={6}>
          <FileDropzone {...args} />
        </Col>
      </Row>
    </SelectOnLoad>
  ),
};

export const WithFileSize: Story = {
  name: 'With file size',
  render: Template,
  args: {
    id: 'file-dropzone-file-size',
    name: 'file-file-size',
    multiple: true,
    showFileSize: true,
    defaultFiles: [
      { id: '1', name: 'arve_2026_06.pdf', size: 1_200_000 },
      { id: '2', name: 'aastaaruanne_2025.pdf', size: 5_400_000 },
    ],
  },
};

/**
 * Pass a function to `attachmentProps` to give each file its own props, such as upload progress.
 */
export const WithAttachmentProps: Story = {
  name: 'With attachment props',
  args: {
    id: 'file-dropzone-attachment-props',
    name: 'file-attachment-props',
    multiple: true,
    showFileSize: true,
    maxSize: 200 * 1024 ** 2,
    defaultFiles: [
      { id: '1', name: 'arve_2026_06.pdf', size: 1_200_000 },
      { id: '2', name: 'aastaaruanne_2025.pdf', size: 5_400_000 },
      { id: '3', name: 'esitlus.mp4', size: 140_000_000, isLoading: true },
    ],
  },
  render: (args) => {
    const progressByFile: Record<string, number> = { '3': 64 };
    return (
      <Row>
        <Col md={6}>
          <FileDropzone
            {...args}
            attachmentProps={(file) => ({
              icon: 'description',
              progress: file.id ? progressByFile[file.id] : undefined,
            })}
          />
        </Col>
      </Row>
    );
  },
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
      { id: '1', name: 'Kodukülastusakt_Triin.pdf' },
      { id: '2', name: 'Kodukülastusakt_Triin_2.pdf' },
      { id: '3', name: 'Kodukülastusakt_Triin_3.pdf' },
    ]);

    return (
      <Row>
        <Col md={6}>
          <VerticalSpacing size={1}>
            <FileDropzone {...args} files={files} onChange={setFiles} />
            <div>
              <Button onClick={() => setFiles([])}>Clear files</Button>
            </div>
            <pre>{JSON.stringify({ files: files.map((file) => file.name) }, null, 2)}</pre>
          </VerticalSpacing>
        </Col>
      </Row>
    );
  },
  args: {
    id: 'file-dropzone-controlled',
    name: 'file-controlled',
    multiple: true,
    maxSize: MAX_SIZE,
  },
};
